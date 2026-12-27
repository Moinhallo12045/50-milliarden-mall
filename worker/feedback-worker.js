/**
 * Cloudflare Worker Proxy für das 2-Wege-In-Game-Feedback-Formular von 50-Milliarden-Mall.
 * - Hält den GitHub-Token sicher serverseitig (env.GITHUB_TOKEN)
 * - Nutzt natives Cloudflare Rate-Limiting (env.FEEDBACK_RATE_LIMITER) + Isolate-Fallback
 * - Baut Markdown-Issues & Spieler-Antworten strikt serverseitig aus Rohfeldern (Schutz gegen
 *   @mention-Spam, Issue-Auto-Close-Referenzen, Tracking-Bilder und Label-Spoofing)
 * - Ermöglicht sicheres 2-Wege-Feedback ohne Datenbank/Login über zustandslose HMAC-SHA256-Issue-Tokens:
 *   - POST /        -> Neues GitHub Issue anlegen (gibt `issueNumber`, `issueUrl` & `replyToken` zurück)
 *   - POST /status  -> Status & Kommentare für eigene Issue-Nummern gebündelt abrufen (max. 15)
 *   - POST /reply   -> Auf ein eigenes Issue direkt aus dem Spiel antworten (HMAC-verifiziert)
 */

const CATEGORY_MAP = {
  bug: { label: 'bug', display: 'Bug / Fehler', prefix: '[Bug]', emoji: '🐛' },
  idea: { label: 'enhancement', display: 'Idee / Feature', prefix: '[Idee]', emoji: '💡' },
  balancing: { label: 'feedback', display: 'Balancing / Feedback', prefix: '[Balancing]', emoji: '⚖️' },
};

export const PLAYER_REPLY_PREFIX = '**💬 Rückmeldung vom Spieler (In-Game):**';

const MAX_BODY_BYTES = 16_384;
const GITHUB_TIMEOUT_MS = 8_000;
const ALLOWED_WEB_ORIGIN = 'https://moinhallo12045.github.io';
const MAX_STATUS_ISSUES = 15;
const MAX_COMMENTS_PER_ISSUE = 100;
const STATUS_FETCH_BATCH_SIZE = 3; // 3 Issues × 2 Requests = max. 6 parallele Subrequests (Cloudflare-Limit)

// Sekundäres Sliding-Window pro Isolate (LRU-begrenzt, niemals .clear()!)
const writeRateBuckets = new Map();
const readRateBuckets = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const WRITE_RATE_MAX = 5;
const READ_RATE_MAX = 40;
const RATE_MAX_KEYS = 500;

export function isAllowedOrigin(origin, env = {}) {
  // Desktop-Main-Process (Electron IPC) sendet keinen Origin-Header; Browser senden immer einen.
  if (!origin) return true;
  // `Origin: null` (z. B. sandboxed <iframe>) NIEMALS erlauben oder reflektieren!
  if (origin === 'null') return false;
  try {
    const u = new URL(origin);
    if (u.origin === ALLOWED_WEB_ORIGIN) return true;
    if (
      String(env?.ALLOW_LOCALHOST_ORIGIN || '').toLowerCase() === 'true' &&
      (u.protocol === 'http:' || u.protocol === 'https:') &&
      (u.hostname === '127.0.0.1' || u.hostname === 'localhost')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function corsHeaders(origin, env = {}) {
  const allowOrigin =
    origin && origin !== 'null' && isAllowedOrigin(origin, env)
      ? origin
      : ALLOWED_WEB_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(data, status, origin, env = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(origin, env),
    },
  });
}

function checkBucketRateLimit(map, ip, maxRequests) {
  const now = Date.now();
  const key = ip || 'unknown';
  const list = (map.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= maxRequests) {
    map.delete(key);
    map.set(key, list);
    return false;
  }
  list.push(now);
  map.delete(key);
  map.set(key, list);

  // LRU-Eviction des ältesten Eintrags statt komplettem Map-Clear
  while (map.size > RATE_MAX_KEYS) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
  return true;
}

async function checkWriteRateLimit(ip, env) {
  const key = ip || 'unknown';
  if (env?.FEEDBACK_RATE_LIMITER && typeof env.FEEDBACK_RATE_LIMITER.limit === 'function') {
    try {
      const res = await env.FEEDBACK_RATE_LIMITER.limit({ key });
      if (!res?.success) return false;
    } catch (err) {
      console.warn(JSON.stringify({ event: 'ratelimiter_binding_error', message: String(err?.message || err) }));
    }
  }
  return checkBucketRateLimit(writeRateBuckets, key, WRITE_RATE_MAX);
}

async function checkReadRateLimit(ip, env) {
  const key = ip || 'unknown';
  if (env?.STATUS_RATE_LIMITER && typeof env.STATUS_RATE_LIMITER.limit === 'function') {
    try {
      const res = await env.STATUS_RATE_LIMITER.limit({ key });
      if (!res?.success) return false;
    } catch (err) {
      console.warn(JSON.stringify({ event: 'status_ratelimiter_binding_error', message: String(err?.message || err) }));
    }
  }
  return checkBucketRateLimit(readRateBuckets, key, READ_RATE_MAX);
}

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(str)) return null;
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  try {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function importReplyHmacKey(secret) {
  const raw = new TextEncoder().encode(`mall50b::reply-key::${secret}`);
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

export async function createReplyToken(issueNumber, secret) {
  const num = Number(issueNumber);
  if (!Number.isInteger(num) || num <= 0 || !secret) return null;
  const key = await importReplyHmacKey(secret);
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`mall50b:issue:${num}`),
  );
  return toBase64Url(new Uint8Array(sig));
}

