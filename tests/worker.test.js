import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, {
  PLAYER_REPLY_PREFIX,
  buildServerIssuePayload,
  createReplyToken,
  isAllowedOrigin,
  sanitizeMarkdownText,
  verifyReplyToken,
  verifyReplyTokenForEnv,
} from '../worker/feedback-worker.js';

describe('Cloudflare feedback-worker security & sanitization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects Origin: null and unknown origins, and restricts localhost to dev flag', () => {
    expect(isAllowedOrigin('https://moinhallo12045.github.io')).toBe(true);
    expect(isAllowedOrigin('')).toBe(true); // Electron Main-Process IPC (ohne Origin)
    expect(isAllowedOrigin('null')).toBe(false); // sandboxed iframe blockieren!
    expect(isAllowedOrigin('https://evil.example')).toBe(false);
    expect(isAllowedOrigin('http://localhost:5173', {})).toBe(false);
    expect(isAllowedOrigin('http://localhost:5173', { ALLOW_LOCALHOST_ORIGIN: 'true' })).toBe(true);
  });

  it('sanitizes @mentions, issue auto-close refs, external markdown images & raw HTML server-side', () => {
    const clean = sanitizeMarkdownText(
      'Hey @admin schau ![track](https://evil.tld/p.png) <script>x</script> Fixes #42 und GH-7!',
    );
    expect(clean).toContain('`@admin`');
    expect(clean).not.toContain('https://evil.tld');
    expect(clean).toContain('[Bild entfernt]');
    expect(clean).toContain('&lt;script&gt;');
    expect(clean).toContain('#\u200B42');
    expect(clean).toContain('GH-\u200B7');

    // Label wird strikt serverseitig aus `category` abgeleitet (Client-Spoofing unmöglich)
    const built = buildServerIssuePayload({
      category: 'bug',
      label: 'wontfix',
      summary: 'Absturz\nmit Umbruch',
      details: 'Reproduzierbarer Fehler mit @everyone und #1.',
    });
    expect(built.ok).toBe(true);
    expect(built.label).toBe('bug');
    expect(built.title).toBe('[Bug] Absturz mit Umbruch');
    expect(built.title).not.toContain('\n');
    expect(built.body).toContain('`@everyone`');
    expect(built.body).toContain('#\u200B1');
  });

  it('keeps /health minimal and rejects Origin: null on OPTIONS & POST without CORS reflection', async () => {
    const healthRes = await worker.fetch(new Request('https://worker.example/health'));
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson).toEqual({ ok: true, service: 'mall50b-feedback-webhook' });
    expect(healthJson.tokenConfigured).toBeUndefined();
    expect(healthJson.repo).toBeUndefined();

    const optNull = await worker.fetch(
      new Request('https://worker.example/', { method: 'OPTIONS', headers: { Origin: 'null' } }),
    );
    expect(optNull.status).toBe(403);
    expect(optNull.headers.get('Access-Control-Allow-Origin')).toBeNull();

    const postNull = await worker.fetch(
      new Request('https://worker.example/', {
        method: 'POST',
        headers: { Origin: 'null', 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: 'bug', summary: 'Testtitel', details: 'Ausführliche Beschreibung' }),
      }),
    );
    expect(postNull.status).toBe(403);
    expect(postNull.headers.get('Access-Control-Allow-Origin')).not.toBe('null');
  });

  it('enforces streaming 16KB body limit, native ratelimiter binding & validation before rate limit', async () => {
    const limitSpy = vi.fn().mockResolvedValue({ success: true });
    const env = {
      GITHUB_TOKEN: 'ghp_test_token',
      FEEDBACK_RATE_LIMITER: { limit: limitSpy },
    };

    // 1. Streaming-Body > 16 KB ohne Content-Length -> 413
    const hugeChunk = new TextEncoder().encode('a'.repeat(20_000));
    const hugeStream = new ReadableStream({
      start(controller) {
        controller.enqueue(hugeChunk);
        controller.close();
      },
    });
    const res413 = await worker.fetch(
      new Request('https://worker.example/', {
        method: 'POST',
        headers: { Origin: 'https://moinhallo12045.github.io', 'Content-Type': 'application/json' },
        body: hugeStream,
        duplex: 'half',
      }),
      env,
    );
    expect(res413.status).toBe(413);
    expect(limitSpy).not.toHaveBeenCalled();

    // 2. Ungültige Eingabe (400) verbraucht das Rate-Limit NICHT
    const res400 = await worker.fetch(
      new Request('https://worker.example/', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.1',
        },
        body: JSON.stringify({ category: 'bug', summary: 'ab', details: 'kurz' }),
      }),
      env,
    );
    expect(res400.status).toBe(400);
    expect(limitSpy).not.toHaveBeenCalled();

    // 3. Rate-Limiter lehnt ab -> 429
    const blockedEnv = {
      GITHUB_TOKEN: 'ghp_test_token',
      FEEDBACK_RATE_LIMITER: { limit: vi.fn().mockResolvedValue({ success: false }) },
    };
    const res429 = await worker.fetch(
      new Request('https://worker.example/', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.2',
        },
        body: JSON.stringify({
          category: 'idea',
          summary: 'Mehr Sounds im Atrium',
          details: 'Ein paar dezente Kaufhaus-Effekte wären richtig gut.',
        }),
      }),
      blockedEnv,
    );
    expect(res429.status).toBe(429);

    // 4. Erfolgreicher Issue-POST über gemockte GitHub-API + 504 bei Netzwerkfehler
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            number: 77,
            html_url: 'https://github.com/Moinhallo12045/50-milliarden-mall/issues/77',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockRejectedValueOnce(new Error('network timeout'));

    const res201 = await worker.fetch(
      new Request('https://worker.example/', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.3',
        },
        body: JSON.stringify({
          category: 'idea',
          summary: 'Neue Deko',
          details: 'Mehr Pflanzen neben dem Geld-Aufzug wären schön.',
        }),
      }),
      env,
    );
    expect(res201.status).toBe(201);
    const data201 = await res201.json();
    expect(data201.ok).toBe(true);
    expect(data201.issueNumber).toBe(77);
    expect(limitSpy).toHaveBeenCalledTimes(1);

    const res504 = await worker.fetch(
      new Request('https://worker.example/', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.4',
        },
        body: JSON.stringify({
          category: 'bug',
          summary: 'Netzwerktest',
          details: 'Simulierter Timeout gegen die GitHub-API.',
        }),
      }),
      env,
    );
    expect(res504.status).toBe(504);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('supports stateless HMAC replyToken creation/verification, /status & /reply endpoints', async () => {
    const env = {
      GITHUB_TOKEN: 'ghp_test_secret_token_xyz',
      FEEDBACK_RATE_LIMITER: { limit: vi.fn().mockResolvedValue({ success: true }) },
    };

    const tok = await createReplyToken(42, env.GITHUB_TOKEN);
    expect(typeof tok).toBe('string');
    expect(await verifyReplyToken(42, tok, env.GITHUB_TOKEN)).toBe(true);
    expect(await verifyReplyToken(43, tok, env.GITHUB_TOKEN)).toBe(false);
    expect(await verifyReplyToken(42, 'tampered_token_1234567890123456', env.GITHUB_TOKEN)).toBe(false);

    // 1. /status liefert Support- vs. Spieler-Rolle sauber getrennt
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            number: 42,
            title: '[Bug] Test-Issue',
            state: 'closed',
            state_reason: 'completed',
            html_url: 'https://github.com/Moinhallo12045/50-milliarden-mall/issues/42',
            updated_at: '2026-12-17T19:00:00Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 101,
              body: 'Ist registriert – wir schauen uns das an!',
              created_at: '2026-12-17T19:05:00Z',
            },
            {
              id: 102,
              body: `${PLAYER_REPLY_PREFIX}\n\nDanke, passiert nach Run 3!`,
              created_at: '2026-12-17T19:10:00Z',
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 103,
            body: `${PLAYER_REPLY_PREFIX}\n\nAlles klar, klappt jetzt!`,
            created_at: '2026-12-17T19:15:00Z',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const statusRes = await worker.fetch(
      new Request('https://worker.example/status', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.10',
        },
        body: JSON.stringify({ issues: [42, -5, 'abc'] }),
      }),
      env,
    );
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson.ok).toBe(true);
    expect(statusJson.issues).toHaveLength(1);
    expect(statusJson.issues[0].comments[0].role).toBe('support');
    expect(statusJson.issues[0].comments[1].role).toBe('player');
    expect(statusJson.issues[0].comments[1].body).toBe('Danke, passiert nach Run 3!');

    // 2. Gefälschter replyToken -> 403
    const badReply = await worker.fetch(
      new Request('https://worker.example/reply', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.11',
        },
        body: JSON.stringify({
          issueNumber: 42,
          replyToken: 'forged_token_12345678901234567890',
          message: 'Unbefugter Kommentar',
        }),
      }),
      env,
    );
    expect(badReply.status).toBe(403);

    // 3. Gültiger replyToken -> 201 + sanitizing
    const okReply = await worker.fetch(
      new Request('https://worker.example/reply', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.12',
        },
        body: JSON.stringify({
          issueNumber: 42,
          replyToken: tok,
          message: 'Alles klar @admin, klappt jetzt!',
        }),
      }),
      env,
    );
    expect(okReply.status).toBe(201);
    const okReplyJson = await okReply.json();
    expect(okReplyJson.ok).toBe(true);
    expect(okReplyJson.comment.role).toBe('player');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('hardens markdown sanitization, rejects unknown POST routes, rate-limits /status, propagates upstream failures & supports dual-secret rotation', async () => {
    // 1. Erweiterte Markdown-Sanitizing-Checks (Reference-Bilder, Link-Defs, mixed-case Gh-, Repo-URLs, unbalancierte Backtick-Mentions)
    const clean = sanitizeMarkdownText(
      [
        'Schau ![px][1] und ![short]',
        '[1]: https://evil.tld/pixel.png',
        'Fixes Gh-123 und https://github.com/Moinhallo12045/50-milliarden-mall/issues/88',
        'Bypass `@victim und normal @admin sowie test@example.com',
      ].join('\n'),
    );
    expect(clean).not.toContain('https://evil.tld');
    expect(clean).toContain('[Bild entfernt]');
    expect(clean).toContain('[Referenz entfernt]');
    expect(clean).toContain('Gh-\u200B123');
    expect(clean).toContain('/issues/\u200B88');
    expect(clean).toContain('`@\u200Bvictim');
    expect(clean).toContain('`@admin`');
    expect(clean).toContain('test@example.com');

    // 2. Unbekannte POST-Route -> 404
    const notFoundRes = await worker.fetch(
      new Request('https://worker.example/unknown', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      }),
      { GITHUB_TOKEN: 'ghp_test' },
    );
    expect(notFoundRes.status).toBe(404);

    // 3. STATUS_RATE_LIMITER blockiert /status mit 429
    const statusBlocked = await worker.fetch(
      new Request('https://worker.example/status', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.55',
        },
        body: JSON.stringify({ issues: [1, 2] }),
      }),
      {
        GITHUB_TOKEN: 'ghp_test',
        STATUS_RATE_LIMITER: { limit: vi.fn().mockResolvedValue({ success: false }) },
      },
    );
    expect(statusBlocked.status).toBe(429);

    // 4. Upstream-Fehler in /status liefern 502 statt stilles 200 { ok: true, issues: [] }
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('rate limited', { status: 403 }));
    const upstreamFail = await worker.fetch(
      new Request('https://worker.example/status', {
        method: 'POST',
        headers: {
          Origin: 'https://moinhallo12045.github.io',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.56',
        },
        body: JSON.stringify({ issues: [42] }),
      }),
      {
        GITHUB_TOKEN: 'ghp_test',
        STATUS_RATE_LIMITER: { limit: vi.fn().mockResolvedValue({ success: true }) },
      },
    );
    expect(upstreamFail.status).toBe(502);
    expect((await upstreamFail.json()).ok).toBe(false);

    // 5. Dual-Verify: Neue Tokens mit REPLY_TOKEN_SECRET UND Alt-Tokens mit GITHUB_TOKEN bleiben gültig
    const dualEnv = {
      GITHUB_TOKEN: 'ghp_legacy_secret_000',
      REPLY_TOKEN_SECRET: 'dedicated_hmac_secret_999',
    };
    const newTok = await createReplyToken(99, dualEnv.REPLY_TOKEN_SECRET);
    const legacyTok = await createReplyToken(99, dualEnv.GITHUB_TOKEN);
    expect(await verifyReplyTokenForEnv(99, newTok, dualEnv)).toBe(true);
    expect(await verifyReplyTokenForEnv(99, legacyTok, dualEnv)).toBe(true);
    expect(await verifyReplyTokenForEnv(99, 'forged_token_12345678901234567890', dualEnv)).toBe(false);
  });
});
