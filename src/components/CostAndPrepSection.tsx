import { useState, useEffect } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import {
  DEFAULT_CHECKLIST,
  PACKAGE_INCLUSIONS,
  PAYMENT_STEPS,
  PREPARATION_GUIDES,
  SITE_INFO,
} from '../data/pilgrimageData';
import { DharmaDivider } from './BuddhistMotifs';

const CHECKLIST_STORAGE_KEY = 'dvdp_pilgrimage_checklist_v1';

export function CostAndPrepSection() {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read issues in private mode
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage write issues
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const completedCount = checkedIds.length;
  const totalCount = DEFAULT_CHECKLIST.length;

  return (
    <div className="bg-[#F2EBE0]/65 border-y border-[#E4D9C8]">
      {/* Part 1: Cost & Payment Schedule */}
      <section id="chi-phi" className="py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Transparent Pricing & Payment Phases */}
            <div className="lg:col-span-5">
              <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
                Chi Phí Trọn Gói 12 Ngày
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
                Minh bạch, trọn gói cho chuyến đi an tâm
              </h2>

              <div className="mt-6 py-6 border-y border-[#E4D9C8]">
                <p className="text-xs text-[#7A6A5F]">Mức đóng góp trọn hành trình</p>
                <p className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-[#6E2220] tabular-nums">
                  {SITE_INFO.priceFormatted}
                  <span className="ml-2 font-sans text-base font-normal text-[#57473D]">
                    {SITE_INFO.priceUnit}
                  </span>
                </p>
                <p className="mt-2 text-sm text-[#57473D] tabular-nums">
                  Khởi hành {SITE_INFO.solarDates} · {SITE_INFO.lunarDates}
                </p>
              </div>

              {/* Payment Schedule */}
              <div className="mt-6 space-y-4">
                <h3 className="text-sm font-semibold text-[#2A1E17]">
                  Tiến độ hoàn tất kinh phí (2 đợt)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  {PAYMENT_STEPS.map((step) => (
                    <div
                      key={step.phase}
                      className="p-4 sm:p-5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-xs font-medium text-[#965310]">
                          {step.phase}
                        </span>
                        <span className="font-serif text-2xl font-semibold text-[#2A1E17] tabular-nums">
                          {step.amount}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-[#57473D] leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Package Inclusions */}
            <div className="lg:col-span-7 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-6 sm:p-8">
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                Chi phí đã bao gồm trọn vẹn
              </h3>
              <p className="mt-2 text-sm sm:text-base text-[#57473D] leading-relaxed">
                Đoàn chuẩn bị chu đáo từ vé bay, thủ tục visa hai quốc gia đến từng bữa cơm chay
                thuần Việt để quý đồng đạo toàn tâm tu tập và chiêm bái.
              </p>

              <ul className="mt-6 divide-y divide-[#E4D9C8]/80">
                {PACKAGE_INCLUSIONS.map((item) => (
                  <li key={item} className="py-3.5 flex items-start gap-3">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[#6E2220]/10 text-[#6E2220] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                    <span className="text-sm sm:text-[15px] text-[#2A1E17] leading-relaxed">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-5 border-t border-[#E4D9C8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-[#7A6A5F]">
                  Cần tư vấn thủ tục hộ chiếu & visa cho gia đình?
                </p>
                <a
                  href="#dang-ky"
                  className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                >
                  Liên hệ Tịnh Thanh
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <DharmaDivider />
      </div>

      {/* Part 2: Important Guidelines & Interactive Pre-Departure Checklist */}
      <section id="chuan-bi" className="py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Lưu Ý & Chuẩn Bị Quan Trọng
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
              Hành trang gọn nhẹ, tâm ý trang nghiêm
            </h2>
            <p className="mt-3 text-base text-[#57473D] leading-relaxed">
              Quý đồng đạo có thể đánh dấu trực tiếp vào danh sách hành trang bên dưới; trạng thái
              chuẩn bị sẽ được lưu sẵn trên thiết bị để tiện kiểm tra trước ngày ra sân bay.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* 4 Core Rules from PDF */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {PREPARATION_GUIDES.map((guide) => (
                <div
                  key={guide.number}
                  className="p-5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]"
                >
                  <span className="text-xs font-medium text-[#965310] tabular-nums">
                    {guide.number}.
                  </span>
                  <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#2A1E17]">
                    {guide.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#57473D] leading-relaxed">
                    {guide.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Interactive Personal Packing Checklist */}
            <div className="lg:col-span-6 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4D9C8]">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#2A1E17]">
                    Sổ tay kiểm tra hành trang
                  </h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#7A6A5F] tabular-nums">
                    Đã chuẩn bị {completedCount} / {totalCount} mục cần thiết
                  </p>
                </div>

                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedIds([])}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-medium text-[#57473D] hover:bg-[#F2EBE0] hover:text-[#2A1E17] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>

              {/* Subtle progress hairline */}
              <div
                className="mt-4 h-1.5 w-full rounded-full bg-[#E4D9C8]/80 overflow-hidden"
                role="progressbar"
                aria-valuenow={completedCount}
                aria-valuemin={0}
                aria-valuemax={totalCount}
                aria-label="Tiến độ chuẩn bị hành trang"
              >
                <div
                  className="h-full bg-[#B86B1A] transition-transform duration-200 origin-left"
                  style={{
                    transform: `scaleX(${totalCount > 0 ? completedCount / totalCount : 0})`,
                  }}
                />
              </div>

              <ul className="mt-4 divide-y divide-[#E4D9C8]/70">
                {DEFAULT_CHECKLIST.map((item) => {
                  const checked = checkedIds.includes(item.id);
                  return (
                    <li key={item.id}>
                      <label className="py-3.5 flex items-start gap-3.5 cursor-pointer select-none min-h-[48px]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(item.id)}
                          className="sr-only peer"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#B86B1A] ${
                            checked
                              ? 'bg-[#6E2220] border-[#6E2220] text-[#FAF7F2]'
                              : 'bg-white border-[#C9B9A3] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center gap-2 text-xs text-[#965310]">
                            <span>{item.category}</span>
                          </span>
                          <span
                            className={`block text-sm sm:text-[15px] font-medium mt-0.5 transition-colors ${
                              checked
                                ? 'line-through text-[#7A6A5F]'
                                : 'text-[#2A1E17]'
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="block text-xs text-[#7A6A5F] mt-0.5 leading-relaxed">
                            {item.detail}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
