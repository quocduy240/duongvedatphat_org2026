import type {
  AdminRole,
  AnnouncementEntity,
  ArticleCategory,
  ArticleEntity,
  BookingStatus,
  DashboardSummary,
  FaqEntity,
  ItineraryDayEntity,
  ItineraryDayPhotoItem,
  ItineraryMetaEntity,
  ItineraryPillarItem,
  ItineraryPrepNoteItem,
  VisaStatus,
} from '../domain/entities';
import { buildDefaultItineraryMeta } from '../domain/itineraryDefaults';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  ContentRepository,
  EmailPort,
  GoogleOAuthPort,
  GoogleSheetsPort,
  StoragePort,
  TourRepository,
} from '../domain/repositories';
import { bookingEntityToSheetRow } from './googleSheetsUseCases';
import {
  buildUtf8BomCsv,
  calculateBookingFinancials,
  calculateRemainingSeats,
  checkPassportValidity6Months,
  isSafePublicUrl,
} from '../domain/rules';
import {
  constantTimeStringEqual,
  generateSixDigitOtp,
  hashOtpCode,
  hashPassword,
  verifyOtpCode,
  verifyPassword,
} from '../infrastructure/crypto/password';
import {
  signAdminJwt,
  verifyAdminJwt,
  type AdminJwtPayload,
} from '../infrastructure/crypto/jwt';
import {
  generatePkcePair,
  generateRandomHex,
  sha256Hex,
} from '../infrastructure/oauth/googleOAuth';
import { DomainError, PUBLIC_TOUR_CACHE_KEY } from './publicUseCases';

const GOOGLE_OAUTH_STATE_PREFIX = 'oauth:google:state:';
const GOOGLE_OAUTH_STATE_TTL_SECONDS = 600;

export const PREAPPROVED_GOOGLE_ADMINS: Readonly<
  Record<string, { full_name: string; role: AdminRole }>
> = {
  'quocduy240@gmail.com': {
    full_name: 'SuperAdmin Quốc Duy',
    role: 'super_admin',
  },
  'thanhthatthanhphat@gmail.com': {
    full_name: 'SuperAdmin Thành Thật Thành Phật',
    role: 'super_admin',
  },
  'nguyenthanh770353@gmail.com': {
    full_name: 'Thanh Cư Sĩ (Tịnh Thanh)',
    role: 'admin',
  },
};

const OTP_TTL_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] ?? '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export type AdminLoginResult =
  | {
      requires_first_login_verification: true;
      challenge_token: string;
      email_masked: string;
      expires_in_minutes: number;
      otp_skipped?: boolean;
    }
  | {
      requires_first_login_verification: false;
      token: string;
      admin: { id: string; email: string; full_name: string; role: AdminRole };
    };

export class AdminUseCases {
  constructor(
    private readonly adminRepo: AdminRepository,
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly contentRepo: ContentRepository,
    private readonly cache: CachePort,
    private readonly storage: StoragePort,
    private readonly jwtSecret: string,
    private readonly emailService: EmailPort,
    private readonly adminInitialPassword?: string,
    private readonly googleOAuth?: GoogleOAuthPort,
    private readonly allowFirstLoginWithoutEmailOtp = false,
    private readonly googleSheets?: GoogleSheetsPort
  ) {}

  /**
   * Opt-in degraded mode (ALLOW_FIRST_LOGIN_WITHOUT_EMAIL_OTP=true): only active while
   * no email provider key is configured. Never applies once Resend/Brevo is set.
   */
  private canSkipFirstLoginOtp(): boolean {
    return (
      this.allowFirstLoginWithoutEmailOtp &&
      typeof this.emailService.isConfigured === 'function' &&
      this.emailService.isConfigured() === false
    );
  }

  isGoogleOAuthConfigured(): boolean {
    return Boolean(this.googleOAuth?.isConfigured());
  }

  async startGoogleOAuthLogin(
    redirectUri: string,
    options?: {
      mode?: 'default' | 'silent' | 'select_account';
      loginHint?: string;
    }
  ): Promise<{
    authorizeUrl: string;
    nonce: string;
  }> {
    if (!this.googleOAuth || !this.googleOAuth.isConfigured()) {
      throw new DomainError(
        'Đăng nhập Google chưa được cấu hình (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).',
        500
      );
    }

    const mode = options?.mode ?? 'default';
    const isSilent = mode === 'silent';
    const prompt: 'none' | 'select_account' | undefined =
      mode === 'silent' ? 'none' : mode === 'select_account' ? 'select_account' : undefined;

    const rawHint = (options?.loginHint ?? '').trim().toLowerCase();
    const loginHint =
      rawHint && rawHint.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawHint)
        ? rawHint
        : undefined;

    const state = generateRandomHex(32);
    const nonce = generateRandomHex(32);
    const nonceHash = await sha256Hex(nonce);
    const { codeVerifier, codeChallenge } = await generatePkcePair();

    await this.cache.putJson(
      `${GOOGLE_OAUTH_STATE_PREFIX}${state}`,
      {
        nonceHash,
        codeVerifier,
        redirectUri,
        silent: isSilent,
      },
      GOOGLE_OAUTH_STATE_TTL_SECONDS
    );

    const authorizeUrl = this.googleOAuth.buildAuthorizeUrl({
      redirectUri,
      state,
      codeChallenge,
      prompt,
      loginHint,
    });

