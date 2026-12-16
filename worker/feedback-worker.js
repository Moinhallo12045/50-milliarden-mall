/**
 * Cloudflare Worker Proxy für das In-Game-Feedback-Formular von 50-Milliarden-Mall.
 * Hält den GitHub-Token sicher serverseitig (env.GITHUB_TOKEN) und erstellt
 * automatisch formatierte GitHub Issues in Moinhallo12045/50-milliarden-mall.
 *
 * Einrichtung: siehe worker/README.md
 */

const ALLOWED_LABELS = new Set(['bug', 'enhancement', 'feedback']);
const ALLOWED_CATEGORIES = new Set(['bug', 'idea', 'balancing']);
const MAX_BODY_BYTES = 16_384;

// Best-Effort In-Memory-Rate-Limit je Isolate (zusätzlich zu Cloudflare Rate Limiting)
const rateBuckets = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 Minuten
const RATE_MAX_REQUESTS = 5;

function isAllowedOrigin(origin) {
  if (!origin || origin === 'null') return true; // Electron Desktop-App (file://)
  try {
    const u = new URL(origin);
    if (u.origin === 'https://moinhallo12045.github.io') return true;
    if (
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

function corsHeaders(origin) {
  const allowOrigin =
    origin && isAllowedOrigin(origin) ? origin : 'https://moinhallo12045.github.io';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin),
    },
  });
}

function checkRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(key, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(key, list);
  if (rateBuckets.size > 500) {
    rateBuckets.clear();
  }
  return true;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      if (!isAllowedOrigin(origin)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
      return jsonResponse(
        {
          ok: true,
          service: 'mall50b-feedback-webhook',
          tokenConfigured: Boolean(env.GITHUB_TOKEN),
          repo: `${env.GITHUB_OWNER || 'Moinhallo12045'}/${env.GITHUB_REPO || '50-milliarden-mall'}`,
        },
        200,
        origin,
      );
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Nur POST-Anfragen erlaubt.' }, 405, origin);
    }

    if (!isAllowedOrigin(origin)) {
      console.warn(JSON.stringify({ event: 'cors_rejected', origin }));
      return jsonResponse({ ok: false, error: 'Origin nicht zugelassen.' }, 403, origin);
    }

    const contentLength = Number(request.headers.get('Content-Length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Anfrage ist zu groß.' }, 413, origin);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'local';
    if (!checkRateLimit(clientIp)) {
      console.warn(JSON.stringify({ event: 'rate_limited' }));
      return jsonResponse(
        { ok: false, error: 'Zu viele Meldungen in kurzer Zeit – bitte warte ein paar Minuten.' },
        429,
        origin,
      );
    }

    if (!env.GITHUB_TOKEN) {
      console.error(JSON.stringify({ event: 'missing_github_token' }));
      return jsonResponse(
        { ok: false, error: 'Server-Konfiguration unvollständig (GITHUB_TOKEN fehlt).' },
        500,
        origin,
      );
    }

    let rawText;
    try {
      rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return jsonResponse({ ok: false, error: 'Anfrage ist zu groß.' }, 413, origin);
      }
    } catch {
      return jsonResponse({ ok: false, error: 'Anfrage konnte nicht gelesen werden.' }, 400, origin);
    }

    let payload;
    try {
      payload = JSON.parse(rawText);
    } catch {
      return jsonResponse({ ok: false, error: 'Ungültiges JSON-Format.' }, 400, origin);
    }

    // Honeypot gegen automatisierte Spam-Bots
    if (typeof payload?.website === 'string' && payload.website.trim().length > 0) {
      console.log(JSON.stringify({ event: 'honeypot_blocked' }));
      return jsonResponse({ ok: true, issueNumber: null, issueUrl: null }, 200, origin);
    }

    const category = String(payload?.category || '');
    const label = ALLOWED_LABELS.has(payload?.label) ? payload.label : 'feedback';
    const title = String(payload?.title || '').trim().slice(0, 120);
    const body = String(payload?.body || '').trim().slice(0, 4000);

    if (!ALLOWED_CATEGORIES.has(category) || title.length < 4 || body.length < 10) {
      return jsonResponse(
        { ok: false, error: 'Bitte prüfe Kategorie, Titel und Beschreibung.' },
        400,
        origin,
      );
    }

    const repoOwner = env.GITHUB_OWNER || 'Moinhallo12045';
    const repoName = env.GITHUB_REPO || '50-milliarden-mall';

    const ghRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(repoOwner)}/${encodeURIComponent(repoName)}/issues`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': '50-Milliarden-Mall-Feedback-Worker/1.0',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          title,
          body,
          labels: [label],
        }),
      },
    );

    if (!ghRes.ok) {
      console.error(JSON.stringify({ event: 'github_api_error', status: ghRes.status }));
      return jsonResponse(
        { ok: false, error: `GitHub-API-Fehler (HTTP ${ghRes.status}).` },
        502,
        origin,
      );
    }

    const created = await ghRes.json();
    console.log(
      JSON.stringify({
        event: 'issue_created',
        issueNumber: created.number,
        category,
        label,
      }),
    );
    return jsonResponse(
      {
        ok: true,
        issueNumber: created.number,
        issueUrl: created.html_url,
      },
      201,
      origin,
    );
  },
};
