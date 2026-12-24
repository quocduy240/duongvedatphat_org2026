import { describe, expect, it } from 'vitest';
import { GoogleSheetsUseCases } from '../application/googleSheetsUseCases';
import { PublicUseCases } from '../application/publicUseCases';
import type { AuditLogEntity, BookingEntity, TourEntity } from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  BookingSheetRowPayload,
  CachePort,
  ContentRepository,
  EmailPort,
  GoogleSheetsPort,
  StoragePort,
  TourRepository,
} from '../domain/repositories';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';
import {
  mapBookingToSheetRow,
  normalizeSpreadsheetId,
  sanitizeSheetCellText,
  signGoogleServiceAccountJwt,
  WorkersGoogleSheetsAdapter,
} from '../infrastructure/google/googleSheetsService';

async function generateEphemeralTestPkcs8Pem(): Promise<string> {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  let binary = '';
  for (let i = 0; i < pkcs8.length; i++) binary += String.fromCharCode(pkcs8[i]);
  const b64 = btoa(binary);
  return `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----`;
}

describe('Google Sheets formatting, formula neutralization & Service Account RS256 signing', () => {
  it('extracts valid Spreadsheet IDs from raw IDs or full Google Sheets URLs and rejects invalid values', () => {
    expect(
      normalizeSpreadsheetId(
        'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz_12345/edit#gid=0'
      )
    ).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz_12345');
    expect(normalizeSpreadsheetId('1AbCdEfGhIjKlMnOpQrStUvWxYz_12345')).toBe(
      '1AbCdEfGhIjKlMnOpQrStUvWxYz_12345'
    );
    expect(normalizeSpreadsheetId('short')).toBe('');
    expect(normalizeSpreadsheetId('javascript:alert(1)')).toBe('');
  });

  it('neutralizes formula-injection prefixes on untrusted guest form fields', () => {
    expect(sanitizeSheetCellText('=IMPORTXML("http://evil.example","//a")')).toBe(
      '\'=IMPORTXML("http://evil.example","//a")'
    );
    expect(sanitizeSheetCellText('+cmd|calc')).toBe("'+cmd|calc");
    expect(sanitizeSheetCellText('Phật tử Minh Tâm')).toBe('Phật tử Minh Tâm');

    const row = mapBookingToSheetRow({
      bookingCode: 'DP26-ABCD',
      createdAtIso: '2026-09-10T08:00:00.000Z',
      departureCode: 'DP26',
      contactName: '=HYPERLINK("https://evil.example")',
      contactPhone: '0909123456',
      contactEmail: 'khach@gmail.com',
      pilgrimCount: 2,
      roomPreference: 'single',
      totalAmountVnd: 50_000_000,
      paidAmountVnd: 15_000_000,
      paymentStatus: 'partial',
      bookingStatus: 'confirmed',
      passportStatusNote: 'Đã có hộ chiếu',
      specialNote: '@SUM(A1:A5)',
      adminNote: '',
    });

    expect(row[0]).toBe('DP26-ABCD');
    expect(row[3]).toBe('\'=HYPERLINK("https://evil.example")');
    expect(row[7]).toBe('Phòng đơn');
    expect(row[10]).toBe('Đã cọc Đợt 1 (một phần)');
    expect(row[11]).toBe('Đã xác nhận');
    expect(row[13]).toBe("'@SUM(A1:A5)");
  });

  it('signs a valid RS256 Service Account JWT using Web Crypto API', async () => {
    const pem = await generateEphemeralTestPkcs8Pem();
    const jwt = await signGoogleServiceAccountJwt({
      serviceAccountEmail: 'sync-bot@test-project.iam.gserviceaccount.com',
      privateKeyPem: pem,
      nowEpochSeconds: 1_700_000_000,
    });
    const parts = jwt.split('.');
    expect(parts).toHaveLength(3);
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    expect(payload.iss).toBe('sync-bot@test-project.iam.gserviceaccount.com');
    expect(payload.aud).toBe('https://oauth2.googleapis.com/token');
    expect(payload.exp).toBe(1_700_003_600);
  });
});

