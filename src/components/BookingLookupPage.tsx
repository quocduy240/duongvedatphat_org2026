import { useState, useEffect, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  FileUp,
  Loader2,
  MessageCircle,
  Phone,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { DocumentType, VietQrResult } from '../domain/entities';
import { SITE_INFO } from '../data/pilgrimageData';
import {
  ApiClientError,
  fetchPublicVietQr,
  formatIsoDateVi,
  formatVnd,
  getBookingStatusLabel,
  getPaymentStatusLabel,
  getVisaStatusLabel,
  lookupPublicBooking,
  uploadPublicBookingDocument,
  type LookupBookingResponse,
} from '../lib/publicApi';

interface BookingLookupPageProps {
  initialCode?: string;
  onNavigateHome: () => void;
}

export function BookingLookupPage({
  initialCode = '',
  onNavigateHome,
}: BookingLookupPageProps) {
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<LookupBookingResponse | null>(null);
  const [vietQr, setVietQr] = useState<VietQrResult | null>(null);
  const [copiedTransferInfo, setCopiedTransferInfo] = useState(false);

  const [docType, setDocType] = useState<DocumentType>('passport');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docFeedback, setDocFeedback] = useState('');
  const [docError, setDocError] = useState('');

  useEffect(() => {
    if (initialCode) setCode(initialCode);
  }, [initialCode]);

  const handleLookup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanPhone = phone.trim();

    if (!/^[A-Z0-9]{3,12}-[A-Z0-9]{4}$/.test(cleanCode)) {
      setErrorMessage('Mã giữ chỗ có dạng DP26-XXXX hoặc DP27-XXXX. Vui lòng kiểm tra lại.');
      return;
    }

    if (cleanPhone.replace(/[\s.-]/g, '').length < 9) {
      setErrorMessage('Vui lòng nhập số điện thoại đã dùng khi đăng ký.');
      return;
    }

    setErrorMessage('');
    setLoading(true);
    setDocFeedback('');
    setDocError('');

    try {
      const data = await lookupPublicBooking(cleanCode, cleanPhone);
      setResult(data);
      const qr = await fetchPublicVietQr(cleanCode, cleanPhone, 'auto');
      setVietQr(qr);
    } catch (err) {
      setResult(null);
      setVietQr(null);
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Không thể tra cứu hồ sơ lúc này. Vui lòng thử lại sau ít phút.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyTransferInfo = async () => {
    if (!vietQr) return;
    const text = `STK: ${vietQr.accountNo} (${vietQr.bankCode}) - ${vietQr.accountName}\nSố tiền: ${formatVnd(vietQr.amountVnd)}\nNội dung: ${vietQr.addInfo}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTransferInfo(true);
      window.setTimeout(() => setCopiedTransferInfo(false), 2400);
    } catch {
      setCopiedTransferInfo(false);
    }
  };

  const handleUploadDocument = async (file: File | null) => {
    if (!file || !result) return;
    if (file.size > 5 * 1024 * 1024) {
      setDocError('Tệp vượt quá 5 MB. Vui lòng chọn ảnh có dung lượng nhỏ hơn.');
      return;
    }
    setDocError('');
    setDocFeedback('');
    setUploadingDoc(true);
    try {
      const saved = await uploadPublicBookingDocument({
        bookingCode: result.booking.booking_code,
        phone: phone.trim() || result.booking.contact_phone,
        docType,
        file,
      });
      setResult((prev) =>
        prev
          ? {
              ...prev,
              documents: [saved, ...prev.documents],
            }
          : prev
      );
      setDocFeedback(`Đã lưu an toàn tệp: ${saved.original_filename}`);
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : 'Không thể tải tệp lên lúc này. Vui lòng gửi qua Zalo.'
      );
    } finally {
      setUploadingDoc(false);
    }
  };

  const paidPercent = result
    ? Math.min(
        100,
        Math.round(
          (result.booking.paid_amount_vnd / Math.max(1, result.booking.total_amount_vnd)) * 100
        )
      )
    : 0;

  const isBookingActive = Boolean(result && result.booking.booking_status !== 'cancelled');
  const isPhase1Done = Boolean(
    result &&
      (result.booking.payment_status === 'paid' ||
        result.booking.paid_amount_vnd >= result.booking.phase1_required_vnd)
  );
  const isVisaDone = Boolean(
    result &&
      result.pilgrims.length > 0 &&
      result.pilgrims.every(
        (p) =>
          (p.india_visa_status === 'approved' || p.india_visa_status === 'submitted') &&
          (p.nepal_visa_status === 'approved' || p.nepal_visa_status === 'submitted')
      )
  );
  const hasAnyVisaProgress = Boolean(
    result &&
      (result.documents.length > 0 ||
        result.pilgrims.some(
          (p) => p.india_visa_status !== 'not_started' || p.nepal_visa_status !== 'not_started'
        ))
  );
  const isReadyToDepart = Boolean(
    result &&
      result.booking.payment_status === 'paid' &&
      result.booking.booking_status === 'confirmed'
  );

  const milestoneSteps = [
    {
      step: '01',
      title: 'Đã giữ chỗ',
      desc: isBookingActive
        ? `Mã ${result!.booking.booking_code} đã ghi nhận`
        : 'Gửi phiếu & nhận mã DP26-XXXX',
      state: isBookingActive ? ('done' as const) : ('idle' as const),
    },
    {
      step: '02',
      title: 'Cọc đợt 1',
      desc: isPhase1Done
        ? 'Đã xác nhận tiền cọc đợt 1'
        : '15.000.000 VNĐ giữ vé & Visa',
      state: isPhase1Done
        ? ('done' as const)
        : isBookingActive
          ? ('current' as const)
          : ('idle' as const),
    },
    {
      step: '03',
      title: 'Hồ sơ & Visa',
      desc: isVisaDone
        ? 'Đã nộp / duyệt Visa Ấn Độ & Nepal'
        : hasAnyVisaProgress
          ? `Đã nộp ${result!.documents.length} tệp · Đang làm Visa`
          : 'Nộp ảnh hộ chiếu & ảnh thẻ 4x6',
      state: isVisaDone
        ? ('done' as const)
        : isPhase1Done || hasAnyVisaProgress
          ? ('current' as const)
          : ('idle' as const),
    },
    {
      step: '04',
      title: 'Sẵn sàng khởi hành',
      desc: isReadyToDepart
        ? 'Hoàn tất trọn gói · Chờ ngày tập trung'
        : 'Hoàn tất đợt 2 & nhận phổ biến đoàn',
      state: isReadyToDepart
        ? ('done' as const)
        : isVisaDone
          ? ('current' as const)
          : ('idle' as const),
    },
  ];

  return (
    <section className="py-10 sm:py-16 min-h-[75vh]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6E2220] hover:text-[#965310] transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang hành trình</span>
        </button>

        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
            Cổng Tra Cứu Hồ Sơ Hành Hương
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
            Kiểm tra tiến độ giữ chỗ, chuyển khoản &amp; Visa
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#57473D] leading-relaxed">
            Nhập đúng <strong>Mã giữ chỗ (DP26-XXXX)</strong> và{' '}
            <strong>Số điện thoại đã đăng ký</strong> để xem trạng thái hồ sơ riêng tư của gia đình.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleLookup}
          noValidate
          className="mt-8 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label
                htmlFor="lookup-code"
                className="block text-sm font-medium text-[#2A1E17]"
              >
                Mã giữ chỗ <span className="text-[#6E2220]">*</span>
              </label>
              <input
                id="lookup-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="DP26-XXXX"
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] uppercase tracking-wider tabular-nums focus:outline-none focus:border-[#6E2220]"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="lookup-phone"
                className="block text-sm font-medium text-[#2A1E17]"
              >
                Số điện thoại đăng ký <span className="text-[#6E2220]">*</span>
              </label>
              <input
                id="lookup-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] tabular-nums focus:outline-none focus:border-[#6E2220]"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[46px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>{loading ? 'Đang tìm...' : 'Tra cứu'}</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]"
            >
              {errorMessage}
            </div>
          )}
        </form>

        {/* 4-Step Visual Pilgrimage Progress Tracker */}
        <div
          aria-label="Lộ trình 4 bước chuẩn bị hồ sơ hành hương"
          className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {milestoneSteps.map((m) => (
            <div
              key={m.step}
              className={`p-4 rounded-lg border transition-colors ${
                m.state === 'done'
                  ? 'bg-[#FAF7F2] border-[#C9963B]'
                  : m.state === 'current'
                    ? 'bg-[#F2EBE0]/85 border-[#6E2220]/50'
                    : 'bg-[#FAF7F2]/75 border-[#E4D9C8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wide text-[#965310] tabular-nums">
                  Bước {m.step}
                </span>
                {m.state === 'done' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E5E3E]">
                    <Check className="w-3.5 h-3.5" />
                    <span>Hoàn tất</span>
                  </span>
                )}
                {m.state === 'current' && (
                  <span className="text-[11px] font-semibold text-[#6E2220]">Đang thực hiện</span>
                )}
              </div>
              <p className="mt-1.5 font-serif text-lg font-semibold text-[#2A1E17] leading-snug">
                {m.title}
              </p>
              <p className="mt-1 text-xs text-[#57473D] leading-relaxed">{m.desc}</p>
            </div>
          ))}
        </div>

        {/* Lookup Result Panel */}
        {result && (
          <div className="mt-8 space-y-6">
            {/* Summary & Deposit Progress */}
            <div className="bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 border-b border-[#E4D9C8]">
                <div>
                  <p className="text-xs font-medium text-[#965310] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{getBookingStatusLabel(result.booking.booking_status)}</span>
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-semibold text-[#2A1E17] tabular-nums">
                    {result.booking.booking_code} · {result.booking.contact_name}
                  </h2>
                </div>
                <p className="text-sm font-medium text-[#6E2220]">
                  {getPaymentStatusLabel(result.booking.payment_status)}
                </p>
              </div>

              {/* Payment Progress Bar */}
              <div className="mt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="text-[#57473D]">Tiến độ hoàn tất kinh phí</span>
                  <span className="font-semibold text-[#2A1E17] tabular-nums">
                    {formatVnd(result.booking.paid_amount_vnd)} /{' '}
                    {formatVnd(result.booking.total_amount_vnd)} ({paidPercent}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-[#E4D9C8] overflow-hidden">
                  <div
                    className="h-full bg-[#6E2220] transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${paidPercent / 100})` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm text-[#57473D]">
                  <div className="p-3 rounded bg-[#F2EBE0]/60 border border-[#E4D9C8]">
                    <p className="text-xs text-[#7A6A5F]">Đợt 1 (Đặt cọc)</p>
                    <p className="mt-0.5 font-semibold text-[#2A1E17] tabular-nums">
                      {formatVnd(result.booking.phase1_required_vnd)}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-[#F2EBE0]/60 border border-[#E4D9C8]">
                    <p className="text-xs text-[#7A6A5F]">
                      Đợt 2 (Trước {formatIsoDateVi(result.booking.phase2_deadline_date)})
                    </p>
                    <p className="mt-0.5 font-semibold text-[#2A1E17] tabular-nums">
                      {formatVnd(result.booking.phase2_required_vnd)}
                    </p>
                  </div>
                  <div className="p-3 rounded bg-[#F2EBE0]/60 border border-[#E4D9C8]">
                    <p className="text-xs text-[#7A6A5F]">Còn lại cần hoàn tất</p>
                    <p className="mt-0.5 font-semibold text-[#6E2220] tabular-nums">
                      {formatVnd(result.booking.remaining_amount_vnd)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dynamic VietQR Block (when bank configured and balance remaining) */}
              {vietQr && vietQr.isBankConfigured && result.booking.remaining_amount_vnd > 0 && (
                <div className="mt-6 pt-6 border-t border-[#E4D9C8] grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-5 flex justify-center">
                    <div className="p-3 rounded-lg bg-white border border-[#E4D9C8]">
                      <img
                        src={vietQr.qrImageUrl}
                        alt={`Mã VietQR chuyển khoản ${vietQr.addInfo}`}
                        className="w-52 h-52 object-contain"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-7 space-y-2 text-sm">
                    <p className="text-xs font-medium text-[#965310] flex items-center gap-1.5">
                      <QrCode className="w-4 h-4" />
                      <span>Mã VietQR chuyển khoản nhanh (Đợt {vietQr.phase})</span>
                    </p>
                    <p className="text-[#57473D]">
                      Ngân hàng: <strong className="text-[#2A1E17]">{vietQr.bankCode}</strong>
                    </p>
                    <p className="text-[#57473D] tabular-nums">
                      Số tài khoản: <strong className="text-[#2A1E17]">{vietQr.accountNo}</strong>
                    </p>
                    {vietQr.accountName && (
                      <p className="text-[#57473D]">
                        Chủ tài khoản:{' '}
                        <strong className="text-[#2A1E17]">{vietQr.accountName}</strong>
                      </p>
                    )}
                    <p className="text-[#57473D] tabular-nums">
                      Số tiền Đợt {vietQr.phase}:{' '}
                      <strong className="text-[#6E2220]">{formatVnd(vietQr.amountVnd)}</strong>
                    </p>
                    <p className="text-[#57473D]">
                      Nội dung bắt buộc:{' '}
                      <strong className="text-[#6E2220] tracking-wide">{vietQr.addInfo}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyTransferInfo}
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#6E2220] text-xs sm:text-sm font-medium text-[#6E2220] hover:bg-[#6E2220]/5 transition-colors"
                    >
                      {copiedTransferInfo ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Đã chép thông tin chuyển khoản</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Sao chép thông tin chuyển khoản</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Pilgrims & Visa Status */}
            <div className="bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
              <h3 className="font-serif text-2xl font-semibold text-[#2A1E17]">
                Danh sách đồng đạo &amp; tình trạng Visa ({result.pilgrims.length} người)
              </h3>
              <ul className="mt-4 divide-y divide-[#E4D9C8]">
                {result.pilgrims.map((p) => (
                  <li key={p.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium text-[#2A1E17]">
                        {p.full_name}
                        {p.dharma_name ? ` (Pháp danh: ${p.dharma_name})` : ''}
                      </p>
                      <span className="text-xs text-[#7A6A5F] tabular-nums">
                        Visa Ấn Độ:{' '}
                        <strong className="text-[#2A1E17]">
                          {getVisaStatusLabel(p.india_visa_status)}
                        </strong>{' '}
                        · Visa Nepal:{' '}
                        <strong className="text-[#2A1E17]">
                          {getVisaStatusLabel(p.nepal_visa_status)}
                        </strong>
                      </span>
                    </div>
                    <p
                      className={`text-xs flex items-center gap-1.5 ${
                        p.passport_validity.status === 'expiring_soon' ||
                        p.passport_validity.status === 'invalid_format'
                          ? 'text-[#6E2220] font-medium'
                          : 'text-[#57473D]'
                      }`}
                    >
                      {(p.passport_validity.status === 'expiring_soon' ||
                        p.passport_validity.status === 'invalid_format') && (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Hộ chiếu: {p.passport_validity.message}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Private KYC Document Uploader */}
            <div className="bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
              <h3 className="font-serif text-2xl font-semibold text-[#2A1E17]">
                Hồ sơ hộ chiếu &amp; ảnh thẻ đã nộp ({result.documents.length})
              </h3>
              <p className="mt-1 text-sm text-[#57473D]">
                Hồ sơ được lưu trữ riêng tư để phục vụ làm Visa Ấn Độ &amp; Nepal và tự động xóa an
                toàn sau khi hoàn mãn chuyến đi.
              </p>

              {result.documents.length > 0 && (
                <ul className="mt-4 divide-y divide-[#E4D9C8]/80 border-y border-[#E4D9C8]/80 text-sm">
                  {result.documents.map((doc) => (
                    <li key={doc.id} className="py-2.5 flex items-center justify-between gap-4">
                      <span className="font-medium text-[#2A1E17] truncate">
                        {doc.original_filename}
                      </span>
                      <span className="text-xs text-[#7A6A5F] shrink-0 tabular-nums">
                        {Math.max(1, Math.round(doc.size_bytes / 1024))} KB
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <select
                  aria-label="Loại giấy tờ cần bổ sung"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  className="min-h-[44px] px-3 py-2 rounded-md bg-white border border-[#D8CBB8] text-sm text-[#2A1E17]"
                >
                  <option value="passport">Trang thông tin Hộ chiếu</option>
                  <option value="portrait_4x6">Ảnh thẻ 4x6 nền trắng</option>
                  <option value="other">Giấy tờ bổ sung khác</option>
                </select>

                <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#C9963B] bg-[#F2EBE0]/65 text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] cursor-pointer transition-colors whitespace-nowrap">
                  {uploadingDoc ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
                  ) : (
                    <FileUp className="w-4 h-4 text-[#6E2220]" />
                  )}
                  <span>{uploadingDoc ? 'Đang tải lên...' : 'Tải thêm ảnh hộ chiếu / 4x6'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    disabled={uploadingDoc}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      void handleUploadDocument(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {docFeedback && (
                <p className="mt-2.5 text-sm text-[#2E5E3E] font-medium">{docFeedback}</p>
              )}
              {docError && <p className="mt-2.5 text-sm text-[#6E2220]">{docError}</p>}

              <div className="mt-6 pt-5 border-t border-[#E4D9C8] flex flex-wrap items-center gap-3">
                <a
                  href={result.zalo_prefill_url || SITE_INFO.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Nhắn Zalo Tịnh Thanh</span>
                </a>
                <a
                  href={`tel:${SITE_INFO.coordinatorPhoneRaw}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#6E2220]" />
                  <span>Gọi {SITE_INFO.coordinatorPhoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
