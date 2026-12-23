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
  sanitizeCsvCell,
} from '../domain/rules';
import { hashPassword, verifyPassword } from '../infrastructure/crypto/password';
import { signAdminJwt, verifyAdminJwt } from '../infrastructure/crypto/jwt';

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
    expect(validExact.requiredMinExpiryDate).toBe('2027-04-20');

    const invalidOneDayShort = checkPassportValidity6Months('2027-04-19', '2026-10-20');
    expect(invalidOneDayShort.isValid).toBe(false);
    expect(invalidOneDayShort.requiredMinExpiryDate).toBe('2027-04-20');
    expect(invalidOneDayShort.reason).toContain('2027-04-20');

    const missing = checkPassportValidity6Months(null, '2026-10-20');
    expect(missing.isValid).toBe(false);

    const impossibleDate = checkPassportValidity6Months('2027-02-30', '2026-10-20');
    expect(impossibleDate.isValid).toBe(false);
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
});
