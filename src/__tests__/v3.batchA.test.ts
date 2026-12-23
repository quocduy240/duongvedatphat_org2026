import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  GenerateVietQrUseCase,
  HandlePaymentWebhookUseCase,
} from '../application/paymentUseCases';
import {
  BuildVisaPackUseCase,
  VISA_PACK_MAX_BATCH_SIZE,
} from '../application/visaPackUseCases';
import type {
  AuditLogEntity,
  BookingEntity,
  PaymentEntity,
  PaymentWebhookEventEntity,
  PaymentWebhookProcessStatus,
  PilgrimDocumentEntity,
  PilgrimEntity,
  TourEntity,
  VisaPackPilgrimRecord,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  PaymentWebhookRepository,
  StoragePort,
  TelegramPort,
  TourRepository,
} from '../domain/repositories';
import {
  buildEmvCoVietQrPayload,
  buildVietQrImageUrl,
  calculateKycPurgeDeadline,
  extractBookingCodeFromTransferContent,
  sanitizeCsvCell,
  sanitizeZipEntryFilename,
} from '../domain/rules';
import { computeHmacSha256Hex } from '../infrastructure/crypto/webhookSignature';

const SAMPLE_TOUR: TourEntity = {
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
  updated_at: '2026-10-01T00:00:00.000Z',
};

function makeFakeBooking(overrides?: Partial<BookingEntity>): BookingEntity {
  return {
    id: 'bkg_001',
    tour_id: 'tour-dp26',
    booking_code: 'DP26-9A2B',
    contact_name: 'Nguyễn Văn An',
    contact_phone: '0912345678',
    normalized_phone: '0912345678',
    contact_email: 'an@example.com',
    pilgrim_count: 1,
    room_preference: 'shared',
    passport_status_note: 'Đủ hạn 6 tháng',
    special_note: '',
    total_amount_vnd: 25_000_000,
    paid_amount_vnd: 0,
    payment_status: 'unpaid',
    booking_status: 'pending',
    admin_note: '',
    created_at: '2026-09-01T00:00:00.000Z',
    updated_at: '2026-09-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('v3 Batch A — Regex tách mã DP26-XXXX từ nội dung chuyển khoản', () => {
  it('extracts canonical DP26-XXXX across common bank transfer formats and rejects invalid codes', () => {
    expect(extractBookingCodeFromTransferContent('CHUYEN KHOAN COC DP26-9A2B D1')).toBe(
      'DP26-9A2B'
    );
    expect(extractBookingCodeFromTransferContent('mbvcb 190388 dp26-7k4m dot 2')).toBe(
      'DP26-7K4M'
    );
    expect(extractBookingCodeFromTransferContent('IBFT DP26 8X3P HANH HUONG')).toBe(
      'DP26-8X3P'
    );
    expect(extractBookingCodeFromTransferContent('VCBFT20261001 DP264C9Q COC')).toBe(
      'DP26-4C9Q'
    );

    // Reject malformed lengths or embedded tokens
    expect(extractBookingCodeFromTransferContent('COC DP26-123 THIEU KY TU')).toBeNull();
    expect(extractBookingCodeFromTransferContent('COC DP26-12345 DU KY TU')).toBeNull();
    expect(extractBookingCodeFromTransferContent('XDP26-9A2B')).toBeNull();
    expect(extractBookingCodeFromTransferContent('CHUYEN KHOAN KHONG CO MA')).toBeNull();
  });
});

