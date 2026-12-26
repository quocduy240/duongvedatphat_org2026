import { ArrowLeft, Check, Download, FileDown, Phone, Plane, Printer, RefreshCw } from 'lucide-react';
import { RETURN_FLIGHT_INFO, SITE_INFO } from '../data/pilgrimageData';
import type { PublicTourBundleResponse } from '../lib/publicApi';
import { formatVnd } from '../lib/publicApi';
import { buildItinerarySharePayload } from '../lib/socialShare';
import { LotusMark, ResilientImage } from './BuddhistMotifs';
import { SocialShareBar } from './SocialShareBar';

interface ItineraryPdfPageProps {
  bundle: PublicTourBundleResponse;
  onNavigateHome: () => void;
  onRefresh?: () => void;
}

function getSiteShortBadge(meaning: string, code: string): string {
  const lower = meaning.toLowerCase();
  if (lower.includes('thành đạo') || code === 'bodh-gaya') return 'THÀNH ĐẠO';
  if (lower.includes('chuyển') || code === 'sarnath') return 'CHUYỂN PHÁP';
  if (lower.includes('niết bàn') || code === 'kushinagar') return 'NIẾT BÀN';
  if (lower.includes('đản sinh') || code === 'lumbini') return 'ĐẢN SINH';
  return meaning.toUpperCase();
}