export async function verifyReplyToken(issueNumber, token, secret) {
  const num = Number(issueNumber);
  if (!Number.isInteger(num) || num <= 0 || !secret) return false;
  const sigBytes = fromBase64Url(token);
  if (!sigBytes) return false;
  const key = await importReplyHmacKey(secret);
  return crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(`mall50b:issue:${num}`),
  );
}

/**
 * Liest den Request-Body als Stream mit hartem Byte-Limit (schützt vor Chunked-OOM).
 */
export async function readBodyLimited(request, maxBytes = MAX_BODY_BYTES) {
  if (!request.body || typeof request.body.getReader !== 'function') {
    const text = await request.text();
    const bytes = new TextEncoder().encode(text);
    if (bytes.byteLength > maxBytes) {
      return { ok: false, tooLarge: true };
    }
    return { ok: true, text };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          try {
            await reader.cancel();
          } catch {
            // ignore cancel errors
          }
          return { ok: false, tooLarge: true };
        }
        chunks.push(value);
      }
    }
  } catch {
    return { ok: false, tooLarge: false };
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder('utf-8', { fatal: false }).decode(merged) };
}

/**
 * Entschärft unkontrolliertes Markdown/HTML, @mentions, Issue-Referenzen (#123) und Tracking-Bilder.
 */
export function sanitizeMarkdownText(raw, maxLen = 2000) {
  const base = String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);

  return base
    // Markdown-Link-/Bild-Referenzdefinitionen am Zeilenanfang zuerst entfernen (verhindert Reference-/Shortcut-Bilder)
    .replace(/^[ \t]{0,3}\[[^\]]+\]:[ \t]*\S.*$/gm, '[Referenz entfernt]')
    // Externe Markdown-Bilder (Inline & Reference-Style) blocken (verhindert IP-/Tracking-Pixel in GitHub Issues)
    .replace(/!\[[^\]]*\]\((?:[^()]*|\([^()]*\))*\)/g, '[Bild entfernt]')
    .replace(/!\[[^\]]*\][ \t]*\[[^\]]*\]/g, '[Bild entfernt]')
    // Rohe HTML-Tags neutralisieren
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // @mentions neutralisieren (verhindert Benachrichtigungs-Spam auf GitHub – inkl. unbalancierter Backtick-Bypasses)
    .replace(/(^|[^\w])@([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38}))/g, (_, prefix, user) =>
      prefix === '`' ? `${prefix}@\u200B${user}` : `${prefix}\`@${user}\``,
    )
    // Auto-Close-/Issue-Cross-References (#123, GH-123, GitHub-Issue-/PR-URLs) entschärfen
    .replace(/#(\d{1,7})\b/g, '#\u200B$1')
    .replace(/\b(gh)-(\d{1,7})\b/gi, '$1-\u200B$2')
    .replace(
      /(https?:\/\/github\.com\/[^/\s]+\/[^/\s]+\/(?:issues|pull)\/)(\d{1,7})\b/gi,
      '$1\u200B$2',
    );
}

