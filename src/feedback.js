import { CREDITS_TOKEN_STATS } from './creditsData.js';

export const GITHUB_REPO_OWNER = 'Moinhallo12045';
export const GITHUB_REPO_NAME = '50-milliarden-mall';
export const GITHUB_ISSUES_NEW_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/new`;
export const GITHUB_ISSUES_API_URL = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues`;

export const FEEDBACK_COOLDOWN_MS = 30_000;
export const FEEDBACK_REPLY_COOLDOWN_MS = 10_000;
export const FEEDBACK_TITLE_MIN = 4;
export const FEEDBACK_TITLE_MAX = 100;
export const FEEDBACK_DESC_MIN = 10;
export const FEEDBACK_DESC_MAX = 2000;
export const FEEDBACK_REPLY_MIN = 3;
export const FEEDBACK_REPLY_MAX = 1500;
export const TRACKED_ISSUES_STORAGE_KEY = 'mall50b_feedback_issues_v1';
export const MAX_TRACKED_ISSUES = 15;
export const PLAYER_REPLY_PREFIX = '**💬 Rückmeldung vom Spieler (In-Game):**';

export const FEEDBACK_CATEGORIES = {
  bug: {
    id: 'bug',
    label: 'Bug / Fehler',
    githubLabel: 'bug',
    prefix: '[Bug]',
    emoji: '🐛',
  },
  idea: {
    id: 'idea',
    label: 'Idee / Feature',
    githubLabel: 'enhancement',
    prefix: '[Idee]',
    emoji: '💡',
  },
  balancing: {
    id: 'balancing',
    label: 'Balancing / Feedback',
    githubLabel: 'feedback',
    prefix: '[Balancing]',
    emoji: '⚖️',
  },
};

export function getAppVersion() {
  if (typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim()) {
    return __APP_VERSION__.trim();
  }
  return CREDITS_TOKEN_STATS.appVersion || '3.14.0';
}

/**
 * Validiert eine optionale Webhook-URL streng (nur HTTPS; in lokaler Entwicklung auch localhost/127.0.0.1).
 */
export function sanitizeWebhookUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
    ) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildWorkerEndpointUrl(baseWebhookUrl, pathname) {
  const safeBase = sanitizeWebhookUrl(baseWebhookUrl);
  if (!safeBase) return '';
  try {
    const u = new URL(safeBase);
    u.pathname = pathname.startsWith('/') ? pathname : `/${pathname}`;
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return '';
  }
}

export function getConfiguredWebhookUrl() {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_FEEDBACK_WEBHOOK_URL || ''
      : '';
  return sanitizeWebhookUrl(envUrl);
}

/**
 * Erlaubt externe Öffnung NUR für das eigene GitHub-Repository (Schutz gegen Open-Redirect).
 */
export function isAllowedGitHubIssueUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      parsed.pathname.startsWith(`/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/`)
    );
  } catch {
    return false;
  }
}

export function collectAnonymousTechInfo({
  theme = 'dark',
  highQuality = true,
  graphicsQuality = null,
} = {}) {
  const isElectron =
    typeof window !== 'undefined' && Boolean(window.desktopApp?.isElectron);
  const platform =
    typeof window !== 'undefined' && window.desktopApp?.platform
      ? window.desktopApp.platform
      : typeof navigator !== 'undefined'
        ? navigator.userAgentData?.platform || navigator.platform || 'Web'
        : 'Unbekannt';
  const viewport =
    typeof window !== 'undefined'
      ? `${window.innerWidth}×${window.innerHeight}`
      : 'n/a';
  const resolvedQuality =
    graphicsQuality === 'low' || graphicsQuality === 'high' || graphicsQuality === 'ultra'
      ? graphicsQuality
      : highQuality
        ? 'high'
        : 'low';
  const graphicsLabel =
    resolvedQuality === 'ultra'
      ? 'Ultra'
      : resolvedQuality === 'high'
        ? 'Hoch'
        : 'Leistung';

  return {
    appVersion: getAppVersion(),
    runtime: isElectron ? 'Desktop-App (Electron)' : 'Web-Browser',
    os: String(platform).slice(0, 48),
    viewport,
    theme: String(theme),
    graphics: graphicsLabel,
  };
}

