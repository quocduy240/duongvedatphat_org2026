import type {
  BookingEntity,
  CrmContactBookingRef,
  CrmContactsOverview,
  CrmContactSummary,
  PaymentStatus,
} from './entities';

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

export type PassportValidityStatus = 'missing' | 'valid' | 'expiring_soon' | 'invalid_format';

export interface PassportValidityResult {
  isValid: boolean;
  status: PassportValidityStatus;
  message: string;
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
    const msg = 'Chưa cập nhật ngày hết hạn hộ chiếu.';
    return {
      isValid: false,
      status: 'missing',
      message: msg,
      requiredMinExpiryDate,
      daysRemainingFromDeparture: null,
      reason: msg,
    };
  }

  const expMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(passportExpiryIso.trim());
  if (!expMatch) {
    const msg = 'Định dạng ngày hết hạn hộ chiếu không hợp lệ (YYYY-MM-DD).';
    return {
      isValid: false,
      status: 'invalid_format',
      message: msg,
      requiredMinExpiryDate,
      daysRemainingFromDeparture: null,
      reason: msg,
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
    const msg = 'Ngày hết hạn hộ chiếu không tồn tại trên lịch.';
    return {
      isValid: false,
      status: 'invalid_format',
      message: msg,
      requiredMinExpiryDate,
      daysRemainingFromDeparture: null,
      reason: msg,
    };
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemainingFromDeparture = Math.floor(
    (expiryUtc.getTime() - departureUtc.getTime()) / msPerDay
  );

  if (expiryUtc.getTime() < minExpiryUtc.getTime()) {
    const msg = `Hộ chiếu phải còn hạn tối thiểu đến ngày ${requiredMinExpiryDate} (đủ 6 tháng kể từ ngày khởi hành).`;
    return {
      isValid: false,
      status: 'expiring_soon',
      message: msg,
      requiredMinExpiryDate,
      daysRemainingFromDeparture,
      reason: msg,
    };
  }

  return {
    isValid: true,
    status: 'valid',
    message: `Đủ điều kiện xuất nhập cảnh (còn hạn đến ${passportExpiryIso.trim()}).`,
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

export function normalizeEmailAddress(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmailAddress(raw: string): boolean {
  const cleaned = normalizeEmailAddress(raw);
  if (!cleaned || cleaned.length > 254) return false;
  // Block header injection / control characters / whitespace
  if (/[\r\n\t\s\u0000-\u001f\u007f]/.test(cleaned)) return false;
  const parts = cleaned.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !domain || domain.length > 253) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain);
}

export function generateSecureTokenHex(byteLength = 24): string {
  const safeLen = Math.max(16, Math.min(64, Math.floor(byteLength)));
  const bytes = new Uint8Array(safeLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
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
  solarDatesLabel?: string;
}): { zaloUrl: string; prefillMessage: string } {
  const cleanPhone = normalizeVietnamesePhone(params.coordinatorPhoneRaw);
  const datesLabel = params.solarDatesLabel?.trim() || 'Đầu Xuân 2027 (02/03–14/03/2027)';
  const prefillMessage = `Kính chào Tịnh Thanh, tôi là ${params.contactName} vừa đăng ký hành hương Đất Phật ${datesLabel} (${params.pilgrimCount} người). Mã giữ chỗ của tôi là ${params.bookingCode}. Nhờ đoàn xác nhận và hướng dẫn đặt cọc Đợt 1 ạ.`;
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

/**
 * Extracts a canonical booking code (e.g. DP26-9A2B) from bank transfer content.
 * Supports standard hyphenated format (DP26-9A2B) as well as bank-stripped separators (DP26 9A2B, DP269A2B).
 */
export function extractBookingCodeFromTransferContent(
  content: string | null | undefined,
  prefix = 'DP26'
): string | null {
  if (!content) return null;
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(?:^|[^A-Z0-9])${escapedPrefix}[-_\\s]?([A-Z0-9]{4})(?=$|[^A-Z0-9])`,
    'i'
  );
  const match = pattern.exec(content);
  if (!match) return null;
  return `${prefix.toUpperCase()}-${match[1].toUpperCase()}`;
}

export function isBankConfigReady(bankCode: string, accountNo: string): boolean {
  const cleanCode = bankCode.trim();
  const cleanAcct = accountNo.trim();
  if (!cleanCode || !cleanAcct) return false;
  if (cleanCode.startsWith('REPLACE_') || cleanAcct.startsWith('REPLACE_')) return false;
  return /^[A-Za-z0-9]{2,16}$/.test(cleanCode) && /^[A-Za-z0-9]{4,32}$/.test(cleanAcct);
}

/**
 * Builds the compact VietQR image URL (img.vietqr.io) without calling any external API.
 */
export function buildVietQrImageUrl(params: {
  bankCode: string;
  accountNo: string;
  accountName: string;
  amountVnd: number;
  addInfo: string;
}): string {
  const cleanBank = encodeURIComponent(params.bankCode.trim());
  const cleanAccount = encodeURIComponent(params.accountNo.trim());
  const search = new URLSearchParams();
  const amount = Math.max(0, Math.floor(params.amountVnd));
  if (amount > 0) {
    search.set('amount', String(amount));
  }
  const safeInfo = params.addInfo.trim().slice(0, 50);
  if (safeInfo) {
    search.set('addInfo', safeInfo);
  }
  const safeName = params.accountName.trim().slice(0, 70);
  if (safeName) {
    search.set('accountName', safeName);
  }
  return `https://img.vietqr.io/image/${cleanBank}-${cleanAccount}-compact2.png?${search.toString()}`;
}

function formatTlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Builds a standards-compliant EMVCo / NAPAS 24/7 VietQR payload string (QRIBFTTA) with CRC16-CCITT.
 * Works 100% locally in Cloudflare Workers with zero network calls.
 */
export function buildEmvCoVietQrPayload(params: {
  bankBin: string;
  accountNo: string;
  amountVnd: number;
  addInfo: string;
}): string {
  const cleanBin = params.bankBin.replace(/[^0-9A-Za-z]/g, '').slice(0, 12);
  const cleanAccount = params.accountNo.replace(/[^0-9A-Za-z]/g, '').slice(0, 32);
  const amount = Math.max(0, Math.floor(params.amountVnd));
  const cleanInfo = stripVietnameseDiacritics(params.addInfo)
    .replace(/[^A-Za-z0-9 \-_]/g, '')
    .trim()
    .slice(0, 50);

  const beneficiary = formatTlv('00', cleanBin) + formatTlv('01', cleanAccount);
  const merchantAccountInfo =
    formatTlv('00', 'A000000727') +
    formatTlv('01', beneficiary) +
    formatTlv('02', 'QRIBFTTA');

  const parts: string[] = [
    formatTlv('00', '01'),
    formatTlv('01', amount > 0 ? '12' : '11'),
    formatTlv('38', merchantAccountInfo),
    formatTlv('53', '704'),
  ];

  if (amount > 0) {
    parts.push(formatTlv('54', String(amount)));
  }
  parts.push(formatTlv('58', 'VN'));

  if (cleanInfo) {
    parts.push(formatTlv('62', formatTlv('08', cleanInfo)));
  }

  const bodyWithCrcTag = `${parts.join('')}6304`;
  return `${bodyWithCrcTag}${crc16CcittFalse(bodyWithCrcTag)}`;
}

export interface KycPurgeDeadlineResult {
  tripEndDate: string;
  retentionDays: number;
  purgeAfterDate: string;
  isPurgeDue: (nowIso?: string) => boolean;
}

/**
 * Computes the post-trip KYC deletion deadline (trip end_date_solar + retentionDays, default 60 days).
 * KYC images and full passport numbers become eligible for purge on or after purgeAfterDate (UTC).
 */
export function calculateKycPurgeDeadline(
  tripEndDateSolar: string,
  retentionDays = 60
): KycPurgeDeadlineResult {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tripEndDateSolar.trim());
  if (!match) {
    throw new Error('Invalid tripEndDateSolar format; expected YYYY-MM-DD');
  }

  const safeDays = Math.max(0, Math.floor(retentionDays));
  const endUtc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (
    endUtc.getUTCFullYear() !== Number(match[1]) ||
    endUtc.getUTCMonth() !== Number(match[2]) - 1 ||
    endUtc.getUTCDate() !== Number(match[3])
  ) {
    throw new Error('Invalid calendar date for tripEndDateSolar');
  }

  const purgeUtc = new Date(endUtc.getTime() + safeDays * 24 * 60 * 60 * 1000);
  const purgeAfterDate = purgeUtc.toISOString().slice(0, 10);

  return {
    tripEndDate: tripEndDateSolar.trim(),
    retentionDays: safeDays,
    purgeAfterDate,
    isPurgeDue(nowIso?: string): boolean {
      const refDate = nowIso ? new Date(nowIso) : new Date();
      if (Number.isNaN(refDate.getTime())) {
        throw new Error('Invalid nowIso timestamp');
      }
      const refDayIso = refDate.toISOString().slice(0, 10);
      return refDayIso >= purgeAfterDate;
    },
  };
}

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/**
 * Generates an ASCII-only, cross-platform safe ZIP entry filename (no diacritics, no path traversal).
 * Example: sanitizeZipEntryFilename(1, 'Nguyễn Văn Á', 'PASSPORT', 'jpg') -> '01_NGUYEN_VAN_A_PASSPORT.jpg'
 */
export function sanitizeZipEntryFilename(
  index: number,
  fullName: string,
  suffix: string,
  ext: string
): string {
  const safeIndex = String(Math.max(1, Math.floor(index))).padStart(2, '0');
  const asciiName = stripVietnameseDiacritics(fullName)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'HANH_GIA';
  const safeSuffix = stripVietnameseDiacritics(suffix)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20) || 'FILE';
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'bin';
  return `${safeIndex}_${asciiName}_${safeSuffix}.${safeExt}`;
}

export function maskPassportNumber(passportNumber: string | null | undefined): string {
  if (!passportNumber) return '';
  const cleaned = passportNumber.trim();
  if (cleaned.length <= 4) return '****';
  return `${'*'.repeat(cleaned.length - 4)}${cleaned.slice(-4)}`;
}

export interface SafePublicMediaResolution {
  r2Key: string;
  contentType: string;
  fallbackAssetPath: string;
}

const BROCHURE_FALLBACK_MAP: Record<string, string> = {
  'Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf':
    '/assets/aistudio/Hanh_Huong_An_Do_Nepal_12N_Infographic_fd16399f.pdf',
};

/**
 * Strictly allowlists public R2 media paths (images/* and brochure/*) to prevent
 * path traversal or unauthorized access to private prefixes such as kyc/ or backups/.
 */
export function resolveSafePublicMediaPath(subpath: string): SafePublicMediaResolution | null {
  const clean = subpath.replace(/^\/+/, '').trim();
  if (!clean || clean.includes('..') || clean.includes('\\') || clean.includes('\0')) {
    return null;
  }

  const imageMatch = /^images\/([a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp))$/i.exec(clean);
  if (imageMatch) {
    const filename = imageMatch[1];
    const ext = imageMatch[2].toLowerCase();
    const contentType =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    return {
      r2Key: `public/images/${filename}`,
      contentType,
      fallbackAssetPath: `/src/assets/images/${filename}`,
    };
  }

  const brochureMatch = /^brochure\/([a-zA-Z0-9_-]+\.pdf)$/i.exec(clean);
  if (brochureMatch) {
    const filename = brochureMatch[1];
    return {
      r2Key: `public/brochure/${filename}`,
      contentType: 'application/pdf',
      fallbackAssetPath:
        BROCHURE_FALLBACK_MAP[filename] ?? `/assets/aistudio/${filename}`,
    };
  }

  return null;
}

export function normalizeDepartureCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function isValidDepartureCode(code: string): boolean {
  return /^[A-Z0-9]{3,12}$/.test(code);
}

export function isValidIsoCalendarDate(iso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month &&
    date.getUTCDate() === day
  );
}

