import type { BookingEntity } from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  BookingSheetRowPayload,
  CachePort,
  GoogleSheetStatusInfo,
  GoogleSheetViewerPermission,
  GoogleSheetsPort,
  TourRepository,
} from '../domain/repositories';
import { isValidEmailAddress, normalizeEmailAddress } from '../domain/rules';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';
import { DomainError } from './publicUseCases';

export const SHEETS_LAST_SYNC_KV_KEY = 'sheets:last_sync';

export interface SheetLastSyncTelemetry {
  last_synced_at: string;
  booking_code: string;
  synced: boolean;
  error?: string;
}

export interface GoogleSheetsAdminOverview {
  status: GoogleSheetStatusInfo;
  last_sync: SheetLastSyncTelemetry | null;
  total_bookings_in_db: number;
  viewers: GoogleSheetViewerPermission[];
  viewers_error?: string;
}

export function extractDepartureCodeFromBookingCode(bookingCode: string): string {
  const idx = bookingCode.indexOf('-');
  return idx > 0 ? bookingCode.slice(0, idx).toUpperCase() : 'DP26';
}

export function bookingEntityToSheetRow(booking: BookingEntity): BookingSheetRowPayload {
  return {
    bookingCode: booking.booking_code,
    createdAtIso: booking.created_at,
    departureCode: extractDepartureCodeFromBookingCode(booking.booking_code),
    contactName: booking.contact_name,
    contactPhone: booking.contact_phone,
    contactEmail: booking.contact_email,
    pilgrimCount: booking.pilgrim_count,
    roomPreference: booking.room_preference,
    totalAmountVnd: booking.total_amount_vnd,
    paidAmountVnd: booking.paid_amount_vnd,
    paymentStatus: booking.payment_status,
    bookingStatus: booking.booking_status,
    passportStatusNote: booking.passport_status_note,
    specialNote: booking.special_note,
    adminNote: booking.admin_note,
  };
}

export class GoogleSheetsUseCases {
  constructor(
    private readonly googleSheets: GoogleSheetsPort,
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly adminRepo: AdminRepository,
    private readonly cache: CachePort
  ) {}

  private requireSuperAdmin(admin: AdminJwtPayload): void {
    if (admin.role !== 'super_admin') {
      throw new DomainError(
        'Chỉ SuperAdmin mới có quyền quản lý khóa bảo vệ và chia sẻ quyền đọc Google Sheet.',
        403
      );
    }
  }

