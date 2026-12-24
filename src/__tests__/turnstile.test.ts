import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BOOKING_TURNSTILE_ACTION,
  CloudflareTurnstileAdapter,
} from '../infrastructure/cloudflare/turnstile';

const SITE_KEY = '0x4AAAAAAG98wA5yZs3zhDda';
const SECRET_KEY = '0x4AAAAAAG98wTEST_SECRET_VALUE';
const PROD_HOSTNAMES = 'duongvedatphat.org,www.duongvedatphat.org,duongvedatphatorg2026.quocduy240.workers.dev';

describe('CloudflareTurnstileAdapter canonical Siteverify enforcement', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends canonical application/x-www-form-urlencoded POST and accepts valid action + allowed hostname', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          action: BOOKING_TURNSTILE_ACTION,
          hostname: 'duongvedatphat.org',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const adapter = new CloudflareTurnstileAdapter(
      SECRET_KEY,
      false,
      SITE_KEY,
      PROD_HOSTNAMES,
      BOOKING_TURNSTILE_ACTION
    );

    const ok = await adapter.verifyToken('valid.turnstile.token.123456', '203.0.113.10');
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe(
      'application/x-www-form-urlencoded'
    );
    expect(init?.body?.toString()).toContain(`secret=${encodeURIComponent(SECRET_KEY)}`);
    expect(init?.body?.toString()).toContain('response=valid.turnstile.token.123456');
    expect(init?.body?.toString()).toContain('remoteip=203.0.113.10');
  });

  it('rejects mismatched action or unapproved hostname (including localhost in production)', async () => {
    const adapter = new CloudflareTurnstileAdapter(
      SECRET_KEY,
      false,
      SITE_KEY,
      PROD_HOSTNAMES,
      BOOKING_TURNSTILE_ACTION
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          action: 'wrong_action',
          hostname: 'duongvedatphat.org',
        }),
        { status: 200 }
      )
    );
    expect(await adapter.verifyToken('valid.turnstile.token.123456', '203.0.113.10')).toBe(false);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          action: BOOKING_TURNSTILE_ACTION,
          hostname: 'localhost',
        }),
        { status: 200 }
      )
    );
    expect(await adapter.verifyToken('valid.turnstile.token.123456', '203.0.113.10')).toBe(false);
  });

  it('rejects oversized tokens (> 2048 chars), empty expectedHostnames, and network failures without throwing', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('timeout'));

    const adapter = new CloudflareTurnstileAdapter(
      SECRET_KEY,
      false,
      SITE_KEY,
      PROD_HOSTNAMES,
      BOOKING_TURNSTILE_ACTION
    );

    expect(await adapter.verifyToken('a'.repeat(2049), '203.0.113.10')).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    // Fails closed on network timeout/error
    expect(await adapter.verifyToken('valid.turnstile.token.123456', '203.0.113.10')).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Fails closed when expectedHostnames is explicitly configured as empty string
    const misconfiguredHosts = new CloudflareTurnstileAdapter(
      SECRET_KEY,
      false,
      SITE_KEY,
      '',
      BOOKING_TURNSTILE_ACTION
    );
    expect(
      await misconfiguredHosts.verifyToken('valid.turnstile.token.123456', '203.0.113.10')
    ).toBe(false);
  });

  it('classifies invalid-input-secret and timeout-or-duplicate via verifyTokenDetailed', async () => {
    const adapter = new CloudflareTurnstileAdapter(
      SECRET_KEY,
      false,
      SITE_KEY,
      PROD_HOSTNAMES,
      BOOKING_TURNSTILE_ACTION
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          'error-codes': ['invalid-input-secret'],
        }),
        { status: 200 }
      )
    );
    const badSecret = await adapter.verifyTokenDetailed(
      'valid.turnstile.token.123456',
      '203.0.113.10'
    );
    expect(badSecret.ok).toBe(false);
    expect(badSecret.reason).toBe('invalid_secret');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          'error-codes': ['timeout-or-duplicate'],
        }),
        { status: 200 }
      )
    );
    const expired = await adapter.verifyTokenDetailed(
      'valid.turnstile.token.123456',
      '203.0.113.10'
    );
    expect(expired.ok).toBe(false);
    expect(expired.reason).toBe('token_expired_or_duplicate');
  });
});