export function validateFeedbackInput({ category, title, description }) {
  const cat = FEEDBACK_CATEGORIES[category] || null;
  if (!cat) {
    return { ok: false, error: 'Bitte wähle eine gültige Kategorie aus.' };
  }
  const cleanTitle = String(title ?? '').trim().replace(/\s+/g, ' ');
  const cleanDesc = String(description ?? '').trim();

  if (cleanTitle.length < FEEDBACK_TITLE_MIN) {
    return {
      ok: false,
      error: `Bitte gib einen Titel mit mindestens ${FEEDBACK_TITLE_MIN} Zeichen ein.`,
    };
  }
  if (cleanTitle.length > FEEDBACK_TITLE_MAX) {
    return {
      ok: false,
      error: `Der Titel darf maximal ${FEEDBACK_TITLE_MAX} Zeichen lang sein.`,
    };
  }
  if (cleanDesc.length < FEEDBACK_DESC_MIN) {
    return {
      ok: false,
      error: `Bitte beschreibe dein Anliegen etwas genauer (mind. ${FEEDBACK_DESC_MIN} Zeichen).`,
    };
  }
  if (cleanDesc.length > FEEDBACK_DESC_MAX) {
    return {
      ok: false,
      error: `Die Beschreibung darf maximal ${FEEDBACK_DESC_MAX} Zeichen lang sein.`,
    };
  }

  return {
    ok: true,
    category: cat,
    title: cleanTitle,
    description: cleanDesc,
  };
}

export function buildFeedbackIssuePayload({
  category,
  title,
  description,
  includeTechInfo = true,
  techInfo = null,
}) {
  const validated = validateFeedbackInput({ category, title, description });
  if (!validated.ok) return validated;

  const { category: cat, title: cleanTitle, description: cleanDesc } = validated;
  const issueTitle = `${cat.prefix} ${cleanTitle}`;

  const sections = [
    `### ${cat.emoji} Kategorie`,
    cat.label,
    '',
    '### Beschreibung',
    cleanDesc,
  ];

  if (includeTechInfo && techInfo) {
    sections.push(
      '',
      '### Anonyme Technik-Infos',
      `- **Version:** ${techInfo.appVersion || getAppVersion()}`,
      `- **Umgebung:** ${techInfo.runtime || 'Web-Browser'}`,
      `- **System:** ${techInfo.os || 'Unbekannt'}`,
      `- **Auflösung:** ${techInfo.viewport || 'n/a'}`,
      `- **Theme / Grafik:** ${techInfo.theme || 'dark'} / ${techInfo.graphics || 'Hoch'}`,
    );
  }

  sections.push('', '---', '_Über das In-Game-Feedback-Formular von 50-Milliarden-Mall erstellt._');

  return {
    ok: true,
    categoryId: cat.id,
    githubLabel: cat.githubLabel,
    summary: cleanTitle,
    details: cleanDesc,
    issueTitle,
    issueBody: sections.join('\n'),
    meta: includeTechInfo ? techInfo : null,
  };
}

export function buildGitHubIssuePrefillUrl(payload) {
  const params = new URLSearchParams();
  params.set('title', payload.issueTitle);
  const safeBody =
    payload.issueBody.length > 3500
      ? `${payload.issueBody.slice(0, 3480)}\n…(gekürzt)`
      : payload.issueBody;
  params.set('body', safeBody);
  params.set('labels', payload.githubLabel);
  return `${GITHUB_ISSUES_NEW_URL}?${params.toString()}`;
}

export function openExternalGitHubUrl(url) {
  if (!isAllowedGitHubIssueUrl(url)) return false;
  if (typeof window !== 'undefined' && typeof window.desktopApp?.openExternal === 'function') {
    window.desktopApp.openExternal(url);
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}

// =========================================================================
// LOKALE VERWALTUNG EIGENER MELDUNGEN (2-WEGE-FEEDBACK)
// =========================================================================

function resolveStorage(explicitStorage = null) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // ignore
  }
  return null;
}

