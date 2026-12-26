import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  Check,
  Copy,
  FileUp,
  Loader2,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  DeparturePublicSummary,
  DocumentType,
  RoomPreference,
  TourEntity,
} from '../domain/entities';
import { SITE_INFO } from '../data/pilgrimageData';
import {
  ApiClientError,
  createPublicBooking,
  formatIsoDateVi,
  formatVnd,
  uploadPublicBookingDocument,
  type CreateBookingResponse,
  type UploadedDocumentResponse,
} from '../lib/publicApi';

declare global {
  interface Window {
    turnstile?: {
      ready?: (cb: () => void) => void;
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          theme?: 'light' | 'dark' | 'auto';
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: (errorCode?: string | number) => void;
        }
      ) => string;
      getResponse?: (widgetId?: string) => string | undefined;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

interface RegistrationSectionProps {
  tour: TourEntity;
  departures?: DeparturePublicSummary[];
  selectedDepartureCode?: string;
  onSelectDepartureCode?: (code: string) => void;
  remainingSeats: number;
  phase2DeadlineDate: string;
  turnstileSiteKey: string;
  turnstileConfigLoaded?: boolean;
  onRefreshTurnstileConfig?: () => void;
  onBookingCreated: () => void;
  onNavigateLookup: (code?: string) => void;
}

const LAST_BOOKING_STORAGE_KEY = 'dvdp_last_booking_v2';

export function RegistrationSection({
  tour,
  departures = [],
  selectedDepartureCode,
  onSelectDepartureCode,
  remainingSeats,
  phase2DeadlineDate,
  turnstileSiteKey,
  turnstileConfigLoaded = true,
  onRefreshTurnstileConfig,
  onBookingCreated,
  onNavigateLookup,
}: RegistrationSectionProps) {
  const activeDeparture =
    departures.find((d) => d.departure_code === selectedDepartureCode) ??
    departures.find((d) => d.is_featured) ??
    departures[0] ??
    null;

  const effectiveDepartureCode = activeDeparture?.departure_code ?? 'DP26';
  const effectivePriceVnd = activeDeparture?.price_vnd ?? tour.price_vnd;
  const effectiveMaxSeats = activeDeparture?.max_seats ?? tour.max_seats;
  const effectiveRemainingSeats =
    activeDeparture !== null ? activeDeparture.remaining_seats : remainingSeats;
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pilgrimsCount, setPilgrimsCount] = useState('1');
  const [roomPreference, setRoomPreference] = useState<RoomPreference>('shared');
  const [passportStatus, setPassportStatus] = useState('Đã có hộ chiếu còn hạn ≥ 6 tháng');
  const [note, setNote] = useState('');
  const [honeypotWebsite, setHoneypotWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileWidgetError, setTurnstileWidgetError] = useState('');
  const [turnstileWidgetMounted, setTurnstileWidgetMounted] = useState(false);
  const [turnstileMountNonce, setTurnstileMountNonce] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const [confirmedBooking, setConfirmedBooking] = useState<CreateBookingResponse | null>(() => {
    try {
      const raw = window.localStorage.getItem(LAST_BOOKING_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as CreateBookingResponse;
    } catch {
      // Ignore storage read issues
    }
    return null;
  });

  // Optional immediate KYC upload after booking confirmation
  const [docType, setDocType] = useState<DocumentType>('passport');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocumentResponse[]>([]);
  const [docMessage, setDocMessage] = useState('');
  const [docError, setDocError] = useState('');

  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!turnstileSiteKey || confirmedBooking) {
      setTurnstileWidgetMounted(false);
      return;
    }

    let cancelled = false;
    let attachedScript: HTMLScriptElement | null = null;
    let pollTimer: number | null = null;
    let mounted = false;

    const renderWidget = () => {
      if (cancelled || mounted || !window.turnstile || !turnstileContainerRef.current) return;
      mounted = true;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore remove failure
        }
        turnstileWidgetIdRef.current = null;
      }
      // Ensure clean mount node with zero leftover DOM nodes
      turnstileContainerRef.current.replaceChildren();
      setTurnstileWidgetError('');
      setTurnstileWidgetMounted(true);
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey,
        action: 'booking_register',
        theme: 'light',
        callback: (token) => {
          setTurnstileToken(token);
          setTurnstileWidgetError('');
        },
        'expired-callback': () => {
          setTurnstileToken('');
          setTurnstileWidgetError(
            'Mã xác thực bảo mật đã hết hạn. Vui lòng tích xác nhận lại phía trên.'
          );
        },
        'error-callback': (errorCode) => {
          setTurnstileToken('');
          const codeStr = errorCode !== undefined ? String(errorCode) : '';
          if (codeStr.startsWith('110200')) {
            setTurnstileWidgetError(
              'Tên miền hiện tại chưa được cấp phép trong Cloudflare Turnstile (mã 110200). Vui lòng truy cập qua duongvedatphat.org.'
            );
          } else {
            setTurnstileWidgetError(
              'Không thể hoàn tất khung xác thực Turnstile. Vui lòng bấm "Tải lại khung xác thực" và thử lại.'
            );
          }
        },
      });
    };

    const mountWhenReady = () => {
      if (cancelled || mounted || !window.turnstile) return;
      if (typeof window.turnstile.ready === 'function') {
        window.turnstile.ready(renderWidget);
      } else {
        renderWidget();
      }
    };

    if (window.turnstile) {
      mountWhenReady();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/"]'
      );
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.addEventListener('load', mountWhenReady);
        script.addEventListener('error', () => {
          if (!cancelled) {
            setTurnstileWidgetError(
              'Không tải được khung xác thực bảo mật (có thể do trình chặn quảng cáo hoặc mạng). Vui lòng tắt chặn quảng cáo rồi tải lại.'
            );
          }
        });
        attachedScript = script;
        document.head.appendChild(script);
      } else {
        existing.addEventListener('load', mountWhenReady);
        attachedScript = existing;
      }

      // Poll briefly in case an existing script already finished loading before listener attached
      let attempts = 0;
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (window.turnstile) {
          mountWhenReady();
        } else if (attempts >= 80) {
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
          if (!cancelled && !mounted) {
            setTurnstileWidgetError(
              'Khung xác thực bảo mật phản hồi chậm. Vui lòng bấm "Tải lại khung xác thực" hoặc tắt trình chặn quảng cáo.'
            );
          }
        }
      }, 125);
    }

    return () => {
      cancelled = true;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
      if (attachedScript) {
        attachedScript.removeEventListener('load', mountWhenReady);
      }
      if (turnstileWidgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [turnstileSiteKey, confirmedBooking, turnstileMountNonce]);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(SITE_INFO.coordinatorPhoneRaw);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2200);
    } catch {
      setCopiedPhone(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const cleanedPhone = phone.replace(/[\s.-]/g, '');

    if (trimmedName.length < 2) {
      setErrorMessage('Vui lòng nhập họ tên hoặc pháp danh để đoàn tiện liên hệ.');
      return;
    }

    if (!/^(\+?84|0)\d{8,10}$/.test(cleanedPhone)) {
      setErrorMessage('Số điện thoại / Zalo chưa đúng định dạng Việt Nam (ví dụ: 0388 770 353).');
      return;
    }

    if (!turnstileConfigLoaded) {
      setErrorMessage('Hệ thống đang khởi tạo ô xác thực bảo mật, vui lòng đợi 1–2 giây rồi bấm gửi lại.');
      onRefreshTurnstileConfig?.();
      return;
    }

    const domTurnstileInput =
      turnstileContainerRef.current?.querySelector<HTMLInputElement>(
        'input[name="cf-turnstile-response"]'
      )?.value?.trim() || '';

    const liveTurnstileToken =
      turnstileToken ||
      (turnstileWidgetIdRef.current &&
        typeof window.turnstile?.getResponse === 'function' &&
        window.turnstile.getResponse(turnstileWidgetIdRef.current)?.trim()) ||
      domTurnstileInput ||
      '';

    if (turnstileSiteKey && !liveTurnstileToken) {
      setErrorMessage(
        'Vui lòng đợi ô xác thực chống spam phía trên hiện dấu tích xanh (hoặc bấm "Tải lại khung xác thực") rồi bấm gửi.'
      );
      return;
    }

    setErrorMessage('');
    setSubmitting(true);

    try {
      const count = Math.max(1, Math.min(15, Number(pilgrimsCount) || 1));
      const result = await createPublicBooking({
        departure_code: effectiveDepartureCode,
        contact_name: trimmedName,
        contact_phone: phone.trim(),
        contact_email: email.trim() || undefined,
        pilgrim_count: count,
        room_preference: roomPreference,
        passport_status_note: passportStatus,
        special_note: note.trim(),
        turnstile_token: liveTurnstileToken,
        'cf-turnstile-response': liveTurnstileToken,
        website: honeypotWebsite,
      });

      setTurnstileToken('');
      setConfirmedBooking(result);
      setUploadedDocs([]);
      setDocMessage('');
      setDocError('');
      try {
        window.localStorage.setItem(LAST_BOOKING_STORAGE_KEY, JSON.stringify(result));
      } catch {
        // Ignore storage errors
      }
      onBookingCreated();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        if (/turnstile|chống spam/i.test(err.message) && !turnstileSiteKey) {
          onRefreshTurnstileConfig?.();
        }
      } else {
        setErrorMessage(
          'Có lỗi kết nối khi gửi phiếu đăng ký. Vui lòng thử lại hoặc gọi trực tiếp Tịnh Thanh (0388 770 353).'
        );
      }
      setTurnstileToken('');
      if (turnstileWidgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.reset(turnstileWidgetIdRef.current);
        } catch {
          // Ignore
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyZaloMessage = async () => {
    if (!confirmedBooking) return;
    try {
      await navigator.clipboard.writeText(confirmedBooking.zalo_prefill_message);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setCopiedSummary(false);
    }
  };

  const handleUploadDocument = async (file: File | null) => {
    if (!file || !confirmedBooking) return;
    if (file.size > 5 * 1024 * 1024) {
      setDocError('Tệp vượt quá giới hạn 5 MB. Vui lòng chọn ảnh gọn hơn.');
      return;
    }
    setDocError('');
    setDocMessage('');
    setUploadingDoc(true);
    try {
      const saved = await uploadPublicBookingDocument({
        bookingCode: confirmedBooking.booking_code,
        phone: confirmedBooking.contact_phone,
        docType,
        file,
      });
      setUploadedDocs((prev) => [saved, ...prev]);
      setDocMessage(`Đã lưu an toàn hồ sơ: ${saved.original_filename}`);
    } catch (err) {
      setDocError(
        err instanceof Error
          ? err.message
          : 'Không thể tải tệp lên lúc này. Quý đồng đạo có thể gửi qua Zalo.'
      );
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleResetForm = () => {
    setConfirmedBooking(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setPilgrimsCount('1');
    setRoomPreference('shared');
    setNote('');
    setTurnstileToken('');
    setUploadedDocs([]);
    setDocMessage('');
    setDocError('');
    try {
      window.localStorage.removeItem(LAST_BOOKING_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const phase2DateLabel = formatIsoDateVi(phase2DeadlineDate) || '15/02/2027';

  return (
    <section id="dang-ky" className="py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Coordinator Direct Support & Dedication Vow */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
                Chỉ Dẫn &amp; Đăng Ký Hành Hương
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
                Kết duyên lành cho chuyến hành hương Đầu Xuân 2027
              </h2>

              <blockquote className="mt-6 py-5 border-y border-[#E4D9C8] font-serif italic text-lg sm:text-xl leading-relaxed text-[#3F2F26]">
                {SITE_INFO.closingVow}
              </blockquote>

              {/* Direct Coordinator Card */}
              <div className="mt-7 p-5 sm:p-6 rounded-lg bg-[#F2EBE0]/80 border border-[#E4D9C8]">
                <p className="text-xs font-medium text-[#965310]">
                  Phụ trách chỉ dẫn &amp; ghi danh trực tiếp
                </p>
                <p className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  {tour.coordinator_name}
                </p>
                <p className="mt-1 text-xl font-semibold text-[#6E2220] tabular-nums tracking-tight">
                  {tour.coordinator_phone}
                </p>
                <p className="mt-1 text-xs text-[#7A6A5F]">
                  Điện thoại · Zalo hỗ trợ giải đáp lịch trình, hộ chiếu &amp; visa
                </p>

                <div className="mt-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2.5">
                  <a
                    href={`tel:${SITE_INFO.coordinatorPhoneRaw}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Gọi điện ngay</span>
                  </a>

                  <a
                    href={SITE_INFO.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#6E2220] bg-[#FAF7F2] text-[#6E2220] text-sm font-medium hover:bg-[#6E2220]/5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Nhắn Zalo</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-[#57473D] text-sm font-medium hover:text-[#2A1E17] transition-colors whitespace-nowrap"
                  >
                    {copiedPhone ? (
                      <>
                        <Check className="w-4 h-4 text-[#6E2220]" />
                        <span>Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Chép số</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 3 Clear Steps After Submitting */}
              <div className="mt-5 p-5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
                <p className="text-xs font-semibold text-[#965310] tracking-wide">
                  3 bước sau khi gửi phiếu giữ chỗ
                </p>
                <ol className="mt-3 space-y-2.5 text-xs sm:text-sm text-[#57473D]">
                  <li className="flex items-baseline gap-2.5">
                    <span className="font-semibold text-[#6E2220] tabular-nums shrink-0">01.</span>
                    <span>
                      Hệ thống cấp ngay mã giữ chỗ{' '}
                      <strong className="text-[#2A1E17]">{effectiveDepartureCode}-XXXX</strong>.
                    </span>
                  </li>
                  <li className="flex items-baseline gap-2.5">
                    <span className="font-semibold text-[#6E2220] tabular-nums shrink-0">02.</span>
                    <span>
                      {tour.coordinator_name} liên hệ qua Điện thoại / Zalo để xác nhận chỗ và hướng
                      dẫn hồ sơ Visa.
                    </span>
                  </li>
                  <li className="flex items-baseline gap-2.5">
                    <span className="font-semibold text-[#6E2220] tabular-nums shrink-0">03.</span>
                    <span>
                      Theo dõi tiến độ đặt cọc, mã VietQR và nộp ảnh hộ chiếu tại mục{' '}
                      <button
                        type="button"
                        onClick={() => onNavigateLookup()}
                        className="font-semibold text-[#6E2220] underline underline-offset-4 hover:text-[#965310]"
                      >
                        Tra cứu hồ sơ
                      </button>
                      .
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          </div>

          {/* Right Column: Real Booking Form & Confirmation Screen */}
          <div className="lg:col-span-7 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-8">
            {confirmedBooking ? (
              <div>
                <p className="text-xs font-medium text-[#965310] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Phiếu ghi danh đã lưu vào hệ thống đoàn</span>
                </p>
                <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  Hoan hỷ ghi nhận giữ chỗ của quý đồng đạo
                </h3>
                <p className="mt-2 text-sm text-[#57473D] leading-relaxed">
                  Thông tin phiếu đã được chuyển tới ban tổ chức. Quý đồng đạo vui lòng lưu lại{' '}
                  <strong className="text-[#6E2220]">Mã giữ chỗ</strong> bên dưới và gửi qua Zalo
                  cho <strong className="text-[#2A1E17]">{confirmedBooking.coordinator_name}</strong>{' '}
                  để hoàn tất xác nhận chỗ và hướng dẫn làm Visa Ấn Độ – Nepal.
                </p>

                {/* Highlighted Booking Code Box */}
                <div className="mt-5 p-4 sm:p-5 rounded-lg bg-[#F2EBE0]/80 border border-[#C9963B]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#7A6A5F]">Mã giữ chỗ chính thức</p>
                    <p className="mt-0.5 font-serif text-3xl font-semibold text-[#6E2220] tracking-wide tabular-nums">
                      {confirmedBooking.booking_code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateLookup(confirmedBooking.booking_code)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-md bg-[#FAF7F2] border border-[#E4D9C8] text-xs sm:text-sm font-medium text-[#2A1E17] hover:border-[#B86B1A] transition-colors whitespace-nowrap"
                  >
                    <Search className="w-4 h-4 text-[#6E2220]" />
                    <span>Mở trang tra cứu &amp; VietQR</span>
                  </button>
                </div>

                <dl className="mt-5 divide-y divide-[#E4D9C8] border-y border-[#E4D9C8] text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Họ tên / Pháp danh</dt>
                    <dd className="font-medium text-[#2A1E17] text-right">
                      {confirmedBooking.contact_name}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Số điện thoại / Zalo</dt>
                    <dd className="font-medium text-[#2A1E17] tabular-nums">
                      {confirmedBooking.contact_phone}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Số lượng &amp; phòng nghỉ</dt>
                    <dd className="font-medium text-[#2A1E17] text-right tabular-nums">
                      {confirmedBooking.pilgrim_count} người ·{' '}
                      {confirmedBooking.room_preference === 'single'
                        ? 'Yêu cầu phòng đơn'
                        : 'Phòng tiêu chuẩn đoàn'}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Tổng chi phí trọn gói</dt>
                    <dd className="font-semibold text-[#2A1E17] tabular-nums">
                      {formatVnd(confirmedBooking.total_amount_vnd)}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Đợt 1 (Đặt cọc giữ chỗ &amp; Visa)</dt>
                    <dd className="font-semibold text-[#6E2220] tabular-nums">
                      {formatVnd(confirmedBooking.phase1_required_vnd)}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">
                      Đợt 2 (Trước {formatIsoDateVi(confirmedBooking.phase2_deadline_date) || phase2DateLabel})
                    </dt>
                    <dd className="font-medium text-[#2A1E17] tabular-nums">
                      {formatVnd(confirmedBooking.phase2_required_vnd)}
                    </dd>
                  </div>
                </dl>

                {/* Primary Zalo Actions */}
                <div className="mt-6 flex flex-col sm:flex-row flex-wrap gap-3">
                  <a
                    href={confirmedBooking.zalo_prefill_url || SITE_INFO.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Mở Zalo gửi mã cho {confirmedBooking.coordinator_name}</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyZaloMessage}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-md border border-[#6E2220] text-[#6E2220] text-sm font-medium hover:bg-[#6E2220]/5 transition-colors whitespace-nowrap"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Đã sao chép tin nhắn</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Chép nội dung gửi Zalo</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-3 min-h-[46px] rounded-md text-sm font-medium text-[#57473D] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
                  >
                    Tạo phiếu mới
                  </button>
                </div>

                {/* Optional Private KYC Upload Block */}
                <div className="mt-7 pt-6 border-t border-[#E4D9C8]">
                  <h4 className="font-serif text-xl font-semibold text-[#2A1E17]">
                    Bổ sung ảnh hộ chiếu / ảnh thẻ 4x6 (không bắt buộc ngay)
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-[#57473D] leading-relaxed">
                    Nếu đã sẵn ảnh hộ chiếu rõ nét hoặc ảnh thẻ 4x6, quý đồng đạo có thể tải lên
                    ngay tại đây (JPEG, PNG hoặc PDF ≤ 5 MB) để ban tổ chức lưu riêng tư cho hồ sơ
                    Visa, hoặc gửi sau qua trang Tra cứu / Zalo.
                  </p>

                  <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <select
                      aria-label="Chọn loại hồ sơ tải lên"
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
                      <span>{uploadingDoc ? 'Đang tải hồ sơ...' : 'Chọn tệp tải lên'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        disabled={uploadingDoc}
                        className="sr-only"
                        onChange={(e) => {
                          const selected = e.target.files?.[0] ?? null;
                          void handleUploadDocument(selected);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {docMessage && (
                    <p className="mt-2.5 text-xs sm:text-sm text-[#2E5E3E] font-medium">
                      {docMessage}
                    </p>
                  )}
                  {docError && (
                    <p className="mt-2.5 text-xs sm:text-sm text-[#6E2220]">{docError}</p>
                  )}
                  {uploadedDocs.length > 0 && (
                    <ul className="mt-3 space-y-1.5 text-xs text-[#57473D]">
                      {uploadedDocs.map((d) => (
                        <li key={d.id} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#6E2220]" />
                          <span className="font-medium text-[#2A1E17]">{d.original_filename}</span>
                          <span>({Math.max(1, Math.round(d.size_bytes / 1024))} KB)</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                {/* Hidden honeypot anti-spam field for bots */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="pilgrim-website">Website</label>
                  <input
                    id="pilgrim-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypotWebsite}
                    onChange={(e) => setHoneypotWebsite(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                    Phiếu ghi danh hành hương
                  </h3>
                  <span className="text-xs font-medium text-[#965310] tabular-nums">
                    Đợt {effectiveDepartureCode} · Còn {effectiveRemainingSeats} / {effectiveMaxSeats} chỗ
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#57473D]">
                  Điền thông tin để tạo phiếu đăng ký nhanh và gửi trực tiếp cho ban tổ chức.
                </p>

                {departures.length > 1 && (
                  <div className="mt-5 p-4 rounded-md bg-[#F2EBE0]/70 border border-[#E4D9C8]">
                    <label
                      htmlFor="pilgrim-departure"
                      className="block text-xs font-semibold text-[#965310] tracking-wide"
                    >
                      Chọn đợt khởi hành mong muốn
                    </label>
                    <select
                      id="pilgrim-departure"
                      value={effectiveDepartureCode}
                      onChange={(e) => onSelectDepartureCode?.(e.target.value)}
                      className="mt-2 w-full min-h-[44px] px-3 py-2 rounded-md bg-white border border-[#D8CBB8] text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
                    >
                      {departures.map((dep) => (
                        <option key={dep.id} value={dep.departure_code}>
                          {dep.departure_code} · {dep.solar_dates_label} ({dep.date_lunar_label}) —{' '}
                          {formatVnd(dep.price_vnd)} · Còn {dep.remaining_seats}/{dep.max_seats} chỗ
                          {dep.status === 'waitlist' ? ' (Danh sách chờ)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pilgrim-name"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Họ và tên (hoặc Pháp danh) <span className="text-[#6E2220]">*</span>
                    </label>
                    <input
                      id="pilgrim-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ví dụ: Nguyễn Minh Tâm"
                      className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pilgrim-phone"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Số điện thoại / Zalo <span className="text-[#6E2220]">*</span>
                    </label>
                    <input
                      id="pilgrim-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09xx xxx xxx"
                      className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] tabular-nums focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pilgrim-email"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Email liên hệ (không bắt buộc)
                    </label>
                    <input
                      id="pilgrim-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tenban@gmail.com"
                      className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pilgrim-count"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Số người tham gia
                    </label>
                    <select
                      id="pilgrim-count"
                      value={pilgrimsCount}
                      onChange={(e) => setPilgrimsCount(e.target.value)}
                      className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] tabular-nums focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                        <option key={num} value={String(num)}>
                          {num} người ({formatVnd(num * effectivePriceVnd)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pilgrim-room"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Nhu cầu sắp xếp phòng nghỉ
                    </label>
                    <select
                      id="pilgrim-room"
                      value={roomPreference}
                      onChange={(e) => setRoomPreference(e.target.value as RoomPreference)}
                      className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    >
                      <option value="shared">Phòng tiêu chuẩn theo đoàn (không phụ thu)</option>
                      <option value="single">Đề nghị phòng đơn riêng tại khách sạn</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pilgrim-passport"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Tình trạng hộ chiếu hiện tại
                    </label>
                    <select
                      id="pilgrim-passport"
                      value={passportStatus}
                      onChange={(e) => setPassportStatus(e.target.value)}
                      className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    >
                      <option value="Đã có hộ chiếu còn hạn ≥ 6 tháng">
                        Đã có hộ chiếu còn hạn từ 6 tháng trở lên (đến từ 02/09/2027)
                      </option>
                      <option value="Đang làm mới / gia hạn hộ chiếu">
                        Đang làm mới hoặc gia hạn hộ chiếu
                      </option>
                      <option value="Cần tư vấn thêm về hộ chiếu & visa">
                        Cần tư vấn thêm về thủ tục hộ chiếu và visa
                      </option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pilgrim-note"
                      className="block text-sm font-medium text-[#2A1E17]"
                    >
                      Ghi chú thêm (sức khỏe, ăn chay trường, đi cùng gia đình...)
                    </label>
                    <textarea
                      id="pilgrim-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Không bắt buộc — ví dụ: có cô bác lớn tuổi đi cùng, cần hỗ trợ sắp phòng gần nhau..."
                      className="mt-1.5 w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    />
                  </div>
                </div>

                {/* Cloudflare Turnstile Widget (mounted only when site key is active) */}
                {!turnstileConfigLoaded ? (
                  <div className="mt-5 flex items-center gap-2 text-xs text-[#7A6A5F]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#965310]" />
                    <span>Đang khởi tạo khung xác thực bảo mật...</span>
                  </div>
                ) : turnstileSiteKey ? (
                  <div className="mt-5 space-y-2">
                    <div ref={turnstileContainerRef} className="min-h-[65px]" />
                    {!turnstileWidgetMounted && !turnstileWidgetError && (
                      <p className="text-xs text-[#7A6A5F] flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#965310]" />
                        <span>Đang tải ô xác thực chống spam Cloudflare...</span>
                      </p>
                    )}
                    {turnstileToken && !turnstileWidgetError && (
                      <p className="text-xs text-[#2E5E3E] flex items-center gap-1.5 font-medium">
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã xác thực bảo mật, quý đồng đạo có thể gửi phiếu ngay.</span>
                      </p>
                    )}
                    {turnstileWidgetError && (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-md bg-[#92400E]/8 border border-[#92400E]/25 text-xs text-[#7C2D12]">
                        <span>{turnstileWidgetError}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setTurnstileToken('');
                            setTurnstileWidgetError('');
                            setTurnstileWidgetMounted(false);
                            setTurnstileMountNonce((n) => n + 1);
                          }}
                          className="font-semibold text-[#6E2220] underline underline-offset-2 whitespace-nowrap"
                        >
                          Tải lại khung xác thực
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-[#7A6A5F] leading-relaxed">
                    Phiếu sẽ tạo mã giữ chỗ{' '}
                    <strong className="text-[#2A1E17]">{effectiveDepartureCode}-XXXX</strong> và
                    gửi thông báo trực tiếp tới ban tổ chức.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || effectiveRemainingSeats <= 0 || !turnstileConfigLoaded}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm sm:text-base font-medium hover:bg-[#551917] disabled:opacity-60 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
                  >
                    {(submitting || !turnstileConfigLoaded) && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {effectiveRemainingSeats <= 0
                        ? 'Đoàn đã đủ chỗ'
                        : !turnstileConfigLoaded
                          ? 'Đang khởi tạo...'
                          : submitting
                            ? 'Đang ghi nhận...'
                            : 'Gửi phiếu giữ chỗ'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