describe('v3 Batch A — VietQR Động (EMVCo & img.vietqr.io)', () => {
  it('generates Phase 1 and Phase 2 VietQR URL and EMVCo NAPAS 24/7 payload accurately', async () => {
    const booking = makeFakeBooking({ paid_amount_vnd: 0 });
    const fakeTourRepo = {
      getPrimaryTour: async () => SAMPLE_TOUR,
    } as unknown as TourRepository;
    const fakeBookingRepo = {
      findBookingByCodeAndPhone: async (code: string, phone: string) =>
        code === 'DP26-9A2B' && phone === '0912345678'
          ? { booking, pilgrims: [], payments: [], documents: [] }
          : null,
    } as unknown as BookingRepository;

    const vietQrUc = new GenerateVietQrUseCase(fakeTourRepo, fakeBookingRepo, {
      bankCode: '970436',
      accountNo: '0123456789',
      accountName: 'NGUYEN THANH CU SI',
    });

    const phase1Qr = await vietQrUc.generateForPublicBooking({
      bookingCode: 'DP26-9A2B',
      phone: '0912 345 678',
      phase: 'auto',
    });
    expect(phase1Qr.isBankConfigured).toBe(true);
    expect(phase1Qr.phase).toBe(1);
    expect(phase1Qr.amountVnd).toBe(15_000_000);
    expect(phase1Qr.addInfo).toBe('DP26-9A2B D1');
    expect(phase1Qr.qrImageUrl).toContain('https://img.vietqr.io/image/970436-0123456789-compact2.png');
    expect(phase1Qr.qrImageUrl).toContain('amount=15000000');
    expect(phase1Qr.emvQrPayload).toContain('A000000727');
    expect(phase1Qr.emvQrPayload).toContain('QRIBFTTA');
    expect(phase1Qr.emvQrPayload).toMatch(/6304[0-9A-F]{4}$/);

    // After Phase 1 paid -> auto switches to Phase 2 (10,000,000)
    booking.paid_amount_vnd = 15_000_000;
    const phase2Qr = await vietQrUc.generateForPublicBooking({
      bookingCode: 'DP26-9A2B',
      phone: '0912345678',
      phase: 'auto',
    });
    expect(phase2Qr.phase).toBe(2);
    expect(phase2Qr.amountVnd).toBe(10_000_000);
    expect(phase2Qr.addInfo).toBe('DP26-9A2B D2');

    const directUrl = buildVietQrImageUrl({
      bankCode: '970422',
      accountNo: '99998888',
      accountName: 'DOAN HANH HUONG',
      amountVnd: 15_000_000,
      addInfo: 'DP26-9A2B D1',
    });
    expect(directUrl).toContain('970422-99998888-compact2.png');
    const directEmv = buildEmvCoVietQrPayload({
      bankBin: '970422',
      accountNo: '99998888',
      amountVnd: 15_000_000,
      addInfo: 'DP26-9A2B D1',
    });
    expect(directEmv).toContain('5303704');
  });
});