  private async listAllBookingsInSystem(): Promise<BookingEntity[]> {
    if (typeof this.bookingRepo.listAllBookingsAcrossTours === 'function') {
      return this.bookingRepo.listAllBookingsAcrossTours();
    }
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) return [];
    return this.bookingRepo.listAllBookings(tour.id);
  }

  async getOverview(): Promise<GoogleSheetsAdminOverview> {
    const [status, lastSync, allBookings] = await Promise.all([
      this.googleSheets.inspectSpreadsheet(),
      this.cache.getJson<SheetLastSyncTelemetry>(SHEETS_LAST_SYNC_KV_KEY),
      this.listAllBookingsInSystem(),
    ]);

    let viewers: GoogleSheetViewerPermission[] = [];
    let viewersError: string | undefined;
    if (status.configured && status.connected) {
      try {
        viewers = await this.googleSheets.listReadOnlyViewers();
      } catch (err) {
        viewersError =
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách người được chia sẻ (cần bật Google Drive API).';
      }
    }

    return {
      status,
      last_sync: lastSync,
      total_bookings_in_db: allBookings.length,
      viewers,
      viewers_error: viewersError,
    };
  }

  async ensureHeaderAndReadOnlyLock(
    admin: AdminJwtPayload,
    remoteIp: string | null
  ): Promise<{
    sheet_tab_name: string;
    header_initialized: boolean;
    protection_applied: boolean;
  }> {
    this.requireSuperAdmin(admin);
    if (!this.googleSheets.isConfigured()) {
      throw new DomainError(
        'Chưa cấu hình Google Sheets trên Cloudflare Workers (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, GOOGLE_SHEET_ID).',
        503
      );
    }

    const res = await this.googleSheets.ensureHeaderAndProtection();
    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'SHEETS_LOCK_READ_ONLY',
      target_type: 'google_sheet',
      target_id: this.googleSheets.getConfigSummary().spreadsheetId ?? 'sheet',
      metadata_json: JSON.stringify(res),
      ip_address: remoteIp,
    });

    return {
      sheet_tab_name: res.sheetTabName,
      header_initialized: res.headerInitialized,
      protection_applied: res.protectionApplied,
    };
  }

  async syncMissingBookings(
    admin: AdminJwtPayload,
    remoteIp: string | null
  ): Promise<{
    total_bookings: number;
    already_synced: number;
    newly_appended: number;
  }> {
    if (!this.googleSheets.isConfigured()) {
      throw new DomainError(
        'Chưa cấu hình Google Sheets trên Cloudflare Workers (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, GOOGLE_SHEET_ID).',
        503
      );
    }

    const [allBookings, existingCodes] = await Promise.all([
      this.listAllBookingsInSystem(),
      this.googleSheets.listExistingBookingCodes(),
    ]);

    // Chronological order (oldest first) so the spreadsheet reads top-to-bottom cleanly
    const ordered = [...allBookings].sort((a, b) =>
      a.created_at.localeCompare(b.created_at)
    );
    const missing = ordered.filter(
      (b) => !existingCodes.has(b.booking_code.trim().toUpperCase())
    );

    let newlyAppended = 0;
    if (missing.length > 0) {
      const result = await this.googleSheets.appendMultipleBookingRows(
        missing.map(bookingEntityToSheetRow)
      );
      newlyAppended = result.appendedCount;

      const lastBooking = missing[missing.length - 1];
      await this.cache.putJson(
        SHEETS_LAST_SYNC_KV_KEY,
        {
          last_synced_at: new Date().toISOString(),
          booking_code: lastBooking.booking_code,
          synced: true,
        } satisfies SheetLastSyncTelemetry,
        60 * 60 * 24 * 30
      );
    }

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'SHEETS_BACKFILL_SYNC',
      target_type: 'google_sheet',
      target_id: this.googleSheets.getConfigSummary().spreadsheetId ?? 'sheet',
      metadata_json: JSON.stringify({
        total_bookings: allBookings.length,
        already_synced: allBookings.length - missing.length,
        newly_appended: newlyAppended,
      }),
      ip_address: remoteIp,
    });

    return {
      total_bookings: allBookings.length,
      already_synced: allBookings.length - missing.length,
      newly_appended: newlyAppended,
    };
  }

  async grantReadOnlyViewer(
    admin: AdminJwtPayload,
    rawEmail: string,
    remoteIp: string | null
  ): Promise<GoogleSheetViewerPermission> {
    this.requireSuperAdmin(admin);
    if (!this.googleSheets.isConfigured()) {
      throw new DomainError(
        'Chưa cấu hình Google Sheets trên Cloudflare Workers.',
        503
      );
    }

    const cleanEmail = normalizeEmailAddress(rawEmail ?? '');
    if (!isValidEmailAddress(cleanEmail)) {
      throw new DomainError('Địa chỉ email người được chia sẻ không hợp lệ.', 400);
    }

    const cfg = this.googleSheets.getConfigSummary();
    if (
      cleanEmail === cfg.ownerEmail ||
      (cfg.serviceAccountEmail && cleanEmail === cfg.serviceAccountEmail.toLowerCase())
    ) {
      throw new DomainError(
        'Email này là chủ sở hữu hoặc tài khoản đồng bộ hệ thống, đã có quyền sẵn.',
        400
      );
    }

    const permission = await this.googleSheets.grantReadOnlyViewer(cleanEmail);
    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'SHEETS_GRANT_READONLY_VIEWER',
      target_type: 'google_sheet',
      target_id: permission.id,
      metadata_json: JSON.stringify({ email: cleanEmail, role: 'reader' }),
      ip_address: remoteIp,
    });
    return permission;
  }

  async revokeViewerPermission(
    admin: AdminJwtPayload,
    permissionId: string,
    remoteIp: string | null
  ): Promise<void> {
    this.requireSuperAdmin(admin);
    if (!this.googleSheets.isConfigured()) {
      throw new DomainError(
        'Chưa cấu hình Google Sheets trên Cloudflare Workers.',
        503
      );
    }

    await this.googleSheets.revokeViewerPermission(permissionId);
    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'SHEETS_REVOKE_VIEWER',
      target_type: 'google_sheet',
      target_id: permissionId,
      metadata_json: JSON.stringify({ permission_id: permissionId }),
      ip_address: remoteIp,
    });
  }
}
