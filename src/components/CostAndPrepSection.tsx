import { useState, useEffect } from 'react';
import { Check, Minus, RotateCcw, ShieldCheck } from 'lucide-react';
import type { ItineraryMetaEntity, TourEntity } from '../domain/entities';
import {
  DEFAULT_CHECKLIST,
  PACKAGE_INCLUSIONS,
  PAYMENT_STEPS,
  PREPARATION_GUIDES,
  SITE_INFO,
} from '../data/pilgrimageData';
import {
  DEPOSIT_POLICY_FALLBACK,
  PACKAGE_EXCLUSIONS,
} from '../data/publicContentFallback';
import { formatIsoDateVi, formatVnd } from '../lib/publicApi';
import { DharmaDivider } from './BuddhistMotifs';

const CHECKLIST_STORAGE_KEY = 'dvdp_pilgrimage_checklist_v1';

interface CostAndPrepSectionProps {
  tour: TourEntity;
  itineraryMeta?: ItineraryMetaEntity;
  phase2DeadlineDate: string;
}

export function CostAndPrepSection({
  tour,
  itineraryMeta,
  phase2DeadlineDate,
}: CostAndPrepSectionProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read issues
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

  const inclusions = tour.inclusions.length > 0 ? tour.inclusions : PACKAGE_INCLUSIONS;
  const exclusions = tour.exclusions.length > 0 ? tour.exclusions : PACKAGE_EXCLUSIONS;
  const depositPolicy = tour.deposit_policy_markdown || DEPOSIT_POLICY_FALLBACK;
  const phase2DateLabel = formatIsoDateVi(phase2DeadlineDate) || '15/02/2027';

  return (
    <div className="bg-[#F2EBE0]/65 border-y border-[#E4D9C8]">
      {/* Part 1: Cost, Inclusions, Exclusions & Transparent Deposit Policy */}
      <section id="chi-phi" className="py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Top Pricing Overview Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
                Chi Phí Trọn Gói 12 Ngày
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
                Minh bạch, trọn gói cho chuyến đi an tâm
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#57473D] leading-relaxed">
                Mọi hạng mục thiết yếu từ vé bay, visa hai quốc gia đến các bữa cơm chay thuần Việt
                đều được công khai rõ ràng trước ngày khởi hành.
              </p>
            </div>

            <div className="lg:col-span-7 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 border-b border-[#E4D9C8]">
                <div>
                  <p className="text-xs text-[#7A6A5F]">Mức đóng góp trọn hành trình</p>
                  <p className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-[#6E2220] tabular-nums">
                    {formatVnd(tour.price_vnd)}
                    <span className="ml-2 font-sans text-base font-normal text-[#57473D]">
                      {SITE_INFO.priceUnit}
                    </span>
                  </p>
                </div>
                <p className="text-xs sm:text-sm text-[#57473D] tabular-nums">
                  {tour.solar_dates_label} · {tour.lunar_dates_label}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PAYMENT_STEPS.map((step, idx) => (
                  <div
                    key={step.phase}
                    className="p-4 rounded-md bg-[#F2EBE0]/55 border border-[#E4D9C8]"
                  >
                    <p className="text-xs font-medium text-[#965310]">{step.phase}</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#2A1E17] tabular-nums">
                      {idx === 0
                        ? formatVnd(tour.deposit_phase1_vnd)
                        : formatVnd(tour.deposit_phase2_vnd)}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[#57473D] leading-relaxed">
                      {idx === 1
                        ? `Hoàn tất trước ngày khởi hành ${tour.phase2_deadline_days_before} ngày (trước ${phase2DateLabel})`
                        : step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Balanced 2-Column Inclusions vs Exclusions */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Included */}
            <div className="lg:col-span-7 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#965310] tracking-wide">
                  Hạng mục trọn gói ({inclusions.length} mục)
                </p>
                <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  Chi phí đã bao gồm trọn vẹn
                </h3>
                <ul className="mt-5 divide-y divide-[#E4D9C8]/80">
                  {inclusions.map((item) => (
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
              </div>
            </div>

            {/* Excluded */}
            <div className="lg:col-span-5 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#7A6A5F] tracking-wide">
                  Lưu ý riêng ({exclusions.length} mục)
                </p>
                <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                  Chi phí chưa bao gồm
                </h3>
                <ul className="mt-5 divide-y divide-[#E4D9C8]/80">
                  {exclusions.map((item) => (
                    <li key={item} className="py-3.5 flex items-start gap-3">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-[#E4D9C8]/80 text-[#57473D] flex items-center justify-center shrink-0">
                        <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                      <span className="text-sm sm:text-[15px] text-[#57473D] leading-relaxed">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-5 border-t border-[#E4D9C8] flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#7A6A5F]">
                  Cần tư vấn thêm về phòng đơn hoặc visa gia đình?
                </p>
                <a
                  href="#dang-ky"
                  className="inline-flex items-center justify-center px-4 py-2.5 min-h-[42px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                >
                  Nhận tư vấn trực tiếp
                </a>
              </div>
            </div>
          </div>

          {/* Transparent Deposit, Cancellation & Ticket Exchange Policy */}
          <div className="mt-6 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
            <div className="flex items-start gap-3.5">
              <ShieldCheck className="w-5 h-5 text-[#965310] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#2A1E17]">
                  Chính sách đặt cọc, hoàn hủy & đổi vé minh bạch
                </h3>
                <p className="mt-2 text-sm sm:text-[15px] text-[#57473D] leading-relaxed max-w-4xl">
                  {depositPolicy}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <DharmaDivider />
      </div>

      {/* Part 2: Important Guidelines & Balanced Pre-Departure Checklist */}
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

          {/* Rebalanced 2-Column Layout with items-stretch */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Column: 4 Core Rules + Passport & Baggage Reminder Card to Balance Vertical Rhythm */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {(itineraryMeta && itineraryMeta.prep_notes.length > 0
                  ? itineraryMeta.prep_notes.map((n, idx) => ({
                      number: String(idx + 1).padStart(2, '0'),
                      title: n.title,
                      description: n.detail,
                    }))
                  : PREPARATION_GUIDES
                ).map((guide) => (
                  <div
                    key={`${guide.number}-${guide.title}`}
                    className="p-5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex flex-col"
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

              {/* Quiet Passport & Weather Readiness Note Balancing Both Columns */}
              <div className="p-5 sm:p-6 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#965310] tracking-wide">
                    Mốc thời gian giấy tờ quan trọng
                  </p>
                  <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#2A1E17]">
                    Kiểm tra hạn hộ chiếu sớm trước khi nộp Visa
                  </h3>
                  <p className="mt-2.5 text-sm text-[#57473D] leading-relaxed">
                    Với lịch khởi hành <strong className="text-[#2A1E17]">02/03/2027</strong> (Đầu
                    Xuân Đinh Mùi), hộ chiếu gốc cần còn hạn ít nhất đến{' '}
                    <strong className="text-[#6E2220]">ngày 02/09/2027</strong> (tối thiểu 06 tháng)
                    kèm ảnh thẻ 4×6 nền trắng. Thời tiết miền Bắc Ấn Độ và Lâm Tỳ Ni đầu tháng 3
                    dịu mát (khoảng 16–30°C), sáng sớm se lạnh nên quý đồng đạo nhớ mang nón, áo dài
                    tay kín đáo và giày dép dễ tháo khi vào nơi thờ tự.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#E4D9C8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A6A5F]">
                  <span>Tập trung: {tour.gathering_note}</span>
                  <span className="font-medium text-[#6E2220] tabular-nums">
                    Hạn Đợt 2: {phase2DateLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Personal Packing Checklist */}
            <div className="lg:col-span-6 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7 flex flex-col">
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

              <ul className="mt-4 divide-y divide-[#E4D9C8]/70 flex-1">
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
