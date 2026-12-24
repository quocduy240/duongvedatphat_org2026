import { describe, expect, it } from 'vitest';
import { AdminUseCases } from '../application/adminUseCases';
import { PublicUseCases } from '../application/publicUseCases';
import type {
  AdminUserEntity,
  AuditLogEntity,
  BookingEntity,
  TourEntity,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingNotificationEmailPayload,
  BookingRepository,
  CachePort,
  ContentRepository,
  EmailPort,
  GoogleOAuthPort,
  StoragePort,
  TourRepository,
  TurnstilePort,
} from '../domain/repositories';
import { CloudflareTurnstileAdapter } from '../infrastructure/cloudflare/turnstile';
import { buildAdminSessionCookie, verifyAdminJwt } from '../infrastructure/crypto/jwt';
import { parseEmailRecipients } from '../infrastructure/email/emailService';
import {
  buildOAuthStateCookie,
  renderOAuthCallbackHtml,
} from '../infrastructure/oauth/googleOAuth';

const TEST_JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars-long';

function makeSeededAdmins(): AdminUserEntity[] {
  const now = '2026-09-01T00:00:00.000Z';
  return [
    {
      id: 'adm_super_1',
      email: 'quocduy240@gmail.com',
      full_name: 'Quốc Duy (SuperAdmin)',
      password_hash: '',
      role: 'super_admin',
      must_change_password: true,
      email_verified: false,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'adm_super_2',
      email: 'thanhthatthanhphat@gmail.com',
      full_name: 'Thành Thật Thành Phật (SuperAdmin)',
      password_hash: '',
      role: 'super_admin',
      must_change_password: true,
      email_verified: false,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'adm_thanh',
      email: 'nguyenthanh770353@gmail.com',
      full_name: 'Thanh Cư Sĩ (Tịnh Thanh)',
      password_hash: '',
      role: 'admin',
      must_change_password: true,
      email_verified: false,
      is_active: true,
      created_at: now,
      updated_at: now,
    },
  ];
}