export function loadTrackedIssues(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(TRACKED_ISSUES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const out = [];
    for (const item of parsed) {
      const num = Number(item?.number);
      if (!Number.isInteger(num) || num <= 0 || num > 999_999 || seen.has(num)) continue;
      seen.add(num);
      const safeUrl = isAllowedGitHubIssueUrl(item?.issueUrl)
        ? item.issueUrl
        : `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/${num}`;
      out.push({
        number: num,
        title: String(item?.title || `Meldung #${num}`).slice(0, 140),
        category: FEEDBACK_CATEGORIES[item?.category] ? item.category : 'bug',
        issueUrl: safeUrl,
        replyToken: typeof item?.replyToken === 'string' && item.replyToken.length >= 16 ? item.replyToken : null,
        createdAt: String(item?.createdAt || ''),
        seenSupportCount: Math.max(0, Math.floor(Number(item?.seenSupportCount) || 0)),
        seenState: item?.seenState === 'closed' ? 'closed' : 'open',
      });
      if (out.length >= MAX_TRACKED_ISSUES) break;
    }
    return out;
  } catch {
    return [];
  }
}

function persistTrackedIssues(list, storage = null) {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(TRACKED_ISSUES_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_TRACKED_ISSUES)));
  } catch {
    // ignore quota errors
  }
}

export function saveTrackedIssue(
  { number, title, category = 'bug', issueUrl = '', replyToken = null },
  storage = null,
) {
  const num = Number(number);
  if (!Number.isInteger(num) || num <= 0 || num > 999_999) return loadTrackedIssues(storage);
  const existing = loadTrackedIssues(storage);
  const prev = existing.find((it) => it.number === num);
  const safeUrl = isAllowedGitHubIssueUrl(issueUrl)
    ? issueUrl
    : `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/${num}`;
  const nextEntry = {
    number: num,
    title: String(title || prev?.title || `Meldung #${num}`).slice(0, 140),
    category: FEEDBACK_CATEGORIES[category] ? category : prev?.category || 'bug',
    issueUrl: safeUrl,
    replyToken: typeof replyToken === 'string' && replyToken.length >= 16 ? replyToken : prev?.replyToken || null,
    createdAt: prev?.createdAt || new Date().toISOString(),
    seenSupportCount: prev?.seenSupportCount ?? 0,
    seenState: prev?.seenState || 'open',
  };
  const merged = [nextEntry, ...existing.filter((it) => it.number !== num)].slice(
    0,
    MAX_TRACKED_ISSUES,
  );
  persistTrackedIssues(merged, storage);
  return merged;
}

export function markTrackedIssuesSeen(remoteIssues, storage = null) {
  const tracked = loadTrackedIssues(storage);
  if (tracked.length === 0 || !Array.isArray(remoteIssues)) return tracked;
  const byNum = new Map(remoteIssues.map((it) => [Number(it?.number), it]));
  let changed = false;
  const next = tracked.map((entry) => {
    const remote = byNum.get(entry.number);
    if (!remote) return entry;
    const supportCount = Array.isArray(remote.comments)
      ? remote.comments.filter((c) => c?.role !== 'player').length
      : 0;
    const nextState = remote.state === 'closed' ? 'closed' : 'open';
    const nextTitle = remote.title ? String(remote.title).slice(0, 140) : entry.title;
    if (
      supportCount !== entry.seenSupportCount ||
      nextState !== entry.seenState ||
      nextTitle !== entry.title
    ) {
      changed = true;
      return {
        ...entry,
        title: nextTitle,
        seenSupportCount: supportCount,
        seenState: nextState,
      };
    }
    return entry;
  });
  if (changed) persistTrackedIssues(next, storage);
  return next;
}

export function countUnreadFeedbackUpdates(trackedIssues, remoteIssues) {
  if (!Array.isArray(trackedIssues) || !Array.isArray(remoteIssues)) return 0;
  const byNum = new Map(remoteIssues.map((it) => [Number(it?.number), it]));
  let unread = 0;
  for (const entry of trackedIssues) {
    const remote = byNum.get(entry.number);
    if (!remote) continue;
    const supportCount = Array.isArray(remote.comments)
      ? remote.comments.filter((c) => c?.role !== 'player').length
      : 0;
    const hasNewReply = supportCount > (entry.seenSupportCount ?? 0);
    const newlyClosed = remote.state === 'closed' && entry.seenState !== 'closed';
    if (hasNewReply || newlyClosed) unread += 1;
  }
  return unread;
}

