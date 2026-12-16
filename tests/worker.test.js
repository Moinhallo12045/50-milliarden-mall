import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, {
  buildServerIssuePayload,
  isAllowedOrigin,
  sanitizeMarkdownText,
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
});