function sanitizeInlineField(raw, maxLen = 64) {
  return sanitizeMarkdownText(raw, maxLen)
    .replace(/\s+/g, ' ')
    .replace(/[`*_~|]/g, '')
    .trim();
}

export function normalizeCommentForClient(rawComment) {
  const rawBody = String(rawComment?.body || '').replace(/\r\n/g, '\n').trim();
  const isPlayer = rawBody.startsWith(PLAYER_REPLY_PREFIX);
  const body = isPlayer
    ? rawBody.slice(PLAYER_REPLY_PREFIX.length).trim()
    : rawBody;
  return {
    id: Number(rawComment?.id) || 0,
    body: body.slice(0, 2500),
    createdAt: String(rawComment?.created_at || ''),
    role: isPlayer ? 'player' : 'support',
  };
}

/**
 * Baut Titel, Label und Markdown-Body ausschließlich serverseitig aus validierten Rohfeldern.
 */
export function buildServerIssuePayload(payload) {
  const categoryId = String(payload?.category || '').trim();
  const cat = CATEGORY_MAP[categoryId];
  if (!cat) {
    return { ok: false, error: 'Ungültige Kategorie.' };
  }

  // Bevorzugt strukturierte Rohfelder `summary` & `details`; Fallback auf ältere Clients (`title`/`body`)
  const rawSummary =
    typeof payload?.summary === 'string' && payload.summary.trim()
      ? payload.summary
      : String(payload?.title || '').replace(/^\[(Bug|Idee|Balancing)\]\s*/i, '');
  const cleanSummary = sanitizeInlineField(rawSummary, 100);

  const rawDetails =
    typeof payload?.details === 'string' && payload.details.trim()
      ? payload.details
      : String(payload?.body || '');
  const cleanDetails = sanitizeMarkdownText(rawDetails, 2500);

  if (cleanSummary.length < 4 || cleanDetails.length < 10) {
    return { ok: false, error: 'Bitte prüfe Kategorie, Titel (mind. 4 Zeichen) und Beschreibung (mind. 10 Zeichen).' };
  }

  const issueTitle = `${cat.prefix} ${cleanSummary}`.slice(0, 120);

  const sections = [
    `### ${cat.emoji} Kategorie`,
    cat.display,
    '',
    '### Beschreibung',
    cleanDetails,
  ];

  const meta = payload?.meta && typeof payload.meta === 'object' && !Array.isArray(payload.meta)
    ? payload.meta
    : null;
  if (meta) {
    const version = sanitizeInlineField(meta.appVersion || 'unbekannt', 24);
    const runtime = sanitizeInlineField(meta.runtime || 'Web-Browser', 40);
    const os = sanitizeInlineField(meta.os || 'Unbekannt', 48);
    const viewport = sanitizeInlineField(meta.viewport || 'n/a', 24);
    const theme = sanitizeInlineField(meta.theme || 'dark', 16);
    const graphics = sanitizeInlineField(meta.graphics || 'Hoch', 24);
    sections.push(
      '',
      '### Anonyme Technik-Infos',
      `- **Version:** ${version}`,
      `- **Umgebung:** ${runtime}`,
      `- **System:** ${os}`,
      `- **Auflösung:** ${viewport}`,
      `- **Theme / Grafik:** ${theme} / ${graphics}`,
    );
  }

  sections.push('', '---', '_Über das In-Game-Feedback-Formular von 50-Milliarden-Mall erstellt._');

  return {
    ok: true,
    categoryId,
    label: cat.label,
    title: issueTitle,
    body: sections.join('\n'),
  };
}

function getReplySecret(env) {
  if (env.REPLY_TOKEN_SECRET) return env.REPLY_TOKEN_SECRET;
  // Legacy-Fallback: bestehende Reply-Tokens bleiben gültig, bis ein eigenes Secret gesetzt ist.
  console.warn(JSON.stringify({ event: 'reply_secret_fallback_to_github_token' }));
  return env.GITHUB_TOKEN;
}

/**
 * Verifiziert einen Spieler-Antwort-Token mit sauberer Rotation/Dual-Verify:
 * 1. Primäres `REPLY_TOKEN_SECRET`
 * 2. Optionales vorheriges `REPLY_TOKEN_SECRET_PREV` (bei Secret-Rotation)
 * 3. Legacy-Fallback `GITHUB_TOKEN`, damit ältere lokal gespeicherte Spieler-Tokens nicht brechen.
 */
export async function verifyReplyTokenForEnv(issueNumber, token, env = {}) {
  const candidates = [];
  if (env.REPLY_TOKEN_SECRET) {
    candidates.push({ secret: env.REPLY_TOKEN_SECRET, legacy: false });
  }
  if (env.REPLY_TOKEN_SECRET_PREV && env.REPLY_TOKEN_SECRET_PREV !== env.REPLY_TOKEN_SECRET) {
    candidates.push({ secret: env.REPLY_TOKEN_SECRET_PREV, legacy: true });
  }
  if (
    env.GITHUB_TOKEN &&
    env.GITHUB_TOKEN !== env.REPLY_TOKEN_SECRET &&
    env.GITHUB_TOKEN !== env.REPLY_TOKEN_SECRET_PREV
  ) {
    candidates.push({ secret: env.GITHUB_TOKEN, legacy: Boolean(env.REPLY_TOKEN_SECRET) });
  }

  for (const candidate of candidates) {
    if (await verifyReplyToken(issueNumber, token, candidate.secret)) {
      if (candidate.legacy) {
        console.log(JSON.stringify({ event: 'reply_token_verified_legacy', issueNumber }));
      }
      return true;
    }
  }
  return false;
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': '50-Milliarden-Mall-Feedback-Worker/2.2',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function handleStatusRequest(payload, clientIp, origin, env) {
  const rawList = Array.isArray(payload?.issues) ? payload.issues : [];
  const issueNums = [];
  const seen = new Set();
  for (const item of rawList) {
    const num = Number(item);
    if (!Number.isInteger(num) || num <= 0 || num > 999_999) continue;
    if (seen.has(num)) continue;
    seen.add(num);
    issueNums.push(num);
    if (issueNums.length >= MAX_STATUS_ISSUES) break;
  }

  if (issueNums.length === 0) {
    return jsonResponse({ ok: true, issues: [] }, 200, origin, env);
  }

  if (!(await checkReadRateLimit(clientIp, env))) {
    return jsonResponse(
      { ok: false, error: 'Zu viele Status-Abfragen – bitte warte kurz.' },
      429,
      origin,
      env,
    );
  }

  if (!env.GITHUB_TOKEN) {
    return jsonResponse(
      { ok: false, error: 'Feedback-Dienst aktuell nicht konfiguriert.' },
      503,
      origin,
      env,
    );
  }

  const repoOwner = env.GITHUB_OWNER || 'Moinhallo12045';
  const repoName = env.GITHUB_REPO || '50-milliarden-mall';
  const baseApi = `https://api.github.com/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/issues`;
  const headers = githubHeaders(env.GITHUB_TOKEN);

  const loadedIssues = [];
  let upstreamErrors = 0;
  let timeoutErrors = 0;

  for (let i = 0; i < issueNums.length; i += STATUS_FETCH_BATCH_SIZE) {
    const batch = issueNums.slice(i, i + STATUS_FETCH_BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(async (num) => {
        try {
          const [issueRes, commentsRes] = await Promise.all([
            fetch(`${baseApi}/${num}`, {
              method: 'GET',
              headers,
              signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
            }),
            fetch(`${baseApi}/${num}/comments?per_page=${MAX_COMMENTS_PER_ISSUE}`, {
              method: 'GET',
              headers,
              signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
            }),
          ]);
          if (issueRes.status === 404 || issueRes.status === 410) {
            return { kind: 'missing' };
          }
          if (!issueRes.ok) {
            return { kind: 'error', isTimeout: false, status: issueRes.status };
          }
          const issue = await issueRes.json().catch(() => null);
          if (!issue || issue.pull_request) return { kind: 'missing' };
          const rawComments = commentsRes.ok ? await commentsRes.json().catch(() => []) : [];
          const comments = Array.isArray(rawComments)
            ? rawComments.map(normalizeCommentForClient).filter((c) => c.body.length > 0)
            : [];
          return {
            kind: 'ok',
            issue: {
              number: Number(issue.number) || num,
              title: String(issue.title || '').slice(0, 140),
              state: issue.state === 'closed' ? 'closed' : 'open',
              stateReason: issue.state_reason || null,
              url: String(issue.html_url || ''),
              updatedAt: String(issue.updated_at || ''),
              comments,
            },
          };
        } catch (err) {
          return {
            kind: 'error',
            isTimeout: err?.name === 'TimeoutError' || err?.name === 'AbortError',
          };
        }
      }),
    );

    for (const entry of batchResults) {
      if (entry.kind === 'ok') {
        loadedIssues.push(entry.issue);
      } else if (entry.kind === 'error') {
        upstreamErrors += 1;
        if (entry.isTimeout) timeoutErrors += 1;
      }
    }
  }

  if (loadedIssues.length === 0 && upstreamErrors > 0) {
    console.error(
      JSON.stringify({
        event: 'status_upstream_failed',
        requested: issueNums.length,
        upstreamErrors,
        timeoutErrors,
      }),
    );
    const isAllTimeout = timeoutErrors === upstreamErrors;
    return jsonResponse(
      {
        ok: false,
        error: isAllTimeout
          ? 'GitHub-API antwortet gerade zu langsam. Bitte kurz später erneut versuchen.'
          : 'Meldungen konnten aktuell nicht von GitHub geladen werden.',
      },
      isAllTimeout ? 504 : 502,
      origin,
      env,
    );
  }

  return jsonResponse(
    { ok: true, issues: loadedIssues, ...(upstreamErrors > 0 ? { partial: true } : {}) },
    200,
    origin,
    env,
  );
}

async function handleReplyRequest(payload, clientIp, origin, env) {
  if (typeof payload?.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ ok: true, comment: null }, 200, origin, env);
  }

  const issueNumber = Number(payload?.issueNumber);
  const replyToken = typeof payload?.replyToken === 'string' ? payload.replyToken.trim() : '';
  const cleanMessage = sanitizeMarkdownText(payload?.message || '', 1500);

  if (!Number.isInteger(issueNumber) || issueNumber <= 0 || issueNumber > 999_999) {
    return jsonResponse({ ok: false, error: 'Ungültige Issue-Nummer.' }, 400, origin, env);
  }
  if (cleanMessage.length < 3) {
    return jsonResponse(
      { ok: false, error: 'Bitte gib eine Antwort mit mindestens 3 Zeichen ein.' },
      400,
      origin,
      env,
    );
  }

  if (!env.GITHUB_TOKEN) {
    return jsonResponse(
      { ok: false, error: 'Feedback-Dienst aktuell nicht konfiguriert.' },
      503,
      origin,
      env,
    );
  }

  const tokenValid = await verifyReplyTokenForEnv(issueNumber, replyToken, env);
  if (!tokenValid) {
    console.warn(JSON.stringify({ event: 'reply_token_rejected', issueNumber }));
    return jsonResponse(
      { ok: false, error: 'Ungültiger Antwort-Token für diese Meldung.' },
      403,
      origin,
      env,
    );
  }

  if (!(await checkWriteRateLimit(clientIp, env))) {
    console.warn(JSON.stringify({ event: 'reply_rate_limited', issueNumber }));
    return jsonResponse(
      { ok: false, error: 'Zu viele Nachrichten in kurzer Zeit – bitte warte kurz.' },
      429,
      origin,
      env,
    );
  }

  const repoOwner = env.GITHUB_OWNER || 'Moinhallo12045';
  const repoName = env.GITHUB_REPO || '50-milliarden-mall';
  const commentUrl = `https://api.github.com/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/issues/${issueNumber}/comments`;

  let ghRes;
  try {
    ghRes = await fetch(commentUrl, {
      method: 'POST',
      headers: githubHeaders(env.GITHUB_TOKEN),
      body: JSON.stringify({
        body: `${PLAYER_REPLY_PREFIX}\n\n${cleanMessage}`,
      }),
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'reply_fetch_error', name: err?.name || 'Error' }));
    return jsonResponse(
      { ok: false, error: 'GitHub-API aktuell nicht erreichbar. Bitte später erneut versuchen.' },
      504,
      origin,
      env,
    );
  }

  if (!ghRes.ok) {
    console.error(JSON.stringify({ event: 'reply_api_error', status: ghRes.status, issueNumber }));
    return jsonResponse(
      { ok: false, error: `Antwort konnte nicht gesendet werden (HTTP ${ghRes.status}).` },
      ghRes.status === 404 ? 404 : 502,
      origin,
      env,
    );
  }

  const created = await ghRes.json().catch(() => null);
  console.log(JSON.stringify({ event: 'reply_created', issueNumber, commentId: created?.id ?? null }));

  return jsonResponse(
    {
      ok: true,
      comment: created
        ? normalizeCommentForClient(created)
        : { id: Date.now(), body: cleanMessage, createdAt: new Date().toISOString(), role: 'player' },
    },
    201,
    origin,
    env,
  );
}

