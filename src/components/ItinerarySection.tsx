import { useState, useEffect } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Mail,
  Plane,
  PlayCircle,
} from 'lucide-react';
import type { ItineraryDayEntity, ItineraryMetaEntity, TourEntity } from '../domain/entities';
import { RETURN_FLIGHT_INFO, type ItineraryRegion } from '../data/pilgrimageData';
import { FALLBACK_PUBLIC_BUNDLE, FALLBACK_TOUR } from '../data/publicContentFallback';
import type { PublicArticleSummary } from '../lib/publicApi';
import { buildItinerarySharePayload } from '../lib/socialShare';
import { ResilientImage } from './BuddhistMotifs';
import { SocialShareBar } from './SocialShareBar';

interface ItinerarySectionProps {
  tour?: TourEntity;
  itineraryDays: ItineraryDayEntity[];
  itineraryMeta?: ItineraryMetaEntity;
  solarDatesLabel?: string;
  focusedSiteId: string | null;
  focusedDayNumber: number | null;
  articles: PublicArticleSummary[];
  onClearFocusedSite: () => void;
  onClearFocusedDay: () => void;
  onOpenArticle: (slug: string) => void;
  onOpenPdf?: () => void;
}

export function ItinerarySection({
  tour,
  itineraryDays,
  itineraryMeta,
  solarDatesLabel,
  focusedSiteId,
  focusedDayNumber,
  articles,
  onClearFocusedSite,
  onClearFocusedDay,
  onOpenArticle,
  onOpenPdf,
}: ItinerarySectionProps) {
  const effectiveTour = tour ?? FALLBACK_TOUR;
  const days = itineraryDays.length > 0 ? itineraryDays : FALLBACK_PUBLIC_BUNDLE.itinerary_days;
  const routeSummary = itineraryMeta?.route_summary || FALLBACK_PUBLIC_BUNDLE.itinerary_meta.route_summary;
  const dayPhotosMap = itineraryMeta?.day_photos ?? FALLBACK_PUBLIC_BUNDLE.itinerary_meta.day_photos;
  const sharePayload = buildItinerarySharePayload(effectiveTour, {
    path: '/#lich-trinh',
    meta: itineraryMeta,
  });
  const regionFilters: { id: ItineraryRegion; label: string }[] = [
    { id: 'all', label: `Tất cả (${days.length} chặng)` },
    { id: 'an-do', label: 'Ấn Độ' },
    { id: 'nepal', label: 'Nepal' },
    { id: 'chuyen-bay', label: 'Bay đi & về' },
  ];
  const [regionFilter, setRegionFilter] = useState<ItineraryRegion>('all');
  const [expandedDayNumbers, setExpandedDayNumbers] = useState<number[]>([
    days[0]?.day_number ?? 1,
  ]);

  useEffect(() => {
    if (!focusedSiteId) return;
    setRegionFilter('all');
    const matchingNumbers = days
      .filter((d) => d.highlight_site_code === focusedSiteId)
      .map((d) => d.day_number);
    if (matchingNumbers.length > 0) {
      setExpandedDayNumbers(matchingNumbers);
    }
  }, [focusedSiteId, days]);

  useEffect(() => {
    if (focusedDayNumber === null) return;
    setRegionFilter('all');
    setExpandedDayNumbers((prev) =>
      prev.includes(focusedDayNumber) ? prev : [...prev, focusedDayNumber]
    );
    requestAnimationFrame(() => {
      const el = document.getElementById(`itinerary-day-${focusedDayNumber}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [focusedDayNumber]);

  const filteredDays = days.filter((day) =>
    regionFilter === 'all' ? true : day.region === regionFilter
  );

  const allExpanded =
    filteredDays.length > 0 &&
    filteredDays.every((day) => expandedDayNumbers.includes(day.day_number));

  const toggleDay = (dayNumber: number) => {
    if (focusedSiteId) onClearFocusedSite();
    if (focusedDayNumber !== null) onClearFocusedDay();
    setExpandedDayNumbers((prev) =>
      prev.includes(dayNumber) ? prev.filter((item) => item !== dayNumber) : [...prev, dayNumber]
    );
  };

  const toggleAll = () => {
    if (focusedSiteId) onClearFocusedSite();
    if (focusedDayNumber !== null) onClearFocusedDay();
    if (allExpanded) {
      setExpandedDayNumbers([]);
    } else {
      setExpandedDayNumbers(filteredDays.map((d) => d.day_number));
    }
  };

  const jumpToDay = (dayNumber: number) => {
    if (focusedSiteId) onClearFocusedSite();
    if (focusedDayNumber !== null) onClearFocusedDay();
    setRegionFilter('all');
    setExpandedDayNumbers((prev) =>
      prev.includes(dayNumber) ? prev : [...prev, dayNumber]
    );
    requestAnimationFrame(() => {
      const el = document.getElementById(`itinerary-day-${dayNumber}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <section id="lich-trinh" className="py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header & Action Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Lịch Trình Chi Tiết Từng Ngày · {solarDatesLabel || '02/03 – 14/03/2027 (DL)'}
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-[#2A1E17] leading-tight">
              Từng bước chân an lạc qua hành trình đất Phật
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57473D]">
              Thời khóa được sắp xếp hài hòa giữa chiêm bái, tụng kinh, tọa thiền và nghỉ ngơi tại
              các tự viện, bảo đảm sức khỏe cho cả người lớn tuổi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleAll}
              className="px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
            >
              {allExpanded ? 'Thu gọn lịch trình' : 'Mở xem tất cả ngày'}
            </button>

            <a
              href="/lich-trinh-pdf"
              onClick={(e) => {
                if (onOpenPdf) {
                  e.preventDefault();
                  onOpenPdf();
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#6E2220]/30 text-sm font-medium text-[#6E2220] hover:bg-[#6E2220]/5 transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Tải lịch trình (PDF)</span>
            </a>

            <a
              href="#nhan-lich-trinh"
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border border-[#C9963B]/60 bg-[#F2EBE0]/70 text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
            >
              <Mail className="w-4 h-4 text-[#965310] shrink-0" />
              <span>Nhận lịch mới qua email</span>
            </a>
          </div>
        </div>

        {/* Route Summary Strip synced with Admin & PDF */}
        {routeSummary && (
          <div className="mt-7 rounded-md bg-[#F2EBE0]/75 border border-[#E4D9C8] px-4 py-3 text-xs sm:text-sm text-[#3F2F26] leading-relaxed">
            <span className="font-semibold text-[#6E2220] mr-2">LỘ TRÌNH:</span>
            <span>{routeSummary}</span>
          </div>
        )}

        {/* Sticky Filter Controls + Quick Day Jump Rail */}
        <div className="sticky top-14 sm:top-16 z-20 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-3 bg-[#FAF7F2]/95 backdrop-blur-md border-y border-[#E4D9C8] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="tablist"
              aria-label="Lọc lịch trình theo chặng"
              className="inline-flex flex-nowrap overflow-x-auto no-scrollbar max-w-full items-center gap-1 p-1 rounded-lg bg-[#F2EBE0] border border-[#E4D9C8]"
            >
              {regionFilters.map((tab) => {
                const active = regionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (focusedSiteId) onClearFocusedSite();
                      if (focusedDayNumber !== null) onClearFocusedDay();
                      setRegionFilter(tab.id);
                      const nextDays = days.filter((d) =>
                        tab.id === 'all' ? true : d.region === tab.id
                      );
                      if (tab.id !== 'all') {
                        setExpandedDayNumbers(nextDays.map((d) => d.day_number));
                      }
                    }}
                    className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#FAF7F2] text-[#6E2220] shadow-xs'
                        : 'text-[#57473D] hover:text-[#2A1E17]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleAll}
              className="hidden sm:inline-flex items-center px-3 py-1.5 min-h-[36px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs font-medium text-[#57473D] hover:text-[#6E2220] hover:border-[#C9963B] transition-colors whitespace-nowrap shrink-0"
            >
              {allExpanded ? 'Thu gọn tất cả' : 'Mở xem tất cả ngày'}
            </button>
          </div>

          {/* Quick-jump horizontal day rail */}
          <div
            aria-label="Chọn nhanh từng ngày"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {days.map((day) => {
              const isOpen = expandedDayNumbers.includes(day.day_number);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => jumpToDay(day.day_number)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums border ${
                    isOpen
                      ? 'border-[#6E2220] bg-[#6E2220] text-[#FAF7F2]'
                      : 'border-[#E4D9C8] bg-[#FAF7F2] text-[#57473D] hover:border-[#B86B1A] hover:text-[#2A1E17]'
                  }`}
                >
                  {day.day_label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Vertical Timeline List */}
        <div className="mt-4 divide-y divide-[#E4D9C8] border-b border-[#E4D9C8]">
          {filteredDays.map((day) => {
            const isOpen = expandedDayNumbers.includes(day.day_number);
            const isHighlighted =
              (focusedSiteId !== null && day.highlight_site_code === focusedSiteId) ||
              (focusedDayNumber !== null && focusedDayNumber === day.day_number);
            const dayArticles = articles.filter((a) =>
              a.linked_day_numbers.includes(day.day_number)
            );

            return (
              <article
                key={day.id}
                id={`itinerary-day-${day.day_number}`}
                className={`scroll-mt-44 sm:scroll-mt-40 transition-colors duration-200 ${
                  isHighlighted ? 'bg-[#F2EBE0]/80' : 'bg-transparent'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleDay(day.day_number)}
                  className="w-full py-5 sm:py-6 px-2 sm:px-4 text-left flex items-start justify-between gap-4 hover:bg-[#F2EBE0]/45 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B86B1A]"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 flex-1 min-w-0">
                    {/* Day & Date Column */}
                    <div className="md:col-span-3 flex flex-row md:flex-col items-baseline md:items-start gap-2 md:gap-0.5 tabular-nums">
                      <span className="font-serif text-xl sm:text-2xl font-semibold text-[#6E2220]">
                        {day.day_label}
                      </span>
                      <span className="text-xs sm:text-sm text-[#7A6A5F]">
                        {day.date_label} · {day.weekday}
                      </span>
                    </div>

                    {/* Title & Quiet Metadata Column */}
                    <div className="md:col-span-9 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#965310] font-medium">
                        <span>{day.location_tag}</span>
                        {day.distance_or_route && (
                          <>
                            <span aria-hidden="true" className="text-[#C9963B]">
                              ·
                            </span>
                            <span className="tabular-nums text-[#7A6A5F]">
                              {day.distance_or_route}
                            </span>
                          </>
                        )}
                        {dayArticles.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#C9963B]">
                              ·
                            </span>
                            <span className="text-[#6E2220]">
                              {dayArticles.length} tư liệu video
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-[#2A1E17] leading-snug">
                        {day.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#57473D] leading-relaxed">
                        {day.summary}
                      </p>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className="mt-1 w-9 h-9 rounded-md flex items-center justify-center text-[#7A6A5F] shrink-0"
                  >
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-[#6E2220]" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="pb-6 sm:pb-8 px-2 sm:px-4 md:pl-[calc(25%+1.5rem)]">
                    {/* Time-stamped schedule rows + optional synced day photos */}
                    <div className="pt-2 border-t border-[#E4D9C8]/80 flex flex-col lg:flex-row gap-5 items-start">
                      <ol className="flex-1 min-w-0 space-y-3.5">
                        {day.events.map((event, idx) => (
                          <li
                            key={`${day.id}-${event.time}-${idx}`}
                            className="grid grid-cols-[4.5rem_1fr] sm:grid-cols-[5.5rem_1fr] gap-3 sm:gap-5 items-baseline"
                          >
                            <span className="text-sm font-semibold text-[#965310] tabular-nums">
                              {event.time}
                            </span>
                            <p className="text-sm sm:text-[15px] leading-relaxed text-[#2A1E17]">
                              {event.activity}
                            </p>
                          </li>
                        ))}
                      </ol>

                      {(dayPhotosMap[day.id]?.length ?? 0) > 0 && (
                        <div className="w-full lg:w-64 shrink-0 grid grid-cols-2 lg:grid-cols-1 gap-3">
                          {dayPhotosMap[day.id].slice(0, 2).map((photo, idx) => (
                            <figure key={`${day.id}-pub-img-${idx}`}>
                              <div className="aspect-[16/10] rounded-md overflow-hidden border border-[#E4D9C8] bg-[#F2EBE0]">
                                <ResilientImage
                                  src={photo.image_url}
                                  alt={photo.caption || day.title}
                                  fallbackTitle={photo.caption || day.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              {photo.caption && (
                                <figcaption className="mt-1.5 text-xs text-[#7A6A5F] leading-snug">
                                  {photo.caption}
                                </figcaption>
                              )}
                            </figure>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Optional Quiet Logistics Footnote */}
                    {(day.accommodation || day.meal_note || day.footnote) && (
                      <div className="mt-5 pt-3.5 border-t border-[#E4D9C8]/70 flex flex-col gap-1.5 text-xs sm:text-sm text-[#57473D]">
                        {day.accommodation && (
                          <p>
                            <span className="font-semibold text-[#2A1E17]">Nơi nghỉ: </span>
                            {day.accommodation}
                          </p>
                        )}
                        {day.meal_note && (
                          <p>
                            <span className="font-semibold text-[#2A1E17]">Ẩm thực: </span>
                            {day.meal_note}
                          </p>
                        )}
                        {day.footnote && (
                          <p className="text-[#6E2220] leading-relaxed">
                            <span className="font-semibold">Lưu ý khởi hành: </span>
                            {day.footnote}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 2-way Cross-Links to Cẩm nang Videos & Articles */}
                    {dayArticles.length > 0 && (
                      <div className="mt-4 pt-3.5 border-t border-[#E4D9C8]/70">
                        <p className="text-xs font-medium text-[#965310] mb-2">
                          Cẩm nang &amp; video tìm hiểu trước chặng này:
                        </p>
                        <div className="flex flex-col gap-1.5">
                          {dayArticles.map((art) => (
                            <button
                              key={art.id}
                              type="button"
                              onClick={() => onOpenArticle(art.slug)}
                              className="inline-flex items-center justify-between gap-3 py-2 px-3 rounded-md bg-[#F2EBE0]/65 hover:bg-[#F2EBE0] border border-[#E4D9C8] text-left transition-colors group"
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                <PlayCircle className="w-4 h-4 text-[#6E2220] shrink-0" />
                                <span className="text-xs sm:text-sm font-medium text-[#2A1E17] group-hover:text-[#6E2220] truncate">
                                  {art.title}
                                </span>
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#7A6A5F] group-hover:text-[#6E2220] shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Return Flight Highlight Card (Chủ Nhật 14/03/2027 — Gaya → Bangkok → TP.HCM) */}
        <div className="mt-8 rounded-lg border border-[#C9963B]/60 bg-[#FAF7F2] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E4D9C8]">
            <p className="text-xs sm:text-sm font-semibold text-[#6E2220] inline-flex items-center gap-2">
              <Plane className="w-4 h-4 text-[#965310] shrink-0" />
              <span>Thông Tin Chuyến Bay Về — {RETURN_FLIGHT_INFO.dateLabel}</span>
            </p>
            <span className="text-xs font-medium text-[#7A6A5F] tabular-nums">
              GAY → BKK → SGN
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center text-center sm:text-left">
            <div className="p-3.5 rounded-md bg-[#F2EBE0]/65 border border-[#E4D9C8]">
              <p className="font-serif text-2xl font-semibold text-[#2A1E17] tabular-nums">
                {RETURN_FLIGHT_INFO.departTime}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-[#57473D]">
                {RETURN_FLIGHT_INFO.departAirport}
              </p>
            </div>
            <div className="p-3.5 rounded-md bg-[#F2EBE0]/65 border border-[#E4D9C8]">
              <p className="font-serif text-xl sm:text-2xl font-semibold text-[#965310] tabular-nums">
                {RETURN_FLIGHT_INFO.transitTime}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-[#57473D]">
                {RETURN_FLIGHT_INFO.transitAirport}
              </p>
            </div>
            <div className="p-3.5 rounded-md bg-[#F2EBE0]/65 border border-[#E4D9C8]">
              <p className="font-serif text-2xl font-semibold text-[#6E2220] tabular-nums">
                {RETURN_FLIGHT_INFO.arriveTime}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-[#57473D]">
                {RETURN_FLIGHT_INFO.arriveAirport}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs sm:text-sm text-[#2E5E3E] font-medium inline-flex items-start gap-2">
            <Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.5} />
            <span>{RETURN_FLIGHT_INFO.baggageNote}</span>
          </p>
        </div>

        {/* 1-Tap Vietnamese Social Share Strip for the Full Itinerary */}
        <SocialShareBar
          payload={sharePayload}
          heading="Chia sẻ lịch trình 12 ngày Đầu Xuân 2027"
          subtitle="Gửi nhanh lịch trình chiêm bái Tứ Động Tâm cho người thân, bạn đạo qua Zalo, Facebook, Messenger hoặc Telegram chỉ với 1 chạm."
          className="mt-6"
        />
      </div>
    </section>
  );
}
