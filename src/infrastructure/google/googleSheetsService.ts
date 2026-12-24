import type {
  BookingSheetRowPayload,
  GoogleSheetStatusInfo,
  GoogleSheetViewerPermission,
  GoogleSheetsPort,
} from '../../domain/repositories';

const GOOGLE_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/files';

// Scopes for Service Account editing the shared spreadsheet and managing strictly read-only viewers
const SERVICE_ACCOUNT_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive',
].join(' ');

export const DEFAULT_SHEET_OWNER_EMAIL = 'thanhthatthanhphat@gmail.com';
export const SHEET_PROTECTION_DESCRIPTION =
  'Đường Về Đất Phật — Khóa chỉ đọc (chỉ chủ sở hữu & hệ thống đăng ký được cập nhật)';

export const BOOKING_SHEET_HEADERS = [
  'Mã giữ chỗ',
  'Thời gian đăng ký (VN)',
  'Mã đợt',
  'Họ tên / Pháp danh',
  'Số điện thoại / Zalo',
  'Email liên hệ',
  'Số người',
  'Loại phòng',
  'Tổng chi phí (VNĐ)',
  'Đã thanh toán (VNĐ)',
  'Trạng thái cọc',
  'Trạng thái phiếu',
  'Tình trạng hộ chiếu',
  'Ghi chú từ khách',
  'Ghi chú Ban Tổ Chức',
] as const;

const textEncoder = new TextEncoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function stringToBase64Url(input: string): string {
  return bytesToBase64Url(textEncoder.encode(input));
}

/**
 * Neutralizes spreadsheet formula prefixes (=, +, -, @, tab, CR) on untrusted public inputs
 * as defense-in-depth alongside valueInputOption=RAW.
 */
export function sanitizeSheetCellText(raw: string | null | undefined, maxLen = 500): string {
  if (!raw) return '';
  const cleaned = String(raw)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, maxLen);
  if (!cleaned) return '';
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

export function formatVietnamTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}

const PAYMENT_STATUS_VI: Record<string, string> = {
  unpaid: 'Chưa đóng cọc',
  partial: 'Đã cọc Đợt 1 (một phần)',
  paid: 'Đã hoàn tất 100%',
  deposit_1_paid: 'Đã cọc Đợt 1',
  fully_paid: 'Đã hoàn tất 100%',
  refunded: 'Đã hoàn trả',
};

const BOOKING_STATUS_VI: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  cancelled: 'Đã hủy',
  waitlist: 'Danh sách chờ',
};

export function mapBookingToSheetRow(payload: BookingSheetRowPayload): string[] {
  return [
    sanitizeSheetCellText(payload.bookingCode, 40),
    formatVietnamTimestamp(payload.createdAtIso),
    sanitizeSheetCellText(payload.departureCode || 'DP26', 24),
    sanitizeSheetCellText(payload.contactName, 140),
    sanitizeSheetCellText(payload.contactPhone, 40),
    sanitizeSheetCellText(payload.contactEmail, 160),
    String(Math.max(1, Math.floor(Number(payload.pilgrimCount) || 1))),
    payload.roomPreference === 'single' ? 'Phòng đơn' : 'Phòng ghép',
    String(Math.max(0, Math.round(Number(payload.totalAmountVnd) || 0))),
    String(Math.max(0, Math.round(Number(payload.paidAmountVnd) || 0))),
    PAYMENT_STATUS_VI[payload.paymentStatus] ?? sanitizeSheetCellText(payload.paymentStatus, 40),
    BOOKING_STATUS_VI[payload.bookingStatus] ?? sanitizeSheetCellText(payload.bookingStatus, 40),
    sanitizeSheetCellText(payload.passportStatusNote, 300),
    sanitizeSheetCellText(payload.specialNote, 1000),
    sanitizeSheetCellText(payload.adminNote, 1000),
  ];
}

/**
 * Extracts a clean Google Spreadsheet ID from either a raw ID or a full Google Sheets URL.
 */
export function normalizeSpreadsheetId(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const candidate = match ? match[1] : trimmed;
  return /^[a-zA-Z0-9-_]{15,120}$/.test(candidate) ? candidate : '';
}

