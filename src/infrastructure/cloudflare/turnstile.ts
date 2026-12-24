import type { TurnstilePort, TurnstileVerifyResult } from '../../domain/repositories';

export const BOOKING_TURNSTILE_ACTION = 'booking_register';
const MAX_TURNSTILE_TOKEN_LENGTH = 2048;
const SITEVERIFY_TIMEOUT_MS = 10_000;

export function parseAllowedHostnames(raw?: string | ReadonlyArray<string>): Set<string> {
  const items = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : [];
  return new Set(
    items
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isCleanClientIp(ip: string | null): ip is string {
  if (!ip) return false;
  const trimmed = ip.trim();
  if (!trimmed || trimmed.length > 64) return false;
  // IPv4 or IPv6 characters only
  return /^[0-9a-fA-F:.]+$/.test(trimmed);
}

interface SiteverifyResponse {
  success?: boolean;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
}

export class CloudflareTurnstileAdapter implements TurnstilePort {
  private readonly expectedHostnames: Set<string>;
  private readonly enforceHostname: boolean;

  constructor(
    private readonly secretKey: string | undefined,
    private readonly allowLocalDevBypass = false,
    private readonly siteKey?: string | undefined,
    expectedHostnames?: string | ReadonlyArray<string>,
    private readonly defaultExpectedAction?: string
  ) {
    this.enforceHostname = expectedHostnames !== undefined;
    this.expectedHostnames = parseAllowedHostnames(expectedHostnames);
  }

  isEnabled(): boolean {
    const hasSecret = Boolean(this.secretKey && this.secretKey.trim().length > 0);
    const hasSiteKey = this.siteKey === undefined || this.siteKey.trim().length > 0;
    return hasSecret && hasSiteKey;
  }

  async verifyTokenDetailed(
    token: string,
    remoteIp: string | null,
    expectedAction?: string
  ): Promise<TurnstileVerifyResult> {
    if (this.allowLocalDevBypass) {
      return { ok: true, reason: 'bypassed' };
    }
    if (!this.isEnabled() || !this.secretKey) {
      // Turnstile keys are not configured yet — fall back to KV rate limiting + honeypot protection.
      return { ok: true, reason: 'disabled' };
    }
    if (typeof token !== 'string') {
      return { ok: false, reason: 'missing_token' };
    }
    const trimmedToken = token.trim();
    if (trimmedToken.length < 10) {
      return { ok: false, reason: 'missing_token' };
    }
    if (trimmedToken.length > MAX_TURNSTILE_TOKEN_LENGTH) {
      return { ok: false, reason: 'token_too_long' };
    }
    if (this.enforceHostname && this.expectedHostnames.size === 0) {
      console.warn('[turnstile] rejected: expectedHostnames is empty');
      return { ok: false, reason: 'hostnames_not_configured' };
    }

    const body = new URLSearchParams({
      secret: this.secretKey.trim(),
      response: trimmedToken,
    });
    if (isCleanClientIp(remoteIp)) {
      body.set('remoteip', remoteIp.trim());
    }

    let result: SiteverifyResponse;
    try {
      const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
        body,
      });
      if (!response.ok) {
        console.warn('[turnstile] siteverify HTTP error', { status: response.status });
        return { ok: false, reason: 'http_error' };
      }
      result = (await response.json()) as SiteverifyResponse;
    } catch {
      console.warn('[turnstile] siteverify network/timeout error');
      return { ok: false, reason: 'network_error' };
    }

    const errorCodes = Array.isArray(result['error-codes']) ? result['error-codes'] : [];

    if (result.success !== true) {
      const reason =
        errorCodes.includes('invalid-input-secret') || errorCodes.includes('missing-input-secret')
          ? 'invalid_secret'
          : errorCodes.includes('timeout-or-duplicate')
            ? 'token_expired_or_duplicate'
            : 'siteverify_rejected';
      console.warn('[turnstile] siteverify rejected', { reason, errorCodes });
      return { ok: false, reason, errorCodes };
    }

    const requiredAction = (expectedAction ?? this.defaultExpectedAction ?? '').trim();
    if (requiredAction && result.action !== requiredAction) {
      console.warn('[turnstile] action mismatch', {
        expectedAction: requiredAction,
        receivedAction: result.action ?? '',
      });
      return { ok: false, reason: 'action_mismatch' };
    }

    if (this.expectedHostnames.size > 0) {
      const verifiedHost =
        typeof result.hostname === 'string' ? result.hostname.trim().toLowerCase() : '';
      if (!verifiedHost || !this.expectedHostnames.has(verifiedHost)) {
        console.warn('[turnstile] hostname mismatch', {
          receivedHostname: verifiedHost,
        });
        return { ok: false, reason: 'hostname_mismatch' };
      }
    }

    return { ok: true };
  }

  async verifyToken(
    token: string,
    remoteIp: string | null,
    expectedAction?: string
  ): Promise<boolean> {
    const detailed = await this.verifyTokenDetailed(token, remoteIp, expectedAction);
    return detailed.ok;
  }
}
