import { describe, expect, it } from 'vitest';
import {
  buildUtf8BomCsv,
  buildZaloPrefillUrl,
  calculateBookingFinancials,
  calculatePhase2DeadlineDate,
  calculateRemainingSeats,
  checkPassportValidity6Months,
  detectAllowedKycDocument,
  generateBookingCode,
  isValidVietnamesePhone,
  normalizeVietnamesePhone,
  resolveSafePublicMediaPath,
  sanitizeCsvCell,
} from '../domain/rules';
import {
  generateSixDigitOtp,
  hashOtpCode,
  hashPassword,
  verifyOtpCode,
  verifyPassword,
} from '../infrastructure/crypto/password';
import { signAdminJwt, verifyAdminJwt } from '../infrastructure/crypto/jwt';
import { renderBookingNotificationEmail } from '../infrastructure/email/emailService';
import { AdminUseCases } from '../application/adminUseCases';
import type { AdminOtpEntity, AdminUserEntity } from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  ContentRepository,
  EmailPort,
  StoragePort,
  TourRepository,
} from '../domain/repositories';

describe('Domain Rules — Pricing & Payment Status', () => {
  it('computes 25tr/person totals and transitions unpaid -> partial -> paid accurately', () => {
    const unpaid = calculateBookingFinancials({
      pilgrimCount: 1,
      pricePerPersonVnd: 25_000_000,
      depositPhase1PerPersonVnd: 15_000_000,
      depositPhase2PerPersonVnd: 10_000_000,
      paidAmountVnd: 0,
    });
    expect(unpaid.totalAmountVnd).toBe(25_000_000);
    expect(unpaid.phase1RequiredVnd).toBe(15_000_000);
    expect(unpaid.phase2RequiredVnd).toBe(10_000_000);
    expect(unpaid.remainingAmountVnd).toBe(25_000_000);
    expect(unpaid.paymentStatus).toBe('unpaid');

    const partial = calculateBookingFinancials({
      pilgrimCount: 1,
      pricePerPersonVnd: 25_000_000,
      depositPhase1PerPersonVnd: 15_000_000,
      depositPhase2PerPersonVnd: 10_000_000,
      paidAmountVnd: 15_000_000,
    });
    expect(partial.remainingAmountVnd).toBe(10_000_000);
    expect(partial.paymentStatus).toBe('partial');

    const paid = calculateBookingFinancials({
      pilgrimCount: 1,
      pricePerPersonVnd: 25_000_000,
      depositPhase1PerPersonVnd: 15_000_000,
      depositPhase2PerPersonVnd: 10_000_000,
      paidAmountVnd: 25_000_000,
    });
    expect(paid.remainingAmountVnd).toBe(0);
    expect(paid.paymentStatus).toBe('paid');
  });

  it('scales totals for group bookings and calculates phase 2 deadline 15 days before departure', () => {
    const group = calculateBookingFinancials({
      pilgrimCount: 3,
      pricePerPersonVnd: 25_000_000,
      depositPhase1PerPersonVnd: 15_000_000,
      depositPhase2PerPersonVnd: 10_000_000,
      paidAmountVnd: 45_000_000,
    });
    expect(group.totalAmountVnd).toBe(75_000_000);
    expect(group.phase1RequiredVnd).toBe(45_000_000);
    expect(group.remainingAmountVnd).toBe(30_000_000);
    expect(group.paymentStatus).toBe('partial');

    expect(calculatePhase2DeadlineDate('2026-10-20', 15)).toBe('2026-10-05');
  });
});

describe('Domain Rules — Remaining Seats Calculation', () => {
  it('excludes cancelled bookings and clamps remaining seats at 0', () => {
    const result = calculateRemainingSeats(30, [
      { pilgrim_count: 4, booking_status: 'confirmed' },
      { pilgrim_count: 3, booking_status: 'pending' },
      { pilgrim_count: 5, booking_status: 'cancelled' },
    ]);
    expect(result.bookedSeats).toBe(7);
    expect(result.remainingSeats).toBe(23);

    const overbooked = calculateRemainingSeats(5, [
      { pilgrim_count: 4, booking_status: 'confirmed' },
      { pilgrim_count: 3, booking_status: 'pending' },
    ]);
    expect(overbooked.bookedSeats).toBe(7);
    expect(overbooked.remainingSeats).toBe(0);
  });
});

