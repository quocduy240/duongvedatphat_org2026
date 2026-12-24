import { describe, expect, it } from 'vitest';
import { AdminUseCases } from '../application/adminUseCases';
import type { AdminUserEntity } from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  ContentRepository,
  EmailPort,
  StoragePort,
  TourRepository,
} from '../domain/repositories';

const SECRET = 'test-jwt-secret-key-at-least-32-chars-long';
const INITIAL = 'KhoiTao@2026';

function build(opts: { emailConfigured: boolean; allow: boolean }) {
  const admin: AdminUserEntity = {
    id: 'a1',
    email: 'a@example.com',
    full_name: 'A',
    password_hash: '',
    role: 'super_admin',
    must_change_password: true,
    email_verified: false,
    is_active: true,
    created_at: '',
    updated_at: '',
  };
  const repo = {
    findAdminByEmail: async (e: string) => (e === admin.email ? admin : null),
    findAdminById: async (id: string) => (id === admin.id ? admin : null),
    createAdminOtp: async () => ({}),
    findLatestActiveOtp: async () => null,
    completeFirstLoginCredentials: async ({ password_hash }: { password_hash: string }) => {
      admin.password_hash = password_hash;
      admin.must_change_password = false;
    },
    appendAuditLog: async () => {},
  } as unknown as AdminRepository;
  const cache: CachePort = {
    getJson: async () => null,
    putJson: async () => {},
    delete: async () => {},
    checkRateLimit: async () => ({ allowed: true, remaining: 9 }),
  };
  const email: EmailPort = {
    isConfigured: () => opts.emailConfigured,
    sendBookingNotification: async () => ({ sent: false, provider: 'none' }),
    sendAdminLoginOtp: async () => ({ sent: opts.emailConfigured, provider: 'none' }),
  };
  return new AdminUseCases(
    repo,
    {} as TourRepository,
    {} as BookingRepository,
    {} as ContentRepository,
    cache,
    {} as StoragePort,
    SECRET,
    email,
    INITIAL,
    undefined,
    opts.allow
  );
}

describe('first login without email provider', () => {
  it('fails with 503 by default when no email provider is configured', async () => {
    const uc = build({ emailConfigured: false, allow: false });
    await expect(uc.loginAdmin({ email: 'a@example.com', password: INITIAL }, null)).rejects.toThrow(
      /RESEND_API_KEY/
    );
  });

  it('skips OTP and still forces a new password when the opt-in flag is on', async () => {
    const uc = build({ emailConfigured: false, allow: true });
    const r = await uc.loginAdmin({ email: 'a@example.com', password: INITIAL }, null);
    if (!r.requires_first_login_verification) throw new Error('expected challenge');
    expect(r.otp_skipped).toBe(true);
    await expect(
      uc.completeFirstLogin(
        { challenge_token: r.challenge_token, otp_code: '', new_password: INITIAL },
        null
      )
    ).rejects.toThrow();
    const done = await uc.completeFirstLogin(
      { challenge_token: r.challenge_token, otp_code: '', new_password: 'MatKhauMoi2026Strong' },
      null
    );
    expect(done.admin.email).toBe('a@example.com');
  });

  it('never skips OTP once an email provider is configured, even with the flag on', async () => {
    const uc = build({ emailConfigured: true, allow: true });
    const r = await uc.loginAdmin({ email: 'a@example.com', password: INITIAL }, null);
    if (!r.requires_first_login_verification) throw new Error('expected challenge');
    expect(r.otp_skipped).toBeUndefined();
    await expect(
      uc.completeFirstLogin(
        { challenge_token: r.challenge_token, otp_code: '', new_password: 'MatKhauMoi2026Strong' },
        null
      )
    ).rejects.toThrow();
  });
});
