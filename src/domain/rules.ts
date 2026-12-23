import type { PaymentStatus } from './entities';

export interface BookingFinancialSummary {
  totalAmountVnd: number;
  phase1RequiredVnd: number;
  phase2RequiredVnd: number;
  paidAmountVnd: number;
  remainingAmountVnd: number;
  paymentStatus: PaymentStatus;
}

export function calculateBookingFinancials(params: {
  pilgrimCount: number;
  pricePerPersonVnd: number;
  depositPhase1PerPersonVnd: number;
  depositPhase2PerPersonVnd: number;
  paidAmountVnd?: number;
}): BookingFinancialSummary {
  const count = Math.max(1, Math.floor(params.pilgrimCount));
  const totalAmountVnd = count * params.pricePerPersonVnd;
  const phase1RequiredVnd = count * params.depositPhase1PerPersonVnd;
  const phase2RequiredVnd = count * params.depositPhase2PerPersonVnd;
  const paidAmountVnd = Math.max(0, Math.floor(params.paidAmountVnd ?? 0));
  const remainingAmountVnd = Math.max(0, totalAmountVnd - paidAmountVnd);

  let paymentStatus: PaymentStatus = 'unpaid';
  if (paidAmountVnd >= totalAmountVnd && totalAmountVnd > 0) {
    paymentStatus = 'paid';
  } else if (paidAmountVnd > 0) {
    paymentStatus = 'partial';
  }

  return {
    totalAmountVnd,
    phase1RequiredVnd,
    phase2RequiredVnd,
    paidAmountVnd,
    remainingAmountVnd,
    paymentStatus,
  };
}

export function calculateRemainingSeats(
  maxSeats: number,
  activeBookings: ReadonlyArray<{ pilgrim_count: number; booking_status: string }>
): { bookedSeats: number; remainingSeats: number } {
  const safeMax = Math.max(0, Math.floor(maxSeats));
  const bookedSeats = activeBookings.reduce((sum, booking) => {
    if (booking.booking_status === 'cancelled') return sum;
    return sum + Math.max(0, Math.floor(booking.pilgrim_count));
  }, 0);

  return {
    bookedSeats,
    remainingSeats: Math.max(0, safeMax - bookedSeats),
  };
}

export interface PassportValidityResult {
  isValid: boolean;
  requiredMinExpiryDate: string;
  daysRemainingFromDeparture: number | null;
  reason?: string;
}

/**
 * Validates that a passport expires at least 6 calendar months after the tour departure date.
 * Dates must be ISO YYYY-MM-DD strings.
 */
export function checkPassportValidity6Months(
  passportExpiryIso: string | null | undefined,
  departureDateIso: string
): PassportValidityResult {
  const depMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(departureDateIso.trim());
  if (!depMatch) {
    throw new Error('Invalid departureDateIso format; expected YYYY-MM-DD');
  }

  const depYear = Number(depMatch[1]);
  const depMonth = Number(depMatch[2]) - 1;
  const depDay = Number(depMatch[3]);
  const departureUtc = new Date(Date.UTC(depYear, depMonth, depDay));

  // Add 6 calendar months in UTC, clamping end-of-month rollover cleanly
  const targetMonthIndex = depMonth + 6;
  const targetYear = depYear + Math.floor(targetMonthIndex / 12);
  const normalizedTargetMonth = targetMonthIndex % 12;
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, normalizedTargetMonth + 1, 0)
  ).getUTCDate();
  const minExpiryUtc = new Date(
    Date.UTC(targetYear, normalizedTargetMonth, Math.min(depDay, lastDayOfTargetMonth))
  );
  const requiredMinExpiryDate = minExpiryUtc.toISOString().slice(0, 10);

  if (!passportExpiryIso || !passportExpiryIso.trim()) {
    return {
      isValid: false,
      requiredMinExpiryDate,
      daysRemainingFromDeparture: null,
      reason: 'Chưa cập nhật ngày hết hạn hộ chiếu.',
    };
  }

  const expMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(passportExpiryIso.trim());
  if (!expMatch) {
    return {
      isValid: false,
      requiredMinExpiryDate,
      daysRemainingFromDeparture: null,
      reason: 'Định dạng ngày hết hạn hộ chiếu không hợp lệ (YYYY-MM-DD).',
    };
  }

  const expYear = Number(expMatch[1]);
  const expMonth = Number(expMatch[2]) - 1;
  const expDay = Number(expMatch[3]);
  const expiryUtc = new Date(Date.UTC(expYear, expMonth, expDay));

  if (
    expiryUtc.getUTCFullYear() !== expYear ||
    expiryUtc.getUTCMonth() !== expMonth ||
    expiryUtc.getUTCDate() !== expDay
  ) {
    return {
      isValid: false,
      requiredMinExpiryDate,
      daysRemainingFromDeparture: null,
      reason: 'Ngày hết hạn hộ chiếu không tồn tại trên lịch.',
    };
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemainingFromDeparture = Math.floor(
    (expiryUtc.getTime() - departureUtc.getTime()) / msPerDay
  );

  if (expiryUtc.getTime() < minExpiryUtc.getTime()) {
    return {
      isValid: false,
      requiredMinExpiryDate,
      daysRemainingFromDeparture,
      reason: `Hộ chiếu phải còn hạn tối thiểu đến ngày ${requiredMinExpiryDate} (đủ 6 tháng kể từ ngày khởi hành).`,
    };
  }

  return {
    isValid: true,
    requiredMinExpiryDate,
    daysRemainingFromDeparture,
  };
}