describe('Domain Rules — 6-Month Passport Validity', () => {
  it('enforces exact 6-month expiry from 2026-10-20 departure (min 2027-04-20)', () => {
    const validExact = checkPassportValidity6Months('2027-04-20', '2026-10-20');
    expect(validExact.isValid).toBe(true);
    expect(validExact.status).toBe('valid');
    expect(validExact.message).toContain('2027-04-20');
    expect(validExact.requiredMinExpiryDate).toBe('2027-04-20');

    const invalidOneDayShort = checkPassportValidity6Months('2027-04-19', '2026-10-20');
    expect(invalidOneDayShort.isValid).toBe(false);
    expect(invalidOneDayShort.status).toBe('expiring_soon');
    expect(invalidOneDayShort.requiredMinExpiryDate).toBe('2027-04-20');
    expect(invalidOneDayShort.reason).toContain('2027-04-20');
    expect(invalidOneDayShort.message).toContain('2027-04-20');

    const missing = checkPassportValidity6Months(null, '2026-10-20');
    expect(missing.isValid).toBe(false);
    expect(missing.status).toBe('missing');
    expect(missing.message.length).toBeGreaterThan(0);

    const impossibleDate = checkPassportValidity6Months('2027-02-30', '2026-10-20');
    expect(impossibleDate.isValid).toBe(false);
    expect(impossibleDate.status).toBe('invalid_format');
    expect(impossibleDate.message.length).toBeGreaterThan(0);
  });
});

describe('Domain Rules — R2 Public Media Path Guard', () => {
  it('allowlists public images & brochure PDF and blocks kyc/backups/traversal', () => {
    expect(resolveSafePublicMediaPath('images/site_bodh_gaya_1798019419575.jpg')).toEqual({
      r2Key: 'public/images/site_bodh_gaya_1798019419575.jpg',
      contentType: 'image/jpeg',
      fallbackAssetPath: '/src/assets/images/site_bodh_gaya_1798019419575.jpg',
    });

    expect(
      resolveSafePublicMediaPath('brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf')
    ).toEqual({
      r2Key: 'public/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf',
      contentType: 'application/pdf',
      fallbackAssetPath:
        '/assets/aistudio/Hanh_Huong_An_Do_Nepal_12N_Infographic_fd16399f.pdf',
    });

    expect(resolveSafePublicMediaPath('kyc/booking-1/passport.jpg')).toBeNull();
    expect(resolveSafePublicMediaPath('backups/2026-04-01.json.gz')).toBeNull();
    expect(resolveSafePublicMediaPath('images/../kyc/secret.jpg')).toBeNull();
    expect(resolveSafePublicMediaPath('../wrangler.toml')).toBeNull();
    expect(resolveSafePublicMediaPath('images/evil.svg')).toBeNull();
  });
});

describe('Domain Rules — CSV Injection Protection & UTF-8 BOM', () => {
  it('neutralizes formula prefixes (=, +, -, @, tab, leading whitespace) and emits UTF-8 BOM', () => {
    expect(sanitizeCsvCell('=HYPERLINK("http://evil")')).toBe(`"'=HYPERLINK(""http://evil"")"`);
    expect(sanitizeCsvCell('+1+2')).toBe("'+1+2");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvCell('   =CMD()')).toBe("'   =CMD()");
    expect(sanitizeCsvCell('Nguyễn Văn An, TP.HCM')).toBe('"Nguyễn Văn An, TP.HCM"');

    const csv = buildUtf8BomCsv(['Họ tên', 'Ghi chú'], [['Trần Tâm', '=1+1']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("Trần Tâm,'=1+1");
  });
});

describe('Domain Rules — Phone, Booking Code, Zalo Prefill & KYC Magic Bytes', () => {
  it('validates Vietnamese phone numbers, booking code format, and Zalo prefill payload', () => {
    expect(normalizeVietnamesePhone('+84 388-770-353')).toBe('0388770353');
    expect(isValidVietnamesePhone('0388 770 353')).toBe(true);
    expect(isValidVietnamesePhone('12345')).toBe(false);

    const code = generateBookingCode('DP26');
    expect(code).toMatch(/^DP26-[A-Z0-9]{4}$/);

    const zalo = buildZaloPrefillUrl({
      coordinatorPhoneRaw: '0388 770 353',
      bookingCode: 'DP26-7K9M',
      contactName: 'Nguyễn Minh Tâm',
      pilgrimCount: 2,
    });
    expect(zalo.zaloUrl).toBe('https://zalo.me/0388770353');
    expect(zalo.prefillMessage).toContain('DP26-7K9M');
  });

  it('detects genuine JPEG/PNG/PDF bytes and rejects disguised HTML/script payloads', () => {
    expect(detectAllowedKycDocument(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg')).toEqual({
      mime: 'image/jpeg',
      ext: 'jpg',
    });
    expect(detectAllowedKycDocument(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), 'image/png')).toEqual({
      mime: 'image/png',
      ext: 'png',
    });
    expect(
      detectAllowedKycDocument(new Uint8Array([0x25, 0x50, 0x44, 0x46]), 'application/pdf')
    ).toEqual({
      mime: 'application/pdf',
      ext: 'pdf',
    });
    expect(
      detectAllowedKycDocument(new TextEncoder().encode('<script>alert(1)</script>'), 'image/jpeg')
    ).toBeNull();
  });
});

