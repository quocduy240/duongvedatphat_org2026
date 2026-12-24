import type { TurnstilePort } from '../../domain/repositories';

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

  async verifyToken(
    token: string,
    remoteIp: string | null,
    expectedAction?: string
  ): Promise<boolean> {
    if (this.allowLocalDevBypass) {
      return true;
    }
    if (!this.isEnabled() || !this.secretKey) {
      // Turnstile keys are not configured yet — fall back to KV rate limiting + honeypot protection.
      return true;
    }
    if (typeof token !== 'string') {
      return false;
    }
    const trimmedToken = token.trim();
    if (trimmedToken.length < 10 || trimmedToken.length > MAX_TURNSTILE_TOKEN_LENGTH) {
      return false;
    }
    if (this.enforceHostname && this.expectedHostnames.size === 0) {
      return false;
    }

    const body = new URLSearchParams({
      secret: this.secretKey.trim(),
      response: trimmedToken,
    });
    if (remoteIp && remoteIp.trim()) {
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
      if (!response.ok) return false;
      result = (await response.json()) as SiteverifyResponse;
    } catch {
      return false;
    }

    if (result.success !== true) {
      return false;
    }

    const requiredAction = (expectedAction ?? this.defaultExpectedAction ?? '').trim();
    if (requiredAction && result.action !== requiredAction) {
      return false;
    }

    if (this.expectedHostnames.size > 0) {
      const verifiedHost = typeof result.hostname === 'string' ? result.hostname.trim().toLowerCase() : '';
      if (!verifiedHost || !this.expectedHostnames.has(verifiedHost)) {
        return false;
      }
    }

    return true;
  }
}
