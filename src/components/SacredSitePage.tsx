import { ArrowLeft, ArrowRight, BookOpen, Calendar, MapPin, PlayCircle } from 'lucide-react';
import type { HolySiteEntity, ItineraryDayEntity, TourEntity } from '../domain/entities';
import { getSacredSiteGeoByCode, getSacredSitePathByCode } from '../domain/seo';
import { FALLBACK_TOUR } from '../data/publicContentFallback';
import { formatVnd, type PublicArticleSummary } from '../lib/publicApi';
import { buildSacredSiteSharePayload } from '../lib/socialShare';
import { DharmaDivider, ResilientImage } from './BuddhistMotifs';
import { SocialShareBar } from './SocialShareBar';

interface SacredSitePageProps {
  site: HolySiteEntity;
  tour?: TourEntity;
  allSites: HolySiteEntity[];
  itineraryDays: ItineraryDayEntity[];
  articles: PublicArticleSummary[];
  onNavigate: (path: string, hash?: string) => void;
  onJumpToSiteItinerary: (siteCode: string) => void;
}

export function SacredSitePage({
  site,
  tour,
  allSites,
  itineraryDays,
  articles,
  onNavigate,
  onJumpToSiteItinerary,
}: SacredSitePageProps) {
  const effectiveTour = tour ?? FALLBACK_TOUR;
  const geo = getSacredSiteGeoByCode(site.code);
  const matchingDays = itineraryDays.filter((d) => d.highlight_site_code === site.code);
  const relatedArticles = articles.filter((a) => a.linked_holy_site_code === site.code);
  const siblingSites = allSites.filter((s) => s.code !== site.code);
  const sharePayload = buildSacredSiteSharePayload(site);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string, hash?: string) => {
    e.preventDefault();
    onNavigate(path, hash);
  };

  return (
    <article className="py-10 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Đường dẫn trang" className="text-xs sm:text-sm text-[#7A6A5F]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <a
                href="/"
                onClick={(e) => handleLink(e, '/', '#top')}
                className="hover:text-[#6E2220] transition-colors"
              >
                Trang chủ
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a
                href="/#tu-dong-tam"
                onClick={(e) => handleLink(e, '/', '#tu-dong-tam')}
                className="hover:text-[#6E2220] transition-colors"
              >
                Tứ Động Tâm
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#2A1E17] font-medium" aria-current="page">
              {site.name}
            </li>
          </ol>
        </nav>

        {/* Museum-Editorial Title Block */}
        <header className="mt-6 max-w-3xl">
          <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
            {String(site.sort_order).padStart(2, '0')} · Thánh tích {site.meaning} · Tứ Động Tâm
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#2A1E17] leading-tight">
            {site.name}
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#57473D]">
            {site.short_desc}
          </p>
          <div className="mt-5 pt-4 border-t border-[#E4D9C8]">
            <SocialShareBar
              payload={sharePayload}
              variant="inline"
              heading="Chia sẻ Thánh tích"
            />
          </div>
        </header>

        {/* Hero Artwork Frame */}
        <figure className="mt-8 overflow-hidden rounded-lg border border-[#E4D9C8] bg-[#EBE2D3]">
          <div className="aspect-[16/9]">
            <ResilientImage
              src={site.image_url}
              alt={site.image_alt}
              fallbackTitle={site.name}
              className="w-full h-full object-cover"
            />
          </div>
          <figcaption className="px-4 py-3 bg-[#F2EBE0]/75 border-t border-[#E4D9C8] text-xs text-[#57473D] flex flex-wrap items-center justify-between gap-2">
            <span>{site.image_alt}</span>
            <span className="text-[#7A6A5F] tabular-nums">
              {geo ? `${geo.geoRegion} · ${geo.latitude.toFixed(4)}°N, ${geo.longitude.toFixed(4)}°E` : site.location}
            </span>
          </figcaption>
        </figure>

        {/* Archival Accession Metadata Grid */}
        <dl className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[#E4D9C8] py-5">
          <div>
            <dt className="text-xs text-[#7A6A5F]">Ý nghĩa thánh tích</dt>
            <dd className="mt-1 font-serif text-lg font-semibold text-[#6E2220]">{site.meaning}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#7A6A5F]">Địa danh</dt>
            <dd className="mt-1 text-sm font-medium text-[#2A1E17]">{site.location}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#7A6A5F]">Quốc gia</dt>
            <dd className="mt-1 text-sm font-medium text-[#2A1E17]">{site.country}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#7A6A5F]">Thời gian chiêm bái</dt>
            <dd className="mt-1 text-sm font-medium text-[#2A1E17] tabular-nums">
              {site.itinerary_days_label}
            </dd>
          </div>
        </dl>

        {/* Main 2-Column Reading Layout */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* 65ch Prose & Practice Highlights */}
          <div className="lg:col-span-8 space-y-8">
            <section>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                Ý nghĩa tâm linh &amp; dấu ấn lịch sử
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#3F2F26] max-w-prose">
                {site.spiritual_note}
              </p>
            </section>

            <section className="pt-6 border-t border-[#E4D9C8]">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                Thời khóa chiêm bái &amp; hành trì tại {site.name}
              </h2>
              <ul className="mt-4 space-y-3 text-sm sm:text-base text-[#3F2F26] max-w-prose">
                {site.practice_highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#B86B1A] shrink-0" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Matching Itinerary Days */}
            {matchingDays.length > 0 && (
              <section className="pt-6 border-t border-[#E4D9C8]">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
                    Lịch trình đoàn ghé thăm {site.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onJumpToSiteItinerary(site.code)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6E2220] hover:text-[#965310] transition-colors whitespace-nowrap"
                  >
                    <span>Xem toàn bộ lịch trình 12 ngày</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-5 divide-y divide-[#E4D9C8] border-y border-[#E4D9C8]">
                  {matchingDays.map((day) => (
                    <div key={day.id} className="py-5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#965310] font-medium tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {day.day_label} · {day.date_label} ({day.weekday})
                        </span>
                        <span className="text-[#7A6A5F]">{day.location_tag}</span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#2A1E17]">
                        {day.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#57473D] leading-relaxed">{day.summary}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Related Articles & Registration CTA */}
          <aside className="lg:col-span-4 space-y-6">
            {relatedArticles.length > 0 && (
              <div className="p-5 sm:p-6 rounded-lg bg-[#F2EBE0]/75 border border-[#E4D9C8]">
                <h2 className="text-sm font-semibold text-[#2A1E17] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#965310]" />
                  <span>Tư liệu &amp; video liên quan</span>
                </h2>
                <ul className="mt-4 divide-y divide-[#E4D9C8]">
                  {relatedArticles.map((art) => {
                    const artPath = `/cam-nang/${encodeURIComponent(art.slug)}`;
                    return (
                      <li key={art.id} className="py-3 first:pt-0 last:pb-0">
                        <a
                          href={artPath}
                          onClick={(e) => handleLink(e, artPath)}
                          className="group flex items-start gap-2.5 text-sm font-medium text-[#2A1E17] hover:text-[#6E2220] transition-colors"
                        >
                          <PlayCircle className="w-4 h-4 text-[#6E2220] shrink-0 mt-0.5" />
                          <span className="leading-snug">{art.title}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="p-5 sm:p-6 rounded-lg bg-[#FAF7F2] border border-[#C9963B]/70">
              <p className="text-xs font-medium text-[#965310] tabular-nums">
                Đầu Xuân Đinh Mùi 2027 · {effectiveTour.solar_dates_label}
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#2A1E17]">
                Cùng đoàn chiêm bái {site.name}
              </h2>
              <p className="mt-2 text-sm text-[#57473D] leading-relaxed">
                Chương trình 12 ngày trọn gói{' '}
                <strong className="text-[#6E2220] tabular-nums">
                  {formatVnd(effectiveTour.price_vnd)}
                </strong>{' '}
                (cơm chay thuần Việt đoàn tự nấu, lưu trú chùa &amp; khách sạn, trọn gói Visa Ấn Độ
                1 năm &amp; Nepal).
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <a
                  href="/#dang-ky"
                  onClick={(e) => handleLink(e, '/', '#dang-ky')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                >
                  <span>Đăng ký giữ chỗ hành hương</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/"
                  onClick={(e) => handleLink(e, '/', '#top')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] text-sm font-medium text-[#57473D] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay về trang chủ</span>
                </a>
              </div>
            </div>
          </aside>
        </div>

        <DharmaDivider className="my-12" />

        {/* Cross-navigation to the other 3 Sacred Sites */}
        <section>
          <p className="text-xs font-medium text-[#965310] tracking-wide">
            Tiếp tục khám phá Tứ Động Tâm
          </p>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17]">
            Ba thánh tích còn lại trong hành trình
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {siblingSites.map((other) => {
              const otherPath = getSacredSitePathByCode(other.code);
              return (
                <a
                  key={other.id}
                  href={otherPath}
                  onClick={(e) => handleLink(e, otherPath)}
                  className="group bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] overflow-hidden flex flex-col hover:border-[#C9963B] transition-colors"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#EBE2D3]">
                    <ResilientImage
                      src={other.image_url}
                      alt={other.image_alt}
                      fallbackTitle={other.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#965310]">
                        {String(other.sort_order).padStart(2, '0')} · {other.meaning}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-[#2A1E17] group-hover:text-[#6E2220] transition-colors">
                        {other.name}
                      </h3>
                    </div>
                    <p className="mt-3 text-xs text-[#7A6A5F] inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#B86B1A]" />
                      <span>{other.location}</span>
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}