async function postWorkerJson(endpointUrl, payload, fetchImpl = globalThis.fetch) {
  const useElectronIpc =
    fetchImpl === globalThis.fetch &&
    typeof window !== 'undefined' &&
    typeof window.desktopApp?.feedbackRequest === 'function';

  if (useElectronIpc) {
    const ipcRes = await window.desktopApp.feedbackRequest(endpointUrl, payload);
    return {
      ok: Boolean(ipcRes?.ok),
      status: ipcRes?.status ?? (ipcRes?.ok ? 200 : 500),
      data: ipcRes || {},
    };
  }

  if (typeof fetchImpl !== 'function') {
    return { ok: false, status: 0, data: { error: 'Netzwerk-Client nicht verfügbar.' } };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 10_000) : null;
  try {
    const res = await fetchImpl(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller?.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data?.ok), status: res.status, data };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

/**
 * Ruft Status & Antworten für lokal gespeicherte eigene Meldungen ab (primär über den Worker,
 * mit öffentlichem GitHub-API-Fallback wenn keine Webhook-URL konfiguriert ist).
 */
export async function fetchTrackedIssuesStatus(
  trackedIssues,
  { webhookUrl = getConfiguredWebhookUrl(), fetchImpl = globalThis.fetch } = {},
) {
  const list = Array.isArray(trackedIssues) ? trackedIssues : [];
  const numbers = list
    .map((it) => Number(it?.number))
    .filter((n) => Number.isInteger(n) && n > 0 && n <= 999_999)
    .slice(0, MAX_TRACKED_ISSUES);

  if (numbers.length === 0) {
    return { ok: true, issues: [] };
  }

  const statusUrl = buildWorkerEndpointUrl(webhookUrl, '/status');
  if (statusUrl) {
    try {
      const res = await postWorkerJson(statusUrl, { issues: numbers }, fetchImpl);
      if (!res.ok) {
        return {
          ok: false,
          issues: [],
          error: res.data?.error || `Status-Abruf fehlgeschlagen (HTTP ${res.status}).`,
        };
      }
      const safeIssues = Array.isArray(res.data?.issues)
        ? res.data.issues.map((it) => ({
            number: Number(it.number),
            title: String(it.title || ''),
            state: it.state === 'closed' ? 'closed' : 'open',
            stateReason: it.stateReason || null,
            url: isAllowedGitHubIssueUrl(it.url)
              ? it.url
              : `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/${Number(it.number)}`,
            updatedAt: String(it.updatedAt || ''),
            comments: Array.isArray(it.comments)
              ? it.comments.map((c) => ({
                  id: Number(c?.id) || 0,
                  body: String(c?.body || ''),
                  createdAt: String(c?.createdAt || ''),
                  role: c?.role === 'player' ? 'player' : 'support',
                }))
              : [],
          }))
        : [];
      return { ok: true, issues: safeIssues };
    } catch {
      return {
        ok: false,
        issues: [],
        error: 'Meldungen konnten aktuell nicht geladen werden.',
      };
    }
  }

  // Fallback ohne Worker: Öffentliche GitHub-REST-API (nur lesend, gebatcht mit Timeout)
  if (typeof fetchImpl !== 'function') {
    return { ok: false, issues: [], error: 'Netzwerk-Client nicht verfügbar.' };
  }
  const fetchWithTimeout = async (url) => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 10_000) : null;
    try {
      return await fetchImpl(url, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller?.signal,
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  };

  try {
    const loadedIssues = [];
    let upstreamErrors = 0;
    let timeoutErrors = 0;
    const batchSize = 3;

    for (let i = 0; i < numbers.length; i += batchSize) {
      const batch = numbers.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (num) => {
          try {
            const [issueRes, commentsRes] = await Promise.all([
              fetchWithTimeout(`${GITHUB_ISSUES_API_URL}/${num}`),
              fetchWithTimeout(`${GITHUB_ISSUES_API_URL}/${num}/comments?per_page=100`),
            ]);
            if (issueRes.status === 404 || issueRes.status === 410) {
              return { kind: 'missing' };
            }
            if (!issueRes.ok) {
              return { kind: 'error', isTimeout: false };
            }
            const issue = await issueRes.json().catch(() => null);
            if (!issue || issue.pull_request) return { kind: 'missing' };
            const rawComments = commentsRes.ok ? await commentsRes.json().catch(() => []) : [];
            const comments = Array.isArray(rawComments)
              ? rawComments.map((c) => {
                  const rawBody = String(c?.body || '').replace(/\r\n/g, '\n').trim();
                  const isPlayer = rawBody.startsWith(PLAYER_REPLY_PREFIX);
                  return {
                    id: Number(c?.id) || 0,
                    body: isPlayer ? rawBody.slice(PLAYER_REPLY_PREFIX.length).trim() : rawBody,
                    createdAt: String(c?.created_at || ''),
                    role: isPlayer ? 'player' : 'support',
                  };
                })
              : [];
            return {
              kind: 'ok',
              issue: {
                number: Number(issue.number) || num,
                title: String(issue.title || ''),
                state: issue.state === 'closed' ? 'closed' : 'open',
                stateReason: issue.state_reason || null,
                url: isAllowedGitHubIssueUrl(issue.html_url)
                  ? issue.html_url
                  : `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/${num}`,
                updatedAt: String(issue.updated_at || ''),
                comments,
              },
            };
          } catch (err) {
            return { kind: 'error', isTimeout: err?.name === 'AbortError' };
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
      return {
        ok: false,
        issues: [],
        error:
          timeoutErrors === upstreamErrors
            ? 'Zeitüberschreitung beim Laden der Meldungen.'
            : 'GitHub-API aktuell nicht erreichbar.',
      };
    }

    return { ok: true, issues: loadedIssues };
  } catch {
    return { ok: false, issues: [], error: 'GitHub-API aktuell nicht erreichbar.' };
  }
}

/**
 * Sendet eine Rückmeldung zu einer eigenen, per HMAC-Token verifizierten Meldung direkt aus dem Spiel.
 */
export async function replyToTrackedIssue(
  { issueNumber, replyToken, message },
  { webhookUrl = getConfiguredWebhookUrl(), fetchImpl = globalThis.fetch } = {},
) {
  const num = Number(issueNumber);
  const cleanMessage = String(message ?? '').trim();
  if (!Number.isInteger(num) || num <= 0) {
    return { ok: false, error: 'Ungültige Meldungsnummer.' };
  }
  if (!replyToken || typeof replyToken !== 'string') {
    return { ok: false, error: 'Für diese Meldung ist kein direkter Antwort-Token gespeichert.' };
  }
  if (cleanMessage.length < FEEDBACK_REPLY_MIN) {
    return {
      ok: false,
      error: `Bitte schreibe mindestens ${FEEDBACK_REPLY_MIN} Zeichen.`,
    };
  }
  if (cleanMessage.length > FEEDBACK_REPLY_MAX) {
    return {
      ok: false,
      error: `Die Antwort darf maximal ${FEEDBACK_REPLY_MAX} Zeichen lang sein.`,
    };
  }

  const replyUrl = buildWorkerEndpointUrl(webhookUrl, '/reply');
  if (!replyUrl) {
    return { ok: false, error: 'Direkte Antworten sind ohne Feedback-Dienst nicht verfügbar.' };
  }

  try {
    const res = await postWorkerJson(
      replyUrl,
      { issueNumber: num, replyToken, message: cleanMessage, website: '' },
      fetchImpl,
    );
    if (!res.ok) {
      return {
        ok: false,
        error: res.data?.error || `Antwort konnte nicht gesendet werden (HTTP ${res.status}).`,
      };
    }
    return {
      ok: true,
      comment: res.data?.comment || {
        id: Date.now(),
        body: cleanMessage,
        createdAt: new Date().toISOString(),
        role: 'player',
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err?.name === 'AbortError'
          ? 'Zeitüberschreitung beim Senden der Antwort.'
          : 'Feedback-Dienst aktuell nicht erreichbar.',
    };
  }
}

/**
 * Sendet Feedback im Hybrid-Modus:
 * - Mit konfigurierter Webhook-URL (`VITE_FEEDBACK_WEBHOOK_URL`): sicherer POST an den Cloudflare-Worker-Proxy -> erstellt direkt ein GitHub Issue & liefert `replyToken` für 2-Wege-Antworten.
 * - Ohne Webhook-URL (oder als Fallback): liefert die fertig vorausgefüllte GitHub-Issue-URL zum Öffnen im Browser.
 */
export async function submitFeedback(
  { category, title, description, includeTechInfo = true, techInfo = null },
  { webhookUrl = getConfiguredWebhookUrl(), fetchImpl = globalThis.fetch } = {},
) {
  const payload = buildFeedbackIssuePayload({
    category,
    title,
    description,
    includeTechInfo,
    techInfo,
  });
  if (!payload.ok) {
    return { ok: false, mode: 'validation', error: payload.error };
  }

  const fallbackUrl = buildGitHubIssuePrefillUrl(payload);
  const safeWebhook = sanitizeWebhookUrl(webhookUrl);

  if (!safeWebhook) {
    return {
      ok: true,
      mode: 'github_prefill',
      issueUrl: fallbackUrl,
      fallbackUrl,
      payload,
    };
  }

  const requestPayload = {
    source: '50-milliarden-mall',
    category: payload.categoryId,
    summary: payload.summary,
    details: payload.details,
    meta: payload.meta,
    website: '', // Honeypot-Feld gegen Bots
  };

  // In der Desktop-App (Electron) über sicheren Main-Process-IPC senden (kein Origin: null nötig!)
  const useElectronIpc =
    fetchImpl === globalThis.fetch &&
    typeof window !== 'undefined' &&
    typeof window.desktopApp?.submitFeedback === 'function';

  if (useElectronIpc) {
    try {
      const ipcRes = await window.desktopApp.submitFeedback(safeWebhook, requestPayload);
      if (!ipcRes?.ok) {
        return {
          ok: false,
          mode: 'webhook_error',
          error:
            ipcRes?.error ||
            'Feedback-Webhook fehlgeschlagen. Du kannst das Issue direkt auf GitHub absenden.',
          fallbackUrl,
        };
      }
      const returnedUrl = isAllowedGitHubIssueUrl(ipcRes.issueUrl) ? ipcRes.issueUrl : fallbackUrl;
      return {
        ok: true,
        mode: 'webhook',
        issueUrl: returnedUrl,
        issueNumber: Number.isFinite(Number(ipcRes.issueNumber)) ? Number(ipcRes.issueNumber) : null,
        replyToken: typeof ipcRes.replyToken === 'string' ? ipcRes.replyToken : null,
        issueTitle: payload.issueTitle,
        fallbackUrl,
      };
    } catch {
      return {
        ok: false,
        mode: 'webhook_error',
        error: 'Webhook aktuell nicht erreichbar. Du kannst das Issue direkt auf GitHub öffnen.',
        fallbackUrl,
      };
    }
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      mode: 'webhook_error',
      error: 'Netzwerk-Client nicht verfügbar.',
      fallbackUrl,
    };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 10_000) : null;

  try {
    const res = await fetchImpl(safeWebhook, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestPayload),
      signal: controller?.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        mode: 'webhook_error',
        error:
          data?.error ||
          `Webhook-Antwort fehlgeschlagen (HTTP ${res.status}). Du kannst das Issue direkt auf GitHub absenden.`,
        fallbackUrl,
      };
    }

    const returnedUrl = isAllowedGitHubIssueUrl(data.issueUrl) ? data.issueUrl : fallbackUrl;
    return {
      ok: true,
      mode: 'webhook',
      issueUrl: returnedUrl,
      issueNumber: Number.isFinite(Number(data.issueNumber)) ? Number(data.issueNumber) : null,
      replyToken: typeof data.replyToken === 'string' ? data.replyToken : null,
      issueTitle: payload.issueTitle,
      fallbackUrl,
    };
  } catch (err) {
    const isTimeout = err?.name === 'AbortError';
    return {
      ok: false,
      mode: 'webhook_error',
      error: isTimeout
        ? 'Zeitüberschreitung beim Webhook. Du kannst das Issue direkt auf GitHub öffnen.'
        : 'Webhook aktuell nicht erreichbar. Du kannst das Issue direkt auf GitHub öffnen.',
      fallbackUrl,
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