describe('Infrastructure Crypto — WebCrypto PBKDF2 & HMAC-SHA256 JWT', () => {
  it('hashes and verifies admin passwords via PBKDF2-SHA256', async () => {
    const hash = await hashPassword('DuongVeDatPhat#2026');
    expect(hash.startsWith('pbkdf2_sha256$100000$')).toBe(true);
    expect(await verifyPassword('DuongVeDatPhat#2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword', hash)).toBe(false);
  });

  it('signs, verifies, and detects tampered HMAC-SHA256 JWT tokens', async () => {
    const secret = 'test-jwt-secret-key-at-least-32-chars-long';
    const token = await signAdminJwt(
      { sub: 'adm_1', email: 'admin@duongvedatphat.org', name: 'Tịnh Thanh', role: 'super_admin' },
      secret,
      3600
    );

    const verified = await verifyAdminJwt(token, secret);
    expect(verified?.sub).toBe('adm_1');
    expect(verified?.email).toBe('admin@duongvedatphat.org');

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifyAdminJwt(tampered, secret)).toBeNull();
  });

  it('prevents first_login_verify challenge tokens from authenticating admin_session routes', async () => {
    const secret = 'test-jwt-secret-key-at-least-32-chars-long';
    const challenge = await signAdminJwt(
      {
        sub: 'adm-super-quocduy',
        email: 'quocduy240@gmail.com',
        name: 'SuperAdmin Quốc Duy',
        role: 'super_admin',
        purpose: 'first_login_verify',
      },
      secret,
      900
    );

    expect(await verifyAdminJwt(challenge, secret, 'admin_session')).toBeNull();
    const verifiedChallenge = await verifyAdminJwt(challenge, secret, 'first_login_verify');
    expect(verifiedChallenge?.email).toBe('quocduy240@gmail.com');
  });

  it('generates 6-digit OTPs and verifies HMAC-SHA256 OTP hashes', async () => {
    const secret = 'test-jwt-secret-key-at-least-32-chars-long';
    const otp = generateSixDigitOtp();
    expect(otp).toMatch(/^\d{6}$/);

    const hash = await hashOtpCode(otp, 'adm-1', secret);
    expect(await verifyOtpCode(otp, 'adm-1', hash, secret)).toBe(true);
    expect(await verifyOtpCode('000000', 'adm-1', hash, secret)).toBe(otp === '000000');
    expect(await verifyOtpCode('abcdef', 'adm-1', hash, secret)).toBe(false);
  });
});

