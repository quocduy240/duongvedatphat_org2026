import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  X,
} from 'lucide-react';
import type { BookingStatus, VietQrResult, VisaStatus } from '../../domain/entities';
import {
  downloadManifestCsv,
  downloadVisaPackZip,
  getAdminBookingDetail,
  getAdminBookingVietQr,
  getKycDocumentStreamUrl,
  listAdminBookings,
  recordAdminPayment,
  updateAdminBooking,
  updateAdminPilgrim,
  type AdminBookingDetailResponse,
  type AdminBookingListItem,
  type AdminPilgrimWithValidity,
} from '../../lib/adminApi';
import {
  formatIsoDateVi,
  formatVnd,
  getBookingStatusLabel,
  getPaymentStatusLabel,
  getVisaStatusLabel,
} from '../../lib/publicApi';

interface AdminBookingsTabProps {
  onDataMutated: () => void;
}

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const styles =
    status === 'confirmed'
      ? 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]'
      : status === 'cancelled'
        ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
        : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${styles}`}>
      {getBookingStatusLabel(status)}
    </span>
  );
}

function PaymentStatusBadge({ status }: { status: 'unpaid' | 'partial' | 'paid' }) {
  const styles =
    status === 'paid'
      ? 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]'
      : status === 'partial'
        ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
        : 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${styles}`}>
      {getPaymentStatusLabel(status)}
    </span>
  );
}