describe('Multi-Recipient Booking Notification Emails (BTC)', () => {
  it('parses and deduplicates both BTC Gmail addresses cleanly', () => {
    const parsed = parseEmailRecipients(
      'nguyenthanh770353@gmail.com, thanhthatthanhphat@gmail.com; NGUYENTHANH770353@GMAIL.COM, invalid-email'
    );
    expect(parsed).toEqual(['nguyenthanh770353@gmail.com', 'thanhthatthanhphat@gmail.com']);
  });

  it('sends Phiếu ghi danh hành hương to both nguyenthanh770353@gmail.com and thanhthatthanhphat@gmail.com', async () => {
    const sentPayloads: BookingNotificationEmailPayload[] = [];
    const sampleTour: TourEntity = {
      id: 'tour-dp26',
      slug: 'an-do-nepal-12n-2026',
      title: 'Hành Trình 12 Ngày Trở Về Đất Phật',
      subtitle: 'Ấn Độ – Nepal',
      departure_date: '2026-10-20',
      return_date: '2026-10-31',
      solar_dates_label: '20/10 – 31/10/2026 (DL)',
      lunar_dates_label: '11/09 – 22/09 (ÂL)',
      gathering_note: 'Tối 19/10 tại TSN',
      price_vnd: 25_000_000,
      deposit_phase1_vnd: 15_000_000,
      deposit_phase2_vnd: 10_000_000,
      phase2_deadline_days_before: 15,
      max_seats: 40,
      coordinator_name: 'Tịnh Thanh',
      coordinator_phone: '0388 770 353',
      inclusions: [],
      exclusions: [],
      deposit_policy_markdown: '',
      pdf_url: '',
      status: 'open',
      updated_at: '2026-09-01T00:00:00.000Z',
    };

    const fakeTourRepo = {
      getPrimaryTour: async () => sampleTour,
    } as unknown as TourRepository;
    const fakeBookingRepo = {
      getSeatUsageByTour: async () => [],
      findBookingByCode: async () => null,
      createBookingWithPilgrims: async (input: {
        booking_code: string;
        contact_name: string;
        contact_phone: string;
        normalized_phone: string;
        contact_email: string | null;
        pilgrim_count: number;
        room_preference: 'shared' | 'single';
        passport_status_note: string;
        special_note: string;
        total_amount_vnd: number;
      }): Promise<BookingEntity> => ({
        id: 'bkg_100',
        tour_id: 'tour-dp26',
        booking_code: input.booking_code,
        contact_name: input.contact_name,
        contact_phone: input.contact_phone,
        normalized_phone: input.normalized_phone,
        contact_email: input.contact_email,
        pilgrim_count: input.pilgrim_count,
        room_preference: input.room_preference,
        passport_status_note: input.passport_status_note,
        special_note: input.special_note,
        total_amount_vnd: input.total_amount_vnd,
        paid_amount_vnd: 0,
        payment_status: 'unpaid',
        booking_status: 'pending',
        admin_note: '',
        created_at: '2026-09-10T08:00:00.000Z',
        updated_at: '2026-09-10T08:00:00.000Z',
      }),
    } as unknown as BookingRepository;
    const fakeCache = {
      checkRateLimit: async () => ({ allowed: true, remaining: 4 }),
      delete: async () => {},
    } as unknown as CachePort;
    const fakeTurnstile: TurnstilePort = {
      verifyToken: async () => true,
    };
    const fakeEmail: EmailPort = {
      sendBookingNotification: async (payload) => {
        sentPayloads.push(payload);
        return { sent: true, provider: 'resend' };
      },
      sendAdminLoginOtp: async () => ({ sent: true, provider: 'resend' }),
    };

    const publicUc = new PublicUseCases(
      fakeTourRepo,
      fakeBookingRepo,
      {} as ContentRepository,
      fakeCache,
      {} as StoragePort,
      fakeTurnstile,
      '',
      fakeEmail,
      'nguyenthanh770353@gmail.com,thanhthatthanhphat@gmail.com'
    );

    const created = await publicUc.createBooking(
      {
        contact_name: 'Phật Tử Minh Tâm',
        contact_phone: '0909 123 456',
        pilgrim_count: 2,
        turnstile_token: 'valid-token',
      },
      '127.0.0.1'
    );

    expect(created.email_notified).toBe(true);
    expect(sentPayloads).toHaveLength(1);
    expect(sentPayloads[0].toEmail).toEqual([
      'nguyenthanh770353@gmail.com',
      'thanhthatthanhphat@gmail.com',
    ]);
  });
});

