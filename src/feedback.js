import { CREDITS_TOKEN_STATS } from './creditsData.js';

export const GITHUB_REPO_OWNER = 'Moinhallo12045';
export const GITHUB_REPO_NAME = '50-milliarden-mall';
export const GITHUB_ISSUES_NEW_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/new`;

export const FEEDBACK_COOLDOWN_MS = 30_000;
export const FEEDBACK_TITLE_MIN = 4;
export const FEEDBACK_TITLE_MAX = 100;
export const FEEDBACK_DESC_MIN = 10;
export const FEEDBACK_DESC_MAX = 2000;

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
  return CREDITS_TOKEN_STATS.appVersion || '3.7.0';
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

export function collectAnonymousTechInfo({ theme = 'dark', highQuality = true } = {}) {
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

  return {
    appVersion: getAppVersion(),
    runtime: isElectron ? 'Desktop-App (Electron)' : 'Web-Browser',
    os: String(platform).slice(0, 48),
    viewport,
    theme: String(theme),
    graphics: highQuality ? 'Hoch' : 'Leistung',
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
  // GitHub-URL-Längenlimit sicher einhalten (~6000 Zeichen)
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

/**
 * Sendet Feedback im Hybrid-Modus:
 * - Mit konfigurierter Webhook-URL (`VITE_FEEDBACK_WEBHOOK_URL`): sicherer POST an den Cloudflare-Worker-Proxy -> erstellt direkt ein GitHub Issue.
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