export function formatSolarDateRangeLabel(startIso: string, endIso: string): string {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startIso.trim());
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endIso.trim());
  if (!s || !e) return `${startIso} – ${endIso}`;
  if (s[1] === e[1]) {
    return `${s[3]}/${s[2]} – ${e[3]}/${e[2]}/${e[1]} (DL)`;
  }
  return `${s[3]}/${s[2]}/${s[1]} – ${e[3]}/${e[2]}/${e[1]} (DL)`;
}

export function isValidBookingCode(code: string): boolean {
  return /^[A-Z0-9]{3,12}-[A-Z0-9]{4}$/.test(code.trim().toUpperCase());
}

export function extractDepartureCodeFromBookingCode(bookingCode: string): string {
  const idx = bookingCode.indexOf('-');
  if (idx > 0) return bookingCode.slice(0, idx).toUpperCase();
  return 'DP26';
}

/**
 * Pure CRM contact aggregator: merges bookings across all departures by normalized Vietnamese
 * phone number (+84 / 84 / 0 formats collapse to canonical 0xxxxxxxxx), tracks returning pilgrims,
 * and computes lifetime committed & paid contributions excluding cancelled bookings.
 */
export function aggregateCrmContactsByPhone(
  bookings: ReadonlyArray<BookingEntity>
): CrmContactsOverview {
  const grouped = new Map<
    string,
    {
      normalized_phone: string;
      display_phone: string;
      primary_name: string;
      email: string | null;
      trip_count: number;
      cancelled_count: number;
      total_pilgrims: number;
      total_committed_vnd: number;
      total_paid_vnd: number;
      first_booking_at: string;
      last_booking_at: string;
      bookings: CrmContactBookingRef[];
    }
  >();

  let totalActiveBookings = 0;
  let totalPaidVnd = 0;
  let totalCommittedVnd = 0;

  // Sort oldest-to-newest so latest contact_name / display_phone wins naturally
  const chronological = [...bookings].sort((a, b) => a.created_at.localeCompare(b.created_at));

  for (const b of chronological) {
    const key = normalizeVietnamesePhone(b.normalized_phone || b.contact_phone);
    if (!key) continue;

    const depCode = extractDepartureCodeFromBookingCode(b.booking_code);
    const ref: CrmContactBookingRef = {
      booking_id: b.id,
      booking_code: b.booking_code,
      departure_code: depCode,
      tour_id: b.tour_id,
      pilgrim_count: b.pilgrim_count,
      total_amount_vnd: b.total_amount_vnd,
      paid_amount_vnd: b.paid_amount_vnd,
      booking_status: b.booking_status,
      payment_status: b.payment_status,
      created_at: b.created_at,
    };

    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        normalized_phone: key,
        display_phone: b.contact_phone || key,
        primary_name: b.contact_name,
        email: b.contact_email,
        trip_count: 0,
        cancelled_count: 0,
        total_pilgrims: 0,
        total_committed_vnd: 0,
        total_paid_vnd: 0,
        first_booking_at: b.created_at,
        last_booking_at: b.created_at,
        bookings: [],
      };
      grouped.set(key, entry);
    } else {
      if (b.contact_name) entry.primary_name = b.contact_name;
      if (b.contact_phone) entry.display_phone = b.contact_phone;
      if (b.contact_email) entry.email = b.contact_email;
      if (b.created_at < entry.first_booking_at) entry.first_booking_at = b.created_at;
      if (b.created_at > entry.last_booking_at) entry.last_booking_at = b.created_at;
    }

    entry.bookings.push(ref);

    if (b.booking_status === 'cancelled') {
      entry.cancelled_count += 1;
    } else {
      entry.trip_count += 1;
      entry.total_pilgrims += Math.max(0, b.pilgrim_count);
      entry.total_committed_vnd += Math.max(0, b.total_amount_vnd);
      entry.total_paid_vnd += Math.max(0, b.paid_amount_vnd);

      totalActiveBookings += 1;
      totalCommittedVnd += Math.max(0, b.total_amount_vnd);
      totalPaidVnd += Math.max(0, b.paid_amount_vnd);
    }
  }

  const contacts: CrmContactSummary[] = Array.from(grouped.values())
    .map((item) => ({
      ...item,
      is_returning_pilgrim: item.trip_count >= 2,
      bookings: [...item.bookings].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    }))
    .sort((a, b) => {
      if (b.total_paid_vnd !== a.total_paid_vnd) return b.total_paid_vnd - a.total_paid_vnd;
      if (b.trip_count !== a.trip_count) return b.trip_count - a.trip_count;
      return b.last_booking_at.localeCompare(a.last_booking_at);
    });

  const returningContacts = contacts.filter((c) => c.is_returning_pilgrim).length;

  return {
    total_unique_contacts: contacts.length,
    returning_contacts: returningContacts,
    total_active_bookings: totalActiveBookings,
    total_paid_vnd: totalPaidVnd,
    total_committed_vnd: totalCommittedVnd,
    contacts,
  };
}

