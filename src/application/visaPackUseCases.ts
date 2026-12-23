import { strToU8, zipSync, type Zippable } from 'fflate';
import type { PilgrimDocumentEntity } from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  StoragePort,
  TourRepository,
} from '../domain/repositories';
import {
  buildUtf8BomCsv,
  checkPassportValidity6Months,
  sanitizeZipEntryFilename,
} from '../domain/rules';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';
import { DomainError } from './publicUseCases';

export const VISA_PACK_MAX_BATCH_SIZE = 25;

export interface VisaPackRequest {
  departureCode?: string;
  part?: number;
  batchSize?: number;
}

export interface VisaPackSummary {
  departureCode: string;
  part: number;
  totalParts: number;
  batchSize: number;
  totalPilgrimsInTour: number;
  pilgrimsInBatch: number;
  passportsIncluded: number;
  photos4x6Included: number;
  missingPassportNames: string[];
  missingPhoto4x6Names: string[];
  passportWarningEntries: Array<{
    bookingCode: string;
    fullName: string;
    passportExpiry: string | null;
    reason: string;
  }>;
}

export interface VisaPackBuildResult {
  filename: string;
  bytes: Uint8Array;
  summary: VisaPackSummary;
}

function resolveDocumentExtension(doc: PilgrimDocumentEntity): string {
  if (doc.mime_type === 'image/jpeg') return 'jpg';
  if (doc.mime_type === 'image/png') return 'png';
  if (doc.mime_type === 'application/pdf') return 'pdf';
  const dotIdx = doc.original_filename.lastIndexOf('.');
  if (dotIdx !== -1) {
    const ext = doc.original_filename.slice(dotIdx + 1).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'pdf') {
      return ext === 'jpeg' ? 'jpg' : ext;
    }
  }
  return 'jpg';
}

function isSafeKycR2Key(key: string): boolean {
  return key.startsWith('kyc/') && !key.includes('..') && !key.includes('\\');
}

function pickPilgrimDocument(
  docs: PilgrimDocumentEntity[],
  pilgrimId: string,
  bookingPilgrimCount: number,
  docType: 'passport' | 'portrait_4x6',
  usedDocIds: Set<string>
): PilgrimDocumentEntity | null {
  // 1) Prefer document explicitly linked to this pilgrim
  const direct = docs.find(
    (d) => d.doc_type === docType && d.pilgrim_id === pilgrimId && !usedDocIds.has(d.id)
  );
  if (direct) {
    usedDocIds.add(direct.id);
    return direct;
  }

  // 2) Fallback to unassigned booking-level document when pilgrim_id is null
  const unassigned = docs.find(
    (d) =>
      d.doc_type === docType &&
      d.pilgrim_id === null &&
      !usedDocIds.has(d.id) &&
      bookingPilgrimCount >= 1
  );
  if (unassigned) {
    usedDocIds.add(unassigned.id);
    return unassigned;
  }

  return null;
}

export class BuildVisaPackUseCase {
  constructor(
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly adminRepo: AdminRepository,
    private readonly storage: StoragePort
  ) {}

  async execute(
    admin: AdminJwtPayload,
    request: VisaPackRequest,
    ipAddress: string | null
  ): Promise<VisaPackBuildResult> {
    if (admin.role !== 'super_admin' && admin.role !== 'admin') {
      throw new DomainError('Bạn không có quyền xuất bộ hồ sơ Visa Pack.', 403);
    }

    const rawBatchSize =
      request.batchSize !== undefined ? Math.floor(Number(request.batchSize)) : VISA_PACK_MAX_BATCH_SIZE;
    if (!Number.isFinite(rawBatchSize) || rawBatchSize < 1 || rawBatchSize > VISA_PACK_MAX_BATCH_SIZE) {
      throw new DomainError(
        `Mỗi gói Visa Pack chỉ được xuất tối đa ${VISA_PACK_MAX_BATCH_SIZE} hành giả để đảm bảo ổn định bộ nhớ.`,
        400
      );
    }

    const part = request.part !== undefined ? Math.floor(Number(request.part)) : 1;
    if (!Number.isFinite(part) || part < 1) {
      throw new DomainError('Số thứ tự phần xuất (part) phải lớn hơn hoặc bằng 1.', 400);
    }

    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) {
      throw new DomainError('Chưa có dữ liệu tour hành hương để xuất Visa Pack.', 404);
    }

