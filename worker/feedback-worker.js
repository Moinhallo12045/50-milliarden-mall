/**
 * Cloudflare Worker Proxy für das In-Game-Feedback-Formular von 50-Milliarden-Mall.
 * - Hält den GitHub-Token sicher serverseitig (env.GITHUB_TOKEN)
 * - Nutzt natives Cloudflare Rate-Limiting (env.FEEDBACK_RATE_LIMITER) + Isolate-Fallback
 * - Baut Markdown-Issues strikt serverseitig aus Rohfeldern (Schutz gegen @mention-Spam,
 *   Issue-Auto-Close-Referenzen, Tracking-Bilder und Label-Spoofing)
 *
 * Einrichtung: siehe worker/README.md
 */

const CATEGORY_MAP = {
  bug: { label: 'bug', display: 'Bug / Fehler', prefix: '[Bug]', emoji: '🐛' },
  idea: { label: 'enhancement', display: 'Idee / Feature', prefix: '[Idee]', emoji: '💡' },
  balancing: { label: 'feedback', display: 'Balancing / Feedback', prefix: '[Balancing]', emoji: '⚖️' },
};

const MAX_BODY_BYTES = 16_384;
const GITHUB_TIMEOUT_MS = 8_000;
const ALLOWED_WEB_ORIGIN = 'https://moinhallo12045.github.io';

// Sekundäres Sliding-Window pro Isolate (LRU-begrenzt, niemals .clear()!)
const rateBuckets = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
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

function checkIsolateRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    rateBuckets.delete(key);
    rateBuckets.set(key, list);
    return false;
  }
  list.push(now);
  rateBuckets.delete(key);
  rateBuckets.set(key, list);

  // LRU-Eviction des ältesten Eintrags statt komplettem Map-Clear
  while (rateBuckets.size > RATE_MAX_KEYS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    rateBuckets.delete(oldestKey);
  }
  return true;
}

async function checkRateLimit(ip, env) {
  const key = ip || 'unknown';
  if (env?.FEEDBACK_RATE_LIMITER && typeof env.FEEDBACK_RATE_LIMITER.limit === 'function') {
    try {
      const res = await env.FEEDBACK_RATE_LIMITER.limit({ key });
      if (!res?.success) return false;
    } catch (err) {
      console.warn(JSON.stringify({ event: 'ratelimiter_binding_error', message: String(err?.message || err) }));
    }
  }
  return checkIsolateRateLimit(key);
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
    // Externe Markdown-Bilder blocken (verhindert IP-/Tracking-Pixel in GitHub Issues)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '[Bild entfernt]')
    // Rohe HTML-Tags neutralisieren
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // @mentions neutralisieren (verhindert Benachrichtigungs-Spam auf GitHub)
    .replace(/(^|[^\w`])@([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38}))/g, '$1`@$2`')
    // Auto-Close-/Issue-Cross-References (#123, GH-123) entschärfen
    .replace(/#(\d{1,7})\b/g, '#\u200B$1')
    .replace(/\b(GH|gh)-(\d{1,7})\b/g, '$1-\u200B$2');
}

function sanitizeInlineField(raw, maxLen = 64) {
  return sanitizeMarkdownText(raw, maxLen)
    .replace(/\s+/g, ' ')
    .replace(/[`*_~|]/g, '')
    .trim();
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

    // Honeypot gegen triviale Form-Spam-Bots
    if (typeof payload?.website === 'string' && payload.website.trim().length > 0) {
      console.log(JSON.stringify({ event: 'honeypot_blocked' }));
      return jsonResponse({ ok: true, issueNumber: null, issueUrl: null }, 200, origin, env);
    }

    // Eingabevalidierung & serverseitige Markdown-Montage VOR Rate-Limit-Verbrauch
    const built = buildServerIssuePayload(payload);
    if (!built.ok) {
      return jsonResponse({ ok: false, error: built.error }, 400, origin, env);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'local';
    if (!(await checkRateLimit(clientIp, env))) {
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
          headers: {
            Authorization: `Bearer ${env.GITHUB_TOKEN}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': '50-Milliarden-Mall-Feedback-Worker/2.0',
            'X-GitHub-Api-Version': '2022-11-28',
          },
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

    console.log(
      JSON.stringify({
        event: 'issue_created',
        issueNumber: created?.number ?? null,
        category: built.categoryId,
        label: built.label,
      }),
    );

    return jsonResponse(
      {
        ok: true,
        issueNumber: created?.number ?? null,
        issueUrl: created?.html_url ?? null,
      },
      201,
      origin,
      env,
    );
  },
};