describe('Google OAuth 2.0 Admin Sign-In (PKCE, Browser-Bound CSRF State & 3-Gmail Allowlist)', () => {
  it('authenticates allowlisted SuperAdmin/Admin Gmails, blocks replay/CSRF mismatch, and denies unauthorized Gmails', async () => {
    const admins = makeSeededAdmins();
    const kvStore = new Map<string, unknown>();
    const auditLogs: Array<Omit<AuditLogEntity, 'id' | 'created_at'>> = [];

    let mockGoogleProfile = {
      sub: 'google-sub-1',
      email: 'thanhthatthanhphat@gmail.com',
      emailVerified: true,
      fullName: 'Thành Thật Thành Phật',
    };

    const fakeAdminRepo = {
      findAdminByEmail: async (email: string) =>
        admins.find((a) => a.email === email.toLowerCase()) ?? null,
      markEmailVerified: async (id: string) => {
        const found = admins.find((a) => a.id === id);
        if (found) found.email_verified = true;
      },
      appendAuditLog: async (entry: Omit<AuditLogEntity, 'id' | 'created_at'>) => {
        auditLogs.push(entry);
      },
    } as unknown as AdminRepository;

    const fakeCache: CachePort = {
      async getJson<T>(key: string) {
        return (kvStore.get(key) as T) ?? null;
      },
      async putJson(key: string, value: unknown) {
        kvStore.set(key, value);
      },
      async delete(key: string) {
        kvStore.delete(key);
      },
      async checkRateLimit() {
        return { allowed: true, remaining: 9 };
      },
    };

    const fakeGoogleOAuth: GoogleOAuthPort = {
      isConfigured: () => true,
      buildAuthorizeUrl: ({ redirectUri, state, codeChallenge }) =>
        `https://accounts.google.com/o/oauth2/v2/auth?redirect_uri=${encodeURIComponent(
          redirectUri
        )}&state=${state}&code_challenge=${codeChallenge}`,
      exchangeCodeForProfile: async () => mockGoogleProfile,
    };

    const adminUc = new AdminUseCases(
      fakeAdminRepo,
      {} as TourRepository,
      {} as BookingRepository,
      {} as ContentRepository,
      fakeCache,
      {} as StoragePort,
      TEST_JWT_SECRET,
      {} as EmailPort,
      undefined,
      fakeGoogleOAuth
    );

    // 1) Start OAuth and complete for SuperAdmin thanhthatthanhphat@gmail.com
    const start1 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const url1 = new URL(start1.authorizeUrl);
    const state1 = url1.searchParams.get('state')!;
    expect(state1).toBeTruthy();
    expect(url1.searchParams.get('code_challenge')).toBeTruthy();

    const loginRes = await adminUc.completeGoogleOAuthCallback({
      code: 'auth-code-1',
      state: state1,
      cookieNonce: start1.nonce,
      remoteIp: '127.0.0.1',
    });

    expect(loginRes.admin.email).toBe('thanhthatthanhphat@gmail.com');
    expect(loginRes.admin.role).toBe('super_admin');
    expect(admins[1].email_verified).toBe(true);

    const verifiedSession = await verifyAdminJwt(loginRes.token, TEST_JWT_SECRET, 'admin_session');
    expect(verifiedSession?.email).toBe('thanhthatthanhphat@gmail.com');
    expect(verifiedSession?.role).toBe('super_admin');

    // 2) Replaying same single-use state must fail
    await expect(
      adminUc.completeGoogleOAuthCallback({
        code: 'auth-code-1',
        state: state1,
        cookieNonce: start1.nonce,
        remoteIp: '127.0.0.1',
      })
    ).rejects.toThrow();

    // 3) Browser-bound nonce mismatch (Login CSRF) must fail
    const start2 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const state2 = new URL(start2.authorizeUrl).searchParams.get('state')!;
    await expect(
      adminUc.completeGoogleOAuthCallback({
        code: 'auth-code-2',
        state: state2,
        cookieNonce: 'attacker-wrong-nonce',
        remoteIp: '127.0.0.1',
      })
    ).rejects.toThrow(/CSRF/);

    // 4) Non-allowlisted stranger Gmail must be rejected (403) and audit logged
    mockGoogleProfile = {
      sub: 'google-sub-stranger',
      email: 'stranger@gmail.com',
      emailVerified: true,
      fullName: 'Stranger',
    };
    const start3 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const state3 = new URL(start3.authorizeUrl).searchParams.get('state')!;
    await expect(
      adminUc.completeGoogleOAuthCallback({
        code: 'auth-code-3',
        state: state3,
        cookieNonce: start3.nonce,
        remoteIp: '127.0.0.1',
      })
    ).rejects.toThrow(/chưa được cấp quyền/);
    expect(auditLogs.some((l) => l.action === 'ADMIN_GOOGLE_LOGIN_DENIED')).toBe(true);

    // 5) Admin account nguyenthanh770353@gmail.com succeeds with 'admin' role
    mockGoogleProfile = {
      sub: 'google-sub-thanh',
      email: 'nguyenthanh770353@gmail.com',
      emailVerified: true,
      fullName: 'Thanh Cư Sĩ',
    };
    const start4 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const state4 = new URL(start4.authorizeUrl).searchParams.get('state')!;
    const thanhLogin = await adminUc.completeGoogleOAuthCallback({
      code: 'auth-code-4',
      state: state4,
      cookieNonce: start4.nonce,
      remoteIp: '127.0.0.1',
    });
    expect(thanhLogin.admin.role).toBe('admin');
  });

  it('auto-provisions pre-approved Ban To Chuc Gmails on an empty D1 table and still blocks deactivated or unknown Gmails', async () => {
    const admins: AdminUserEntity[] = [];
    const kvStore = new Map<string, unknown>();
    const auditLogs: Array<Omit<AuditLogEntity, 'id' | 'created_at'>> = [];

    let mockGoogleProfile = {
      sub: 'google-sub-duy',
      email: 'quocduy240@gmail.com',
      emailVerified: true,
      fullName: 'Quốc Duy',
    };

    const fakeAdminRepo = {
      findAdminByEmail: async (email: string) =>
        admins.find((a) => a.email === email.toLowerCase()) ?? null,
      createAdminUser: async (input: {
        email: string;
        full_name: string;
        password_hash: string;
        role: 'super_admin' | 'admin';
        must_change_password?: boolean;
        email_verified?: boolean;
      }): Promise<AdminUserEntity> => {
        const now = new Date().toISOString();
        const created: AdminUserEntity = {
          id: `adm_${admins.length + 1}`,
          email: input.email.toLowerCase(),
          full_name: input.full_name,
          password_hash: input.password_hash,
          role: input.role,
          must_change_password: input.must_change_password !== false,
          email_verified: Boolean(input.email_verified),
          is_active: true,
          created_at: now,
          updated_at: now,
        };
        admins.push(created);
        return created;
      },
      markEmailVerified: async () => {},
      appendAuditLog: async (entry: Omit<AuditLogEntity, 'id' | 'created_at'>) => {
        auditLogs.push(entry);
      },
    } as unknown as AdminRepository;

    const fakeCache: CachePort = {
      async getJson<T>(key: string) {
        return (kvStore.get(key) as T) ?? null;
      },
      async putJson(key: string, value: unknown) {
        kvStore.set(key, value);
      },
      async delete(key: string) {
        kvStore.delete(key);
      },
      async checkRateLimit() {
        return { allowed: true, remaining: 9 };
      },
    };

    const fakeGoogleOAuth: GoogleOAuthPort = {
      isConfigured: () => true,
      buildAuthorizeUrl: ({ redirectUri, state, codeChallenge }) =>
        `https://accounts.google.com/o/oauth2/v2/auth?redirect_uri=${encodeURIComponent(
          redirectUri
        )}&state=${state}&code_challenge=${codeChallenge}`,
      exchangeCodeForProfile: async () => mockGoogleProfile,
    };

    const adminUc = new AdminUseCases(
      fakeAdminRepo,
      {} as TourRepository,
      {} as BookingRepository,
      {} as ContentRepository,
      fakeCache,
      {} as StoragePort,
      TEST_JWT_SECRET,
      {} as EmailPort,
      undefined,
      fakeGoogleOAuth
    );

    const start1 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const state1 = new URL(start1.authorizeUrl).searchParams.get('state')!;
    const res1 = await adminUc.completeGoogleOAuthCallback({
      code: 'code-duy',
      state: state1,
      cookieNonce: start1.nonce,
      remoteIp: '127.0.0.1',
    });
    expect(res1.admin.email).toBe('quocduy240@gmail.com');
    expect(res1.admin.role).toBe('super_admin');
    expect(auditLogs.some((l) => l.action === 'ADMIN_GOOGLE_AUTO_PROVISION')).toBe(true);

    // If explicitly deactivated later, login must be denied
    admins[0].is_active = false;
    const start2 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const state2 = new URL(start2.authorizeUrl).searchParams.get('state')!;
    await expect(
      adminUc.completeGoogleOAuthCallback({
        code: 'code-duy-2',
        state: state2,
        cookieNonce: start2.nonce,
        remoteIp: '127.0.0.1',
      })
    ).rejects.toThrow(/chưa được cấp quyền/);

    // Non-preapproved Gmail on empty/partial DB is still rejected
    mockGoogleProfile = {
      sub: 'google-sub-unknown',
      email: 'random@gmail.com',
      emailVerified: true,
      fullName: 'Unknown',
    };
    const start3 = await adminUc.startGoogleOAuthLogin('https://duongvedatphat.org/auth/callback');
    const state3 = new URL(start3.authorizeUrl).searchParams.get('state')!;
    await expect(
      adminUc.completeGoogleOAuthCallback({
        code: 'code-unknown',
        state: state3,
        cookieNonce: start3.nonce,
        remoteIp: '127.0.0.1',
      })
    ).rejects.toThrow(/chưa được cấp quyền/);
  });

  it('uses SameSite=Lax cookies on HTTPS and preserves OAuth errors in /admin redirect safely', () => {
    const stateCookie = buildOAuthStateCookie('nonce-123', true);
    expect(stateCookie).toContain('SameSite=Lax');
    expect(stateCookie).toContain('Secure');
    expect(stateCookie).toContain('HttpOnly');

    const sessionCookie = buildAdminSessionCookie('jwt-token', true);
    expect(sessionCookie).toContain('SameSite=Lax');
    expect(sessionCookie).toContain('Secure');
    expect(sessionCookie).toContain('HttpOnly');
    expect(sessionCookie).toContain('Max-Age=604800');

    const html = renderOAuthCallbackHtml({
      success: false,
      scriptNonce: 'abc123',
      errorMessage: 'Tài khoản <script>alert(1)</script> chưa được cấp quyền.',
    });
    expect(html).toContain('/admin?oauth_error=');
    expect(html).not.toContain('<script>alert(1)</script>');

    const silentHtml = renderOAuthCallbackHtml({
      success: false,
      silentFallback: true,
      scriptNonce: 'abc123',
    });
    expect(silentHtml).toContain('/admin?auto_login=manual');
    expect(silentHtml).toContain('OAUTH_SILENT_REQUIRED');
    expect(silentHtml).not.toContain('oauth_error=');
  });

  it('supports seamless default mode (no forced account chooser), silent prompt=none mode, select_account mode, and validated login_hint', async () => {
    const { WorkersGoogleOAuthAdapter } = await import('../infrastructure/oauth/googleOAuth');
    const { extractCookieValue } = await import('../infrastructure/crypto/jwt');
    const { D1AdminRepository } = await import('../infrastructure/cloudflare/d1Repositories');

    const adapter = new WorkersGoogleOAuthAdapter({
      clientId: 'client-id-123',
      clientSecret: 'client-secret-456',
    });

    const kvStore = new Map<string, unknown>();
    const fakeCache: CachePort = {
      async getJson<T>(key: string) {
        return (kvStore.get(key) as T) ?? null;
      },
      async putJson(key: string, value: unknown) {
        kvStore.set(key, value);
      },
      async delete(key: string) {
        kvStore.delete(key);
      },
      async checkRateLimit() {
        return { allowed: true, remaining: 9 };
      },
    };

    const adminUc = new AdminUseCases(
      {} as AdminRepository,
      {} as TourRepository,
      {} as BookingRepository,
      {} as ContentRepository,
      fakeCache,
      {} as StoragePort,
      TEST_JWT_SECRET,
      {} as EmailPort,
      undefined,
      adapter
    );

    // Default mode: omits prompt so browser's active admin Gmail logs right in
    const defaultRes = await adminUc.startGoogleOAuthLogin(
      'https://duongvedatphat.org/auth/callback',
      { mode: 'default', loginHint: 'thanhthatthanhphat@gmail.com' }
    );
    const defaultUrl = new URL(defaultRes.authorizeUrl);
    expect(defaultUrl.searchParams.get('prompt')).toBeNull();
    expect(defaultUrl.searchParams.get('login_hint')).toBe('thanhthatthanhphat@gmail.com');

    // Silent mode: uses prompt=none and marks state as single-use silent
    const silentRes = await adminUc.startGoogleOAuthLogin(
      'https://duongvedatphat.org/auth/callback',
      { mode: 'silent', loginHint: 'not-an-email' }
    );
    const silentUrl = new URL(silentRes.authorizeUrl);
    const silentState = silentUrl.searchParams.get('state')!;
    expect(silentUrl.searchParams.get('prompt')).toBe('none');
    expect(silentUrl.searchParams.get('login_hint')).toBeNull();
    expect(await adminUc.consumeSilentOAuthState(silentState)).toBe(true);
    expect(await adminUc.consumeSilentOAuthState(silentState)).toBe(false);

    // Explicit account switcher mode: uses prompt=select_account
    const switchRes = await adminUc.startGoogleOAuthLogin(
      'https://duongvedatphat.org/auth/callback',
      { mode: 'select_account' }
    );
    expect(new URL(switchRes.authorizeUrl).searchParams.get('prompt')).toBe('select_account');

    // Malformed URI cookie must not throw URIError
    expect(extractCookieValue('dvdp_admin_session=%E0%A4%A', 'dvdp_admin_session')).toBe('%E0%A4%A');

    // D1AdminRepository ensures admin_users / admin_otp_codes / audit_logs tables exist before querying
    const executedSql: string[] = [];
    const fakeDb = {
      prepare(sql: string) {
        executedSql.push(sql);
        return {
          bind() {
            return this;
          },
          async run() {
            return { success: true };
          },
          async first() {
            return { total: 3 };
          },
          async all() {
            return { results: [] };
          },
        };
      },
    } as unknown as D1Database;

    const repo = new D1AdminRepository(fakeDb);
    const count = await repo.countAdminUsers();
    expect(count).toBe(3);
    expect(executedSql.some((s) => s.includes('CREATE TABLE IF NOT EXISTS admin_users'))).toBe(true);
    expect(executedSql.some((s) => s.includes('CREATE TABLE IF NOT EXISTS audit_logs'))).toBe(true);
  });
});

