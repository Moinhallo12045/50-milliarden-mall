import { GITHUB_REPO_NAME, GITHUB_REPO_OWNER, getAppVersion } from './feedback.js';

export const GITHUB_RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
export const GITHUB_RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
export const UPDATE_CHECK_TIMEOUT_MS = 6500;

/**
 * Parst Versionsstrings im Schema `OVERHAUL.MAJOR.MINOR.PATCH` (auch mit `v`-Präfix)
 * in ein 4-stelliges Zahlen-Tupel. Ungültige Strings liefern `null`.
 */
export function parseVersionParts(rawVersion) {
  if (typeof rawVersion !== 'string') return null;
  const cleaned = rawVersion.trim().replace(/^v/i, '').split(/[-+]/)[0];
  if (!/^\d+(?:\.\d+){1,3}$/.test(cleaned)) return null;
  const parts = cleaned.split('.').map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  while (parts.length < 4) parts.push(0);
  return parts;
}

function extractPrerelease(rawVersion) {
  if (typeof rawVersion !== 'string') return '';
  const withoutBuild = rawVersion.trim().replace(/^v/i, '').split('+')[0];
  const dashIdx = withoutBuild.indexOf('-');
  return dashIdx === -1 ? '' : withoutBuild.slice(dashIdx + 1);
}

function comparePrereleases(preA, preB) {
  if (!preA && !preB) return 0;
  if (!preA) return 1;
  if (!preB) return -1;
  const partsA = preA.split('.');
  const partsB = preB.split('.');
  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i++) {
    if (i >= partsA.length) return -1;
    if (i >= partsB.length) return 1;
    const a = partsA[i];
    const b = partsB[i];
    const aNum = /^\d+$/.test(a);
    const bNum = /^\d+$/.test(b);
    if (aNum && bNum) {
      const na = Number.parseInt(a, 10);
      const nb = Number.parseInt(b, 10);
      if (na !== nb) return na > nb ? 1 : -1;
    } else if (aNum !== bNum) {
      return aNum ? -1 : 1;
    } else if (a !== b) {
      return a > b ? 1 : -1;
    }
  }
  return 0;
}

/**
 * Vergleicht zwei Versionsstrings numerisch (`-1` wenn a < b, `0` wenn gleich, `1` wenn a > b).
 * Bei gleicher Kernversion gilt ein stabiles Release als neuer als ein Prerelease (`3.14.0 > 3.14.0-rc.1`).
 */
export function compareVersions(a, b) {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 4; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
  }
  return comparePrereleases(extractPrerelease(a), extractPrerelease(b));
}

/**
 * Formatiert eine Version kompakt ohne abschließende `.0` (mindestens `X.Y`), z. B. `v3.3.0` -> `3.3`.
 */
export function formatDisplayVersion(rawVersion) {
  const parts = parseVersionParts(rawVersion);
  if (!parts) return String(rawVersion || '').replace(/^v/i, '');
  let end = parts.length;
  while (end > 2 && parts[end - 1] === 0) {
    end -= 1;
  }
  const core = parts.slice(0, end).join('.');
  const pre = extractPrerelease(rawVersion);
  return pre ? `${core}-${pre}` : core;
}

/**
 * Strenge URL-Prüfung: erlaubt ausschließlich offizielle Release-Links dieses Repositories.
 */
export function sanitizeReleaseUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return GITHUB_RELEASES_PAGE_URL;
  try {
    const parsed = new URL(rawUrl.trim());
    const expectedPrefix = `/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases`;
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      (parsed.pathname === expectedPrefix || parsed.pathname.startsWith(`${expectedPrefix}/`))
    ) {
      return parsed.toString();
    }
  } catch {
    // Fallback unten
  }
  return GITHUB_RELEASES_PAGE_URL;
}

/**
 * Fragt asynchron das neueste veröffentlichte GitHub-Release ab und vergleicht es mit der laufenden App-Version.
 * Scheitert bei Offline-Modus oder GitHub-Rate-Limit stets still ohne das Spiel zu beeinträchtigen.
 */
export async function checkForAppUpdate({
  currentVersion = getAppVersion(),
  fetchImpl = typeof fetch === 'function' ? fetch : null,
  timeoutMs = UPDATE_CHECK_TIMEOUT_MS,
  apiUrl = GITHUB_RELEASES_API_URL,
} = {}) {
  const displayCurrent = formatDisplayVersion(currentVersion);
  if (!parseVersionParts(currentVersion)) {
    return {
      status: 'error',
      hasUpdate: false,
      currentVersion,
      displayCurrent,
      error: 'Ungültige App-Version.',
    };
  }
  if (!fetchImpl) {
    return {
      status: 'error',
      hasUpdate: false,
      currentVersion,
      displayCurrent,
      error: 'Fetch-API nicht verfügbar.',
    };
  }

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const res = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
    });

    if (!res.ok) {
      return {
        status: 'error',
        hasUpdate: false,
        currentVersion,
        displayCurrent,
        error: `HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    if (!data || typeof data !== 'object' || data.draft || data.prerelease) {
      return {
        status: 'up-to-date',
        hasUpdate: false,
        currentVersion,
        displayCurrent,
      };
    }

    const rawLatest = typeof data.tag_name === 'string' ? data.tag_name : '';
    if (!parseVersionParts(rawLatest)) {
      return {
        status: 'error',
        hasUpdate: false,
        currentVersion,
        displayCurrent,
        error: 'Ungültiger Release-Tag.',
      };
    }

    const latestVersion = rawLatest.trim().replace(/^v/i, '');
    const displayLatest = formatDisplayVersion(latestVersion);
    const hasUpdate = compareVersions(latestVersion, currentVersion) > 0;
    const releaseUrl = sanitizeReleaseUrl(data.html_url);

    return {
      status: hasUpdate ? 'update-available' : 'up-to-date',
      hasUpdate,
      currentVersion,
      latestVersion,
      displayCurrent,
      displayLatest,
      releaseName: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : `v${displayLatest}`,
      releaseUrl,
      publishedAt: typeof data.published_at === 'string' ? data.published_at : '',
    };
  } catch (err) {
    return {
      status: 'error',
      hasUpdate: false,
      currentVersion,
      displayCurrent,
      error: err?.name === 'AbortError' ? 'Timeout' : 'Netzwerkfehler',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
