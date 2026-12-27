import { describe, expect, it } from 'vitest';
import {
  GITHUB_RELEASES_PAGE_URL,
  checkForAppUpdate,
  compareVersions,
  formatDisplayVersion,
  parseVersionParts,
  sanitizeReleaseUrl,
} from '../src/updates.js';

describe('Update-Check Versionsvergleich & URL-Sicherheit', () => {
  it('parst und vergleicht 2-, 3- und 4-stellige Versionsnummern korrekt', () => {
    expect(parseVersionParts('v3.3.0')).toEqual([3, 3, 0, 0]);
    expect(parseVersionParts('3.2.1')).toEqual([3, 2, 1, 0]);
    expect(parseVersionParts('3.2.1.1')).toEqual([3, 2, 1, 1]);
    expect(parseVersionParts('ungueltig')).toBeNull();

    expect(compareVersions('3.3.0', '3.3')).toBe(0);
    expect(compareVersions('v3.3.0', '3.2.1')).toBe(1);
    expect(compareVersions('3.2.1', '3.3.0')).toBe(-1);
    expect(compareVersions('3.10.0', '3.3.0')).toBe(1);
    expect(compareVersions('3.2.1.1', '3.2.1')).toBe(1);
    expect(compareVersions('4.0', '3.9.9')).toBe(1);
  });

  it('formatiert Anzeigeversionen kompakt im Projekt-Schema ohne abschliessende .0', () => {
    expect(formatDisplayVersion('v3.3.0')).toBe('3.3');
    expect(formatDisplayVersion('3.2.1')).toBe('3.2.1');
    expect(formatDisplayVersion('3.0.0')).toBe('3.0');
    expect(formatDisplayVersion('v3.2.0.1')).toBe('3.2.0.1');
  });

  it('laesst ausschliesslich offizielle GitHub-Release-URLs dieses Repos zu', () => {
    expect(
      sanitizeReleaseUrl('https://github.com/Moinhallo12045/50-milliarden-mall/releases/tag/v3.4.0'),
    ).toBe('https://github.com/Moinhallo12045/50-milliarden-mall/releases/tag/v3.4.0');

    expect(sanitizeReleaseUrl('https://evil.example/releases/tag/v9.9.9')).toBe(
      GITHUB_RELEASES_PAGE_URL,
    );
    expect(sanitizeReleaseUrl('javascript:alert(1)')).toBe(GITHUB_RELEASES_PAGE_URL);
    expect(
      sanitizeReleaseUrl('http://github.com/Moinhallo12045/50-milliarden-mall/releases/latest'),
    ).toBe(GITHUB_RELEASES_PAGE_URL);
  });

  it('erkennt ein neueres GitHub-Release und liefert eine bereinigte Download-URL', async () => {
    const mockFetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v3.4.0',
        name: '50-Milliarden-Mall v3.4.0',
        html_url: 'https://github.com/Moinhallo12045/50-milliarden-mall/releases/tag/v3.4.0',
        draft: false,
        prerelease: false,
        published_at: '2026-12-17T12:00:00Z',
      }),
    });

    const result = await checkForAppUpdate({
      currentVersion: '3.3.0',
      fetchImpl: mockFetch,
    });

    expect(result.status).toBe('update-available');
    expect(result.hasUpdate).toBe(true);
    expect(result.displayCurrent).toBe('3.3');
    expect(result.displayLatest).toBe('3.4');
    expect(result.releaseUrl).toBe(
      'https://github.com/Moinhallo12045/50-milliarden-mall/releases/tag/v3.4.0',
    );
  });

  it('meldet up-to-date bei gleicher oder aelterer GitHub-Version und ignoriert Prereleases', async () => {
    const sameFetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v3.3.0',
        html_url: 'https://github.com/Moinhallo12045/50-milliarden-mall/releases/tag/v3.3.0',
        draft: false,
        prerelease: false,
      }),
    });

    const sameRes = await checkForAppUpdate({ currentVersion: '3.3.0', fetchImpl: sameFetch });
    expect(sameRes.status).toBe('up-to-date');
    expect(sameRes.hasUpdate).toBe(false);

    const preFetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v4.0.0-beta.1',
        draft: false,
        prerelease: true,
      }),
    });

    const preRes = await checkForAppUpdate({ currentVersion: '3.3.0', fetchImpl: preFetch });
    expect(preRes.status).toBe('up-to-date');
    expect(preRes.hasUpdate).toBe(false);
  });

  it('scheitert bei Offline-Modus oder HTTP-Fehler still ohne Ausnahme', async () => {
    const errFetch = async () => {
      throw new Error('offline');
    };
    const res1 = await checkForAppUpdate({ currentVersion: '3.3.0', fetchImpl: errFetch });
    expect(res1.status).toBe('error');
    expect(res1.hasUpdate).toBe(false);

    const rateLimitedFetch = async () => ({ ok: false, status: 403 });
    const res2 = await checkForAppUpdate({ currentVersion: '3.3.0', fetchImpl: rateLimitedFetch });
    expect(res2.status).toBe('error');
    expect(res2.hasUpdate).toBe(false);
  });

  it('wertet stabile Releases höher als gleichnummerige Prereleases, prüft currentVersion & blockt Pfad-Präfix-Kollisionen', async () => {
    expect(compareVersions('3.14.0', '3.14.0-rc.1')).toBe(1);
    expect(compareVersions('3.14.0-rc.1', '3.14.0')).toBe(-1);
    expect(compareVersions('3.14.0-rc.2', '3.14.0-rc.1')).toBe(1);
    expect(compareVersions('3.14.0-rc.10', '3.14.0-rc.2')).toBe(1);
    expect(formatDisplayVersion('v3.14.0-rc.1')).toBe('3.14-rc.1');

    expect(
      sanitizeReleaseUrl('https://github.com/Moinhallo12045/50-milliarden-mall/releases-fake/v9.9.9'),
    ).toBe(GITHUB_RELEASES_PAGE_URL);
    expect(
      sanitizeReleaseUrl('https://github.com/Moinhallo12045/50-milliarden-mall/releases'),
    ).toBe('https://github.com/Moinhallo12045/50-milliarden-mall/releases');

    const invalidCurrent = await checkForAppUpdate({
      currentVersion: 'invalid-version',
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ tag_name: 'v3.14.0' }) }),
    });
    expect(invalidCurrent.status).toBe('error');
    expect(invalidCurrent.hasUpdate).toBe(false);
  });
});
