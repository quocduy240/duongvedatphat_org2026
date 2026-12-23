import type { TurnstilePort } from '../../domain/repositories';

export class CloudflareTurnstileAdapter implements TurnstilePort {
  constructor(
    private readonly secretKey: string | undefined,
    private readonly allowLocalDevBypass = false,
    private readonly siteKey?: string | undefined
  ) {}

  isEnabled(): boolean {
    const hasSecret = Boolean(this.secretKey && this.secretKey.trim().length > 0);
    const hasSiteKey = this.siteKey === undefined || this.siteKey.trim().length > 0;
    return hasSecret && hasSiteKey;
  }

  async verifyToken(token: string, remoteIp: string | null): Promise<boolean> {
    if (this.allowLocalDevBypass) {
      return true;
    }
    if (!this.isEnabled() || !this.secretKey) {
      // Turnstile keys are not configured yet — fall back to KV rate limiting + honeypot protection.
      return true;
    }
    if (!token || token.trim().length < 10) {
      return false;
    }

    const formData = new FormData();
    formData.append('secret', this.secretKey.trim());
    formData.append('response', token.trim());
    if (remoteIp) {
      formData.append('remoteip', remoteIp);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) return false;

    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  }
}