export function AdminBookingsTab({ onDataMutated }: AdminBookingsTabProps) {
  const [bookings, setBookings] = useState<AdminBookingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'unpaid' | 'partial' | 'paid'>('all');

  // Exports
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [visaPackPart, setVisaPackPart] = useState(1);
  const [exportFeedback, setExportFeedback] = useState('');

  // Detail modal state
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminBookingDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailNotice, setDetailNotice] = useState('');
  const [detailError, setDetailError] = useState('');

  // Editable booking fields
  const [editStatus, setEditStatus] = useState<BookingStatus>('pending');
  const [editAdminNote, setEditAdminNote] = useState('');
  const [savingBooking, setSavingBooking] = useState(false);

  // Payment entry fields
  const [payPhase, setPayPhase] = useState<1 | 2>(1);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('bank_transfer');
  const [payRef, setPayRef] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);

  // VietQR state
  const [vietQr, setVietQr] = useState<VietQrResult | null>(null);
  const [copiedQrInfo, setCopiedQrInfo] = useState(false);

  // Pilgrim editing
  const [pilgrimDrafts, setPilgrimDrafts] = useState<
    Record<
      string,
      {
        full_name: string;
        dharma_name: string;
        passport_number: string;
        passport_expiry: string;
        india_visa_status: VisaStatus;
        nepal_visa_status: VisaStatus;
        health_note: string;
      }
    >
  >({});
  const [savingPilgrimId, setSavingPilgrimId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const list = await listAdminBookings();
      setBookings(list);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể tải danh sách phiếu giữ chỗ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const openBookingDetail = useCallback(async (bookingId: string) => {
    setSelectedBookingId(bookingId);
    setDetailLoading(true);
    setDetailNotice('');
    setDetailError('');
    setVietQr(null);
    try {
      const data = await getAdminBookingDetail(bookingId);
      setDetail(data);
      setEditStatus(data.booking.booking_status);
      setEditAdminNote(data.booking.admin_note || '');
      const suggestedPhase: 1 | 2 = data.booking.paid_amount_vnd < data.booking.pilgrim_count * 15_000_000 ? 1 : 2;
      setPayPhase(suggestedPhase);
      setPayAmount(
        String(
          suggestedPhase === 1
            ? data.booking.pilgrim_count * 15_000_000
            : Math.max(0, data.booking.total_amount_vnd - data.booking.paid_amount_vnd)
        )
      );

      const drafts: typeof pilgrimDrafts = {};
      for (const p of data.pilgrims) {
        drafts[p.id] = {
          full_name: p.full_name,
          dharma_name: p.dharma_name ?? '',
          passport_number: p.passport_number ?? '',
          passport_expiry: p.passport_expiry ?? '',
          india_visa_status: p.india_visa_status,
          nepal_visa_status: p.nepal_visa_status,
          health_note: p.health_note ?? '',
        };
      }
      setPilgrimDrafts(drafts);

      getAdminBookingVietQr(bookingId, 'auto')
        .then((qr) => setVietQr(qr))
        .catch(() => setVietQr(null));
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Không thể mở chi tiết phiếu đăng ký.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleSaveBookingMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSavingBooking(true);
    setDetailError('');
    setDetailNotice('');
    try {
      await updateAdminBooking(detail.booking.id, {
        booking_status: editStatus,
        admin_note: editAdminNote,
      });
      setDetailNotice('Đã cập nhật trạng thái phiếu và ghi chú nội bộ.');
      await Promise.all([openBookingDetail(detail.booking.id), loadBookings()]);
      onDataMutated();
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Không thể lưu thay đổi phiếu.');
    } finally {
      setSavingBooking(false);
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const amountVnd = Number(payAmount.replace(/[^\d]/g, ''));
    if (!Number.isFinite(amountVnd) || amountVnd <= 0) {
      setDetailError('Vui lòng nhập số tiền hợp lệ (VNĐ).');
      return;
    }
    setRecordingPayment(true);
    setDetailError('');
    setDetailNotice('');
    try {
      await recordAdminPayment(detail.booking.id, {
        phase: payPhase,
        amount_vnd: amountVnd,
        method: payMethod,
        reference_note: payRef.trim(),
      });
      setPayRef('');
      setDetailNotice(`Đã ghi nhận thanh toán Đợt ${payPhase}: ${formatVnd(amountVnd)}.`);
      await Promise.all([openBookingDetail(detail.booking.id), loadBookings()]);
      onDataMutated();
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Không thể ghi nhận thanh toán.');
    } finally {
      setRecordingPayment(false);
    }
  };

  const handleSavePilgrim = async (pilgrim: AdminPilgrimWithValidity) => {
    const draft = pilgrimDrafts[pilgrim.id];
    if (!draft || !detail) return;
    setSavingPilgrimId(pilgrim.id);
    setDetailError('');
    setDetailNotice('');
    try {
      await updateAdminPilgrim(pilgrim.id, {
        full_name: draft.full_name,
        dharma_name: draft.dharma_name || null,
        passport_number: draft.passport_number || null,
        passport_expiry: draft.passport_expiry || null,
        india_visa_status: draft.india_visa_status,
        nepal_visa_status: draft.nepal_visa_status,
        health_note: draft.health_note || null,
      });
      setDetailNotice(`Đã lưu hồ sơ hành giả: ${draft.full_name}`);
      await Promise.all([openBookingDetail(detail.booking.id), loadBookings()]);
      onDataMutated();
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Không thể lưu thông tin hành giả.');
    } finally {
      setSavingPilgrimId(null);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    setExportFeedback('');
    try {
      await downloadManifestCsv();
      setExportFeedback('Đã tải xuống file CSV danh sách đoàn (UTF-8 chuẩn Excel).');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể xuất file CSV.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportVisaZip = async () => {
    setExportingZip(true);
    setExportFeedback('');
    setErrorMessage('');
    try {
      const res = await downloadVisaPackZip({ part: visaPackPart, batch_size: 25 });
      setExportFeedback(
        `Đã đóng gói Visa Pack: ${res.filename} (Phần ${res.part}/${res.totalParts}, gồm ${res.pilgrimsInBatch} hành giả).`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể xuất Visa Pack ZIP.');
    } finally {
      setExportingZip(false);
    }
  };

  const handleCopyVietQr = async () => {
    if (!vietQr) return;
    const text = `STK: ${vietQr.accountNo} (${vietQr.bankCode}) - ${vietQr.accountName}\nSố tiền: ${formatVnd(vietQr.amountVnd)}\nNội dung: ${vietQr.addInfo}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQrInfo(true);
      window.setTimeout(() => setCopiedQrInfo(false), 2200);
    } catch {
      setCopiedQrInfo(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter !== 'all' && b.booking_status !== statusFilter) return false;
    if (paymentFilter !== 'all' && b.payment_status !== paymentFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchCode = b.booking_code.toLowerCase().includes(q);
      const matchName = b.contact_name.toLowerCase().includes(q);
      const matchPhone = b.contact_phone.toLowerCase().includes(q);
      if (!matchCode && !matchName && !matchPhone) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Toolbar: Search, Filters & Bulk Exports */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#7A6A5F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã DP26-XXXX, họ tên hoặc SĐT..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-md border border-[#D8CBB8] text-sm focus:outline-none focus:border-[#6E2220]"
              />
            </div>

            <select
              aria-label="Lọc theo trạng thái phiếu"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
              className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#D8CBB8] text-sm bg-white"
            >
              <option value="all">Tất cả trạng thái đơn</option>
              <option value="pending">Đang chờ xác nhận</option>
              <option value="confirmed">Đã xác nhận</option>
              <option value="cancelled">Đã hủy</option>
            </select>

            <select
              aria-label="Lọc theo trạng thái thanh toán"
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(e.target.value as 'all' | 'unpaid' | 'partial' | 'paid')
              }
              className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#D8CBB8] text-sm bg-white"
            >
              <option value="all">Tất cả thanh toán</option>
              <option value="unpaid">Chưa đóng cọc</option>
              <option value="partial">Đã đóng Đợt 1</option>
              <option value="paid">Hoàn tất 100%</option>
            </select>
          </div>

          {/* Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadBookings()}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] text-xs font-medium text-[#57473D] hover:bg-[#FAF7F2]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Làm mới</span>
            </button>

            <button
              type="button"
              disabled={exportingCsv}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#6E2220]/40 bg-[#FAF7F2] text-xs font-medium text-[#6E2220] hover:bg-[#F2EBE0] disabled:opacity-60 whitespace-nowrap"
            >
              {exportingCsv ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>Xuất CSV đoàn</span>
            </button>

            <div className="inline-flex items-center rounded-md border border-[#6E2220] overflow-hidden">
              <select
                aria-label="Chọn phần Visa Pack"
                value={visaPackPart}
                onChange={(e) => setVisaPackPart(Number(e.target.value))}
                className="min-h-[38px] px-2 text-xs bg-[#FAF7F2] text-[#2A1E17] border-r border-[#6E2220]/30"
              >
                {[1, 2, 3].map((p) => (
                  <option key={p} value={p}>
                    Gói #{p}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={exportingZip}
                onClick={handleExportVisaZip}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60 whitespace-nowrap"
              >
                {exportingZip ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
                <span>Xuất Visa Pack ZIP</span>
              </button>
            </div>
          </div>
        </div>

        {exportFeedback && (
          <p className="text-xs font-medium text-[#166534] bg-[#DCFCE7]/60 border border-[#BBF7D0] px-3 py-2 rounded">
            {exportFeedback}
          </p>
        )}
        {errorMessage && (
          <p className="text-xs font-medium text-[#991B1B] bg-[#FEE2E2]/60 border border-[#FECACA] px-3 py-2 rounded">
            {errorMessage}
          </p>
        )}
      </div>

      {/* High-Density Bookings Table */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#7A6A5F] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
            <span>Đang tải danh sách phiếu đăng ký...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#7A6A5F]">
            Chưa có phiếu đăng ký nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4D9C8] bg-[#FAF7F2] text-xs font-semibold text-[#57473D]">
                  <th className="py-3 px-4">Mã giữ chỗ</th>
                  <th className="py-3 px-4">Đại diện / SĐT</th>
                  <th className="py-3 px-4 text-right">Số khách</th>
                  <th className="py-3 px-4 text-right">Đã đóng / Tổng</th>
                  <th className="py-3 px-4">Trạng thái đơn</th>
                  <th className="py-3 px-4">Thanh toán</th>
                  <th className="py-3 px-4">Hộ chiếu / Visa</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D9C8]/75">
                {filteredBookings.map((b) => {
                  const invalidPassports = b.pilgrims.filter((p) => !p.passport_validity.isValid).length;
                  return (
                    <tr
                      key={b.id}
                      className="hover:bg-[#FAF7F2]/80 transition-colors cursor-pointer"
                      onClick={() => void openBookingDetail(b.id)}
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#6E2220] whitespace-nowrap">
                        {b.booking_code}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#2A1E17]">{b.contact_name}</p>
                        <p className="text-xs text-[#7A6A5F] tabular-nums">{b.contact_phone}</p>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium">
                        {b.pilgrim_count}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        <p className="font-medium text-[#2A1E17]">{formatVnd(b.paid_amount_vnd)}</p>
                        <p className="text-xs text-[#7A6A5F]">/ {formatVnd(b.total_amount_vnd)}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <BookingStatusBadge status={b.booking_status} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PaymentStatusBadge status={b.payment_status} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        {invalidPassports > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#92400E] font-medium">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{invalidPassports} cần kiểm tra HC</span>
                          </span>
                        ) : (
                          <span className="text-[#166534] font-medium">Hộ chiếu đạt</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void openBookingDetail(b.id);
                          }}
                          className="text-xs font-semibold text-[#6E2220] hover:underline"
                        >
                          Chi tiết →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Detail Modal */}
      {selectedBookingId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-end bg-[#2A1E17]/55 backdrop-blur-[1px]"
          onClick={() => setSelectedBookingId(null)}
        >
          <div
            className="w-full max-w-3xl h-full bg-[#FAF7F2] border-l border-[#E4D9C8] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-5 py-4 bg-white border-b border-[#E4D9C8] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#965310] font-medium">Hồ sơ phiếu giữ chỗ</p>
                <h3 className="font-serif text-2xl font-semibold text-[#2A1E17] tabular-nums">
                  {detail ? `${detail.booking.booking_code} · ${detail.booking.contact_name}` : 'Đang tải...'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Đóng chi tiết phiếu"
                onClick={() => setSelectedBookingId(null)}
                className="w-9 h-9 rounded-md border border-[#E4D9C8] flex items-center justify-center text-[#57473D] hover:bg-[#F2EBE0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {detailLoading && !detail ? (
                <div className="py-12 text-center text-sm text-[#7A6A5F]">Đang tải chi tiết...</div>
              ) : detail ? (
                <>
                  {detailNotice && (
                    <div className="p-3 rounded-md bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-medium text-[#166534]">
                      {detailNotice}
                    </div>
                  )}
                  {detailError && (
                    <div className="p-3 rounded-md bg-[#FEE2E2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
                      {detailError}
                    </div>
                  )}

                  {/* 1. Booking Status & Internal Notes */}
                  <form
                    onSubmit={handleSaveBookingMeta}
                    className="bg-white rounded-lg border border-[#E4D9C8] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4D9C8]">
                      <h4 className="font-semibold text-sm text-[#2A1E17]">
                        Trạng thái &amp; ghi chú điều hành
                      </h4>
                      <span className="text-xs text-[#7A6A5F] tabular-nums">
                        Ngày tạo: {formatIsoDateVi(detail.booking.created_at)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#57473D]">
                      <p>
                        SĐT / Zalo: <strong className="text-[#2A1E17]">{detail.booking.contact_phone}</strong>
                      </p>
                      <p>
                        Email: <strong className="text-[#2A1E17]">{detail.booking.contact_email || '—'}</strong>
                      </p>
                      <p>
                        Phòng nghỉ:{' '}
                        <strong className="text-[#2A1E17]">
                          {detail.booking.room_preference === 'single' ? 'Phòng đơn' : 'Tiêu chuẩn đoàn'}
                        </strong>
                      </p>
                      <p>
                        Hộ chiếu ghi chú:{' '}
                        <strong className="text-[#2A1E17]">{detail.booking.passport_status_note || '—'}</strong>
                      </p>
                    </div>
                    {detail.booking.special_note && (
                      <p className="text-xs text-[#3F2F26] bg-[#FAF7F2] p-2.5 rounded border border-[#E4D9C8]">
                        <strong>Ghi chú khách:</strong> {detail.booking.special_note}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="block text-xs font-medium text-[#57473D]">
                          Trạng thái đơn
                        </label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as BookingStatus)}
                          className="mt-1 w-full min-h-[40px] px-3 py-1.5 rounded border border-[#D8CBB8] text-sm bg-white"
                        >
                          <option value="pending">Đang chờ xác nhận</option>
                          <option value="confirmed">Đã xác nhận giữ chỗ</option>
                          <option value="cancelled">Đã hủy phiếu</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#57473D]">
                          Ghi chú nội bộ Ban Tổ Chức
                        </label>
                        <input
                          type="text"
                          value={editAdminNote}
                          onChange={(e) => setEditAdminNote(e.target.value)}
                          placeholder="Ghi chú riêng tư (khách không nhìn thấy)..."
                          className="mt-1 w-full min-h-[40px] px-3 py-1.5 rounded border border-[#D8CBB8] text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingBooking}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingBooking ? 'Đang lưu...' : 'Lưu trạng thái'}</span>
                      </button>
                    </div>
                  </form>

                  {/* 2. Payments & Dynamic VietQR */}
                  <div className="bg-white rounded-lg border border-[#E4D9C8] p-4 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#E4D9C8]">
                      <h4 className="font-semibold text-sm text-[#2A1E17]">
                        Thanh toán &amp; Đối soát
                      </h4>
                      <span className="text-xs font-semibold text-[#6E2220] tabular-nums">
                        Đã thu: {formatVnd(detail.booking.paid_amount_vnd)} /{' '}
                        {formatVnd(detail.booking.total_amount_vnd)}
                      </span>
                    </div>

                    <form onSubmit={handleRecordPayment} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#57473D]">Đợt</label>
                        <select
                          value={payPhase}
                          onChange={(e) => setPayPhase(Number(e.target.value) === 2 ? 2 : 1)}
                          className="mt-1 w-full min-h-[38px] px-2 rounded border border-[#D8CBB8] text-sm bg-white"
                        >
                          <option value={1}>Đợt 1</option>
                          <option value={2}>Đợt 2</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-[#57473D]">Số tiền (VNĐ)</label>
                        <input
                          type="number"
                          min={1000}
                          step={100000}
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          className="mt-1 w-full min-h-[38px] px-2.5 rounded border border-[#D8CBB8] text-sm tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#57473D]">Hình thức</label>
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value)}
                          className="mt-1 w-full min-h-[38px] px-2 rounded border border-[#D8CBB8] text-sm bg-white"
                        >
                          <option value="bank_transfer">Chuyển khoản</option>
                          <option value="cash">Tiền mặt</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-[#57473D]">Mã GD / Ghi chú</label>
                        <input
                          type="text"
                          value={payRef}
                          onChange={(e) => setPayRef(e.target.value)}
                          placeholder="VCB / Nội dung CK..."
                          className="mt-1 w-full min-h-[38px] px-2.5 rounded border border-[#D8CBB8] text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          disabled={recordingPayment}
                          className="w-full inline-flex items-center justify-center gap-1 min-h-[38px] px-3 rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thu tiền</span>
                        </button>
                      </div>
                    </form>

                    {detail.payments.length > 0 && (
                      <ul className="divide-y divide-[#E4D9C8]/75 border-t border-[#E4D9C8] text-xs">
                        {detail.payments.map((pay) => (
                          <li key={pay.id} className="py-2 flex items-center justify-between gap-3">
                            <div>
                              <span className="font-semibold text-[#2A1E17]">Đợt {pay.phase}</span> ·{' '}
                              <span className="text-[#57473D]">{pay.method}</span>
                              {pay.reference_note && (
                                <span className="text-[#7A6A5F]"> — {pay.reference_note}</span>
                              )}
                            </div>
                            <span className="font-semibold text-[#166534] tabular-nums shrink-0">
                              +{formatVnd(pay.amount_vnd)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Dynamic VietQR for Coordinator */}
                    {vietQr && vietQr.isBankConfigured && (
                      <div className="pt-3 border-t border-[#E4D9C8] flex flex-col sm:flex-row items-center gap-4">
                        <img
                          src={vietQr.qrImageUrl}
                          alt={`VietQR ${vietQr.addInfo}`}
                          className="w-28 h-28 rounded border border-[#E4D9C8] bg-white p-1 shrink-0"
                        />
                        <div className="text-xs text-[#57473D] space-y-1 flex-1">
                          <p className="font-semibold text-[#965310] flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5" />
                            <span>VietQR gợi ý Đợt {vietQr.phase} ({formatVnd(vietQr.amountVnd)})</span>
                          </p>
                          <p>
                            STK: <strong className="text-[#2A1E17]">{vietQr.accountNo}</strong> ({vietQr.bankCode})
                          </p>
                          <p>
                            Nội dung: <strong className="text-[#6E2220]">{vietQr.addInfo}</strong>
                          </p>
                          <button
                            type="button"
                            onClick={handleCopyVietQr}
                            className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#6E2220]/40 text-[#6E2220] font-medium hover:bg-[#FAF7F2]"
                          >
                            {copiedQrInfo ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedQrInfo ? 'Đã chép' : 'Chép gửi Zalo'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. Pilgrims & Visa Tracking */}
                  <div className="bg-white rounded-lg border border-[#E4D9C8] p-4 space-y-4">
                    <h4 className="font-semibold text-sm text-[#2A1E17] pb-2 border-b border-[#E4D9C8]">
                      Hồ sơ hành giả, Hộ chiếu &amp; Visa ({detail.pilgrims.length})
                    </h4>

                    <div className="space-y-4">
                      {detail.pilgrims.map((p, idx) => {
                        const draft = pilgrimDrafts[p.id];
                        if (!draft) return null;
                        return (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#965310]">
                                Hành giả #{idx + 1}
                              </span>
                              <span
                                className={`text-xs font-medium ${
                                  p.passport_validity.isValid ? 'text-[#166534]' : 'text-[#92400E]'
                                }`}
                              >
                                {p.passport_validity.message}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-medium text-[#57473D]">Họ tên</label>
                                <input
                                  type="text"
                                  value={draft.full_name}
                                  onChange={(e) =>
                                    setPilgrimDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: { ...prev[p.id], full_name: e.target.value },
                                    }))
                                  }
                                  className="mt-0.5 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-[#57473D]">Pháp danh</label>
                                <input
                                  type="text"
                                  value={draft.dharma_name}
                                  onChange={(e) =>
                                    setPilgrimDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: { ...prev[p.id], dharma_name: e.target.value },
                                    }))
                                  }
                                  className="mt-0.5 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-[#57473D]">Số hộ chiếu</label>
                                <input
                                  type="text"
                                  value={draft.passport_number}
                                  onChange={(e) =>
                                    setPilgrimDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: { ...prev[p.id], passport_number: e.target.value.toUpperCase() },
                                    }))
                                  }
                                  className="mt-0.5 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-[#57473D]">
                                  Hạn hộ chiếu (YYYY-MM-DD)
                                </label>
                                <input
                                  type="date"
                                  value={draft.passport_expiry}
                                  onChange={(e) =>
                                    setPilgrimDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: { ...prev[p.id], passport_expiry: e.target.value },
                                    }))
                                  }
                                  className="mt-0.5 w-full min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-[#57473D]">Visa Ấn Độ</label>
                                <select
                                  value={draft.india_visa_status}
                                  onChange={(e) =>
                                    setPilgrimDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: {
                                        ...prev[p.id],
                                        india_visa_status: e.target.value as VisaStatus,
                                      },
                                    }))
                                  }
                                  className="mt-0.5 w-full min-h-[36px] px-2 rounded border border-[#D8CBB8] bg-white text-xs"
                                >
                                  {(['not_started', 'submitted', 'approved', 'rejected'] as VisaStatus[]).map((st) => (
                                    <option key={st} value={st}>
                                      {getVisaStatusLabel(st)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-[#57473D]">Visa Nepal</label>
                                <select
                                  value={draft.nepal_visa_status}
                                  onChange={(e) =>
                                    setPilgrimDrafts((prev) => ({
                                      ...prev,
                                      [p.id]: {
                                        ...prev[p.id],
                                        nepal_visa_status: e.target.value as VisaStatus,
                                      },
                                    }))
                                  }
                                  className="mt-0.5 w-full min-h-[36px] px-2 rounded border border-[#D8CBB8] bg-white text-xs"
                                >
                                  {(['not_started', 'submitted', 'approved', 'rejected'] as VisaStatus[]).map((st) => (
                                    <option key={st} value={st}>
                                      {getVisaStatusLabel(st)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <input
                                type="text"
                                value={draft.health_note}
                                onChange={(e) =>
                                  setPilgrimDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: { ...prev[p.id], health_note: e.target.value },
                                  }))
                                }
                                placeholder="Ghi chú sức khỏe / ăn chay..."
                                className="flex-1 min-h-[36px] px-2.5 rounded border border-[#D8CBB8] bg-white text-xs"
                              />
                              <button
                                type="button"
                                disabled={savingPilgrimId === p.id}
                                onClick={() => void handleSavePilgrim(p)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60 whitespace-nowrap"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{savingPilgrimId === p.id ? 'Đang lưu...' : 'Lưu hành giả'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Private KYC Documents (Authenticated Stream) */}
                  <div className="bg-white rounded-lg border border-[#E4D9C8] p-4 space-y-3">
                    <h4 className="font-semibold text-sm text-[#2A1E17] pb-2 border-b border-[#E4D9C8]">
                      Tài liệu Hộ chiếu / Ảnh thẻ riêng tư ({detail.documents.length})
                    </h4>
                    {detail.documents.length === 0 ? (
                      <p className="text-xs text-[#7A6A5F]">Chưa có tệp hộ chiếu hoặc ảnh 4x6 nào được tải lên.</p>
                    ) : (
                      <ul className="divide-y divide-[#E4D9C8]/75 text-xs">
                        {detail.documents.map((doc) => (
                          <li key={doc.id} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-medium text-[#2A1E17] truncate">{doc.original_filename}</p>
                              <p className="text-[#7A6A5F]">
                                Loại: {doc.doc_type} · {Math.max(1, Math.round(doc.size_bytes / 1024))} KB
                              </p>
                            </div>
                            <a
                              href={getKycDocumentStreamUrl(doc.id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#6E2220]/40 text-[#6E2220] font-medium hover:bg-[#FAF7F2] whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Xem / Tải (Bảo mật)</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="text-[11px] text-[#7A6A5F] flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" />
                      <span>Mọi lượt xem tài liệu KYC đều được ghi nhận tự động vào Nhật ký kiểm toán.</span>
                    </p>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
