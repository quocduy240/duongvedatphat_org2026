import { useState, type FormEvent } from 'react';
import { Check, FileText, Loader2, Mail } from 'lucide-react';
import {
  ApiClientError,
  subscribeScheduleEmail,
  type SubscribeScheduleResponse,
} from '../lib/publicApi';

interface ScheduleSubscribeSectionProps {
  solarDatesLabel: string;
  onOpenPdf?: () => void;
}

const SUBSCRIBED_STORAGE_KEY = 'dvdp_schedule_subscribed_email_v1';

export function ScheduleSubscribeSection({
  solarDatesLabel,
  onOpenPdf,
}: ScheduleSubscribeSectionProps) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [honeypotWebsite, setHoneypotWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<SubscribeScheduleResponse | null>(() => {
    try {
      const saved = window.localStorage.getItem(SUBSCRIBED_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as SubscribeScheduleResponse;
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanedEmail = email.trim().toLowerCase();

    if (!cleanedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ (ví dụ: tenban@gmail.com).');
      return;
    }

    setErrorMessage('');
    setSubmitting(true);

    try {
      const saved = await subscribeScheduleEmail({
        email: cleanedEmail,
        full_name: fullName.trim() || undefined,
        source: 'itinerary_section',
        website: honeypotWebsite,
      });
      setResult(saved);
      setEmail('');
      setFullName('');
      try {
        window.localStorage.setItem(SUBSCRIBED_STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Không thể đăng ký email lúc này. Quý đồng đạo vui lòng thử lại sau.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubscribeAnother = () => {
    setResult(null);
    setErrorMessage('');
    try {
      window.localStorage.removeItem(SUBSCRIBED_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <section
      id="nhan-lich-trinh"
      className="py-12 sm:py-16 bg-[#F2EBE0]/65 border-y border-[#E4D9C8] scroll-mt-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Cập Nhật Lịch Khởi Hành · Hoàn Toàn Miễn Phí
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold text-[#2A1E17] leading-tight text-balance">
              Đăng ký email để nhận lịch trình mới nhất
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#57473D] max-w-xl">
              Nếu quý đồng đạo đang cân nhắc thu xếp thời gian hoặc muốn theo dõi các đợt hành hương
              sắp mở tiếp theo, hãy để lại email. Ban tổ chức chỉ gửi những thông tin thật sự cần
              thiết:
            </p>

            <ul className="mt-5 space-y-2 text-sm text-[#3F2F26]">
              <li className="flex items-baseline gap-2.5">
                <span className="text-[#965310] font-semibold shrink-0">01.</span>
                <span>Lịch trình chi tiết bản PDF mới nhất &amp; thời khóa chiêm bái Tứ Động Tâm.</span>
              </li>
              <li className="flex items-baseline gap-2.5">
                <span className="text-[#965310] font-semibold shrink-0">02.</span>
                <span>Thông báo sớm ngay khi mở đợt khởi hành mới (sau đợt {solarDatesLabel}).</span>
              </li>
              <li className="flex items-baseline gap-2.5">
                <span className="text-[#965310] font-semibold shrink-0">03.</span>
                <span>Lưu ý cập nhật về giờ bay, thủ tục e-Visa Ấn Độ – Nepal và lịch họp đoàn.</span>
              </li>
            </ul>
          </div>

          {/* Right Minimalist Signup Surface */}
          <div className="lg:col-span-6">
            <div className="bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
              {result ? (
                <div>
                  <p className="text-xs font-semibold text-[#2E5E3E] flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {result.already_subscribed
                        ? 'Email đã được đăng ký trước đó'
                        : 'Đã ghi nhận đăng ký nhận lịch trình'}
                    </span>
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-[#2A1E17]">
                    Hoan hỷ kết duyên cùng quý đồng đạo
                  </h3>
                  <p className="mt-2 text-sm text-[#57473D] leading-relaxed">{result.message}</p>

                  <div className="mt-4 py-3 border-y border-[#E4D9C8] text-xs sm:text-sm text-[#2A1E17] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#7A6A5F]">Email nhận tin:</span>
                    <span className="font-medium break-all">{result.email}</span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <a
                      href="/lich-trinh-pdf"
                      onClick={(e) => {
                        if (onOpenPdf) {
                          e.preventDefault();
                          onOpenPdf();
                        }
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>Xem bản lịch trình PDF</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleSubscribeAnother}
                      className="px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] bg-white text-sm font-medium text-[#57473D] hover:text-[#2A1E17] transition-colors whitespace-nowrap"
                    >
                      Đăng ký thêm email khác
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  {/* Hidden honeypot anti-spam field */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="sub-website">Website</label>
                    <input
                      id="sub-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypotWebsite}
                      onChange={(e) => setHoneypotWebsite(e.target.value)}
                    />
                  </div>

                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#2A1E17]">
                    Nhận lịch trình hành hương qua email
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#57473D]">
                    Không gửi thư rác · Có thể hủy nhận tin bất cứ lúc nào chỉ với một cú nhấp.
                  </p>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="mt-4 p-3 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-xs sm:text-sm text-[#6E2220]"
                    >
                      {errorMessage}
                    </div>
                  )}

                  <div className="mt-5 space-y-4">
                    <div>
                      <label
                        htmlFor="schedule-sub-email"
                        className="block text-sm font-medium text-[#2A1E17]"
                      >
                        Địa chỉ email <span className="text-[#6E2220]">*</span>
                      </label>
                      <input
                        id="schedule-sub-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="vidu@gmail.com"
                        className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="schedule-sub-name"
                        className="block text-sm font-medium text-[#2A1E17]"
                      >
                        Họ tên hoặc Pháp danh (không bắt buộc)
                      </label>
                      <input
                        id="schedule-sub-name"
                        type="text"
                        autoComplete="name"
                        maxLength={100}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Minh Tâm"
                        className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                      />
                    </div>

                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#7A6A5F]">
                        Thông tin email được bảo mật riêng tư trong hệ thống đoàn.
                      </p>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[46px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
                      >
                        {submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Mail className="w-4 h-4 shrink-0" />
                        )}
                        <span>{submitting ? 'Đang đăng ký...' : 'Đăng ký nhận lịch trình'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