function formatUpdatedDateVi(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function ItineraryPdfPage({
  bundle,
  onNavigateHome,
  onRefresh,
}: ItineraryPdfPageProps) {
  const { tour, holy_sites: holySites, itinerary_days: days, itinerary_meta: meta } = bundle;
  const updatedLabel = formatUpdatedDateVi(meta.updated_at || tour.updated_at);
  const phoneRaw = tour.coordinator_phone.replace(/[^\d+]/g, '') || '0388770353';
  const sharePayload = buildItinerarySharePayload(tour, {
    path: '/lich-trinh-pdf',
    meta,
  });

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#ECE4D7] print:bg-[#FAF7F2] text-[#2A1E17] pb-16 print:pb-0">
      {/* Sticky Action Bar (Hidden in Print / PDF output) */}
      <div className="print:hidden sticky top-0 z-40 bg-[#4A1715]/95 backdrop-blur-sm border-b border-[#DFB262]/30 text-[#FAF7F2]">
        <div className="mx-auto max-w-[980px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md border border-[#FAF7F2]/25 text-xs sm:text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Lịch Trình</span>
            </button>
            <div className="hidden sm:block min-w-0">
              <p className="text-xs font-semibold text-[#DFB262] truncate">
                Bản Lịch Trình Infographic Đồng Bộ Trực Tiếp
              </p>
              <p className="text-[11px] text-[#E7DAC9] tabular-nums">
                {days.length} chặng hành trình
                {updatedLabel ? ` · Cập nhật ${updatedLabel}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                title="Đồng bộ dữ liệu mới nhất"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#FAF7F2]/25 text-[#FAF7F2] hover:bg-[#FAF7F2]/10"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <a
              href={SITE_INFO.pdfUrl}
              download="Hanh_Huong_An_Do_Nepal_2027_Infographic.pdf"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#DFB262]/60 bg-[#3B1210]/70 text-[#FAF7F2] text-xs sm:text-sm font-medium hover:bg-[#FAF7F2]/10 transition-colors whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 text-[#DFB262]" />
              <span>Tải PDF gốc 2027</span>
            </a>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md bg-[#DFB262] text-[#3B1210] text-xs sm:text-sm font-semibold hover:bg-[#E7C27D] transition-colors whitespace-nowrap shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>In / Lưu PDF đồng bộ</span>
            </button>
          </div>
        </div>
        <div className="bg-[#3B1210] border-t border-[#FAF7F2]/10 px-4 py-2">
          <div className="mx-auto max-w-[980px] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <p className="text-[11px] text-[#E7DAC9]">
              <Printer className="w-3.5 h-3.5 inline-block mr-1.5 text-[#DFB262] -mt-0.5" />
              Mẹo in đẹp chuẩn màu: chọn <strong>Lưu dưới dạng PDF</strong> &amp; bật{' '}
              <strong>Đồ họa nền (Background graphics)</strong>.
            </p>
            <SocialShareBar
              payload={sharePayload}
              variant="inline"
              tone="dark"
              heading="Chia sẻ 1 chạm"
            />
          </div>
        </div>
      </div>

      {/* Main Infographic Document Sheet */}
      <article className="mx-auto max-w-[960px] sm:my-6 print:my-0 bg-[#FAF6EE] sm:shadow-xl print:shadow-none sm:rounded-lg print:rounded-none overflow-hidden border border-[#DFD2BE] print:border-none print-exact">
        {/* 1. MAROON & SAFFRON HERO HEADER */}
        <header className="relative bg-gradient-to-b from-[#551817] via-[#6B211E] to-[#5A1A18] text-[#FAF6EE] px-5 sm:px-10 pt-8 sm:pt-11 pb-20 sm:pb-24 text-center print-exact">
          {/* Top Subtle Gold Hairline Frame */}
          <div className="inline-flex items-center gap-2 text-[#DFB262] mb-3">
            <span className="w-8 sm:w-14 h-px bg-[#DFB262]/60" />
            <LotusMark className="w-6 h-6 text-[#DFB262]" />
            <span className="w-8 sm:w-14 h-px bg-[#DFB262]/60" />
          </div>

          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-[#DFB262] uppercase">
            {meta.program_badge}
          </p>

          <h1 className="mt-2.5 font-serif text-3xl sm:text-5xl font-bold text-[#FAF6EE] leading-[1.12] tracking-tight max-w-2xl mx-auto">
            {tour.title}
          </h1>

          <p className="mt-2.5 text-xs sm:text-sm font-semibold tracking-[0.16em] text-[#E9C580] uppercase">
            {tour.subtitle}
          </p>

          {/* 3 Gold-Bordered Trip Metadata Chips */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm font-semibold tabular-nums">
            <span className="px-3.5 py-1.5 rounded-full bg-[#3E1110]/70 border border-[#DFB262]/60 text-[#FAF6EE]">
              {tour.solar_dates_label}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#3E1110]/70 border border-[#DFB262]/60 text-[#FAF6EE]">
              {tour.lunar_dates_label}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#DFB262] text-[#3B1210] border border-[#DFB262]">
              Trọn gói {formatVnd(tour.price_vnd)}
            </span>
          </div>

          {/* Opening Vow Quote */}
          {meta.opening_vow && (
            <blockquote className="mt-5 max-w-2xl mx-auto font-serif italic text-sm sm:text-base text-[#F3E5CF] leading-relaxed">
              {meta.opening_vow}
            </blockquote>
          )}
        </header>

        {/* 4 Overlapping Cream Summary Pillar Cards */}
        {meta.pillars.length > 0 && (
          <section className="relative -mt-12 sm:-mt-14 px-4 sm:px-8 z-10 pdf-break-avoid">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {meta.pillars.slice(0, 4).map((pillar, idx) => (
                <div
                  key={`${pillar.value}-${idx}`}
                  className="bg-[#FFFDF9] rounded-md border border-[#DFD2BE] border-t-2 border-t-[#DFB262] px-3.5 py-3.5 text-center shadow-xs print:shadow-none"
                >
                  <p className="font-serif text-lg sm:text-xl font-bold text-[#6E2220] leading-tight">
                    {pillar.value}
                  </p>
                  <p className="mt-1 text-[11px] sm:text-xs text-[#57473D] leading-snug">
                    {pillar.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 2. TỨ ĐỘNG TÂM — 4 THÁNH TÍCH CHÍNH */}
        <section className="px-4 sm:px-8 pt-8 sm:pt-10 pdf-break-avoid">
          <div className="flex items-center justify-center gap-3 mb-5">
            <span className="flex-1 h-px bg-[#DFB262]/60" />
            <h2 className="font-serif text-lg sm:text-xl font-bold tracking-[0.08em] text-[#6E2220] uppercase text-center">
              Tứ Động Tâm — 4 Thánh Tích Chính
            </h2>
            <span className="flex-1 h-px bg-[#DFB262]/60" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {holySites.map((site) => (
              <div
                key={site.id}
                className="bg-white rounded-md border border-[#E4D9C8] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#EFE6D7] overflow-hidden">
                  <ResilientImage
                    src={site.image_url}
                    alt={`${site.name} — ${site.location}`}
                    fallbackTitle={site.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#4A1715]/90 text-[#DFB262] text-[9px] font-bold tracking-wider uppercase print-exact">
                    {getSiteShortBadge(site.meaning, site.code)}
                  </span>
                </div>
                <div className="p-2.5 text-center flex-1 flex flex-col justify-center">
                  <p className="text-[10px] font-semibold tracking-wider text-[#965310] uppercase">
                    {site.location}
                  </p>
                  <h3 className="mt-0.5 font-serif text-base font-bold text-[#2A1E17] leading-tight">
                    {site.name}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#57473D] leading-snug line-clamp-2">
                    {site.short_desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. LỊCH TRÌNH CHI TIẾT TỪNG NGÀY */}
        <section className="px-4 sm:px-8 pt-8 sm:pt-10 pb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="flex-1 h-px bg-[#DFB262]/60" />
            <h2 className="font-serif text-lg sm:text-xl font-bold tracking-[0.08em] text-[#6E2220] uppercase text-center">
              Lịch Trình Chi Tiết Từng Ngày
            </h2>
            <span className="flex-1 h-px bg-[#DFB262]/60" />
          </div>

          {/* Route Summary Strip */}
          {meta.route_summary && (
            <div className="mb-5 rounded-md bg-[#F2E9DA] border border-[#DFC9A4] px-3.5 py-2.5 text-center text-[11px] sm:text-xs text-[#3F2F26] leading-relaxed print-exact">
              <span className="font-bold text-[#6E2220] tracking-wide mr-1.5">LỘ TRÌNH:</span>
              <span>{meta.route_summary}</span>
            </div>
          )}

          {/* Visual Day Cards */}
          <div className="space-y-3">
            {days.map((day) => {
              const dayPhotos = meta.day_photos[day.id] ?? [];
              return (
                <div
                  key={day.id}
                  className="pdf-break-avoid bg-white rounded-md border border-[#E2D5C2] overflow-hidden flex flex-col sm:flex-row print:flex-row"
                >
                  {/* Left Maroon Day Badge */}
                  <div className="sm:w-[104px] print:w-[96px] shrink-0 bg-[#6E2220] text-[#FAF6EE] px-3 py-2.5 sm:py-3 flex sm:flex-col print:flex-col items-center justify-between sm:justify-center print:justify-center text-center print-exact">
                    <span className="font-serif text-lg sm:text-xl font-bold leading-tight">
                      {day.day_label}
                    </span>
                    <span className="text-[11px] text-[#E9C580] sm:mt-1 tabular-nums leading-tight">
                      {[day.date_label, day.weekday].filter(Boolean).join(' ')}
                    </span>
                  </div>

                  {/* Right Day Body */}
                  <div className="flex-1 min-w-0 px-3.5 sm:px-4 py-3">
                    {/* Card Header: Title + Route / Region Tags */}
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-[#EFE6D7]">
                      <h3 className="font-serif text-base sm:text-lg font-bold text-[#2A1E17] leading-snug">
                        {day.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {day.distance_or_route && (
                          <span className="px-2 py-0.5 rounded bg-[#F5E6C8] text-[#7E4A0B] text-[10px] font-bold tracking-wide uppercase tabular-nums print-exact">
                            {day.distance_or_route}
                          </span>
                        )}
                        {day.location_tag && (
                          <span className="px-2 py-0.5 rounded border border-[#DFD2BE] bg-[#FAF6EE] text-[#57473D] text-[10px] font-bold tracking-wide uppercase print-exact">
                            {day.location_tag}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Schedule Rows + Optional Right-Hand Photos */}
                    <div className="mt-2.5 flex flex-col md:flex-row print:flex-row gap-3.5 items-start">
                      <ol className="flex-1 min-w-0 space-y-1.5 text-xs sm:text-[13px]">
                        {day.events.map((ev, idx) => (
                          <li
                            key={`${day.id}-ev-${idx}`}
                            className="grid grid-cols-[3.6rem_1fr] sm:grid-cols-[4rem_1fr] gap-2 items-baseline"
                          >
                            <span className="font-bold text-[#965310] tabular-nums">
                              {ev.time}
                            </span>
                            <span className="text-[#2A1E17] leading-relaxed">{ev.activity}</span>
                          </li>
                        ))}
                      </ol>

                      {dayPhotos.length > 0 && (
                        <div
                          className={`shrink-0 flex gap-2 ${
                            dayPhotos.length > 1
                              ? 'w-full md:w-[232px] print:w-[216px]'
                              : 'w-full md:w-[152px] print:w-[140px]'
                          }`}
                        >
                          {dayPhotos.slice(0, 2).map((photo, idx) => (
                            <figure key={`${day.id}-img-${idx}`} className="flex-1 min-w-0">
                              <div className="aspect-[4/3] rounded overflow-hidden border border-[#E4D9C8] bg-[#F2EBE0]">
                                <ResilientImage
                                  src={photo.image_url}
                                  alt={photo.caption || day.title}
                                  fallbackTitle={photo.caption || day.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              {photo.caption && (
                                <figcaption className="mt-1 text-[10px] text-[#6E5C50] text-center leading-tight">
                                  {photo.caption}
                                </figcaption>
                              )}
                            </figure>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Optional Quiet Footnote / Logistics Bar */}
                    {(day.footnote || day.accommodation || day.meal_note) && (
                      <div className="mt-2.5 pt-2 border-t border-[#EFE6D7] text-[11px] text-[#57473D] flex flex-wrap items-center gap-x-3 gap-y-1">
                        {day.footnote && (
                          <span className="text-[#6E2220] font-medium">{day.footnote}</span>
                        )}
                        {day.accommodation && (
                          <span>
                            <strong className="text-[#2A1E17]">Lưu trú:</strong> {day.accommodation}
                          </span>
                        )}
                        {day.meal_note && (
                          <span>
                            <strong className="text-[#2A1E17]">Ẩm thực:</strong> {day.meal_note}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Return Flight Highlight Block matching the Spring 2027 Infographic */}
          <div className="mt-5 pdf-break-avoid rounded-md bg-[#F6EFE2] border border-[#DFC9A4] p-4 print-exact">
            <p className="font-serif text-base sm:text-lg font-bold text-[#6E2220] flex items-center justify-center gap-2">
              <Plane className="w-4 h-4 text-[#965310] shrink-0" />
              <span>Thông Tin Chuyến Bay Về — {RETURN_FLIGHT_INFO.dateLabel}</span>
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded bg-white border border-[#E4D9C8] px-2.5 py-2.5">
                <p className="font-serif text-lg sm:text-xl font-bold text-[#2A1E17] tabular-nums">
                  {RETURN_FLIGHT_INFO.departTime}
                </p>
                <p className="text-[11px] text-[#57473D]">{RETURN_FLIGHT_INFO.departAirport}</p>
              </div>
              <div className="rounded bg-white border border-[#E4D9C8] px-2.5 py-2.5">
                <p className="font-serif text-base sm:text-lg font-bold text-[#965310] tabular-nums">
                  {RETURN_FLIGHT_INFO.transitTime}
                </p>
                <p className="text-[11px] text-[#57473D]">{RETURN_FLIGHT_INFO.transitAirport}</p>
              </div>
              <div className="rounded bg-white border border-[#E4D9C8] px-2.5 py-2.5">
                <p className="font-serif text-lg sm:text-xl font-bold text-[#6E2220] tabular-nums">
                  {RETURN_FLIGHT_INFO.arriveTime}
                </p>
                <p className="text-[11px] text-[#57473D]">{RETURN_FLIGHT_INFO.arriveAirport}</p>
              </div>
            </div>
            <p className="mt-3 text-center text-xs font-medium text-[#2E5E3E]">
              ✓ {RETURN_FLIGHT_INFO.baggageNote}
            </p>
          </div>
        </section>

        {/* 4. TWO-COLUMN COST & IMPORTANT PREP NOTES */}
        <section className="px-4 sm:px-8 pb-8 pdf-break-avoid">
          <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-4 items-stretch">
            {/* Left Maroon Box: Package Cost & Payment Phases */}
            <div className="md:col-span-7 print:col-span-7 rounded-md bg-gradient-to-br from-[#5A1A18] to-[#742623] text-[#FAF6EE] p-5 flex flex-col justify-between print-exact">
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#DFB262] uppercase">
                  Chi Phí Trọn Gói Hành Trình
                </p>
                <p className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#FAF6EE] tabular-nums leading-none">
                  {formatVnd(tour.price_vnd)}
                  <span className="ml-1.5 font-sans text-xs sm:text-sm font-normal text-[#E7DAC9]">
                    / người
                  </span>
                </p>

                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-[#F5EAD8]">
                  {tour.inclusions.map((item, idx) => (
                    <li key={`inc-${idx}`} className="flex items-start gap-1.5">
                      <Check
                        className="w-3.5 h-3.5 text-[#DFB262] shrink-0 mt-0.5"
                        strokeWidth={2.75}
                      />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-[#FAF6EE]/15 grid grid-cols-2 gap-2.5">
                <div className="rounded bg-[#3E1110]/70 border border-[#DFB262]/35 px-3 py-2.5">
                  <p className="text-[10px] font-bold tracking-wider text-[#DFB262] uppercase">
                    Đợt 1 • Đặt cọc
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-bold text-white tabular-nums">
                    {formatVnd(tour.deposit_phase1_vnd)}
                  </p>
                  <p className="text-[10px] text-[#E7DAC9] leading-snug">
                    Mua vé máy bay &amp; làm visa Ấn Độ
                  </p>
                </div>
                <div className="rounded bg-[#3E1110]/70 border border-[#DFB262]/35 px-3 py-2.5">
                  <p className="text-[10px] font-bold tracking-wider text-[#DFB262] uppercase">
                    Đợt 2 • Hoàn tất
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-bold text-white tabular-nums">
                    {formatVnd(tour.deposit_phase2_vnd)}
                  </p>
                  <p className="text-[10px] text-[#E7DAC9] leading-snug">
                    Đóng trước ngày khởi hành {tour.phase2_deadline_days_before} ngày
                  </p>
                </div>
              </div>
            </div>

            {/* Right Parchment Box: Important Preparation Notes */}
            <div className="md:col-span-5 print:col-span-5 rounded-md bg-white border border-[#E2D5C2] p-5 flex flex-col">
              <h3 className="font-serif text-xl font-bold text-[#6E2220] pb-2.5 border-b border-[#EFE6D7]">
                Lưu Ý &amp; Chuẩn Bị Quan Trọng
              </h3>
              <ol className="mt-3 space-y-2.5 flex-1">
                {meta.prep_notes.map((note, idx) => (
                  <li key={`prep-${idx}`} className="flex items-start gap-2.5 text-xs leading-relaxed">
                    <span className="w-5 h-5 rounded-full bg-[#6E2220] text-[#FAF6EE] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 print-exact">
                      {idx + 1}
                    </span>
                    <p className="text-[#3F2F26]">
                      {note.title && (
                        <strong className="text-[#2A1E17]">{note.title}: </strong>
                      )}
                      <span>{note.detail}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 5. CLOSING VOW & COORDINATOR CONTACT FOOTER */}
        <footer className="bg-[#4A1715] text-[#FAF6EE] px-5 sm:px-10 py-6 text-center pdf-break-avoid print-exact">
          {meta.closing_vow && (
            <p className="font-serif italic text-sm sm:text-base text-[#F3E5CF] leading-relaxed max-w-2xl mx-auto">
              {meta.closing_vow}
            </p>
          )}

          <div className="mt-4 inline-flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 px-6 py-3 rounded-md bg-[#3B1210]/85 border border-[#DFB262]/50">
            <div className="text-center sm:text-left">
              <p className="text-[10px] font-bold tracking-[0.18em] text-[#DFB262] uppercase">
                Chỉ Dẫn &amp; Đăng Ký Hành Hương
              </p>
              <p className="font-serif text-xl sm:text-2xl font-bold text-white leading-tight">
                {tour.coordinator_name}
              </p>
            </div>
            <span className="hidden sm:block w-px h-9 bg-[#DFB262]/40" />
            <div className="text-center sm:text-right">
              <a
                href={`tel:${phoneRaw}`}
                className="inline-flex items-center gap-1.5 font-sans text-xl sm:text-2xl font-bold text-[#DFB262] tabular-nums tracking-wide"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>{tour.coordinator_phone}</span>
              </a>
              <p className="text-[10px] tracking-[0.16em] text-[#E7DAC9] uppercase">
                Điện Thoại • Zalo Hỗ Trợ
              </p>
            </div>
          </div>

          <p className="mt-4 font-serif text-xs sm:text-sm font-semibold tracking-[0.16em] text-[#DFB262]">
            NAM MÔ BỔN SƯ THÍCH CA MÂU NI PHẬT · NAM MÔ A DI ĐÀ PHẬT
          </p>

          <p className="mt-2 text-[10px] text-[#E7DAC9]/75 tabular-nums">
            duongvedatphat.org · {tour.subtitle} ({tour.solar_dates_label})
            {updatedLabel ? ` · Cập nhật trực tiếp ngày ${updatedLabel}` : ''}
          </p>
        </footer>
      </article>
    </div>
  );
}
