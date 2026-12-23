import { useState, type FormEvent } from 'react';
import { Check, Copy, MessageCircle, Phone } from 'lucide-react';
import { SITE_INFO } from '../data/pilgrimageData';

interface RegistrationRecord {
  referenceCode: string;
  fullName: string;
  phone: string;
  pilgrimsCount: number;
  passportStatus: string;
  note: string;
  createdAt: string;
}

const REGISTRATION_STORAGE_KEY = 'dvdp_registration_record_v1';

export function RegistrationSection() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pilgrimsCount, setPilgrimsCount] = useState('1');
  const [passportStatus, setPassportStatus] = useState('Đã có hộ chiếu còn hạn ≥ 6 tháng');
  const [note, setNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const [savedRecord, setSavedRecord] = useState<RegistrationRecord | null>(() => {
    try {
      const raw = window.localStorage.getItem(REGISTRATION_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as RegistrationRecord;
    } catch {
      // Ignore storage access errors
    }
    return null;
  });

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(SITE_INFO.coordinatorPhoneRaw);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2200);
    } catch {
      setCopiedPhone(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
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

    setErrorMessage('');
    const count = Math.max(1, Math.min(20, Number(pilgrimsCount) || 1));
    const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const record: RegistrationRecord = {
      referenceCode: `DVDP-2026-${randomSuffix}`,
      fullName: trimmedName,
      phone: phone.trim(),
      pilgrimsCount: count,
      passportStatus,
      note: note.trim(),
      createdAt: new Date().toLocaleString('vi-VN'),
    };

    setSavedRecord(record);
    try {
      window.localStorage.setItem(REGISTRATION_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage write errors
    }
  };

  const formatSummaryText = (record: RegistrationRecord) =>
    [
      `ĐĂNG KÝ HÀNH HƯƠNG ĐƯỜNG VỀ ĐẤT PHẬT (20/10 – 31/10/2026)`,
      `Mã ghi danh: ${record.referenceCode}`,
      `Họ tên / Pháp danh: ${record.fullName}`,
      `Điện thoại / Zalo: ${record.phone}`,
      `Số lượng: ${record.pilgrimsCount} người`,
      `Hộ chiếu: ${record.passportStatus}`,
      record.note ? `Ghi chú: ${record.note}` : null,
      `Nguồn: ${SITE_INFO.domain}`,
    ]
      .filter(Boolean)
      .join('\n');

  const handleCopySummary = async () => {
    if (!savedRecord) return;
    try {
      await navigator.clipboard.writeText(formatSummaryText(savedRecord));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setCopiedSummary(false);
    }
  };

  const handleResetForm = () => {
    setSavedRecord(null);
    setFullName('');
    setPhone('');
    setPilgrimsCount('1');
    setNote('');
    try {
      window.localStorage.removeItem(REGISTRATION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <section id="dang-ky" className="py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Coordinator Direct Support & Dedication Vow */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
                Chỉ Dẫn & Đăng Ký Hành Hương
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
                Kết duyên lành cho chuyến hành hương 2026
              </h2>

              <blockquote className="mt-6 py-5 border-y border-[#E4D9C8] font-serif italic text-lg sm:text-xl leading-relaxed text-[#3F2F26]">
                {SITE_INFO.closingVow}
              </blockquote>

              {/* Direct Coordinator Card */}
              <div className="mt-7 p-5 sm:p-6 rounded-lg bg-[#F2EBE0]/80 border border-[#E4D9C8]">
                <p className="text-xs font-medium text-[#965310]">
                  Phụ trách chỉ dẫn & ghi danh trực tiếp
                </p>
                <p className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  {SITE_INFO.coordinatorName}
                </p>
                <p className="mt-1 text-xl font-semibold text-[#6E2220] tabular-nums tracking-tight">
                  {SITE_INFO.coordinatorPhoneDisplay}
                </p>
                <p className="mt-1 text-xs text-[#7A6A5F]">
                  Điện thoại · Zalo hỗ trợ giải đáp lịch trình, hộ chiếu & visa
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
            </div>
          </div>

          {/* Right Column: Validated Registration & Instant Zalo Summary Card */}
          <div className="lg:col-span-7 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-8">
            {savedRecord ? (
              <div>
                <p className="text-xs font-medium text-[#965310]">
                  Phiếu ghi danh đã được tạo · {savedRecord.createdAt}
                </p>
                <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  Hoan hỷ ghi nhận thông tin của quý đồng đạo
                </h3>
                <p className="mt-2 text-sm text-[#57473D] leading-relaxed">
                  Vui lòng sao chép phiếu tóm tắt bên dưới và gửi qua Zalo hoặc gọi trực tiếp cho{' '}
                  <strong className="text-[#2A1E17]">{SITE_INFO.coordinatorName}</strong> (
                  <span className="tabular-nums">{SITE_INFO.coordinatorPhoneDisplay}</span>) để
                  hoàn tất xác nhận chỗ và hướng dẫn làm visa.
                </p>

                <dl className="mt-6 divide-y divide-[#E4D9C8] border-y border-[#E4D9C8] text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Mã phiếu ghi danh</dt>
                    <dd className="font-semibold text-[#6E2220] tabular-nums">
                      {savedRecord.referenceCode}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Họ tên / Pháp danh</dt>
                    <dd className="font-medium text-[#2A1E17] text-right">
                      {savedRecord.fullName}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Số điện thoại / Zalo</dt>
                    <dd className="font-medium text-[#2A1E17] tabular-nums">
                      {savedRecord.phone}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Số lượng tham gia</dt>
                    <dd className="font-medium text-[#2A1E17] tabular-nums">
                      {savedRecord.pilgrimsCount} người (
                      {(savedRecord.pilgrimsCount * 25000000).toLocaleString('vi-VN')} VNĐ trọn gói)
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#7A6A5F]">Tình trạng hộ chiếu</dt>
                    <dd className="font-medium text-[#2A1E17] text-right">
                      {savedRecord.passportStatus}
                    </dd>
                  </div>
                  {savedRecord.note && (
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-[#7A6A5F]">Ghi chú riêng</dt>
                      <dd className="text-[#2A1E17] text-right max-w-xs">{savedRecord.note}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-6 flex flex-col sm:flex-row flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Đã sao chép phiếu ghi danh</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Sao chép phiếu gửi Zalo</span>
                      </>
                    )}
                  </button>

                  <a
                    href={SITE_INFO.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-md border border-[#6E2220] text-[#6E2220] text-sm font-medium hover:bg-[#6E2220]/5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Mở Zalo Tịnh Thanh</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-3 min-h-[46px] rounded-md text-sm font-medium text-[#57473D] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
                  >
                    Tạo phiếu khác
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  Phiếu ghi danh hành hương
                </h3>
                <p className="mt-1.5 text-sm text-[#57473D]">
                  Điền thông tin để tạo phiếu đăng ký nhanh và gửi trực tiếp cho ban tổ chức.
                </p>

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
                          {num} người ({(num * 25).toLocaleString('vi-VN')}.000.000 VNĐ)
                        </option>
                      ))}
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
                        Đã có hộ chiếu còn hạn từ 6 tháng trở lên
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
                      placeholder="Không bắt buộc — ví dụ: có cô chú lớn tuổi đi cùng, cần hỗ trợ sắp phòng gần nhau..."
                      className="mt-1.5 w-full px-3.5 py-2.5 rounded-md bg-white border border-[#D8CBB8] text-base sm:text-sm text-[#2A1E17] placeholder:text-[#9A8B7E] focus:outline-none focus:border-[#6E2220] focus:ring-2 focus:ring-[#B86B1A]/20"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-[#7A6A5F]">
                    Thông tin được lưu riêng tư trên thiết bị để tạo phiếu gửi Zalo.
                  </p>
                  <button
                    type="submit"
                    className="px-6 py-3 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm sm:text-base font-medium hover:bg-[#551917] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
                  >
                    Tạo phiếu ghi danh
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
