import { ArrowDownRight, Check, FileText, Phone, Search } from 'lucide-react';
import type { FontScaleLevel } from '../App';
import type { AnnouncementEntity, ItineraryMetaEntity, TourEntity } from '../domain/entities';
import { OVERVIEW_PILLARS, SITE_INFO } from '../data/pilgrimageData';
import { formatIsoDateVi, formatVnd } from '../lib/publicApi';
import { ResilientImage } from './BuddhistMotifs';

interface HeroSectionProps {
  tour: TourEntity;
  itineraryMeta?: ItineraryMetaEntity;
  remainingSeats: number;
  phase2DeadlineDate: string;
  pinnedAnnouncement: AnnouncementEntity | null;
  fontScale: FontScaleLevel;
  onChangeFontScale: (level: FontScaleLevel) => void;
  onNavigateLookup: () => void;
  onOpenPdf?: () => void;
}

const TRUST_SIGNALS = [
  'Đồ chay Việt đoàn tự nấu mỗi ngày',
  'Trọn gói Visa Ấn Độ 1 năm & Visa Nepal',
  'Đồng hành 12 ngày cùng Tịnh Thanh',
];

export function HeroSection({
  tour,
  itineraryMeta,
  remainingSeats,
  phase2DeadlineDate,
  pinnedAnnouncement,
  fontScale,
  onChangeFontScale,
  onNavigateLookup,
  onOpenPdf,
}: HeroSectionProps) {
  const programLabel = itineraryMeta?.program_badge || SITE_INFO.programTitle;
  const openingVow = itineraryMeta?.opening_vow || SITE_INFO.openingVow;
  const pillars =
    itineraryMeta && itineraryMeta.pillars.length > 0 ? itineraryMeta.pillars : OVERVIEW_PILLARS;
  const phoneRaw = tour.coordinator_phone.replace(/[^\d+]/g, '') || SITE_INFO.coordinatorPhoneRaw;
  const phase2DateLabel = formatIsoDateVi(phase2DeadlineDate) || '15/02/2027';

  return (
    <section id="top" className="pt-4 pb-12 sm:pt-7 sm:pb-16 lg:pt-8 lg:pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Quiet Operational Utility Strip: Announcement + Elder-Friendly A / A+ / A++ Switcher */}
        <div className="pb-4 mb-6 sm:mb-8 border-b border-[#E4D9C8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 text-xs sm:text-sm text-[#57473D] leading-relaxed">
            {pinnedAnnouncement ? (
              <p className="truncate sm:whitespace-normal">
                <span className="font-semibold text-[#6E2220]">Thông báo đoàn:</span>{' '}
                <span>{pinnedAnnouncement.title}</span>
              </p>
            ) : (
              <p>
                <span className="font-semibold text-[#6E2220]">{SITE_INFO.programTitle}</span>
                <span aria-hidden="true" className="mx-2 text-[#C9963B]">
                  ·
                </span>
                <span>{SITE_INFO.domain}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <button
              type="button"
              onClick={onNavigateLookup}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E2220] hover:text-[#965310] transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span>Tra cứu hồ sơ</span>
            </button>

            <div
              className="inline-flex items-center gap-1.5 text-xs text-[#57473D]"
              role="group"
              aria-label="Chọn cỡ chữ hiển thị"
            >
              <span className="hidden sm:inline text-[#7A6A5F]">Cỡ chữ:</span>
              <div className="inline-flex items-center rounded border border-[#E4D9C8] bg-[#F2EBE0] p-0.5">
                {(
                  [
                    { id: '1', label: 'A', title: 'Cỡ chữ tiêu chuẩn (100%)', sizeClass: 'text-xs' },
                    { id: '1.125', label: 'A+', title: 'Cỡ chữ lớn dễ đọc (112.5%)', sizeClass: 'text-[13px]' },
                    { id: '1.25', label: 'A++', title: 'Cỡ chữ rất lớn cho cô bác lớn tuổi (125%)', sizeClass: 'text-sm' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFontScale(opt.id)}
                    aria-pressed={fontScale === opt.id}
                    title={opt.title}
                    className={`px-2 py-0.5 min-h-[28px] ${opt.sizeClass} font-semibold rounded-xs transition-colors whitespace-nowrap ${
                      fontScale === opt.id
                        ? 'bg-[#FAF7F2] text-[#6E2220]'
                        : 'text-[#57473D] hover:text-[#2A1E17]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Editorial Intro Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-11 items-stretch">
          {/* Left Column: Sacred Typography, Decision-First Payment Strip & Primary Action */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#965310] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{programLabel}</span>
                <span aria-hidden="true" className="text-[#C9963B]">
                  ·
                </span>
                <span className="text-[#7A6A5F] tabular-nums">
                  Còn {remainingSeats} / {tour.max_seats} chỗ
                </span>
              </p>

              <h1
                className="mt-3 font-serif font-semibold text-[#2A1E17] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)' }}
              >
                {tour.title}
              </h1>

              {/* Quiet Unboxed Key Trip Metadata */}
              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-base text-[#57473D] tabular-nums">
                <span className="font-semibold text-[#6E2220]">{tour.solar_dates_label}</span>
                <span aria-hidden="true" className="text-[#C9963B]">
                  ·
                </span>
                <span>{tour.lunar_dates_label}</span>
                <span aria-hidden="true" className="text-[#C9963B]">
                  ·
                </span>
                <span className="font-semibold text-[#2A1E17]">
                  Trọn gói {formatVnd(tour.price_vnd)}
                </span>
              </div>

              {/* Opening Vow Pull Quote */}
              <blockquote className="mt-5 py-4 border-y border-[#E4D9C8] font-serif italic text-lg sm:text-[1.18rem] leading-relaxed text-[#3F2F26]">
                {openingVow}
              </blockquote>
            </div>

            <div>
              {/* Decision-First 3-Column Deposit & Seat Strip */}
              <div className="mt-5 grid grid-cols-3 divide-x divide-[#E4D9C8] rounded-md border border-[#E4D9C8] bg-[#F2EBE0]/65 text-left">
                <div className="px-3 py-2.5 sm:px-3.5 sm:py-3">
                  <p className="text-[11px] font-medium text-[#7A6A5F]">Đợt 1 · Đặt cọc</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#6E2220] tabular-nums">
                    {formatVnd(tour.deposit_phase1_vnd)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#57473D] leading-snug">
                    Giữ chỗ &amp; làm Visa
                  </p>
                </div>
                <div className="px-3 py-2.5 sm:px-3.5 sm:py-3">
                  <p className="text-[11px] font-medium text-[#7A6A5F]">Đợt 2 · Hoàn tất</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#2A1E17] tabular-nums">
                    {formatVnd(tour.deposit_phase2_vnd)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#57473D] leading-snug tabular-nums">
                    Trước {phase2DateLabel}
                  </p>
                </div>
                <div className="px-3 py-2.5 sm:px-3.5 sm:py-3">
                  <p className="text-[11px] font-medium text-[#7A6A5F]">Chỗ còn trống</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#2A1E17] tabular-nums">
                    {remainingSeats} / {tour.max_seats} chỗ
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#57473D] leading-snug">
                    Đoàn nhỏ trang nghiêm
                  </p>
                </div>
              </div>

              {/* Action Area: One primary CTA + quiet utility links */}
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3.5">
                <a
                  href="#dang-ky"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm sm:text-base font-medium hover:bg-[#551917] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
                >
                  <span>Đăng ký giữ chỗ</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" />
                </a>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <a
                    href="/lich-trinh-pdf"
                    onClick={(e) => {
                      if (onOpenPdf) {
                        e.preventDefault();
                        onOpenPdf();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-md border border-[#C9963B]/70 bg-[#FAF7F2] text-sm font-medium text-[#6E2220] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Tải lịch trình (PDF)</span>
                  </a>

                  <a
                    href={`tel:${phoneRaw}`}
                    className="inline-flex items-center gap-1.5 py-2 min-h-[44px] text-sm font-medium text-[#57473D] hover:text-[#2A1E17] transition-colors whitespace-nowrap tabular-nums"
                  >
                    <Phone className="w-4 h-4 text-[#B86B1A] shrink-0" />
                    <span>
                      {tour.coordinator_name}: {tour.coordinator_phone}
                    </span>
                  </a>
                </div>
              </div>

              {/* 3 Quiet Trust Signals */}
              <ul className="mt-4 pt-3.5 border-t border-[#E4D9C8]/75 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[#57473D]">
                {TRUST_SIGNALS.map((signal) => (
                  <li key={signal} className="flex items-start gap-2">
                    <Check
                      className="w-3.5 h-3.5 text-[#965310] shrink-0 mt-0.5"
                      strokeWidth={2.5}
                    />
                    <span className="leading-snug">{signal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Dominant Sacred Focal Visual */}
          <div className="lg:col-span-6 flex flex-col">
            <figure className="flex-1 flex flex-col">
              <div className="relative flex-1 overflow-hidden rounded-lg border border-[#E4D9C8] bg-[#F2EBE0] aspect-[16/10] lg:aspect-auto lg:min-h-[400px]">
                <ResilientImage
                  src={SITE_INFO.heroImage}
                  alt="Đại tháp Mahabodhi và cội Bồ Đề trong ánh bình minh tại Bodh Gaya, Ấn Độ"
                  fallbackTitle="Đại Tháp Mahabodhi · Bồ Đề Đạo Tràng"
                  priority
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2A1E17]/75 via-[#2A1E17]/25 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4 text-[#FAF7F2]">
                  <div>
                    <p className="font-serif text-lg sm:text-xl font-medium leading-tight">
                      Bồ Đề Đạo Tràng · Bodh Gaya
                    </p>
                    <p className="text-xs text-[#FAF7F2]/85 mt-0.5">
                      Ấn Độ – Nepal · Chiêm bái Tứ Động Tâm
                    </p>
                  </div>
                </div>
              </div>
              <figcaption className="mt-2.5 text-xs font-serif italic text-[#7A6A5F] flex flex-wrap items-center justify-between gap-2">
                <span>Ánh bình minh tại Đại tháp Mahabodhi và cội Bồ Đề thiêng.</span>
                <span className="shrink-0 not-italic font-sans tabular-nums">
                  {tour.gathering_note}
                </span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-Width 4-Column Operational Summary Strip */}
        <div className="mt-12 sm:mt-16 pt-8 border-t border-[#E4D9C8]">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {pillars.slice(0, 4).map((pillar, idx) => (
              <div
                key={`${pillar.value}-${idx}`}
                className={`${
                  idx > 0 ? 'lg:border-l lg:border-[#E4D9C8] lg:pl-7' : ''
                } flex flex-col`}
              >
                <dt className="text-xs font-medium text-[#965310] tracking-wide">
                  0{idx + 1}. {pillar.title || pillar.value}
                </dt>
                <dd className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17] tabular-nums">
                  {pillar.value}
                </dd>
                <p className="mt-2 text-sm leading-relaxed text-[#57473D]">{pillar.detail}</p>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