describe('Public booking auto-sync to Google Sheets (non-blocking)', () => {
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
    max_seats: 30,
    coordinator_name: 'Tịnh Thanh',
    coordinator_phone: '0388 770 353',
    inclusions: [],
    exclusions: [],
    deposit_policy_markdown: '',
    pdf_url: '',
    status: 'open',
    updated_at: '2026-09-01T00:00:00.000Z',
  };

  function makePublicUc(googleSheets: GoogleSheetsPort) {
    const fakeTourRepo = { getPrimaryTour: async () => sampleTour } as unknown as TourRepository;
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
        id: 'bkg_200',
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
        created_at: '2026-09-12T08:00:00.000Z',
        updated_at: '2026-09-12T08:00:00.000Z',
      }),
    } as unknown as BookingRepository;
    const fakeCache: CachePort = {
      getJson: async () => null,
      putJson: async () => {},
      delete: async () => {},
      checkRateLimit: async () => ({ allowed: true, remaining: 4 }),
    };
    const fakeEmail: EmailPort = {
      sendBookingNotification: async () => ({ sent: true, provider: 'resend' }),
      sendAdminLoginOtp: async () => ({ sent: true, provider: 'resend' }),
    };

    return new PublicUseCases(
      fakeTourRepo,
      fakeBookingRepo,
      {} as ContentRepository,
      fakeCache,
      {} as StoragePort,
      { verifyToken: async () => true },
      '',
      fakeEmail,
      'thanhthatthanhphat@gmail.com',
      undefined,
      googleSheets
    );
  }

  it('appends newly created booking to Google Sheets automatically', async () => {
    const appended: BookingSheetRowPayload[] = [];
    const mockSheets = {
      isConfigured: () => true,
      appendBookingRow: async (row: BookingSheetRowPayload) => {
        appended.push(row);
        return { synced: true, updatedRange: "'Trang tính1'!A2:O2" };
      },
    } as unknown as GoogleSheetsPort;

    const uc = makePublicUc(mockSheets);
    const created = await uc.createBooking(
      {
        contact_name: 'Phật Tử Diệu Âm',
        contact_phone: '0912 345 678',
        contact_email: 'dieuam@gmail.com',
        pilgrim_count: 2,
        turnstile_token: 'ok',
      },
      '127.0.0.1'
    );

    expect(created.sheet_synced).toBe(true);
    expect(appended).toHaveLength(1);
    expect(appended[0].contactName).toBe('Phật Tử Diệu Âm');
    expect(appended[0].pilgrimCount).toBe(2);
  });

  it('keeps booking creation succeeding even if Google Sheets API fails transiently', async () => {
    const mockSheets = {
      isConfigured: () => true,
      appendBookingRow: async () => {
        throw new Error('Google Sheets temporary 503');
      },
    } as unknown as GoogleSheetsPort;

    const uc = makePublicUc(mockSheets);
    const created = await uc.createBooking(
      {
        contact_name: 'Phật Tử Tịnh Tâm',
        contact_phone: '0988 111 222',
        pilgrim_count: 1,
        turnstile_token: 'ok',
      },
      '127.0.0.1'
    );

    expect(created.booking_code).toMatch(/^DP26-/);
    expect(created.sheet_synced).toBe(false);
  });
});