export default {
  async fetch(request, env = {}) {
    const origin = request.headers.get('Origin') || '';
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      if (!origin || !isAllowedOrigin(origin, env)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return jsonResponse({ ok: true, service: 'mall50b-feedback-webhook' }, 200, origin, env);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Nur POST-Anfragen erlaubt.' }, 405, origin, env);
    }

    if (!isAllowedOrigin(origin, env)) {
      console.warn(JSON.stringify({ event: 'cors_rejected', origin }));
      return jsonResponse({ ok: false, error: 'Origin nicht zugelassen.' }, 403, origin, env);
    }

    const contentLength = Number(request.headers.get('Content-Length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Anfrage ist zu groß.' }, 413, origin, env);
    }

    const bodyRes = await readBodyLimited(request, MAX_BODY_BYTES);
    if (!bodyRes.ok) {
      return jsonResponse(
        { ok: false, error: bodyRes.tooLarge ? 'Anfrage ist zu groß.' : 'Anfrage konnte nicht gelesen werden.' },
        bodyRes.tooLarge ? 413 : 400,
        origin,
        env,
      );
    }

    let payload;
    try {
      payload = JSON.parse(bodyRes.text);
    } catch {
      return jsonResponse({ ok: false, error: 'Ungültiges JSON-Format.' }, 400, origin, env);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'local';

    if (url.pathname === '/status') {
      return handleStatusRequest(payload, clientIp, origin, env);
    }
    if (url.pathname === '/reply') {
      return handleReplyRequest(payload, clientIp, origin, env);
    }
    if (url.pathname !== '/') {
      return jsonResponse({ ok: false, error: 'Route nicht gefunden.' }, 404, origin, env);
    }

    // Standard-Route: Neues Issue anlegen (POST /)
    // Honeypot gegen triviale Form-Spam-Bots
    if (typeof payload?.website === 'string' && payload.website.trim().length > 0) {
      console.log(JSON.stringify({ event: 'honeypot_blocked' }));
      return jsonResponse({ ok: true, issueNumber: null, issueUrl: null, replyToken: null }, 200, origin, env);
    }

    // Eingabevalidierung & serverseitige Markdown-Montage VOR Rate-Limit-Verbrauch
    const built = buildServerIssuePayload(payload);
    if (!built.ok) {
      return jsonResponse({ ok: false, error: built.error }, 400, origin, env);
    }

    if (!(await checkWriteRateLimit(clientIp, env))) {
      console.warn(JSON.stringify({ event: 'rate_limited' }));
      return jsonResponse(
        { ok: false, error: 'Zu viele Meldungen in kurzer Zeit – bitte warte kurz.' },
        429,
        origin,
        env,
      );
    }

    if (!env.GITHUB_TOKEN) {
      console.error(JSON.stringify({ event: 'missing_github_token' }));
      return jsonResponse(
        { ok: false, error: 'Feedback-Dienst aktuell nicht konfiguriert.' },
        503,
        origin,
        env,
      );
    }

    const repoOwner = env.GITHUB_OWNER || 'Moinhallo12045';
    const repoName = env.GITHUB_REPO || '50-milliarden-mall';

    let ghRes;
    try {
      ghRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/issues`,
        {
          method: 'POST',
          headers: githubHeaders(env.GITHUB_TOKEN),
          body: JSON.stringify({
            title: built.title,
            body: built.body,
            labels: [built.label],
          }),
          signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
        },
      );
    } catch (err) {
      console.error(JSON.stringify({ event: 'github_fetch_error', name: err?.name || 'Error' }));
      return jsonResponse(
        { ok: false, error: 'GitHub-API aktuell nicht erreichbar. Bitte später erneut versuchen.' },
        504,
        origin,
        env,
      );
    }

    if (!ghRes.ok) {
      console.error(JSON.stringify({ event: 'github_api_error', status: ghRes.status }));
      return jsonResponse(
        { ok: false, error: `GitHub-API-Fehler (HTTP ${ghRes.status}).` },
        502,
        origin,
        env,
      );
    }

    let created = null;
    try {
      created = await ghRes.json();
    } catch {
      return jsonResponse({ ok: false, error: 'Unerwartete Antwort von GitHub.' }, 502, origin, env);
    }

    const issueNumber = created?.number ?? null;
    const secret = getReplySecret(env);
    const replyToken = issueNumber ? await createReplyToken(issueNumber, secret) : null;

    console.log(
      JSON.stringify({
        event: 'issue_created',
        issueNumber,
        category: built.categoryId,
        label: built.label,
      }),
    );

    return jsonResponse(
      {
        ok: true,
        issueNumber,
        issueUrl: created?.html_url ?? null,
        replyToken,
      },
      201,
      origin,
      env,
    );
  },
};
