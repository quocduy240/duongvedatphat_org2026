import type { TurnstilePort } from '../../domain/repositories';

export class CloudflareTurnstileAdapter implements TurnstilePort {
  constructor(
    private readonly secretKey: string | undefined,
    private readonly allowLocalDevBypass = false
  ) {}

  async verifyToken(token: string, remoteIp: string | null): Promise<boolean> {
    if (!this.secretKey) {
      return this.allowLocalDevBypass;
    }
    if (!token || token.trim().length < 10) {
      return false;
    }

    const formData = new FormData();
    formData.append('secret', this.secretKey);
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