describe('Email & First-Login Admin Verification Flow', () => {
  it('escapes HTML payloads in booking notification emails sent to Thanh Cư Sĩ', () => {
    const rendered = renderBookingNotificationEmail({
      toEmail: 'nguyenthanh770353@gmail.com',
      bookingCode: 'DP26-9A2B',
      contactName: '<script>alert(1)</script> Tâm',
      contactPhone: '0388 770 353',
      contactEmail: null,
      pilgrimCount: 2,
      roomPreference: 'shared',
      passportStatusNote: 'Còn hạn > 6 tháng',
      specialNote: 'Ăn chay trường <b>&</b> cần hỗ trợ cô lớn tuổi',
      totalAmountVnd: 50_000_000,
      phase1RequiredVnd: 30_000_000,
      phase2RequiredVnd: 20_000_000,
      phase2DeadlineDate: '2026-10-05',
      createdAtIso: '2026-04-01T10:00:00Z',
    });

    expect(rendered.subject).toContain('DP26-9A2B');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('enforces first-login Gmail 6-digit OTP and mandatory password change before granting admin session', async () => {
    const secret = 'test-jwt-secret-key-at-least-32-chars-long';
    const initialPass = 'KhoiTao@2026';

    const adminStore: AdminUserEntity = {
      id: 'adm-super-quocduy',
      email: 'quocduy240@gmail.com',
      full_name: 'SuperAdmin Quốc Duy',
      password_hash: '',
      role: 'super_admin',
      must_change_password: true,
      email_verified: false,
      is_active: true,
      created_at: '2026-04-01T00:00:00Z',
      updated_at: '2026-04-01T00:00:00Z',
    };

    let latestOtp: AdminOtpEntity | null = null;
    let sentOtpCode = '';
    let sentOtpTo = '';

    const fakeAdminRepo: AdminRepository = {
      countAdminUsers: async () => 3,
      listAdminUsers: async () => [adminStore],
      findAdminByEmail: async (email) =>
        email.toLowerCase() === adminStore.email ? adminStore : null,
      findAdminById: async (id) => (id === adminStore.id ? adminStore : null),
      createAdminUser: async () => adminStore,
      completeFirstLoginCredentials: async ({ password_hash }) => {
        adminStore.password_hash = password_hash;
        adminStore.must_change_password = false;
        adminStore.email_verified = true;
      },
      markEmailVerified: async () => {
        adminStore.email_verified = true;
      },
      markMustChangePassword: async () => {},
      createAdminOtp: async (input) => {
        latestOtp = {
          id: 'otp-1',
          ...input,
          attempts: 0,
          consumed_at: null,
          created_at: new Date().toISOString(),
        };
        return latestOtp;
      },
      findLatestActiveOtp: async () => (latestOtp && !latestOtp.consumed_at ? latestOtp : null),
      incrementOtpAttempts: async () => {
        if (latestOtp) latestOtp.attempts += 1;
      },
      consumeOtp: async () => {
        if (latestOtp) latestOtp.consumed_at = new Date().toISOString();
      },
      listRecentAuditLogs: async () => [],
      appendAuditLog: async () => {},
    };

    const fakeCache: CachePort = {
      getJson: async () => null,
      putJson: async () => {},
      delete: async () => {},
      checkRateLimit: async () => ({ allowed: true, remaining: 10 }),
    };

    const fakeEmail: EmailPort = {
      sendBookingNotification: async () => ({ sent: true, provider: 'resend' }),
      sendAdminLoginOtp: async ({ toEmail, otpCode }) => {
        sentOtpTo = toEmail;
        sentOtpCode = otpCode;
        return { sent: true, provider: 'resend' };
      },
    };

    const uc = new AdminUseCases(
      fakeAdminRepo,
      {} as TourRepository,
      {} as BookingRepository,
      {} as ContentRepository,
      fakeCache,
      {} as StoragePort,
      secret,
      fakeEmail,
      initialPass
    );

    // Step 1: Login with initial password triggers 6-digit OTP to Gmail
    const firstAttempt = await uc.loginAdmin(
      { email: 'quocduy240@gmail.com', password: initialPass },
      '127.0.0.1'
    );
    expect(firstAttempt.requires_first_login_verification).toBe(true);
    if (!firstAttempt.requires_first_login_verification) throw new Error('Expected OTP step');
    expect(sentOtpTo).toBe('quocduy240@gmail.com');
    expect(sentOtpCode).toMatch(/^\d{6}$/);

    // Step 2: Wrong OTP fails and increments attempt counter
    const wrongOtp = sentOtpCode === '111111' ? '222222' : '111111';
    await expect(
      uc.completeFirstLogin(
        {
          challenge_token: firstAttempt.challenge_token,
          otp_code: wrongOtp,
          new_password: 'MatKhauMoi2026Strong',
        },
        '127.0.0.1'
      )
    ).rejects.toThrow();

    // Step 3: Reusing initial password as new password is rejected
    await expect(
      uc.completeFirstLogin(
        {
          challenge_token: firstAttempt.challenge_token,
          otp_code: sentOtpCode,
          new_password: initialPass,
        },
        '127.0.0.1'
      )
    ).rejects.toThrow();

    // Step 4: Valid 6-digit OTP + new password completes activation and issues full session JWT
    const completed = await uc.completeFirstLogin(
      {
        challenge_token: firstAttempt.challenge_token,
        otp_code: sentOtpCode,
        new_password: 'MatKhauMoi2026Strong',
      },
      '127.0.0.1'
    );
    expect(adminStore.must_change_password).toBe(false);
    expect(adminStore.email_verified).toBe(true);
    expect(await verifyAdminJwt(completed.token, secret, 'admin_session')).not.toBeNull();

    // Step 5: Subsequent login with new password grants full session directly without OTP
    const secondLogin = await uc.loginAdmin(
      { email: 'quocduy240@gmail.com', password: 'MatKhauMoi2026Strong' },
      '127.0.0.1'
    );
    expect(secondLogin.requires_first_login_verification).toBe(false);
  });
});