    const departureCode = (request.departureCode || 'DP26')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24) || 'DP26';

    const offset = (part - 1) * rawBatchSize;
    const { totalPilgrims, items } = await this.bookingRepo.listPilgrimsWithDocumentsBatch(
      tour.id,
      offset,
      rawBatchSize
    );

    const totalParts = Math.max(1, Math.ceil(totalPilgrims / rawBatchSize));
    if (part > totalParts && totalPilgrims > 0) {
      throw new DomainError(
        `Đoàn hiện có ${totalPilgrims} hành giả (tối đa ${totalParts} phần với ${rawBatchSize} khách/phần).`,
        400
      );
    }

    const csvHeaders = [
      'STT',
      'Ma_Giu_Cho',
      'Ho_Va_Ten',
      'Phap_Danh',
      'Dien_Thoai',
      'Ngay_Sinh',
      'So_Ho_Chieu',
      'Han_Ho_Chieu',
      'Kiem_Tra_6_Thang',
      'Visa_An_Do',
      'Visa_Nepal',
      'File_Ho_Chieu',
      'File_Anh_4x6',
      'Ghi_Chu_Suc_Khoe',
    ];

    const csvRows: Array<Array<string | number>> = [];
    const zipEntries: Zippable = {};
    const usedDocIds = new Set<string>();

    let passportsIncluded = 0;
    let photos4x6Included = 0;
    const missingPassportNames: string[] = [];
    const missingPhoto4x6Names: string[] = [];
    const passportWarningEntries: VisaPackSummary['passportWarningEntries'] = [];

    for (let i = 0; i < items.length; i++) {
      const { booking, pilgrim, documents } = items[i];
      const globalIndex = offset + i + 1;

      const validity = checkPassportValidity6Months(pilgrim.passport_expiry, tour.departure_date);
      if (!validity.isValid) {
        passportWarningEntries.push({
          bookingCode: booking.booking_code,
          fullName: pilgrim.full_name,
          passportExpiry: pilgrim.passport_expiry,
          reason: validity.reason ?? 'Hộ chiếu chưa đủ hạn 6 tháng.',
        });
      }

      const passportDoc = pickPilgrimDocument(
        documents,
        pilgrim.id,
        booking.pilgrim_count,
        'passport',
        usedDocIds
      );
      let passportZipPath = '';
      if (passportDoc && isSafeKycR2Key(passportDoc.r2_key)) {
        const fileObj = await this.storage.getObjectBytes(passportDoc.r2_key);
        if (fileObj && fileObj.bytes.byteLength > 0) {
          const ext = resolveDocumentExtension(passportDoc);
          const safeFile = sanitizeZipEntryFilename(globalIndex, pilgrim.full_name, 'PASSPORT', ext);
          passportZipPath = `passports/${safeFile}`;
          // Level 0 store for already-compressed images/PDFs to keep Worker CPU & memory minimal
          zipEntries[passportZipPath] = [fileObj.bytes, { level: 0 }];
          passportsIncluded += 1;
        }
      }
      if (!passportZipPath) {
        missingPassportNames.push(`#${globalIndex} ${pilgrim.full_name} (${booking.booking_code})`);
      }

      const photoDoc = pickPilgrimDocument(
        documents,
        pilgrim.id,
        booking.pilgrim_count,
        'portrait_4x6',
        usedDocIds
      );
      let photoZipPath = '';
      if (photoDoc && isSafeKycR2Key(photoDoc.r2_key)) {
        const fileObj = await this.storage.getObjectBytes(photoDoc.r2_key);
        if (fileObj && fileObj.bytes.byteLength > 0) {
          const ext = resolveDocumentExtension(photoDoc);
          const safeFile = sanitizeZipEntryFilename(globalIndex, pilgrim.full_name, '4X6', ext);
          photoZipPath = `photos_4x6/${safeFile}`;
          zipEntries[photoZipPath] = [fileObj.bytes, { level: 0 }];
          photos4x6Included += 1;
        }
      }
      if (!photoZipPath) {
        missingPhoto4x6Names.push(`#${globalIndex} ${pilgrim.full_name} (${booking.booking_code})`);
      }

      csvRows.push([
        globalIndex,
        booking.booking_code,
        pilgrim.full_name,
        pilgrim.dharma_name ?? '',
        pilgrim.phone ?? booking.contact_phone,
        pilgrim.date_of_birth ?? '',
        pilgrim.passport_number ?? '',
        pilgrim.passport_expiry ?? '',
        validity.isValid ? 'DAT' : `CANH_BAO: ${validity.reason ?? 'Khong dat'}`,
        pilgrim.india_visa_status,
        pilgrim.nepal_visa_status,
        passportZipPath || 'THIEU',
        photoZipPath || 'THIEU',
        pilgrim.health_note ?? '',
      ]);
    }

    const csvContent = buildUtf8BomCsv(csvHeaders, csvRows);
    zipEntries['00_DANH_SACH_DOAN.csv'] = [strToU8(csvContent), { level: 6 }];

    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, '');
    const readmeLines: string[] = [
      'DUONG VE DAT PHAT — BO HO SO XIN VISA AN DO & NEPAL (VISA PACK)',
      '================================================================',
      `Ma dot khoi hanh : ${departureCode}`,
      `Ngay khoi hanh   : ${tour.departure_date} (Yeu cau ho chieu con han toi thieu 6 thang)`,
      `Ngay xuat goi    : ${now.toISOString()}`,
      `Nguoi xuat       : ${admin.email} (${admin.role})`,
      `Phan xuat        : Phan ${part} / ${totalParts} (Toi da ${rawBatchSize} khach/goi)`,
      `Tong hanh gia    : ${items.length} khach trong goi nay (Tong toan doan: ${totalPilgrims})`,
      `So file Ho chieu : ${passportsIncluded} / ${items.length}`,
      `So file Anh 4x6  : ${photos4x6Included} / ${items.length}`,
      '',
      '1. DANH SACH THIEU ANH / PDF HO CHIEU:',
      ...(missingPassportNames.length > 0
        ? missingPassportNames.map((n) => `   - ${n}`)
        : ['   (Khong co — da du 100% trong goi nay)']),
      '',
      '2. DANH SACH THIEU ANH THE 4x6:',
      ...(missingPhoto4x6Names.length > 0
        ? missingPhoto4x6Names.map((n) => `   - ${n}`)
        : ['   (Khong co — da du 100% trong goi nay)']),
      '',
      '3. CANH BAO HAN HO CHIEU (< 6 THANG HOAC CHUA CAP NHAT):',
      ...(passportWarningEntries.length > 0
        ? passportWarningEntries.map(
            (w) =>
              `   - ${w.fullName} (${w.bookingCode}) | Han HC: ${w.passportExpiry ?? 'Chua co'} | ${w.reason}`
          )
        : ['   (Tat ca hanh gia trong goi nay deu dat han ho chieu >= 6 thang)']),
      '',
      'LUU Y BAO MAT: Chi su dung ho so nay cho muc dich xin Visa An Do - Nepal cua doan.',
    ];

    zipEntries['README_KIEM_TRA.txt'] = [strToU8(`${readmeLines.join('\r\n')}\r\n`), { level: 6 }];

    const bytes = zipSync(zipEntries);
    const partSuffix = totalParts > 1 || part > 1 ? `_P${part}` : '';
    const filename = `VisaPack_${departureCode}_${dateStamp}${partSuffix}.zip`;

    const summary: VisaPackSummary = {
      departureCode,
      part,
      totalParts,
      batchSize: rawBatchSize,
      totalPilgrimsInTour: totalPilgrims,
      pilgrimsInBatch: items.length,
      passportsIncluded,
      photos4x6Included,
      missingPassportNames,
      missingPhoto4x6Names,
      passportWarningEntries,
    };

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'EXPORT_VISA_PACK',
      target_type: 'visa_pack',
      target_id: departureCode,
      metadata_json: JSON.stringify({
        filename,
        part,
        total_parts: totalParts,
        batch_size: rawBatchSize,
        pilgrims_in_batch: items.length,
        passports_included: passportsIncluded,
        photos_4x6_included: photos4x6Included,
        warnings_count: passportWarningEntries.length,
      }),
      ip_address: ipAddress,
    });

    return {
      filename,
      bytes,
      summary,
    };
  }
}