export function calculatePhase2DeadlineDate(
  departureDateIso: string,
  daysBefore: number
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(departureDateIso.trim());
  if (!match) return departureDateIso;
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  utc.setUTCDate(utc.getUTCDate() - Math.max(0, Math.floor(daysBefore)));
  return utc.toISOString().slice(0, 10);
}

/**
 * Neutralizes spreadsheet formula injection (CSV / Excel Injection) and applies RFC 4180 escaping.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Guard against leading formula characters (including after leading whitespace/control chars)
  const trimmedLeading = str.replace(/^[\u0000-\u0020]+/, '');
  if (
    trimmedLeading.length > 0 &&
    /^[=+\-@\t\r]/.test(trimmedLeading)
  ) {
    str = `'${str}`;
  } else if (/^[\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildUtf8BomCsv(
  headers: ReadonlyArray<string>,
  rows: ReadonlyArray<ReadonlyArray<unknown>>
): string {
  const lines: string[] = [headers.map((h) => sanitizeCsvCell(h)).join(',')];
  for (const row of rows) {
    lines.push(row.map((cell) => sanitizeCsvCell(cell)).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function normalizeVietnamesePhone(raw: string): string {
  const digitsOnly = raw.replace(/[\s().-]/g, '');
  if (digitsOnly.startsWith('+84')) {
    return `0${digitsOnly.slice(3)}`;
  }
  if (digitsOnly.startsWith('84') && digitsOnly.length >= 10) {
    return `0${digitsOnly.slice(2)}`;
  }
  return digitsOnly;
}

export function isValidVietnamesePhone(raw: string): boolean {
  const normalized = normalizeVietnamesePhone(raw);
  return /^0[1-9]\d{8,9}$/.test(normalized);
}

const BOOKING_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBookingCode(prefix = 'DP26'): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += BOOKING_CODE_ALPHABET[bytes[i] % BOOKING_CODE_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

export function buildZaloPrefillUrl(params: {
  coordinatorPhoneRaw: string;
  bookingCode: string;
  contactName: string;
  pilgrimCount: number;
}): { zaloUrl: string; prefillMessage: string } {
  const cleanPhone = normalizeVietnamesePhone(params.coordinatorPhoneRaw);
  const prefillMessage = `Kính chào Tịnh Thanh, tôi là ${params.contactName} vừa đăng ký hành hương Đất Phật 20/10–31/10/2026 (${params.pilgrimCount} người). Mã giữ chỗ của tôi là ${params.bookingCode}. Nhờ đoàn xác nhận và hướng dẫn đặt cọc Đợt 1 ạ.`;
  const zaloUrl = `https://zalo.me/${cleanPhone}`;
  return { zaloUrl, prefillMessage };
}

export function isSafePublicUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/api/v1/public/media/')
  ) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export type AllowedKycMime = 'image/jpeg' | 'image/png' | 'application/pdf';

export function detectAllowedKycDocument(
  bytes: Uint8Array,
  declaredMime: string
): { mime: AllowedKycMime; ext: 'jpg' | 'png' | 'pdf' } | null {
  if (bytes.length < 4) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    if (declaredMime === 'image/jpeg' || declaredMime === 'image/jpg' || !declaredMime) {
      return { mime: 'image/jpeg', ext: 'jpg' };
    }
  }

  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    if (declaredMime === 'image/png' || !declaredMime) {
      return { mime: 'image/png', ext: 'png' };
    }
  }

  // PDF: 25 50 44 46 (%PDF)
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    if (declaredMime === 'application/pdf' || !declaredMime) {
      return { mime: 'application/pdf', ext: 'pdf' };
    }
  }

  return null;
}