function escapeSheetTabA1(tabName: string): string {
  const escaped = tabName.replace(/'/g, "''");
  return `'${escaped}'`;
}

function pemToPkcs8Bytes(pemRaw: string): Uint8Array {
  // Handle escaped \n from Cloudflare Secrets / .env files
  const normalized = pemRaw
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function signGoogleServiceAccountJwt(params: {
  serviceAccountEmail: string;
  privateKeyPem: string;
  scope?: string;
  nowEpochSeconds?: number;
}): Promise<string> {
  const iat = params.nowEpochSeconds ?? Math.floor(Date.now() / 1000);
  const exp = iat + 3600;
  const header = stringToBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = stringToBase64Url(
    JSON.stringify({
      iss: params.serviceAccountEmail,
      scope: params.scope ?? SERVICE_ACCOUNT_SCOPES,
      aud: GOOGLE_TOKEN_URI,
      iat,
      exp,
    })
  );
  const signingInput = `${header}.${claimSet}`;

  const keyBytes = pemToPkcs8Bytes(params.privateKeyPem);
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    keyBytes.buffer as ArrayBuffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    textEncoder.encode(signingInput)
  );
  const signature = bytesToBase64Url(new Uint8Array(signatureBuffer));
  return `${signingInput}.${signature}`;
}

interface SpreadsheetMetadata {
  spreadsheetTitle: string;
  sheetId: number;
  sheetTabName: string;
  isLockedReadOnly: boolean;
}

export interface WorkersGoogleSheetsConfig {
  serviceAccountEmail?: string;
  privateKeyPem?: string;
  spreadsheetId?: string;
  sheetTabName?: string;
  ownerEmail?: string;
  fetchImpl?: typeof fetch;
}

export class WorkersGoogleSheetsAdapter implements GoogleSheetsPort {
  private readonly serviceAccountEmail: string;
  private readonly privateKeyPem: string;
  private readonly spreadsheetId: string;
  private readonly preferredTabName: string;
  private readonly ownerEmail: string;
  private readonly fetchFn: typeof fetch;

  private cachedToken: { accessToken: string; expiresAtMs: number } | null = null;

  constructor(config: WorkersGoogleSheetsConfig) {
    this.serviceAccountEmail = (config.serviceAccountEmail ?? '').trim();
    this.privateKeyPem = (config.privateKeyPem ?? '').trim();
    this.spreadsheetId = normalizeSpreadsheetId(config.spreadsheetId);
    this.preferredTabName = (config.sheetTabName ?? '').trim();
    this.ownerEmail = (config.ownerEmail ?? DEFAULT_SHEET_OWNER_EMAIL).trim().toLowerCase() || DEFAULT_SHEET_OWNER_EMAIL;
    this.fetchFn = config.fetchImpl ?? fetch.bind(globalThis);
  }

  isConfigured(): boolean {
    return Boolean(this.serviceAccountEmail && this.privateKeyPem && this.spreadsheetId);
  }

  getConfigSummary() {
    return {
      configured: this.isConfigured(),
      serviceAccountEmail: this.serviceAccountEmail || null,
      ownerEmail: this.ownerEmail,
      spreadsheetId: this.spreadsheetId || null,
      spreadsheetUrl: this.spreadsheetId
        ? `https://docs.google.com/spreadsheets/d/${this.spreadsheetId}/edit`
        : null,
      sheetTabName: this.preferredTabName || null,
    };
  }

  private async getAccessToken(): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error(
        'Chưa cấu hình Google Sheets Service Account (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, GOOGLE_SHEET_ID).'
      );
    }

    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAtMs > now + 60_000) {
      return this.cachedToken.accessToken;
    }

    const assertion = await signGoogleServiceAccountJwt({
      serviceAccountEmail: this.serviceAccountEmail,
      privateKeyPem: this.privateKeyPem,
    });

    const resp = await this.fetchFn(GOOGLE_TOKEN_URI, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    const json = (await resp.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!resp.ok || !json.access_token) {
      throw new Error(
        json.error_description ||
          json.error ||
          `Không thể lấy access token Google API (HTTP ${resp.status}).`
      );
    }

    const ttlMs = Math.max(300, Number(json.expires_in ?? 3600) - 120) * 1000;
    this.cachedToken = {
      accessToken: json.access_token,
      expiresAtMs: now + ttlMs,
    };
    return json.access_token;
  }

  private async fetchSpreadsheetMetadata(accessToken: string): Promise<SpreadsheetMetadata> {
    const url = `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}?fields=properties.title,sheets(properties(sheetId,title,index),protectedRanges(protectedRangeId,description,warningOnly,range,editors))`;
    const resp = await this.fetchFn(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    const json = (await resp.json().catch(() => ({}))) as {
      properties?: { title?: string };
      sheets?: Array<{
        properties?: { sheetId?: number; title?: string; index?: number };
        protectedRanges?: Array<{
          protectedRangeId?: number;
          description?: string;
          warningOnly?: boolean;
          range?: { sheetId?: number; startRowIndex?: number; endRowIndex?: number };
        }>;
      }>;
      error?: { message?: string; status?: string };
    };

    if (!resp.ok) {
      const apiMsg = json.error?.message || `HTTP ${resp.status}`;
      if (resp.status === 403 || resp.status === 404) {
        throw new Error(
          `Không thể truy cập file Google Sheet (${apiMsg}). Hãy chắc chắn chủ sở hữu ${this.ownerEmail} đã chia sẻ quyền Chỉnh sửa (Editor) cho ${this.serviceAccountEmail}.`
        );
      }
      throw new Error(`Lỗi đọc Google Sheet: ${apiMsg}`);
    }

    const sheets = Array.isArray(json.sheets) ? json.sheets : [];
    if (sheets.length === 0) {
      throw new Error('File Google Sheet không có trang tính (tab) nào.');
    }

    const matched = this.preferredTabName
      ? sheets.find(
          (s) =>
            (s.properties?.title ?? '').trim().toLowerCase() ===
            this.preferredTabName.toLowerCase()
        ) ?? sheets[0]
      : sheets[0];

    const sheetId = Number(matched.properties?.sheetId ?? 0);
    const sheetTabName = String(matched.properties?.title ?? 'Sheet1');
    const protectedRanges = Array.isArray(matched.protectedRanges) ? matched.protectedRanges : [];
    const isLockedReadOnly = protectedRanges.some(
      (pr) =>
        pr.warningOnly !== true &&
        (pr.description === SHEET_PROTECTION_DESCRIPTION ||
          (pr.range?.sheetId === sheetId &&
            pr.range?.startRowIndex === undefined &&
            pr.range?.endRowIndex === undefined))
    );

    return {
      spreadsheetTitle: String(json.properties?.title ?? 'Danh sách đăng ký'),
      sheetId,
      sheetTabName,
      isLockedReadOnly,
    };
  }

  async inspectSpreadsheet(): Promise<GoogleSheetStatusInfo> {
    const base = this.getConfigSummary();
    if (!base.configured) {
      return {
        configured: false,
        service_account_email: base.serviceAccountEmail,
        owner_email: base.ownerEmail,
        spreadsheet_id: base.spreadsheetId,
        spreadsheet_url: base.spreadsheetUrl,
        spreadsheet_title: null,
        sheet_tab_name: base.sheetTabName,
        sheet_locked_read_only: false,
        connected: false,
      };
    }

    try {
      const token = await this.getAccessToken();
      const meta = await this.fetchSpreadsheetMetadata(token);
      return {
        configured: true,
        service_account_email: base.serviceAccountEmail,
        owner_email: base.ownerEmail,
        spreadsheet_id: base.spreadsheetId,
        spreadsheet_url: base.spreadsheetUrl,
        spreadsheet_title: meta.spreadsheetTitle,
        sheet_tab_name: meta.sheetTabName,
        sheet_locked_read_only: meta.isLockedReadOnly,
        connected: true,
      };
    } catch (err) {
      return {
        configured: true,
        service_account_email: base.serviceAccountEmail,
        owner_email: base.ownerEmail,
        spreadsheet_id: base.spreadsheetId,
        spreadsheet_url: base.spreadsheetUrl,
        spreadsheet_title: null,
        sheet_tab_name: base.sheetTabName,
        sheet_locked_read_only: false,
        connected: false,
        error: err instanceof Error ? err.message : 'Không thể kết nối Google Sheets API.',
      };
    }
  }

  private async ensureHeaderRowInternal(
    accessToken: string,
    meta: SpreadsheetMetadata
  ): Promise<boolean> {
    const headerRange = `${escapeSheetTabA1(meta.sheetTabName)}!A1:O1`;
    const checkResp = await this.fetchFn(
      `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(headerRange)}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );

    const checkJson = (await checkResp.json().catch(() => ({}))) as {
      values?: string[][];
    };
    const firstRow = checkJson.values?.[0] ?? [];
    const hasHeader = firstRow.length > 0 && String(firstRow[0] ?? '').trim().length > 0;
    if (hasHeader) {
      return false;
    }

    const putResp = await this.fetchFn(
      `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          range: headerRange,
          majorDimension: 'ROWS',
          values: [[...BOOKING_SHEET_HEADERS]],
        }),
      }
    );

    if (!putResp.ok) {
      const errText = await putResp.text().catch(() => '');
      throw new Error(`Không thể ghi dòng tiêu đề Google Sheet (${putResp.status}): ${errText.slice(0, 160)}`);
    }

    // Freeze row 1 and bold header row for readability
    await this.fetchFn(
      `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              updateSheetProperties: {
                properties: {
                  sheetId: meta.sheetId,
                  gridProperties: { frozenRowCount: 1 },
                },
                fields: 'gridProperties.frozenRowCount',
              },
            },
            {
              repeatCell: {
                range: {
                  sheetId: meta.sheetId,
                  startRowIndex: 0,
                  endRowIndex: 1,
                  startColumnIndex: 0,
                  endColumnIndex: BOOKING_SHEET_HEADERS.length,
                },
                cell: {
                  userEnteredFormat: {
                    backgroundColor: { red: 0.43, green: 0.13, blue: 0.13 },
                    textFormat: {
                      bold: true,
                      foregroundColor: { red: 0.98, green: 0.97, blue: 0.95 },
                    },
                  },
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)',
              },
            },
          ],
        }),
      }
    ).catch(() => {});

    return true;
  }

  async ensureHeaderAndProtection(): Promise<{
    sheetTabName: string;
    headerInitialized: boolean;
    protectionApplied: boolean;
  }> {
    const token = await this.getAccessToken();
    const meta = await this.fetchSpreadsheetMetadata(token);
    const headerInitialized = await this.ensureHeaderRowInternal(token, meta);

    let protectionApplied = false;
    if (!meta.isLockedReadOnly) {
      const allowedEditors = Array.from(
        new Set([this.ownerEmail, this.serviceAccountEmail.toLowerCase()].filter(Boolean))
      );

      const lockResp = await this.fetchFn(
        `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}:batchUpdate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            requests: [
              {
                addProtectedRange: {
                  protectedRange: {
                    range: { sheetId: meta.sheetId },
                    description: SHEET_PROTECTION_DESCRIPTION,
                    warningOnly: false,
                    editors: {
                      users: allowedEditors,
                      domainUsersCanEdit: false,
                    },
                  },
                },
              },
            ],
          }),
        }
      );

      if (!lockResp.ok) {
        const errJson = (await lockResp.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        throw new Error(
          errJson.error?.message || `Không thể khóa trang tính chỉ đọc (HTTP ${lockResp.status}).`
        );
      }
      protectionApplied = true;
    }

    // Best-effort Drive flag so viewers cannot re-share or alter sharing settings
    await this.fetchFn(
      `${DRIVE_API_BASE}/${encodeURIComponent(this.spreadsheetId)}?supportsAllDrives=true`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          writersCanShare: false,
        }),
      }
    ).catch(() => {});

    return {
      sheetTabName: meta.sheetTabName,
      headerInitialized,
      protectionApplied,
    };
  }

  async appendBookingRow(payload: BookingSheetRowPayload): Promise<{
    synced: boolean;
    updatedRange?: string;
    error?: string;
  }> {
    if (!this.isConfigured()) {
      return { synced: false, error: 'Google Sheets chưa được cấu hình.' };
    }

    try {
      const token = await this.getAccessToken();
      const meta = await this.fetchSpreadsheetMetadata(token);
      await this.ensureHeaderRowInternal(token, meta);

      const appendRange = `${escapeSheetTabA1(meta.sheetTabName)}!A:O`;
      const row = mapBookingToSheetRow(payload);
      const resp = await this.fetchFn(
        `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            majorDimension: 'ROWS',
            values: [row],
          }),
        }
      );

      const json = (await resp.json().catch(() => ({}))) as {
        updates?: { updatedRange?: string };
        error?: { message?: string };
      };
      if (!resp.ok) {
        return {
          synced: false,
          error: json.error?.message || `HTTP ${resp.status}`,
        };
      }

      return {
        synced: true,
        updatedRange: json.updates?.updatedRange,
      };
    } catch (err) {
      return {
        synced: false,
        error: err instanceof Error ? err.message : 'Lỗi đồng bộ Google Sheet.',
      };
    }
  }

  async upsertBookingRowByCode(payload: BookingSheetRowPayload): Promise<{
    synced: boolean;
    action: 'updated' | 'appended' | 'skipped';
    error?: string;
  }> {
    if (!this.isConfigured()) {
      return { synced: false, action: 'skipped', error: 'Google Sheets chưa được cấu hình.' };
    }

    try {
      const token = await this.getAccessToken();
      const meta = await this.fetchSpreadsheetMetadata(token);
      await this.ensureHeaderRowInternal(token, meta);

      const colARange = `${escapeSheetTabA1(meta.sheetTabName)}!A:A`;
      const colResp = await this.fetchFn(
        `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(colARange)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );
      const colJson = (await colResp.json().catch(() => ({}))) as { values?: string[][] };
      const values = Array.isArray(colJson.values) ? colJson.values : [];
      const targetCode = payload.bookingCode.trim().toUpperCase();
      const rowIndex = values.findIndex(
        (r) => String(r?.[0] ?? '').trim().toUpperCase() === targetCode
      );

      const rowValues = mapBookingToSheetRow(payload);
      if (rowIndex >= 1) {
        const rowNumber = rowIndex + 1;
        const updateRange = `${escapeSheetTabA1(meta.sheetTabName)}!A${rowNumber}:O${rowNumber}`;
        const putResp = await this.fetchFn(
          `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(updateRange)}?valueInputOption=RAW`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              range: updateRange,
              majorDimension: 'ROWS',
              values: [rowValues],
            }),
          }
        );
        if (!putResp.ok) {
          return { synced: false, action: 'skipped', error: `HTTP ${putResp.status}` };
        }
        return { synced: true, action: 'updated' };
      }

      const appended = await this.appendBookingRow(payload);
      return {
        synced: appended.synced,
        action: appended.synced ? 'appended' : 'skipped',
        error: appended.error,
      };
    } catch (err) {
      return {
        synced: false,
        action: 'skipped',
        error: err instanceof Error ? err.message : 'Lỗi cập nhật dòng Google Sheet.',
      };
    }
  }

  async listExistingBookingCodes(): Promise<Set<string>> {
    const token = await this.getAccessToken();
    const meta = await this.fetchSpreadsheetMetadata(token);
    await this.ensureHeaderRowInternal(token, meta);

    const colARange = `${escapeSheetTabA1(meta.sheetTabName)}!A2:A`;
    const resp = await this.fetchFn(
      `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(colARange)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }
    );

    const json = (await resp.json().catch(() => ({}))) as {
      values?: string[][];
      error?: { message?: string };
    };
    if (!resp.ok) {
      throw new Error(json.error?.message || `Không thể đọc cột mã giữ chỗ (HTTP ${resp.status}).`);
    }

    const codes = new Set<string>();
    for (const row of json.values ?? []) {
      const code = String(row?.[0] ?? '').trim().toUpperCase();
      if (code) codes.add(code);
    }
    return codes;
  }

  async appendMultipleBookingRows(rows: BookingSheetRowPayload[]): Promise<{ appendedCount: number }> {
    if (rows.length === 0) return { appendedCount: 0 };

    const token = await this.getAccessToken();
    const meta = await this.fetchSpreadsheetMetadata(token);
    await this.ensureHeaderRowInternal(token, meta);

    const appendRange = `${escapeSheetTabA1(meta.sheetTabName)}!A:O`;
    const values = rows.map(mapBookingToSheetRow);

    const resp = await this.fetchFn(
      `${SHEETS_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          majorDimension: 'ROWS',
          values,
        }),
      }
    );

    const json = (await resp.json().catch(() => ({}))) as { error?: { message?: string } };
    if (!resp.ok) {
      throw new Error(json.error?.message || `Không thể ghi hàng loạt lên Google Sheet (HTTP ${resp.status}).`);
    }
    return { appendedCount: rows.length };
  }

  async listReadOnlyViewers(): Promise<GoogleSheetViewerPermission[]> {
    const token = await this.getAccessToken();
    const url = `${DRIVE_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/permissions?fields=permissions(id,emailAddress,displayName,role,type)&supportsAllDrives=true`;
    const resp = await this.fetchFn(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    const json = (await resp.json().catch(() => ({}))) as {
      permissions?: Array<{
        id?: string;
        emailAddress?: string;
        displayName?: string;
        role?: string;
        type?: string;
      }>;
      error?: { message?: string };
    };
    if (!resp.ok) {
      throw new Error(
        json.error?.message || `Không thể đọc danh sách quyền chia sẻ Google Drive (HTTP ${resp.status}).`
      );
    }

    return (json.permissions ?? [])
      .filter((p) => Boolean(p.id))
      .map((p) => ({
        id: String(p.id),
        email: String(p.emailAddress ?? (p.type === 'anyone' ? 'Bất kỳ ai có liên kết' : '')),
        display_name: p.displayName ? String(p.displayName) : null,
        role: String(p.role ?? 'reader'),
        type: String(p.type ?? 'user'),
      }));
  }

  /**
   * Grants STRICTLY read-only (Viewer / reader) access to an email address via Google Drive API.
   * Role is hardcoded to 'reader' so shared recipients can NEVER edit the spreadsheet.
   */
  async grantReadOnlyViewer(email: string): Promise<GoogleSheetViewerPermission> {
    const cleanEmail = email.trim().toLowerCase();
    const token = await this.getAccessToken();
    const url = `${DRIVE_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/permissions?sendNotificationEmail=true&supportsAllDrives=true&fields=id,emailAddress,displayName,role,type`;

    const resp = await this.fetchFn(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        type: 'user',
        role: 'reader',
        emailAddress: cleanEmail,
      }),
    });

    const json = (await resp.json().catch(() => ({}))) as {
      id?: string;
      emailAddress?: string;
      displayName?: string;
      role?: string;
      type?: string;
      error?: { message?: string };
    };
    if (!resp.ok || !json.id) {
      throw new Error(
        json.error?.message ||
          `Không thể cấp quyền Chỉ xem (Viewer) cho ${cleanEmail}. Hãy bật Google Drive API trong Google Cloud Console (HTTP ${resp.status}).`
      );
    }

    return {
      id: String(json.id),
      email: String(json.emailAddress ?? cleanEmail),
      display_name: json.displayName ? String(json.displayName) : null,
      role: 'reader',
      type: String(json.type ?? 'user'),
    };
  }

  async revokeViewerPermission(permissionId: string): Promise<void> {
    const cleanId = permissionId.trim();
    if (!/^[a-zA-Z0-9._-]{1,128}$/.test(cleanId)) {
      throw new Error('Mã quyền chia sẻ không hợp lệ.');
    }

    const token = await this.getAccessToken();
    // Safety guard: never revoke the owner or the service account itself
    const current = await this.listReadOnlyViewers();
    const target = current.find((p) => p.id === cleanId);
    if (!target) {
      throw new Error('Không tìm thấy quyền chia sẻ cần thu hồi.');
    }
    const targetEmail = target.email.trim().toLowerCase();
    if (
      target.role === 'owner' ||
      targetEmail === this.ownerEmail ||
      targetEmail === this.serviceAccountEmail.toLowerCase()
    ) {
      throw new Error('Không thể thu hồi quyền của chủ sở hữu file hoặc tài khoản đồng bộ hệ thống.');
    }

    const url = `${DRIVE_API_BASE}/${encodeURIComponent(this.spreadsheetId)}/permissions/${encodeURIComponent(cleanId)}?supportsAllDrives=true`;
    const resp = await this.fetchFn(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resp.ok && resp.status !== 204) {
      const errJson = (await resp.json().catch(() => ({}))) as { error?: { message?: string } };
      throw new Error(
        errJson.error?.message || `Không thể thu hồi quyền chia sẻ (HTTP ${resp.status}).`
      );
    }
  }
}