describe('CloudflareTurnstileAdapter configuration & anti-spam enforcement', () => {
  it('allows submissions when Turnstile keys are unconfigured or partially configured (falls back to KV rate limit + honeypot)', async () => {
    const unconfigured = new CloudflareTurnstileAdapter(undefined, false, '');
    expect(unconfigured.isEnabled()).toBe(false);
    expect(await unconfigured.verifyToken('', '127.0.0.1')).toBe(true);

    const secretOnlyWithoutSiteKey = new CloudflareTurnstileAdapter('secret-key-123', false, '');
    expect(secretOnlyWithoutSiteKey.isEnabled()).toBe(false);
    expect(await secretOnlyWithoutSiteKey.verifyToken('', '127.0.0.1')).toBe(true);

    const siteKeyOnlyWithoutSecret = new CloudflareTurnstileAdapter('', false, '0x4AAAAAA_site_key');
    expect(siteKeyOnlyWithoutSecret.isEnabled()).toBe(false);
    expect(await siteKeyOnlyWithoutSecret.verifyToken('', '127.0.0.1')).toBe(true);
  });

  it('strictly rejects empty or malformed tokens when both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY are configured', async () => {
    const configured = new CloudflareTurnstileAdapter('secret-key-123', false, '0x4AAAAAA_site_key');
    expect(configured.isEnabled()).toBe(true);
    expect(await configured.verifyToken('', '127.0.0.1')).toBe(false);
    expect(await configured.verifyToken('short', '127.0.0.1')).toBe(false);
  });

  it('rejects booking submissions that fill the hidden honeypot website field', async () => {
    const publicUc = new PublicUseCases(
      {} as TourRepository,
      {} as BookingRepository,
      {} as ContentRepository,
      {} as CachePort,
      {} as StoragePort,
      { verifyToken: async () => true },
      '',
      {} as EmailPort,
      ''
    );

    await expect(
      publicUc.createBooking(
        {
          contact_name: 'Spam Bot',
          contact_phone: '0909123456',
          pilgrim_count: 1,
          turnstile_token: '',
          website: 'https://spam.example.com',
        },
        '127.0.0.1'
      )
    ).rejects.toThrow(/không hợp lệ/);
  });
});