describe('GoogleSheetsUseCases & Read-Only Viewer Sharing Enforcement', () => {
  const superAdmin: AdminJwtPayload = {
    sub: 'adm-super',
    email: 'thanhthatthanhphat@gmail.com',
    name: 'SuperAdmin',
    role: 'super_admin',
    purpose: 'admin_session',
    iat: 1000,
    exp: 9999999999,
  };

  const regularAdmin: AdminJwtPayload = {
    sub: 'adm-regular',
    email: 'nguyenthanh770353@gmail.com',
    name: 'Thanh Cư Sĩ',
    role: 'admin',
    purpose: 'admin_session',
    iat: 1000,
    exp: 9999999999,
  };

  it('backfills only missing bookings idempotently and enforces SuperAdmin role for read-only sharing & lock', async () => {
    const bookings: BookingEntity[] = [
      {
        id: 'b1',
        tour_id: 'tour-dp26',
        booking_code: 'DP26-1111',
        contact_name: 'Khách A',
        contact_phone: '0901111111',
        normalized_phone: '0901111111',
        contact_email: null,
        pilgrim_count: 1,
        room_preference: 'shared',
        passport_status_note: '',
        special_note: '',
        total_amount_vnd: 25_000_000,
        paid_amount_vnd: 0,
        payment_status: 'unpaid',
        booking_status: 'pending',
        admin_note: '',
        created_at: '2026-09-01T01:00:00Z',
        updated_at: '2026-09-01T01:00:00Z',
      },
      {
        id: 'b2',
        tour_id: 'tour-dp26',
        booking_code: 'DP26-2222',
        contact_name: 'Khách B',
        contact_phone: '0902222222',
        normalized_phone: '0902222222',
        contact_email: 'b@gmail.com',
        pilgrim_count: 2,
        room_preference: 'single',
        passport_status_note: '',
        special_note: '',
        total_amount_vnd: 50_000_000,
        paid_amount_vnd: 15_000_000,
        payment_status: 'partial',
        booking_status: 'confirmed',
        admin_note: '',
        created_at: '2026-09-02T01:00:00Z',
        updated_at: '2026-09-02T01:00:00Z',
      },
    ];

    const appendedBatches: BookingSheetRowPayload[][] = [];
    const grantedEmails: string[] = [];
    const auditLogs: Array<Omit<AuditLogEntity, 'id' | 'created_at'>> = [];

    const mockSheets: GoogleSheetsPort = {
      isConfigured: () => true,
      getConfigSummary: () => ({
        configured: true,
        serviceAccountEmail: 'sync@proj.iam.gserviceaccount.com',
        ownerEmail: 'thanhthatthanhphat@gmail.com',
        spreadsheetId: '1AbCdEfGhIjKlMnOpQrStUvWxYz_12345',
        spreadsheetUrl:
          'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz_12345/edit',
        sheetTabName: 'DangKy',
      }),
      inspectSpreadsheet: async () => ({
        configured: true,
        service_account_email: 'sync@proj.iam.gserviceaccount.com',
        owner_email: 'thanhthatthanhphat@gmail.com',
        spreadsheet_id: '1AbCdEfGhIjKlMnOpQrStUvWxYz_12345',
        spreadsheet_url:
          'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz_12345/edit',
        spreadsheet_title: 'Danh sách đăng ký',
        sheet_tab_name: 'DangKy',
        sheet_locked_read_only: true,
        connected: true,
      }),
      ensureHeaderAndProtection: async () => ({
        sheetTabName: 'DangKy',
        headerInitialized: false,
        protectionApplied: true,
      }),
      appendBookingRow: async () => ({ synced: true }),
      listExistingBookingCodes: async () => new Set(['DP26-1111']),
      appendMultipleBookingRows: async (rows) => {
        appendedBatches.push(rows);
        return { appendedCount: rows.length };
      },
      listReadOnlyViewers: async () => [],
      grantReadOnlyViewer: async (email) => {
        grantedEmails.push(email);
        return { id: 'perm_99', email, display_name: null, role: 'reader', type: 'user' };
      },
      revokeViewerPermission: async () => {},
    };

    const sheetsUc = new GoogleSheetsUseCases(
      mockSheets,
      {} as TourRepository,
      { listAllBookingsAcrossTours: async () => bookings } as unknown as BookingRepository,
      {
        appendAuditLog: async (e: Omit<AuditLogEntity, 'id' | 'created_at'>) => {
          auditLogs.push(e);
        },
      } as unknown as AdminRepository,
      {
        getJson: async () => null,
        putJson: async () => {},
        delete: async () => {},
        checkRateLimit: async () => ({ allowed: true, remaining: 5 }),
      }
    );

    const syncRes = await sheetsUc.syncMissingBookings(regularAdmin, '127.0.0.1');
    expect(syncRes.total_bookings).toBe(2);
    expect(syncRes.already_synced).toBe(1);
    expect(syncRes.newly_appended).toBe(1);
    expect(appendedBatches[0].map((r) => r.bookingCode)).toEqual(['DP26-2222']);

    // Regular admin cannot grant viewer or lock sheet
    await expect(
      sheetsUc.grantReadOnlyViewer(regularAdmin, 'viewer@gmail.com', '127.0.0.1')
    ).rejects.toThrow(/SuperAdmin/);
    await expect(
      sheetsUc.ensureHeaderAndReadOnlyLock(regularAdmin, '127.0.0.1')
    ).rejects.toThrow(/SuperAdmin/);

    // SuperAdmin grants strict read-only viewer
    const perm = await sheetsUc.grantReadOnlyViewer(superAdmin, 'Viewer@Gmail.com', '127.0.0.1');
    expect(perm.role).toBe('reader');
    expect(grantedEmails).toEqual(['viewer@gmail.com']);
    expect(auditLogs.some((l) => l.action === 'SHEETS_GRANT_READONLY_VIEWER')).toBe(true);
  });

  it('sends strictly role=reader to Drive API and blocks revoking owner or service account', async () => {
    const pem = await generateEphemeralTestPkcs8Pem();
    const capturedRequests: Array<{ url: string; method: string; body?: string }> = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';
      const body = typeof init?.body === 'string' ? init.body : undefined;
      capturedRequests.push({ url, method, body });

      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'mock-token', expires_in: 3600 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/permissions') && method === 'POST') {
        return new Response(
          JSON.stringify({
            id: 'perm_viewer_1',
            emailAddress: 'dongdao@gmail.com',
            role: 'reader',
            type: 'user',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/permissions') && method === 'GET') {
        return new Response(
          JSON.stringify({
            permissions: [
              {
                id: 'perm_owner',
                emailAddress: 'thanhthatthanhphat@gmail.com',
                role: 'owner',
                type: 'user',
              },
              {
                id: 'perm_sa',
                emailAddress: 'sync@proj.iam.gserviceaccount.com',
                role: 'writer',
                type: 'user',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 200 });
    };

    const adapter = new WorkersGoogleSheetsAdapter({
      serviceAccountEmail: 'sync@proj.iam.gserviceaccount.com',
      privateKeyPem: pem,
      spreadsheetId: '1AbCdEfGhIjKlMnOpQrStUvWxYz_12345',
      ownerEmail: 'thanhthatthanhphat@gmail.com',
      fetchImpl: mockFetch,
    });

    const added = await adapter.grantReadOnlyViewer('dongdao@gmail.com');
    expect(added.role).toBe('reader');
    const postPerm = capturedRequests.find((r) => r.method === 'POST' && r.url.includes('/permissions'));
    expect(postPerm?.body).toBeTruthy();
    const parsedBody = JSON.parse(postPerm!.body!);
    expect(parsedBody).toEqual({
      type: 'user',
      role: 'reader',
      emailAddress: 'dongdao@gmail.com',
    });

    // Cannot revoke owner or service account
    await expect(adapter.revokeViewerPermission('perm_owner')).rejects.toThrow(/chủ sở hữu/);
    await expect(adapter.revokeViewerPermission('perm_sa')).rejects.toThrow(/chủ sở hữu/);
  });
});