describe('v3 Batch A — Webhook Đối Soát Idempotent & Telegram Alert', () => {
  it('verifies webhook secret/HMAC, credits once on duplicate external_tx_id, and routes unmatched transfers to manual_review', async () => {
    const webhookSecret = 'super-secret-webhook-key-2026-xyz';
    const booking = makeFakeBooking();
    const webhookStore = new Map<string, PaymentWebhookEventEntity>();
    const recordedPayments: PaymentEntity[] = [];
    const telegramMessages: string[] = [];
    let cacheDeletedCount = 0;

    const fakeWebhookRepo: PaymentWebhookRepository = {
      async insertIdempotentEvent(input) {
        const existing = webhookStore.get(input.external_tx_id);
        if (existing) {
          return { inserted: false, event: existing };
        }
        const event: PaymentWebhookEventEntity = {
          id: `whk_${webhookStore.size + 1}`,
          provider: input.provider,
          external_tx_id: input.external_tx_id,
          booking_code: input.booking_code,
          amount_vnd: input.amount_vnd,
          raw_payload_json: input.raw_payload_json,
          process_status: input.process_status,
          received_at: new Date().toISOString(),
        };
        webhookStore.set(input.external_tx_id, event);
        return { inserted: true, event };
      },
      async updateEventProcessStatus(eventId, status: PaymentWebhookProcessStatus, bookingCode) {
        for (const ev of webhookStore.values()) {
          if (ev.id === eventId) {
            ev.process_status = status;
            if (bookingCode !== undefined) ev.booking_code = bookingCode;
          }
        }
      },
      async listRecentEvents() {
        return Array.from(webhookStore.values());
      },
    };

    const fakeTourRepo = {
      getPrimaryTour: async () => SAMPLE_TOUR,
    } as unknown as TourRepository;

    const fakeBookingRepo = {
      findBookingByCode: async (code: string) => (code === booking.booking_code ? booking : null),
      recordPaymentAndUpdateBooking: async (input: {
        booking_id: string;
        phase: number;
        amount_vnd: number;
        method: string;
        reference_note: string;
        recorded_by_admin_id: string | null;
        paid_at: string;
        next_paid_amount_vnd: number;
        next_payment_status: 'unpaid' | 'partial' | 'paid';
      }) => {
        booking.paid_amount_vnd = input.next_paid_amount_vnd;
        booking.payment_status = input.next_payment_status;
        if (booking.booking_status === 'pending') {
          booking.booking_status = 'confirmed';
        }
        const payment: PaymentEntity = {
          id: `pay_${recordedPayments.length + 1}`,
          booking_id: input.booking_id,
          phase: input.phase,
          amount_vnd: input.amount_vnd,
          method: input.method,
          reference_note: input.reference_note,
          recorded_by_admin_id: input.recorded_by_admin_id,
          paid_at: input.paid_at,
          created_at: new Date().toISOString(),
        };
        recordedPayments.push(payment);
        return payment;
      },
    } as unknown as BookingRepository;

    const fakeCache = {
      delete: async () => {
        cacheDeletedCount += 1;
      },
    } as unknown as CachePort;

    const fakeTelegram: TelegramPort = {
      async sendOpsAlert(message: string) {
        telegramMessages.push(message);
        return { sent: true };
      },
    };

    const webhookUc = new HandlePaymentWebhookUseCase(
      fakeWebhookRepo,
      fakeTourRepo,
      fakeBookingRepo,
      fakeCache,
      fakeTelegram,
      webhookSecret
    );

    const tx1Body = JSON.stringify({
      gateway: 'Vietcombank',
      referenceCode: 'FT262750001122',
      transferType: 'in',
      transferAmount: 15_000_000,
      content: 'NGUYEN VAN AN DP26-9A2B D1',
    });

    // 1) Invalid secret must fail closed (401)
    await expect(
      webhookUc.handleInboundWebhook({
        rawBody: tx1Body,
        headers: { authorization: 'Apikey wrong-secret' },
      })
    ).rejects.toThrow();

    // 2) Valid HMAC-SHA256 signature credits Phase 1 (15tr)
    const hmacSig = await computeHmacSha256Hex(tx1Body, webhookSecret);
    const firstCall = await webhookUc.handleInboundWebhook({
      rawBody: tx1Body,
      headers: { hmacSignature: `sha256=${hmacSig}` },
    });
    expect(firstCall.outcomes[0].status).toBe('matched');
    expect(firstCall.outcomes[0].idempotent).toBe(false);
    expect(booking.paid_amount_vnd).toBe(15_000_000);
    expect(booking.payment_status).toBe('partial');
    expect(booking.booking_status).toBe('confirmed');
    expect(recordedPayments).toHaveLength(1);
    expect(telegramMessages).toHaveLength(1);
    expect(cacheDeletedCount).toBe(1);

    // 3) Replay EXACT same external_tx_id must be idempotent (NO double credit, NO duplicate Telegram)
    const replayCall = await webhookUc.handleInboundWebhook({
      rawBody: tx1Body,
      headers: { authorization: `Apikey ${webhookSecret}` },
    });
    expect(replayCall.outcomes[0].status).toBe('ignored_duplicate');
    expect(replayCall.outcomes[0].idempotent).toBe(true);
    expect(booking.paid_amount_vnd).toBe(15_000_000);
    expect(recordedPayments).toHaveLength(1);
    expect(telegramMessages).toHaveLength(1);

    // 4) Phase 2 transfer with new external_tx_id completes payment to 25tr -> paid
    const tx2Body = JSON.stringify({
      gateway: 'Vietcombank',
      referenceCode: 'FT262900009988',
      transferType: 'in',
      transferAmount: 10_000_000,
      content: 'DP26-9A2B D2 HOAN TAT',
    });
    const phase2Call = await webhookUc.handleInboundWebhook({
      rawBody: tx2Body,
      headers: { webhookSecret },
    });
    expect(phase2Call.outcomes[0].status).toBe('matched');
    expect(booking.paid_amount_vnd).toBe(25_000_000);
    expect(booking.payment_status).toBe('paid');
    expect(recordedPayments).toHaveLength(2);
    expect(recordedPayments[1].phase).toBe(2);

    // 5) Unmatched transfer without booking code -> manual_review + Telegram alert
    const unmatchedBody = JSON.stringify({
      gateway: 'MBBank',
      referenceCode: 'FT262900005555',
      transferType: 'in',
      transferAmount: 15_000_000,
      content: 'COC HANH HUONG QUEN GHI MA',
    });
    const unmatchedCall = await webhookUc.handleInboundWebhook({
      rawBody: unmatchedBody,
      headers: { secureToken: webhookSecret },
    });
    expect(unmatchedCall.outcomes[0].status).toBe('manual_review');
    expect(telegramMessages[telegramMessages.length - 1]).toContain('ĐỐI SOÁT THỦ CÔNG');
  });
});