    return { authorizeUrl, nonce };
  }

  async consumeSilentOAuthState(state: string): Promise<boolean> {
    const cleanState = (state ?? '').trim();
    if (!cleanState) return false;
    const stateKey = `${GOOGLE_OAUTH_STATE_PREFIX}${cleanState}`;
    const stored = await this.cache.getJson<{ silent?: boolean }>(stateKey);
    if (stored) {
      await this.cache.delete(stateKey);
    }
    return stored?.silent === true;
  }

  async completeGoogleOAuthCallback(params: {
    code: string;
    state: string;
    cookieNonce: string | null;
    remoteIp: string | null;
  }): Promise<{
    token: string;
    admin: { id: string; email: string; full_name: string; role: AdminRole };
  }> {
    if (!this.googleOAuth || !this.googleOAuth.isConfigured()) {
      throw new DomainError('Đăng nhập Google chưa được cấu hình trên máy chủ.', 500);
    }

    const cleanState = (params.state ?? '').trim();
    const cleanCode = (params.code ?? '').trim();
    const cleanNonce = (params.cookieNonce ?? '').trim();

    if (!cleanState || !cleanCode || !cleanNonce) {
      throw new DomainError('Thiếu tham số xác thực Google OAuth hoặc phiên đã hết hạn.', 400);
    }

    const stateKey = `${GOOGLE_OAUTH_STATE_PREFIX}${cleanState}`;
    const stored = await this.cache.getJson<{
      nonceHash: string;
      codeVerifier: string;
      redirectUri: string;
    }>(stateKey);
    // Single-use state: always delete immediately upon lookup
    await this.cache.delete(stateKey);

    if (!stored || !stored.nonceHash || !stored.codeVerifier || !stored.redirectUri) {
      throw new DomainError('Mã phiên Google OAuth (state) không hợp lệ hoặc đã hết hạn.', 400);
    }

    const actualNonceHash = await sha256Hex(cleanNonce);
    if (!constantTimeStringEqual(actualNonceHash, stored.nonceHash)) {
      throw new DomainError('Xác thực trình duyệt (CSRF state) không khớp. Vui lòng thử lại.', 400);
    }

    const profile = await this.googleOAuth.exchangeCodeForProfile({
      code: cleanCode,
      codeVerifier: stored.codeVerifier,
      redirectUri: stored.redirectUri,
    });

    const normalizedEmail = profile.email.trim().toLowerCase();
    if (!profile.emailVerified || !normalizedEmail) {
      throw new DomainError('Tài khoản Google chưa xác minh địa chỉ Gmail chính chủ.', 403);
    }

    let admin = await this.adminRepo.findAdminByEmail(normalizedEmail);
    if (!admin) {
      const preapproved = PREAPPROVED_GOOGLE_ADMINS[normalizedEmail];
      if (preapproved && typeof this.adminRepo.createAdminUser === 'function') {
        admin = await this.adminRepo.createAdminUser({
          email: normalizedEmail,
          full_name: preapproved.full_name,
          password_hash: '',
          role: preapproved.role,
          must_change_password: false,
          email_verified: true,
        });
        await this.adminRepo.appendAuditLog({
          admin_user_id: admin.id,
          action: 'ADMIN_GOOGLE_AUTO_PROVISION',
          target_type: 'admin_user',
          target_id: admin.id,
          metadata_json: JSON.stringify({
            email: admin.email,
            role: admin.role,
            google_sub: profile.sub,
          }),
          ip_address: params.remoteIp,
        });
      }
    }

    if (!admin || !admin.is_active) {
      await this.adminRepo.appendAuditLog({
        admin_user_id: null,
        action: 'ADMIN_GOOGLE_LOGIN_DENIED',
        target_type: 'admin_user',
        target_id: normalizedEmail,
        metadata_json: JSON.stringify({ email: normalizedEmail, google_sub: profile.sub }),
        ip_address: params.remoteIp,
      });
      throw new DomainError(
        `Tài khoản Gmail (${normalizedEmail}) chưa được cấp quyền quản trị Đường Về Đất Phật.`,
        403
      );
    }

    if (!admin.email_verified) {
      await this.adminRepo.markEmailVerified(admin.id);
    }

    const token = await signAdminJwt(
      {
        sub: admin.id,
        email: admin.email,
        name: admin.full_name,
        role: admin.role,
        purpose: 'admin_session',
      },
      this.jwtSecret
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_GOOGLE_LOGIN',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({
        email: admin.email,
        role: admin.role,
        google_sub: profile.sub,
      }),
      ip_address: params.remoteIp,
    });

    return {
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        full_name: admin.full_name,
        role: admin.role,
      },
    };
  }

  private requireSuperAdmin(admin: AdminJwtPayload): void {
    if (admin.role !== 'super_admin') {
      throw new DomainError('Chỉ SuperAdmin mới có quyền thực hiện thao tác này.', 403);
    }
  }

  private async issueAndEmailFirstLoginOtp(admin: {
    id: string;
    email: string;
    full_name: string;
    role: AdminRole;
  }): Promise<{
    challenge_token: string;
    email_masked: string;
    expires_in_minutes: number;
    otp_skipped?: boolean;
  }> {
    if (this.canSkipFirstLoginOtp()) {
      const skipToken = await signAdminJwt(
        {
          sub: admin.id,
          email: admin.email,
          name: admin.full_name,
          role: admin.role,
          purpose: 'first_login_verify',
        },
        this.jwtSecret,
        15 * 60
      );
      return {
        challenge_token: skipToken,
        email_masked: maskEmail(admin.email),
        expires_in_minutes: 15,
        otp_skipped: true,
      };
    }

    const otpCode = generateSixDigitOtp();
    const codeHash = await hashOtpCode(otpCode, admin.id, this.jwtSecret);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

    await this.adminRepo.createAdminOtp({
      admin_user_id: admin.id,
      email: admin.email,
      code_hash: codeHash,
      purpose: 'first_login',
      expires_at: expiresAt,
    });

    const emailResult = await this.emailService.sendAdminLoginOtp({
      toEmail: admin.email,
      fullName: admin.full_name,
      otpCode,
      expiresMinutes: OTP_TTL_MINUTES,
    });

    if (!emailResult.sent) {
      throw new DomainError(
        `Không thể gửi mã OTP 6 chữ số đến Gmail (${maskEmail(admin.email)}). Vui lòng cấu hình RESEND_API_KEY hoặc BREVO_API_KEY trong Cloudflare Secrets.`,
        503
      );
    }

    const challengeToken = await signAdminJwt(
      {
        sub: admin.id,
        email: admin.email,
        name: admin.full_name,
        role: admin.role,
        purpose: 'first_login_verify',
      },
      this.jwtSecret,
      15 * 60
    );

    return {
      challenge_token: challengeToken,
      email_masked: maskEmail(admin.email),
      expires_in_minutes: OTP_TTL_MINUTES,
    };
  }

  async hasAnyAdmin(): Promise<boolean> {
    const count = await this.adminRepo.countAdminUsers();
    return count > 0;
  }

  async setupInitialAdmin(
    input: { email: string; full_name: string; password: string },
    remoteIp: string | null
  ): Promise<{ token: string; admin: { id: string; email: string; full_name: string; role: string } }> {
    const count = await this.adminRepo.countAdminUsers();
    if (count > 0) {
      throw new DomainError('Tài khoản quản trị ban đầu đã được thiết lập.', 403);
    }

    const email = (input.email ?? '').trim().toLowerCase();
    const fullName = (input.full_name ?? '').trim();
    const password = input.password ?? '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new DomainError('Email quản trị không hợp lệ.', 400);
    }
    if (fullName.length < 2 || fullName.length > 100) {
      throw new DomainError('Vui lòng nhập họ tên quản trị viên (2–100 ký tự).', 400);
    }
    if (password.length < 10) {
      throw new DomainError('Mật khẩu quản trị phải dài tối thiểu 10 ký tự.', 400);
    }

    const passwordHash = await hashPassword(password);
    const admin = await this.adminRepo.createAdminUser({
      email,
      full_name: fullName,
      password_hash: passwordHash,
      role: 'super_admin',
      must_change_password: false,
      email_verified: true,
    });

    const token = await signAdminJwt(
      {
        sub: admin.id,
        email: admin.email,
        name: admin.full_name,
        role: admin.role,
        purpose: 'admin_session',
      },
      this.jwtSecret
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_BOOTSTRAP_SETUP',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({ email: admin.email }),
      ip_address: remoteIp,
    });

    return {
      token,
      admin: { id: admin.id, email: admin.email, full_name: admin.full_name, role: admin.role },
    };
  }

  async loginAdmin(
    input: { email: string; password: string },
    remoteIp: string | null
  ): Promise<AdminLoginResult> {
    const rl = await this.cache.checkRateLimit(`admin_login:${remoteIp ?? 'unknown'}`, 10, 900);
    if (!rl.allowed) {
      throw new DomainError('Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.', 429);
    }

    const email = (input.email ?? '').trim().toLowerCase();
    const password = input.password ?? '';
    if (!email || !password) {
      throw new DomainError('Vui lòng nhập đầy đủ Gmail và Mật khẩu.', 400);
    }

    const admin = await this.adminRepo.findAdminByEmail(email);
    if (!admin || !admin.is_active) {
      throw new DomainError('Gmail hoặc mật khẩu không chính xác.', 401);
    }

    let passwordValid = false;
    if (!admin.password_hash) {
      if (!this.adminInitialPassword || this.adminInitialPassword.length < 8) {
        throw new DomainError(
          'Hệ thống chưa cấu hình mật khẩu khởi tạo ban đầu (ADMIN_INITIAL_PASSWORD). Vui lòng thiết lập qua wrangler secret put ADMIN_INITIAL_PASSWORD.',
          503
        );
      }
      passwordValid = constantTimeStringEqual(password, this.adminInitialPassword);
    } else {
      passwordValid = await verifyPassword(password, admin.password_hash);
    }

    if (!passwordValid) {
      throw new DomainError('Gmail hoặc mật khẩu không chính xác.', 401);
    }

    if (admin.must_change_password || !admin.email_verified) {
      const challenge = await this.issueAndEmailFirstLoginOtp(admin);
      await this.adminRepo.appendAuditLog({
        admin_user_id: admin.id,
        action: challenge.otp_skipped
          ? 'ADMIN_FIRST_LOGIN_OTP_SKIPPED'
          : 'ADMIN_FIRST_LOGIN_OTP_SENT',
        target_type: 'admin_user',
        target_id: admin.id,
        metadata_json: JSON.stringify({
          email: admin.email,
          otp_skipped: Boolean(challenge.otp_skipped),
        }),
        ip_address: remoteIp,
      });

      return {
        requires_first_login_verification: true,
        ...challenge,
      };
    }

    const token = await signAdminJwt(
      {
        sub: admin.id,
        email: admin.email,
        name: admin.full_name,
        role: admin.role,
        purpose: 'admin_session',
      },
      this.jwtSecret
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_LOGIN',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({ email: admin.email }),
      ip_address: remoteIp,
    });

    return {
      requires_first_login_verification: false,
      token,
      admin: { id: admin.id, email: admin.email, full_name: admin.full_name, role: admin.role },
    };
  }

  async resendFirstLoginOtp(
    challengeToken: string,
    remoteIp: string | null
  ): Promise<{ challenge_token: string; email_masked: string; expires_in_minutes: number }> {
    const payload = await verifyAdminJwt(challengeToken, this.jwtSecret, 'first_login_verify');
    if (!payload) {
      throw new DomainError('Phiên xác thực đã hết hạn. Vui lòng đăng nhập lại.', 401);
    }

    const rl = await this.cache.checkRateLimit(`admin_otp_resend:${payload.sub}`, 3, 600);
    if (!rl.allowed) {
      throw new DomainError('Bạn vừa yêu cầu gửi lại mã quá nhiều lần. Vui lòng đợi vài phút.', 429);
    }

    const admin = await this.adminRepo.findAdminById(payload.sub);
    if (!admin || !admin.is_active) {
      throw new DomainError('Tài khoản quản trị không hợp lệ.', 401);
    }

    const challenge = await this.issueAndEmailFirstLoginOtp(admin);
    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_FIRST_LOGIN_OTP_RESENT',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({ email: admin.email }),
      ip_address: remoteIp,
    });

    return challenge;
  }

  async completeFirstLogin(
    input: { challenge_token: string; otp_code: string; new_password: string },
    remoteIp: string | null
  ): Promise<{ token: string; admin: { id: string; email: string; full_name: string; role: AdminRole } }> {
    const payload = await verifyAdminJwt(
      input.challenge_token,
      this.jwtSecret,
      'first_login_verify'
    );
    if (!payload) {
      throw new DomainError('Phiên xác thực lần đầu đã hết hạn. Vui lòng đăng nhập lại.', 401);
    }

    const admin = await this.adminRepo.findAdminById(payload.sub);
    if (!admin || !admin.is_active) {
      throw new DomainError('Tài khoản quản trị không tồn tại hoặc đã bị khóa.', 401);
    }

    const skipOtp = this.canSkipFirstLoginOtp() && !(input.otp_code ?? '').trim();
    const otpRecord = skipOtp
      ? null
      : await this.adminRepo.findLatestActiveOtp(admin.id, 'first_login');

    if (!skipOtp) {
      if (!otpRecord) {
        throw new DomainError(
          'Không tìm thấy mã xác thực hợp lệ. Vui lòng yêu cầu gửi lại mã mới.',
          400
        );
      }

      if (Date.now() > new Date(otpRecord.expires_at).getTime()) {
        throw new DomainError(
          'Mã xác thực 6 chữ số đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.',
          400
        );
      }

      if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
        throw new DomainError(
          'Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu gửi mã xác thực mới.',
          429
        );
      }

      const otpValid = await verifyOtpCode(
        input.otp_code ?? '',
        admin.id,
        otpRecord.code_hash,
        this.jwtSecret
      );
      if (!otpValid) {
        await this.adminRepo.incrementOtpAttempts(otpRecord.id);
        const remaining = Math.max(0, MAX_OTP_ATTEMPTS - (otpRecord.attempts + 1));
        throw new DomainError(
          `Mã xác thực 6 chữ số không đúng (còn ${remaining} lần thử).`,
          400
        );
      }
    }

    const newPassword = input.new_password ?? '';
    if (
      newPassword.length < 10 ||
      !/[a-zA-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      throw new DomainError(
        'Mật khẩu mới phải dài tối thiểu 10 ký tự và bao gồm cả chữ cái lẫn chữ số.',
        400
      );
    }

    if (this.adminInitialPassword && constantTimeStringEqual(newPassword, this.adminInitialPassword)) {
      throw new DomainError('Mật khẩu mới không được trùng với mật khẩu khởi tạo ban đầu.', 400);
    }

    const newHash = await hashPassword(newPassword);
    if (otpRecord) {
      await this.adminRepo.consumeOtp(otpRecord.id);
    }
    await this.adminRepo.completeFirstLoginCredentials({
      admin_user_id: admin.id,
      password_hash: newHash,
    });

    const token = await signAdminJwt(
      {
        sub: admin.id,
        email: admin.email,
        name: admin.full_name,
        role: admin.role,
        purpose: 'admin_session',
      },
      this.jwtSecret
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_EMAIL_VERIFIED_AND_PASSWORD_CHANGED',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({ email: admin.email, otp_skipped: skipOtp }),
      ip_address: remoteIp,
    });

    return {
      token,
      admin: { id: admin.id, email: admin.email, full_name: admin.full_name, role: admin.role },
    };
  }

  async listAdminUsersForSuperAdmin(admin: AdminJwtPayload) {
    this.requireSuperAdmin(admin);
    const users = await this.adminRepo.listAdminUsers();
    return users.map(({ password_hash: _hidden, ...safe }) => safe);
  }

  async createManagedAdminUser(
    admin: AdminJwtPayload,
    input: { email: string; full_name: string; role?: string },
    remoteIp: string | null
  ) {
    this.requireSuperAdmin(admin);
    const email = (input.email ?? '').trim().toLowerCase();
    const fullName = (input.full_name ?? '').trim();
    const role: AdminRole = input.role === 'super_admin' ? 'super_admin' : 'admin';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new DomainError('Địa chỉ Gmail không hợp lệ.', 400);
    }
    if (fullName.length < 2) {
      throw new DomainError('Vui lòng nhập họ tên quản trị viên.', 400);
    }

    const existing = await this.adminRepo.findAdminByEmail(email);
    if (existing) {
      throw new DomainError('Email quản trị này đã tồn tại trong hệ thống.', 409);
    }

    const created = await this.adminRepo.createAdminUser({
      email,
      full_name: fullName,
      password_hash: '',
      role,
      must_change_password: false,
      email_verified: true,
    });

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'CREATE_ADMIN_USER',
      target_type: 'admin_user',
      target_id: created.id,
      metadata_json: JSON.stringify({ email: created.email, role: created.role }),
      ip_address: remoteIp,
    });

    const { password_hash: _hidden, ...safe } = created;
    return safe;
  }

  async listAuditLogsForSuperAdmin(admin: AdminJwtPayload, limit = 100) {
    this.requireSuperAdmin(admin);
    return this.adminRepo.listRecentAuditLogs(limit);
  }

  async getDashboardSummary(): Promise<DashboardSummary> {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) {
      throw new DomainError('Không tìm thấy thông tin tour.', 404);
    }

    const [bookingsWithPilgrims, payments] = await Promise.all([
      this.bookingRepo.listAllBookingsWithPilgrims(tour.id),
      this.bookingRepo.listAllPayments(tour.id),
    ]);

    const activeBookings = bookingsWithPilgrims.map((item) => item.booking);
    const { bookedSeats, remainingSeats } = calculateRemainingSeats(tour.max_seats, activeBookings);

    let pendingBookings = 0;
    let confirmedBookings = 0;
    let totalExpectedVnd = 0;
    let totalCollectedVnd = 0;
    let passportWarningsCount = 0;

    for (const { booking, pilgrims } of bookingsWithPilgrims) {
      if (booking.booking_status === 'cancelled') continue;
      if (booking.booking_status === 'pending') pendingBookings++;
      if (booking.booking_status === 'confirmed') confirmedBookings++;
      totalExpectedVnd += booking.total_amount_vnd;
      totalCollectedVnd += booking.paid_amount_vnd;

      for (const pilgrim of pilgrims) {
        const validity = checkPassportValidity6Months(pilgrim.passport_expiry, tour.departure_date);
        if (!validity.isValid) {
          passportWarningsCount++;
        }
      }
    }

    let collectedPhase1Vnd = 0;
    let collectedPhase2Vnd = 0;
    for (const pay of payments) {
      if (pay.phase === 1) collectedPhase1Vnd += pay.amount_vnd;
      if (pay.phase === 2) collectedPhase2Vnd += pay.amount_vnd;
    }

    return {
      max_seats: tour.max_seats,
      booked_seats: bookedSeats,
      remaining_seats: remainingSeats,
      total_bookings: activeBookings.length,
      pending_bookings: pendingBookings,
      confirmed_bookings: confirmedBookings,
      total_expected_vnd: totalExpectedVnd,
      total_collected_vnd: totalCollectedVnd,
      collected_phase1_vnd: collectedPhase1Vnd,
      collected_phase2_vnd: collectedPhase2Vnd,
      passport_warnings_count: passportWarningsCount,
    };
  }

  async listBookings() {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) return [];
    const items = await this.bookingRepo.listAllBookingsWithPilgrims(tour.id);
    return items.map(({ booking, pilgrims }) => ({
      ...booking,
      pilgrims: pilgrims.map((p) => ({
        ...p,
        passport_validity: checkPassportValidity6Months(p.passport_expiry, tour.departure_date),
      })),
    }));
  }

  async getBookingDetail(bookingId: string) {
    const [details, tour] = await Promise.all([
      this.bookingRepo.findBookingById(bookingId),
      this.tourRepo.getPrimaryTour(),
    ]);
    if (!details || !tour) {
      throw new DomainError('Không tìm thấy đơn đăng ký.', 404);
    }

    return {
      ...details,
      pilgrims: details.pilgrims.map((p) => ({
        ...p,
        passport_validity: checkPassportValidity6Months(p.passport_expiry, tour.departure_date),
      })),
    };
  }

  async updateBookingStatusOrNote(
    admin: AdminJwtPayload,
    bookingId: string,
    patch: { booking_status?: string; admin_note?: string },
    remoteIp: string | null
  ) {
    const existing = await this.bookingRepo.findBookingById(bookingId);
    if (!existing) throw new DomainError('Không tìm thấy đơn đăng ký.', 404);

    const allowedStatuses: BookingStatus[] = ['pending', 'confirmed', 'cancelled'];
    const bookingStatus =
      patch.booking_status && allowedStatuses.includes(patch.booking_status as BookingStatus)
        ? (patch.booking_status as BookingStatus)
        : undefined;

    await this.bookingRepo.updateBookingAdminFields(bookingId, {
      booking_status: bookingStatus,
      admin_note: patch.admin_note !== undefined ? patch.admin_note.trim().slice(0, 1000) : undefined,
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_BOOKING',
        target_type: 'booking',
        target_id: bookingId,
        metadata_json: JSON.stringify({ booking_status: bookingStatus }),
        ip_address: remoteIp,
      }),
    ]);

    if (this.googleSheets?.isConfigured() && this.googleSheets.upsertBookingRowByCode) {
      try {
        const updatedBooking = {
          ...existing.booking,
          booking_status: bookingStatus ?? existing.booking.booking_status,
          admin_note:
            patch.admin_note !== undefined
              ? patch.admin_note.trim().slice(0, 1000)
              : existing.booking.admin_note,
        };
        await this.googleSheets.upsertBookingRowByCode(bookingEntityToSheetRow(updatedBooking));
      } catch {
        // Non-blocking sync to Google Sheets
      }
    }
  }

  async recordPayment(
    admin: AdminJwtPayload,
    bookingId: string,
    input: { phase: number; amount_vnd: number; method?: string; reference_note?: string; paid_at?: string },
    remoteIp: string | null
  ) {
    const [details, tour] = await Promise.all([
      this.bookingRepo.findBookingById(bookingId),
      this.tourRepo.getPrimaryTour(),
    ]);
    if (!details || !tour) throw new DomainError('Không tìm thấy đơn đăng ký.', 404);

    const phase = input.phase === 2 ? 2 : 1;
    const amountVnd = Math.floor(Number(input.amount_vnd));
    if (!Number.isSafeInteger(amountVnd) || amountVnd <= 0 || amountVnd > 2_000_000_000) {
      throw new DomainError('Số tiền thanh toán không hợp lệ.', 400);
    }

    const nextPaidAmount = details.booking.paid_amount_vnd + amountVnd;
    const financials = calculateBookingFinancials({
      pilgrimCount: details.booking.pilgrim_count,
      pricePerPersonVnd: tour.price_vnd,
      depositPhase1PerPersonVnd: tour.deposit_phase1_vnd,
      depositPhase2PerPersonVnd: tour.deposit_phase2_vnd,
      paidAmountVnd: nextPaidAmount,
    });

    const payment = await this.bookingRepo.recordPaymentAndUpdateBooking({
      booking_id: bookingId,
      phase,
      amount_vnd: amountVnd,
      method: (input.method ?? 'bank_transfer').trim().slice(0, 60),
      reference_note: (input.reference_note ?? '').trim().slice(0, 300),
      recorded_by_admin_id: admin.sub,
      paid_at: input.paid_at?.trim() || new Date().toISOString(),
      next_paid_amount_vnd: financials.paidAmountVnd,
      next_payment_status: financials.paymentStatus,
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'RECORD_PAYMENT',
        target_type: 'booking',
        target_id: bookingId,
        metadata_json: JSON.stringify({
          phase,
          amount_vnd: amountVnd,
          next_payment_status: financials.paymentStatus,
        }),
        ip_address: remoteIp,
      }),
    ]);

    if (this.googleSheets?.isConfigured() && this.googleSheets.upsertBookingRowByCode) {
      try {
        const updatedBooking = {
          ...details.booking,
          paid_amount_vnd: financials.paidAmountVnd,
          payment_status: financials.paymentStatus,
        };
        await this.googleSheets.upsertBookingRowByCode(bookingEntityToSheetRow(updatedBooking));
      } catch {
        // Non-blocking sync to Google Sheets
      }
    }

    return {
      payment,
      paid_amount_vnd: financials.paidAmountVnd,
      remaining_amount_vnd: financials.remainingAmountVnd,
      payment_status: financials.paymentStatus,
    };
  }

  async updatePilgrim(
    admin: AdminJwtPayload,
    pilgrimId: string,
    patch: {
      full_name?: string;
      dharma_name?: string | null;
      phone?: string | null;
      date_of_birth?: string | null;
      passport_number?: string | null;
      passport_expiry?: string | null;
      india_visa_status?: string;
      nepal_visa_status?: string;
      dietary_note?: string | null;
      health_note?: string | null;
    },
    remoteIp: string | null
  ) {
    const validVisa: VisaStatus[] = ['not_started', 'submitted', 'approved', 'rejected'];
    const indiaVisa =
      patch.india_visa_status && validVisa.includes(patch.india_visa_status as VisaStatus)
        ? (patch.india_visa_status as VisaStatus)
        : undefined;
    const nepalVisa =
      patch.nepal_visa_status && validVisa.includes(patch.nepal_visa_status as VisaStatus)
        ? (patch.nepal_visa_status as VisaStatus)
        : undefined;

    await this.bookingRepo.updatePilgrim(pilgrimId, {
      full_name: patch.full_name?.trim(),
      dharma_name: patch.dharma_name !== undefined ? patch.dharma_name?.trim() || null : undefined,
      phone: patch.phone !== undefined ? patch.phone?.trim() || null : undefined,
      date_of_birth:
        patch.date_of_birth !== undefined ? patch.date_of_birth?.trim() || null : undefined,
      passport_number:
        patch.passport_number !== undefined ? patch.passport_number?.trim() || null : undefined,
      passport_expiry:
        patch.passport_expiry !== undefined ? patch.passport_expiry?.trim() || null : undefined,
      india_visa_status: indiaVisa,
      nepal_visa_status: nepalVisa,
      dietary_note:
        patch.dietary_note !== undefined ? patch.dietary_note?.trim() || null : undefined,
      health_note: patch.health_note !== undefined ? patch.health_note?.trim() || null : undefined,
    });

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'UPDATE_PILGRIM',
      target_type: 'pilgrim',
      target_id: pilgrimId,
      metadata_json: JSON.stringify({ india_visa_status: indiaVisa, nepal_visa_status: nepalVisa }),
      ip_address: remoteIp,
    });
  }

  async streamDocumentForAdmin(
    admin: AdminJwtPayload,
    documentId: string,
    remoteIp: string | null
  ) {
    const doc = await this.bookingRepo.findDocumentById(documentId);
    if (!doc) throw new DomainError('Không tìm thấy tài liệu hồ sơ.', 404);
    if (!doc.r2_key.startsWith('kyc/') || doc.r2_key.includes('..')) {
      throw new DomainError('Đường dẫn tài liệu không hợp lệ.', 400);
    }

    const object = await this.storage.getObject(doc.r2_key);
    if (!object || !object.body) {
      throw new DomainError('Tệp không tồn tại trên kho lưu trữ.', 404);
    }

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'VIEW_KYC_DOCUMENT',
      target_type: 'pilgrim_document',
      target_id: doc.id,
      metadata_json: JSON.stringify({ booking_id: doc.booking_id, doc_type: doc.doc_type }),
      ip_address: remoteIp,
    });

    return { doc, object };
  }

  async exportManifestCsv(admin: AdminJwtPayload, remoteIp: string | null): Promise<string> {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Không tìm thấy thông tin tour.', 404);

    const list = await this.bookingRepo.listAllBookingsWithPilgrims(tour.id);
    const headers = [
      'Mã giữ chỗ',
      'Trạng thái đơn',
      'Trạng thái thanh toán',
      'Họ tên hành giả',
      'Pháp danh',
      'SĐT liên hệ',
      'Số hộ chiếu',
      'Hạn hộ chiếu',
      'Đủ hạn 6 tháng',
      'Visa Ấn Độ',
      'Visa Nepal',
      'Phòng nghỉ',
      'Đã thanh toán (VNĐ)',
      'Tổng tiền đơn (VNĐ)',
      'Ghi chú sức khỏe / ăn chay',
    ];

    const rows: unknown[][] = [];
    for (const { booking, pilgrims } of list) {
      if (booking.booking_status === 'cancelled') continue;
      for (const pilgrim of pilgrims) {
        const validity = checkPassportValidity6Months(pilgrim.passport_expiry, tour.departure_date);
        rows.push([
          booking.booking_code,
          booking.booking_status,
          booking.payment_status,
          pilgrim.full_name,
          pilgrim.dharma_name ?? '',
          pilgrim.phone ?? booking.contact_phone,
          pilgrim.passport_number ?? '',
          pilgrim.passport_expiry ?? '',
          validity.isValid ? 'Đạt' : 'Cần kiểm tra',
          pilgrim.india_visa_status,
          pilgrim.nepal_visa_status,
          booking.room_preference === 'single' ? 'Phòng đơn' : 'Ở ghép theo đoàn',
          booking.paid_amount_vnd,
          booking.total_amount_vnd,
          [pilgrim.health_note, pilgrim.dietary_note, booking.special_note]
            .filter(Boolean)
            .join(' | '),
        ]);
      }
    }

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'EXPORT_MANIFEST_CSV',
      target_type: 'tour',
      target_id: tour.id,
      metadata_json: JSON.stringify({ row_count: rows.length }),
      ip_address: remoteIp,
    });

    return buildUtf8BomCsv(headers, rows);
  }

  // CMS Content Management
  async updateTourConfig(
    admin: AdminJwtPayload,
    patch: {
      max_seats?: number;
      inclusions?: string[];
      exclusions?: string[];
      deposit_policy_markdown?: string;
    },
    remoteIp: string | null
  ) {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Không tìm thấy tour.', 404);

    const sanitizedPatch: {
      max_seats?: number;
      inclusions?: string[];
      exclusions?: string[];
      deposit_policy_markdown?: string;
    } = {};

    if (patch.max_seats !== undefined) {
      const seats = Math.floor(Number(patch.max_seats));
      if (!Number.isSafeInteger(seats) || seats < 1 || seats > 500) {
        throw new DomainError('Số ghế tối đa của đoàn phải từ 1 đến 500.', 400);
      }
      sanitizedPatch.max_seats = seats;
    }

    if (patch.inclusions !== undefined) {
      if (!Array.isArray(patch.inclusions)) {
        throw new DomainError('Danh sách mục bao gồm không hợp lệ.', 400);
      }
      sanitizedPatch.inclusions = patch.inclusions
        .map((item) => String(item ?? '').trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, 40);
    }

    if (patch.exclusions !== undefined) {
      if (!Array.isArray(patch.exclusions)) {
        throw new DomainError('Danh sách mục chưa bao gồm không hợp lệ.', 400);
      }
      sanitizedPatch.exclusions = patch.exclusions
        .map((item) => String(item ?? '').trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, 40);
    }

    if (patch.deposit_policy_markdown !== undefined) {
      sanitizedPatch.deposit_policy_markdown = String(patch.deposit_policy_markdown ?? '')
        .trim()
        .slice(0, 5000);
    }

    await this.tourRepo.updateTourPolicyAndConfig(tour.id, sanitizedPatch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_TOUR_CONFIG',
        target_type: 'tour',
        target_id: tour.id,
        metadata_json: JSON.stringify({ max_seats: sanitizedPatch.max_seats }),
        ip_address: remoteIp,
      }),
    ]);
  }

  private sanitizeItineraryEvents(
    rawEvents: Array<{ time?: string; activity?: string }> | undefined
  ): Array<{ time: string; activity: string }> {
    if (!Array.isArray(rawEvents)) return [];
    return rawEvents
      .map((ev) => ({
        time: String(ev?.time ?? '').trim().slice(0, 24),
        activity: String(ev?.activity ?? '').trim().slice(0, 1200),
      }))
      .filter((ev) => ev.time.length > 0 || ev.activity.length > 0)
      .slice(0, 40);
  }

  private sanitizeDayPhotosMap(
    raw: Record<string, Array<{ image_url?: string; caption?: string }>> | undefined
  ): Record<string, ItineraryDayPhotoItem[]> {
    const out: Record<string, ItineraryDayPhotoItem[]> = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [dayKey, list] of Object.entries(raw)) {
      const cleanKey = dayKey.trim().slice(0, 64);
      if (!cleanKey || !Array.isArray(list)) continue;
      const safeItems: ItineraryDayPhotoItem[] = [];
      for (const item of list.slice(0, 3)) {
        const url = String(item?.image_url ?? '').trim();
        if (!url || !isSafePublicUrl(url)) continue;
        safeItems.push({
          image_url: url.slice(0, 500),
          caption: String(item?.caption ?? '').trim().slice(0, 160),
        });
      }
      if (safeItems.length > 0) {
        out[cleanKey] = safeItems;
      }
    }
    return out;
  }

  async getAdminItineraryWorkspace() {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Chưa khởi tạo dữ liệu tour hành hương.', 404);

    const [holySites, itineraryDays, storedMeta] = await Promise.all([
      this.tourRepo.getHolySites(tour.id),
      this.tourRepo.getItineraryDays(tour.id),
      typeof this.tourRepo.getItineraryMeta === 'function'
        ? this.tourRepo.getItineraryMeta(tour.id).catch(() => null)
        : Promise.resolve(null),
    ]);

    const defaultMeta = buildDefaultItineraryMeta(tour.id);
    const itineraryMeta: ItineraryMetaEntity = storedMeta
      ? {
          ...defaultMeta,
          ...storedMeta,
          program_badge: storedMeta.program_badge || defaultMeta.program_badge,
          route_summary: storedMeta.route_summary || defaultMeta.route_summary,
          opening_vow: storedMeta.opening_vow || defaultMeta.opening_vow,
          closing_vow: storedMeta.closing_vow || defaultMeta.closing_vow,
          pillars: storedMeta.pillars.length > 0 ? storedMeta.pillars : defaultMeta.pillars,
          prep_notes:
            storedMeta.prep_notes.length > 0 ? storedMeta.prep_notes : defaultMeta.prep_notes,
          day_photos:
            Object.keys(storedMeta.day_photos).length > 0
              ? storedMeta.day_photos
              : defaultMeta.day_photos,
        }
      : defaultMeta;

    return {
      tour,
      holy_sites: holySites,
      itinerary_days: itineraryDays,
      itinerary_meta: itineraryMeta,
    };
  }

  async saveItineraryOverviewAndMeta(
    admin: AdminJwtPayload,
    input: {
      title?: string;
      subtitle?: string;
      solar_dates_label?: string;
      lunar_dates_label?: string;
      gathering_note?: string;
      price_vnd?: number;
      deposit_phase1_vnd?: number;
      deposit_phase2_vnd?: number;
      phase2_deadline_days_before?: number;
      coordinator_name?: string;
      coordinator_phone?: string;
      inclusions?: string[];
      exclusions?: string[];
      program_badge?: string;
      route_summary?: string;
      opening_vow?: string;
      closing_vow?: string;
      pillars?: ItineraryPillarItem[];
      prep_notes?: ItineraryPrepNoteItem[];
      day_photos?: Record<string, ItineraryDayPhotoItem[]>;
    },
    remoteIp: string | null
  ) {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Chưa khởi tạo dữ liệu tour hành hương.', 404);

    const existingMeta =
      (typeof this.tourRepo.getItineraryMeta === 'function'
        ? await this.tourRepo.getItineraryMeta(tour.id).catch(() => null)
        : null) ?? buildDefaultItineraryMeta(tour.id);

    const cleanPrice =
      input.price_vnd !== undefined ? Math.max(0, Math.round(Number(input.price_vnd))) : undefined;
    const cleanDep1 =
      input.deposit_phase1_vnd !== undefined
        ? Math.max(0, Math.round(Number(input.deposit_phase1_vnd)))
        : undefined;
    const cleanDep2 =
      input.deposit_phase2_vnd !== undefined
        ? Math.max(0, Math.round(Number(input.deposit_phase2_vnd)))
        : undefined;
    const cleanDeadlineDays =
      input.phase2_deadline_days_before !== undefined
        ? Math.max(1, Math.min(180, Math.round(Number(input.phase2_deadline_days_before))))
        : undefined;

    if (typeof this.tourRepo.updateTourItineraryDetails === 'function') {
      await this.tourRepo.updateTourItineraryDetails(tour.id, {
        title: input.title !== undefined ? String(input.title).trim().slice(0, 160) || tour.title : undefined,
        subtitle:
          input.subtitle !== undefined ? String(input.subtitle).trim().slice(0, 180) || tour.subtitle : undefined,
        solar_dates_label:
          input.solar_dates_label !== undefined
            ? String(input.solar_dates_label).trim().slice(0, 80) || tour.solar_dates_label
            : undefined,
        lunar_dates_label:
          input.lunar_dates_label !== undefined
            ? String(input.lunar_dates_label).trim().slice(0, 80) || tour.lunar_dates_label
            : undefined,
        gathering_note:
          input.gathering_note !== undefined
            ? String(input.gathering_note).trim().slice(0, 200)
            : undefined,
        price_vnd: cleanPrice,
        deposit_phase1_vnd: cleanDep1,
        deposit_phase2_vnd: cleanDep2,
        phase2_deadline_days_before: cleanDeadlineDays,
        coordinator_name:
          input.coordinator_name !== undefined
            ? String(input.coordinator_name).trim().slice(0, 80) || tour.coordinator_name
            : undefined,
        coordinator_phone:
          input.coordinator_phone !== undefined
            ? String(input.coordinator_phone).trim().slice(0, 40) || tour.coordinator_phone
            : undefined,
        inclusions: Array.isArray(input.inclusions)
          ? input.inclusions.map((s) => String(s ?? '').trim().slice(0, 240)).filter(Boolean).slice(0, 30)
          : undefined,
        exclusions: Array.isArray(input.exclusions)
          ? input.exclusions.map((s) => String(s ?? '').trim().slice(0, 240)).filter(Boolean).slice(0, 30)
          : undefined,
      });
    }

    const sanitizedPillars: ItineraryPillarItem[] = Array.isArray(input.pillars)
      ? input.pillars
          .map((p) => ({
            value: String(p?.value ?? '').trim().slice(0, 60),
            title: String(p?.title ?? '').trim().slice(0, 80),
            detail: String(p?.detail ?? '').trim().slice(0, 220),
          }))
          .filter((p) => p.value.length > 0)
          .slice(0, 6)
      : existingMeta.pillars;

    const sanitizedPrepNotes: ItineraryPrepNoteItem[] = Array.isArray(input.prep_notes)
      ? input.prep_notes
          .map((n) => ({
            title: String(n?.title ?? '').trim().slice(0, 80),
            detail: String(n?.detail ?? '').trim().slice(0, 320),
          }))
          .filter((n) => n.title.length > 0 || n.detail.length > 0)
          .slice(0, 12)
      : existingMeta.prep_notes;

    const sanitizedDayPhotos =
      input.day_photos !== undefined
        ? this.sanitizeDayPhotosMap(input.day_photos)
        : existingMeta.day_photos;

    let savedMeta = existingMeta;
    if (typeof this.tourRepo.upsertItineraryMeta === 'function') {
      savedMeta = await this.tourRepo.upsertItineraryMeta(tour.id, {
        program_badge:
          input.program_badge !== undefined
            ? String(input.program_badge).trim().slice(0, 120)
            : existingMeta.program_badge,
        route_summary:
          input.route_summary !== undefined
            ? String(input.route_summary).trim().slice(0, 400)
            : existingMeta.route_summary,
        opening_vow:
          input.opening_vow !== undefined
            ? String(input.opening_vow).trim().slice(0, 600)
            : existingMeta.opening_vow,
        closing_vow:
          input.closing_vow !== undefined
            ? String(input.closing_vow).trim().slice(0, 600)
            : existingMeta.closing_vow,
        pillars: sanitizedPillars,
        prep_notes: sanitizedPrepNotes,
        day_photos: sanitizedDayPhotos,
      });
    }

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ITINERARY_META',
        target_type: 'tour',
        target_id: tour.id,
        metadata_json: JSON.stringify({
          title: input.title ?? tour.title,
          pillars: sanitizedPillars.length,
          prep_notes: sanitizedPrepNotes.length,
        }),
        ip_address: remoteIp,
      }),
    ]);

    return savedMeta;
  }

  async createItineraryDay(
    admin: AdminJwtPayload,
    input: {
      day_number?: number;
      day_label: string;
      date_label?: string;
      weekday?: string;
      title: string;
      summary?: string;
      location_tag?: string;
      distance_or_route?: string | null;
      region?: string;
      accommodation?: string | null;
      meal_note?: string | null;
      footnote?: string | null;
      highlight_site_code?: string | null;
      events?: { time: string; activity: string }[];
      photos?: ItineraryDayPhotoItem[];
    },
    remoteIp: string | null
  ): Promise<ItineraryDayEntity> {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Chưa khởi tạo dữ liệu tour hành hương.', 404);
    if (typeof this.tourRepo.createItineraryDay !== 'function') {
      throw new DomainError('Kho dữ liệu chưa hỗ trợ thêm ngày lịch trình.', 501);
    }

    const cleanTitle = String(input.title ?? '').trim().slice(0, 200);
    const cleanDayLabel = String(input.day_label ?? '').trim().slice(0, 40);
    if (!cleanTitle) throw new DomainError('Tiêu đề chặng / ngày không được để trống.', 400);
    if (!cleanDayLabel) throw new DomainError('Nhãn ngày (VD: Ngày 13) không được để trống.', 400);

    const existingDays = await this.tourRepo.getItineraryDays(tour.id);
    const nextDayNumber =
      input.day_number !== undefined && Number.isFinite(Number(input.day_number))
        ? Math.max(0, Math.floor(Number(input.day_number)))
        : existingDays.length > 0
          ? Math.max(...existingDays.map((d) => d.day_number)) + 1
          : 0;

    const allowedRegions = new Set(['an-do', 'nepal', 'chuyen-bay']);
    const cleanRegion = allowedRegions.has(String(input.region ?? ''))
      ? String(input.region)
      : 'an-do';

    const created = await this.tourRepo.createItineraryDay(tour.id, {
      day_number: nextDayNumber,
      day_label: cleanDayLabel,
      date_label: String(input.date_label ?? '').trim().slice(0, 40),
      weekday: String(input.weekday ?? '').trim().slice(0, 30),
      title: cleanTitle,
      summary: String(input.summary ?? '').trim().slice(0, 600),
      location_tag: String(input.location_tag ?? 'ẤN ĐỘ').trim().slice(0, 60),
      distance_or_route: input.distance_or_route?.trim().slice(0, 100) || null,
      region: cleanRegion,
      accommodation: input.accommodation?.trim().slice(0, 200) || null,
      meal_note: input.meal_note?.trim().slice(0, 200) || null,
      footnote: input.footnote?.trim().slice(0, 500) || null,
      highlight_site_code: input.highlight_site_code?.trim().slice(0, 40) || null,
      events: this.sanitizeItineraryEvents(input.events),
    });

    if (Array.isArray(input.photos) && typeof this.tourRepo.upsertItineraryMeta === 'function') {
      const meta =
        (typeof this.tourRepo.getItineraryMeta === 'function'
          ? await this.tourRepo.getItineraryMeta(tour.id).catch(() => null)
          : null) ?? buildDefaultItineraryMeta(tour.id);
      const nextPhotos = {
        ...meta.day_photos,
        ...this.sanitizeDayPhotosMap({ [created.id]: input.photos }),
      };
      await this.tourRepo.upsertItineraryMeta(tour.id, {
        program_badge: meta.program_badge,
        route_summary: meta.route_summary,
        opening_vow: meta.opening_vow,
        closing_vow: meta.closing_vow,
        pillars: meta.pillars,
        prep_notes: meta.prep_notes,
        day_photos: nextPhotos,
      });
    }

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_ITINERARY_DAY',
        target_type: 'itinerary_day',
        target_id: created.id,
        metadata_json: JSON.stringify({ day_label: created.day_label, title: created.title }),
        ip_address: remoteIp,
      }),
    ]);

    return created;
  }

  async updateItineraryDay(
    admin: AdminJwtPayload,
    dayId: string,
    patch: {
      day_number?: number;
      day_label?: string;
      date_label?: string;
      weekday?: string;
      region?: string;
      highlight_site_code?: string | null;
      title: string;
      summary: string;
      location_tag: string;
      distance_or_route?: string | null;
      accommodation?: string | null;
      meal_note?: string | null;
      footnote?: string | null;
      events: { time: string; activity: string }[];
      photos?: ItineraryDayPhotoItem[];
    },
    remoteIp: string | null
  ) {
    if (!patch.title?.trim()) throw new DomainError('Tiêu đề ngày không được để trống.', 400);
    const allowedRegions = new Set(['an-do', 'nepal', 'chuyen-bay']);
    const cleanRegion =
      patch.region !== undefined && allowedRegions.has(patch.region) ? patch.region : undefined;

    await this.tourRepo.updateItineraryDay(dayId, {
      day_number:
        patch.day_number !== undefined && Number.isFinite(Number(patch.day_number))
          ? Math.max(0, Math.floor(Number(patch.day_number)))
          : undefined,
      day_label: patch.day_label !== undefined ? patch.day_label.trim().slice(0, 40) : undefined,
      date_label: patch.date_label !== undefined ? patch.date_label.trim().slice(0, 40) : undefined,
      weekday: patch.weekday !== undefined ? patch.weekday.trim().slice(0, 30) : undefined,
      region: cleanRegion,
      highlight_site_code:
        patch.highlight_site_code !== undefined
          ? patch.highlight_site_code?.trim().slice(0, 40) || null
          : undefined,
      title: patch.title.trim().slice(0, 200),
      summary: String(patch.summary ?? '').trim().slice(0, 600),
      location_tag: String(patch.location_tag ?? '').trim().slice(0, 60),
      distance_or_route: patch.distance_or_route?.trim().slice(0, 100) || null,
      accommodation: patch.accommodation?.trim().slice(0, 200) || null,
      meal_note: patch.meal_note?.trim().slice(0, 200) || null,
      footnote: patch.footnote?.trim().slice(0, 500) || null,
      events: this.sanitizeItineraryEvents(patch.events),
    });

    if (patch.photos !== undefined && typeof this.tourRepo.upsertItineraryMeta === 'function') {
      const tour = await this.tourRepo.getPrimaryTour();
      if (tour) {
        const meta =
          (typeof this.tourRepo.getItineraryMeta === 'function'
            ? await this.tourRepo.getItineraryMeta(tour.id).catch(() => null)
            : null) ?? buildDefaultItineraryMeta(tour.id);
        const nextPhotos = { ...meta.day_photos };
        const sanitized = this.sanitizeDayPhotosMap({ [dayId]: patch.photos });
        if (sanitized[dayId] && sanitized[dayId].length > 0) {
          nextPhotos[dayId] = sanitized[dayId];
        } else {
          delete nextPhotos[dayId];
        }
        await this.tourRepo.upsertItineraryMeta(tour.id, {
          program_badge: meta.program_badge,
          route_summary: meta.route_summary,
          opening_vow: meta.opening_vow,
          closing_vow: meta.closing_vow,
          pillars: meta.pillars,
          prep_notes: meta.prep_notes,
          day_photos: nextPhotos,
        });
      }
    }

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ITINERARY_DAY',
        target_type: 'itinerary_day',
        target_id: dayId,
        metadata_json: JSON.stringify({ title: patch.title }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteItineraryDay(
    admin: AdminJwtPayload,
    dayId: string,
    remoteIp: string | null
  ): Promise<void> {
    if (typeof this.tourRepo.deleteItineraryDay !== 'function') {
      throw new DomainError('Kho dữ liệu chưa hỗ trợ xóa ngày lịch trình.', 501);
    }
    const cleanId = dayId.trim();
    if (!cleanId) throw new DomainError('Mã khối lịch trình không hợp lệ.', 400);

    await this.tourRepo.deleteItineraryDay(cleanId);

    const tour = await this.tourRepo.getPrimaryTour();
    if (tour && typeof this.tourRepo.upsertItineraryMeta === 'function') {
      const meta =
        typeof this.tourRepo.getItineraryMeta === 'function'
          ? await this.tourRepo.getItineraryMeta(tour.id).catch(() => null)
          : null;
      if (meta && meta.day_photos[cleanId]) {
        const nextPhotos = { ...meta.day_photos };
        delete nextPhotos[cleanId];
        await this.tourRepo.upsertItineraryMeta(tour.id, {
          program_badge: meta.program_badge,
          route_summary: meta.route_summary,
          opening_vow: meta.opening_vow,
          closing_vow: meta.closing_vow,
          pillars: meta.pillars,
          prep_notes: meta.prep_notes,
          day_photos: nextPhotos,
        });
      }
    }

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_ITINERARY_DAY',
        target_type: 'itinerary_day',
        target_id: cleanId,
        metadata_json: JSON.stringify({ day_id: cleanId }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async reorderItineraryDays(
    admin: AdminJwtPayload,
    orderedDayIds: string[],
    remoteIp: string | null
  ): Promise<void> {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Chưa khởi tạo dữ liệu tour hành hương.', 404);
    if (typeof this.tourRepo.reorderItineraryDays !== 'function') {
      throw new DomainError('Kho dữ liệu chưa hỗ trợ sắp xếp thứ tự ngày.', 501);
    }

    const cleanIds = Array.isArray(orderedDayIds)
      ? Array.from(new Set(orderedDayIds.map((s) => String(s ?? '').trim()).filter(Boolean)))
      : [];
    if (cleanIds.length === 0) {
      throw new DomainError('Danh sách thứ tự ngày không hợp lệ.', 400);
    }

    await this.tourRepo.reorderItineraryDays(tour.id, cleanIds);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'REORDER_ITINERARY_DAYS',
        target_type: 'tour',
        target_id: tour.id,
        metadata_json: JSON.stringify({ count: cleanIds.length }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async listAllArticles(): Promise<ArticleEntity[]> {
    return this.contentRepo.listArticles(false);
  }

  async createArticle(
    admin: AdminJwtPayload,
    input: {
      slug: string;
      title: string;
      excerpt: string;
      content_markdown: string;
      category?: string;
      youtube_video_id?: string | null;
      source_channel?: string | null;
      source_url?: string | null;
      thumbnail_url?: string | null;
      linked_day_numbers?: number[];
      linked_holy_site_code?: string | null;
      is_featured?: boolean;
      status?: string;
      sort_order?: number;
    },
    remoteIp: string | null
  ): Promise<ArticleEntity> {
    if (!input.slug?.trim() || !input.title?.trim()) {
      throw new DomainError('Vui lòng nhập slug và tiêu đề bài viết.', 400);
    }
    if (input.thumbnail_url && !isSafePublicUrl(input.thumbnail_url)) {
      throw new DomainError('Đường dẫn ảnh thumbnail không hợp lệ.', 400);
    }
    const validCategories: ArticleCategory[] = ['cam_nang', 'lich_su', 'tu_tap'];
    const category: ArticleCategory = validCategories.includes(input.category as ArticleCategory)
      ? (input.category as ArticleCategory)
      : 'cam_nang';

    const created = await this.contentRepo.createArticle({
      slug: input.slug.trim().toLowerCase(),
      title: input.title.trim(),
      excerpt: (input.excerpt ?? '').trim(),
      content_markdown: (input.content_markdown ?? '').trim(),
      category,
      youtube_video_id: input.youtube_video_id?.trim() || null,
      source_channel: input.source_channel?.trim() || null,
      source_url: input.source_url?.trim() || null,
      thumbnail_url: input.thumbnail_url?.trim() || null,
      linked_day_numbers: Array.isArray(input.linked_day_numbers) ? input.linked_day_numbers : [],
      linked_holy_site_code: input.linked_holy_site_code?.trim() || null,
      is_featured: Boolean(input.is_featured),
      status: input.status === 'draft' ? 'draft' : 'published',
      sort_order: Number(input.sort_order ?? 0),
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.cache.delete('cache:v1:seo:sitemap'),
      this.cache.delete('cache:v1:seo:llms'),
      this.cache.delete('cache:v1:seo:llms-full'),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_ARTICLE',
        target_type: 'article',
        target_id: created.id,
        metadata_json: JSON.stringify({ slug: created.slug }),
        ip_address: remoteIp,
      }),
    ]);

    return created;
  }

  async updateArticle(
    admin: AdminJwtPayload,
    id: string,
    patch: Partial<Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>>,
    remoteIp: string | null
  ) {
    if (patch.thumbnail_url && !isSafePublicUrl(patch.thumbnail_url)) {
      throw new DomainError('Đường dẫn ảnh thumbnail không hợp lệ.', 400);
    }
    await this.contentRepo.updateArticle(id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.cache.delete('cache:v1:seo:sitemap'),
      this.cache.delete('cache:v1:seo:llms'),
      this.cache.delete('cache:v1:seo:llms-full'),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ARTICLE',
        target_type: 'article',
        target_id: id,
        metadata_json: JSON.stringify({ title: patch.title }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteArticle(admin: AdminJwtPayload, id: string, remoteIp: string | null) {
    await this.contentRepo.deleteArticle(id);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.cache.delete('cache:v1:seo:sitemap'),
      this.cache.delete('cache:v1:seo:llms'),
      this.cache.delete('cache:v1:seo:llms-full'),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_ARTICLE',
        target_type: 'article',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async listAllFaqs(): Promise<FaqEntity[]> {
    return this.contentRepo.listFaqs(false);
  }

  async createFaq(
    admin: AdminJwtPayload,
    input: { question: string; answer: string; sort_order?: number; is_published?: boolean },
    remoteIp: string | null
  ) {
    if (!input.question?.trim() || !input.answer?.trim()) {
      throw new DomainError('Vui lòng nhập đầy đủ câu hỏi và câu trả lời.', 400);
    }
    const created = await this.contentRepo.createFaq({
      question: input.question.trim(),
      answer: input.answer.trim(),
      sort_order: Number(input.sort_order ?? 0),
      is_published: input.is_published !== false,
    });
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_FAQ',
        target_type: 'faq',
        target_id: created.id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
    return created;
  }

  async updateFaq(
    admin: AdminJwtPayload,
    id: string,
    patch: Partial<Omit<FaqEntity, 'id' | 'updated_at'>>,
    remoteIp: string | null
  ) {
    await this.contentRepo.updateFaq(id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_FAQ',
        target_type: 'faq',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteFaq(admin: AdminJwtPayload, id: string, remoteIp: string | null) {
    await this.contentRepo.deleteFaq(id);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_FAQ',
        target_type: 'faq',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async listAllAnnouncements(): Promise<AnnouncementEntity[]> {
    return this.contentRepo.listAnnouncements(false);
  }

  async createAnnouncement(
    admin: AdminJwtPayload,
    input: {
      title: string;
      body: string;
      severity?: 'info' | 'warning' | 'urgent';
      is_pinned?: boolean;
      is_published?: boolean;
    },
    remoteIp: string | null
  ) {
    if (!input.title?.trim() || !input.body?.trim()) {
      throw new DomainError('Vui lòng nhập tiêu đề và nội dung thông báo.', 400);
    }
    const created = await this.contentRepo.createAnnouncement({
      title: input.title.trim(),
      body: input.body.trim(),
      severity: input.severity ?? 'info',
      is_pinned: Boolean(input.is_pinned),
      is_published: input.is_published !== false,
    });
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_ANNOUNCEMENT',
        target_type: 'announcement',
        target_id: created.id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
    return created;
  }

  async updateAnnouncement(
    admin: AdminJwtPayload,
    id: string,
    patch: Partial<Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>>,
    remoteIp: string | null
  ) {
    await this.contentRepo.updateAnnouncement(id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ANNOUNCEMENT',
        target_type: 'announcement',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteAnnouncement(admin: AdminJwtPayload, id: string, remoteIp: string | null) {
    await this.contentRepo.deleteAnnouncement(id);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_ANNOUNCEMENT',
        target_type: 'announcement',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }
}
