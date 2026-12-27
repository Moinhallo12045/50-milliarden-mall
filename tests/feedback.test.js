import { describe, expect, it, vi } from 'vitest';
import {
  buildFeedbackIssuePayload,
  buildGitHubIssuePrefillUrl,
  collectAnonymousTechInfo,
  countUnreadFeedbackUpdates,
  fetchTrackedIssuesStatus,
  isAllowedGitHubIssueUrl,
  loadTrackedIssues,
  markTrackedIssuesSeen,
  replyToTrackedIssue,
  sanitizeWebhookUrl,
  saveTrackedIssue,
  submitFeedback,
  validateFeedbackInput,
} from '../src/feedback.js';

describe('feedback & issue webhook module', () => {
  it('validates category, title and description boundaries strictly', () => {
    expect(validateFeedbackInput({ category: 'invalid', title: 'Test', description: '1234567890' }).ok).toBe(
      false,
    );
    expect(validateFeedbackInput({ category: 'bug', title: 'Abc', description: '1234567890' }).ok).toBe(false);
    expect(validateFeedbackInput({ category: 'bug', title: 'Gültiger Titel', description: 'Zu kurz' }).ok).toBe(
      false,
    );

    const valid = validateFeedbackInput({
      category: 'idea',
      title: '  Neue Deko   im Atrium  ',
      description: 'Mehr Pflanzen und Bänke im Obergeschoss wären cool.',
    });
    expect(valid.ok).toBe(true);
    expect(valid.title).toBe('Neue Deko im Atrium');
    expect(valid.category.githubLabel).toBe('enhancement');
  });

  it('enforces strict HTTPS webhook sanitization and GitHub repository URL allowlist', () => {
    expect(sanitizeWebhookUrl('https://mall50b-feedback.example.workers.dev/')).toBe(
      'https://mall50b-feedback.example.workers.dev/',
    );
    expect(sanitizeWebhookUrl('http://127.0.0.1:8787')).toBe('http://127.0.0.1:8787/');
    expect(sanitizeWebhookUrl('http://evil.example.com/hook')).toBe('');
    expect(sanitizeWebhookUrl('javascript:alert(1)')).toBe('');

    expect(
      isAllowedGitHubIssueUrl('https://github.com/Moinhallo12045/50-milliarden-mall/issues/new?title=Test'),
    ).toBe(true);
    expect(isAllowedGitHubIssueUrl('https://github.com/other/repo/issues/new')).toBe(false);
    expect(isAllowedGitHubIssueUrl('https://evil.com/Moinhallo12045/50-milliarden-mall/issues')).toBe(false);
  });

  it('builds formatted Markdown issue payload with optional anonymous tech info', () => {
    const withTech = buildFeedbackIssuePayload({
      category: 'bug',
      title: 'Aufzug hängt',
      description: 'Auf Stufe 2 bewegt sich die Plattform manchmal erst spät.',
      includeTechInfo: true,
      techInfo: {
        appVersion: '3.2.1',
        runtime: 'Web-Browser',
        os: 'macOS',
        viewport: '1280×800',
        theme: 'dark',
        graphics: 'Hoch',
      },
    });
    expect(withTech.ok).toBe(true);
    expect(withTech.issueTitle).toBe('[Bug] Aufzug hängt');
    expect(withTech.issueBody).toContain('Anonyme Technik-Infos');
    expect(withTech.issueBody).toContain('3.2.1');

    const withoutTech = buildFeedbackIssuePayload({
      category: 'balancing',
      title: 'Raumfahrt-Kiosk Preis',
      description: 'Der Sprung von Tier 6 auf Tier 7 fühlt sich sehr knackig an.',
      includeTechInfo: false,
      techInfo: { appVersion: '3.2.1' },
    });
    expect(withoutTech.ok).toBe(true);
    expect(withoutTech.issueBody).not.toContain('Anonyme Technik-Infos');

    const url = buildGitHubIssuePrefillUrl(withTech);
    expect(isAllowedGitHubIssueUrl(url)).toBe(true);
    expect(url).toContain('labels=bug');
  });

  it('supports hybrid submission: GitHub prefill without webhook, direct webhook POST, and graceful fallback', async () => {
    const baseInput = {
      category: 'idea',
      title: 'Mehr Musik-Effekte',
      description: 'Ein leiser Fahrstuhl-Sound im 1. Stock wäre richtig witzig.',
      includeTechInfo: false,
    };

    // 1. Ohne Webhook-URL -> sofort gültige GitHub-Prefill-URL
    const prefillRes = await submitFeedback(baseInput, { webhookUrl: '' });
    expect(prefillRes.ok).toBe(true);
    expect(prefillRes.mode).toBe('github_prefill');
    expect(isAllowedGitHubIssueUrl(prefillRes.issueUrl)).toBe(true);

    // 2. Mit Webhook-URL (201 Created) -> direktes GitHub Issue
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        ok: true,
        issueNumber: 42,
        issueUrl: 'https://github.com/Moinhallo12045/50-milliarden-mall/issues/42',
      }),
    });
    const webhookRes = await submitFeedback(baseInput, {
      webhookUrl: 'https://mall50b.example.workers.dev',
      fetchImpl: okFetch,
    });
    expect(okFetch).toHaveBeenCalledTimes(1);
    expect(webhookRes.ok).toBe(true);
    expect(webhookRes.mode).toBe('webhook');
    expect(webhookRes.issueNumber).toBe(42);
    expect(webhookRes.issueUrl).toBe('https://github.com/Moinhallo12045/50-milliarden-mall/issues/42');

    // 3. Webhook-Fehler -> sauberer Fehler + vorausgefüllte GitHub-Fallback-URL
    const failFetch = vi.fn().mockRejectedValue(new Error('network down'));
    const failRes = await submitFeedback(baseInput, {
      webhookUrl: 'https://mall50b.example.workers.dev',
      fetchImpl: failFetch,
    });
    expect(failRes.ok).toBe(false);
    expect(failRes.mode).toBe('webhook_error');
    expect(isAllowedGitHubIssueUrl(failRes.fallbackUrl)).toBe(true);

    // 4. Timeout (AbortError) & bösartige Server-issueUrl werden sicher abgefangen
    const abortErr = new Error('aborted');
    abortErr.name = 'AbortError';
    const timeoutRes = await submitFeedback(baseInput, {
      webhookUrl: 'https://mall50b.example.workers.dev',
      fetchImpl: vi.fn().mockRejectedValue(abortErr),
    });
    expect(timeoutRes.ok).toBe(false);
    expect(timeoutRes.error).toContain('Zeitüberschreitung');

    const maliciousUrlFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        ok: true,
        issueNumber: 99,
        issueUrl: 'https://evil.example/phish',
      }),
    });
    const safeUrlRes = await submitFeedback(baseInput, {
      webhookUrl: 'https://mall50b.example.workers.dev',
      fetchImpl: maliciousUrlFetch,
    });
    expect(safeUrlRes.ok).toBe(true);
    expect(isAllowedGitHubIssueUrl(safeUrlRes.issueUrl)).toBe(true);
    expect(safeUrlRes.issueUrl).not.toContain('evil.example');

    // 5. Strukturierte Rohfelder im POST & konsistente Grafik-Bezeichnung („Leistung“)
    const sentBody = JSON.parse(okFetch.mock.calls[0][1].body);
    expect(sentBody.summary).toBe('Mehr Musik-Effekte');
    expect(sentBody.details).toContain('Fahrstuhl-Sound');
    expect(sentBody.body).toBeUndefined();
    expect(collectAnonymousTechInfo({ highQuality: false }).graphics).toBe('Leistung');
    expect(collectAnonymousTechInfo({ graphicsQuality: 'ultra' }).graphics).toBe('Ultra');
    expect(collectAnonymousTechInfo({ graphicsQuality: 'high' }).graphics).toBe('Hoch');
  });

  it('tracks own submitted issues, counts unread updates & sends 2-way replies', async () => {
    const map = new Map();
    const memStorage = {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
    };

    saveTrackedIssue(
      {
        number: 12,
        title: '[Bug] Rolltreppe quietscht',
        category: 'bug',
        issueUrl: 'https://github.com/Moinhallo12045/50-milliarden-mall/issues/12',
        replyToken: 'valid_hmac_token_1234567890',
      },
      memStorage,
    );
    const loaded = loadTrackedIssues(memStorage);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].replyToken).toBe('valid_hmac_token_1234567890');

    const remoteIssues = [
      {
        number: 12,
        title: '[Bug] Rolltreppe quietscht',
        state: 'open',
        url: 'https://github.com/Moinhallo12045/50-milliarden-mall/issues/12',
        comments: [{ id: 1, body: 'Ist registriert!', createdAt: '2026-12-17T20:00:00Z', role: 'support' }],
      },
    ];
    expect(countUnreadFeedbackUpdates(loaded, remoteIssues)).toBe(1);
    const afterSeen = markTrackedIssuesSeen(remoteIssues, memStorage);
    expect(countUnreadFeedbackUpdates(afterSeen, remoteIssues)).toBe(0);

    const statusFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, issues: remoteIssues }),
    });
    const statusRes = await fetchTrackedIssuesStatus(loaded, {
      webhookUrl: 'https://mall50b.example.workers.dev/',
      fetchImpl: statusFetch,
    });
    expect(statusRes.ok).toBe(true);
    expect(statusRes.issues[0].comments[0].body).toBe('Ist registriert!');

    const replyFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        ok: true,
        comment: { id: 2, body: 'Danke für die schnelle Rückmeldung!', createdAt: '2026-12-17T20:05:00Z', role: 'player' },
      }),
    });
    const replyRes = await replyToTrackedIssue(
      {
        issueNumber: 12,
        replyToken: 'valid_hmac_token_1234567890',
        message: 'Danke für die schnelle Rückmeldung!',
      },
      { webhookUrl: 'https://mall50b.example.workers.dev/', fetchImpl: replyFetch },
    );
    expect(replyRes.ok).toBe(true);
    expect(replyRes.comment.role).toBe('player');

    // Öffentlicher GitHub-Fallback (ohne Worker) propagiert Upstream-Fehler statt leerer 200-Liste & nutzt per_page=100
    const errFallbackFetch = vi.fn().mockResolvedValue({ ok: false, status: 403 });
    const errFallbackRes = await fetchTrackedIssuesStatus(loaded, {
      webhookUrl: '',
      fetchImpl: errFallbackFetch,
    });
    expect(errFallbackRes.ok).toBe(false);
    expect(errFallbackFetch.mock.calls.some(([url]) => String(url).includes('per_page=100'))).toBe(true);
  });
});