describe('v3 Batch A — Visa Pack Builder (fflate zipSync), CSV Injection Guard & Audit Log', () => {
  it('builds valid ZIP with UTF-8 BOM CSV, neutralized formula cells, ASCII filenames, README report, audit log, and <=25 batch cap', async () => {
    expect(sanitizeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(sanitizeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(sanitizeCsvCell('-10+20')).toBe("'-10+20");
    expect(sanitizeCsvCell('@HYPERLINK("http://x")')).toBe(`"'@HYPERLINK(""http://x"")"`);
    expect(sanitizeZipEntryFilename(1, 'Nguyễn Văn Ánh / ../../etc', 'PASSPORT', 'jpg')).toBe(
      '01_NGUYEN_VAN_ANH_ETC_PASSPORT.jpg'
    );

    const booking = makeFakeBooking({ booking_code: 'DP26-7K4M', pilgrim_count: 2 });
    const pilgrim1: PilgrimEntity = {
      id: 'plg_1',
      booking_id: booking.id,
      full_name: 'Nguyễn Văn Ánh',
      dharma_name: '=CMD|calc',
      phone: '0912345678',
      date_of_birth: '1970-05-15',
      passport_number: 'C1234567',
      passport_expiry: '2028-06-01',
      india_visa_status: 'not_started',
      nepal_visa_status: 'not_started',
      dietary_note: null,
      health_note: '+HYPERLINK("http://evil.test")',
      created_at: '2026-09-01T00:00:00.000Z',
      updated_at: '2026-09-01T00:00:00.000Z',
    };
    const pilgrim2: PilgrimEntity = {
      id: 'plg_2',
      booking_id: booking.id,
      full_name: 'Trần Thị Điệp',
      dharma_name: 'Diệu Điệp',
      phone: '0988776655',
      date_of_birth: '1965-11-20',
      passport_number: 'C7654321',
      passport_expiry: '2027-02-01', // < 6 months from 2026-10-20!
      india_visa_status: 'not_started',
      nepal_visa_status: 'not_started',
      dietary_note: null,
      health_note: null,
      created_at: '2026-09-01T00:01:00.000Z',
      updated_at: '2026-09-01T00:01:00.000Z',
    };

    const passportDoc: PilgrimDocumentEntity = {
      id: 'doc_1',
      booking_id: booking.id,
      pilgrim_id: pilgrim1.id,
      doc_type: 'passport',
      r2_key: 'kyc/DP26-7K4M/passport-1.jpg',
      original_filename: 'ho-chieu.jpg',
      mime_type: 'image/jpeg',
      size_bytes: 5,
      uploaded_at: '2026-09-02T00:00:00.000Z',
    };
    const photoDoc: PilgrimDocumentEntity = {
      id: 'doc_2',
      booking_id: booking.id,
      pilgrim_id: pilgrim1.id,
      doc_type: 'portrait_4x6',
      r2_key: 'kyc/DP26-7K4M/photo-1.jpg',
      original_filename: 'anh4x6.jpg',
      mime_type: 'image/jpeg',
      size_bytes: 4,
      uploaded_at: '2026-09-02T00:00:00.000Z',
    };

    const records: VisaPackPilgrimRecord[] = [
      { booking, pilgrim: pilgrim1, documents: [passportDoc, photoDoc] },
      { booking, pilgrim: pilgrim2, documents: [passportDoc, photoDoc] },
    ];

    const fakePassportBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x01]);
    const fakePhotoBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xdb]);
    const auditLogs: Array<Omit<AuditLogEntity, 'id' | 'created_at'>> = [];

    const fakeTourRepo = {
      getPrimaryTour: async () => SAMPLE_TOUR,
    } as unknown as TourRepository;
    const fakeBookingRepo = {
      listPilgrimsWithDocumentsBatch: async () => ({
        totalPilgrims: records.length,
        items: records,
      }),
    } as unknown as BookingRepository;
    const fakeAdminRepo = {
      appendAuditLog: async (entry: Omit<AuditLogEntity, 'id' | 'created_at'>) => {
        auditLogs.push(entry);
      },
    } as unknown as AdminRepository;
    const fakeStorage = {
      getObjectBytes: async (key: string) => {
        if (key === passportDoc.r2_key) {
          return { bytes: fakePassportBytes, contentType: 'image/jpeg' };
        }
        if (key === photoDoc.r2_key) {
          return { bytes: fakePhotoBytes, contentType: 'image/jpeg' };
        }
        return null;
      },
    } as unknown as StoragePort;

    const visaPackUc = new BuildVisaPackUseCase(
      fakeTourRepo,
      fakeBookingRepo,
      fakeAdminRepo,
      fakeStorage
    );

    const adminSession = {
      sub: 'adm_1',
      email: 'nguyenthanh770353@gmail.com',
      name: 'Thanh Cư Sĩ',
      role: 'admin' as const,
      purpose: 'admin_session' as const,
      iat: 1000,
      exp: 9999999999,
    };

    // Enforce <= 25 batch size strictly
    await expect(
      visaPackUc.execute(adminSession, { batchSize: VISA_PACK_MAX_BATCH_SIZE + 1 }, '127.0.0.1')
    ).rejects.toThrow(/25/);

    const pack = await visaPackUc.execute(
      adminSession,
      { departureCode: 'DP26', part: 1, batchSize: 25 },
      '127.0.0.1'
    );

    expect(pack.filename).toMatch(/^VisaPack_DP26_\d{8}\.zip$/);
    expect(pack.summary.pilgrimsInBatch).toBe(2);
    expect(pack.summary.passportsIncluded).toBe(1);
    expect(pack.summary.photos4x6Included).toBe(1);
    expect(pack.summary.missingPassportNames).toHaveLength(1);
    expect(pack.summary.passportWarningEntries).toHaveLength(1);
    expect(pack.summary.passportWarningEntries[0].fullName).toBe('Trần Thị Điệp');

    // Unzip with fflate and verify contents
    const unzipped = unzipSync(pack.bytes);
    expect(Object.keys(unzipped)).toContain('00_DANH_SACH_DOAN.csv');
    expect(Object.keys(unzipped)).toContain('README_KIEM_TRA.txt');
    expect(Object.keys(unzipped)).toContain('passports/01_NGUYEN_VAN_ANH_PASSPORT.jpg');
    expect(Object.keys(unzipped)).toContain('photos_4x6/01_NGUYEN_VAN_ANH_4X6.jpg');
    expect(Array.from(unzipped['passports/01_NGUYEN_VAN_ANH_PASSPORT.jpg'])).toEqual(
      Array.from(fakePassportBytes)
    );

    const csvBytes = unzipped['00_DANH_SACH_DOAN.csv'];
    expect(Array.from(csvBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const csvText = strFromU8(csvBytes);
    expect(csvText).toContain("'=CMD|calc");
    expect(csvText).toContain("'+HYPERLINK(");

    const readmeText = strFromU8(unzipped['README_KIEM_TRA.txt']);
    expect(readmeText).toContain('Trần Thị Điệp');
    expect(readmeText).toContain('2027-04-20');

    // Verify audit log recorded
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0].action).toBe('EXPORT_VISA_PACK');
    expect(auditLogs[0].admin_user_id).toBe('adm_1');
  });
});

describe('v3 Batch A — Logic tính hạn xóa KYC sau chuyến đi (Post-Trip Privacy Purge)', () => {
  it('computes exact purgeAfterDate (end_date_solar + 60 days) and evaluates due status accurately', () => {
    // 2026-10-31 + 60 days -> 2026-12-30 (Nov has 30 days, Dec 30 = +60 days)
    const rule = calculateKycPurgeDeadline('2026-10-31', 60);
    expect(rule.purgeAfterDate).toBe('2026-12-30');
    expect(rule.isPurgeDue('2026-12-29T23:59:59.000Z')).toBe(false);
    expect(rule.isPurgeDue('2026-12-30T00:00:00.000Z')).toBe(true);
    expect(rule.isPurgeDue('2027-01-15T02:00:00.000Z')).toBe(true);

    const custom30 = calculateKycPurgeDeadline('2026-10-31', 30);
    expect(custom30.purgeAfterDate).toBe('2026-11-30');
    expect(custom30.isPurgeDue('2026-11-29T12:00:00.000Z')).toBe(false);
    expect(custom30.isPurgeDue('2026-11-30T00:00:01.000Z')).toBe(true);

    expect(() => calculateKycPurgeDeadline('2026-02-30', 60)).toThrow();
  });
});
