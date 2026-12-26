import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { SacredSitesSection } from './components/SacredSitesSection';
import { SacredSitePage } from './components/SacredSitePage';
import { ItinerarySection } from './components/ItinerarySection';
import { CostAndPrepSection } from './components/CostAndPrepSection';
import { CamNangSection } from './components/CamNangSection';
import { ArticleDetailPage } from './components/ArticleDetailPage';
import { FaqSection } from './components/FaqSection';
import { RegistrationSection } from './components/RegistrationSection';
import { ScheduleSubscribeSection } from './components/ScheduleSubscribeSection';
import { BookingLookupPage } from './components/BookingLookupPage';
import { MobileStickyBar } from './components/MobileStickyBar';
import { Footer } from './components/Footer';
import { ItineraryPdfPage } from './components/ItineraryPdfPage';
import { AdminPortalPage } from './components/admin/AdminPortalPage';
import {
  FALLBACK_PUBLIC_BUNDLE,
  getFallbackArticleBySlug,
} from './data/publicContentFallback';
import type { ArticleEntity, DeparturePublicSummary } from './domain/entities';
import {
  buildBreadcrumbJsonLd,
  buildOrganizationWebSiteJsonLd,
  buildVideoObjectJsonLd,
} from './domain/geoLlms';
import {
  buildArticleJsonLd,
  buildFaqPageJsonLd,
  buildSacredSiteJsonLd,
  buildTouristTripJsonLd,
  DEFAULT_OG_IMAGE_PATH,
  getSacredSiteCodeBySlug,
  getSacredSitePathByCode,
  toAbsoluteSiteUrl,
} from './domain/seo';
import {
  fetchPublicDepartures,
  fetchPublicTourBundle,
  fetchPublicTurnstileConfig,
  type PublicTourBundleResponse,
} from './lib/publicApi';
import { applyClientSeo } from './lib/seoClient';

export type FontScaleLevel = '1' | '1.125' | '1.25';

const FONT_SCALE_STORAGE_KEY = 'dvdp_font_scale_v2';
const LEGACY_LARGE_TEXT_STORAGE_KEY = 'dvdp_large_text_mode_v1';

function parseRoute(pathname: string, search: string) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  if (cleanPath === '/tra-cuu') {
    return {
      view: 'lookup' as const,
      sacredSiteSlug: null,
      articleSlug: null,
      lookupCode: params.get('code')?.toUpperCase() || '',
    };
  }

  if (cleanPath === '/lich-trinh-pdf') {
    return {
      view: 'itinerary-pdf' as const,
      sacredSiteSlug: null,
      articleSlug: null,
      lookupCode: '',
    };
  }

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return {
      view: 'admin' as const,
      sacredSiteSlug: null,
      articleSlug: null,
      lookupCode: '',
    };
  }

  if (cleanPath.startsWith('/thanh-tich/')) {
    const slug = decodeURIComponent(cleanPath.slice('/thanh-tich/'.length)).trim();
    if (slug && getSacredSiteCodeBySlug(slug)) {
      return {
        view: 'sacred-site' as const,
        sacredSiteSlug: slug,
        articleSlug: null,
        lookupCode: '',
      };
    }
  }

  if (cleanPath.startsWith('/cam-nang/')) {
    const slug = decodeURIComponent(cleanPath.slice('/cam-nang/'.length)).trim();
    if (slug) {
      return {
        view: 'article' as const,
        sacredSiteSlug: null,
        articleSlug: slug,
        lookupCode: '',
      };
    }
  }

  return {
    view: 'home' as const,
    sacredSiteSlug: null,
    articleSlug: null,
    lookupCode: '',
  };
}

export function App() {
  const [bundle, setBundle] = useState<PublicTourBundleResponse>(FALLBACK_PUBLIC_BUNDLE);
  const [departures, setDepartures] = useState<DeparturePublicSummary[]>([]);
  const [selectedDepartureCode, setSelectedDepartureCode] = useState<string>('DP26');
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [currentSearch, setCurrentSearch] = useState<string>(() => window.location.search || '');
  const [focusedSiteId, setFocusedSiteId] = useState<string | null>(null);
  const [focusedDayNumber, setFocusedDayNumber] = useState<number | null>(null);
  const [loadedArticleForSeo, setLoadedArticleForSeo] = useState<ArticleEntity | null>(null);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>('');
  const [turnstileConfigLoaded, setTurnstileConfigLoaded] = useState<boolean>(false);

  const [fontScale, setFontScale] = useState<FontScaleLevel>(() => {
    try {
      const saved = window.localStorage.getItem(FONT_SCALE_STORAGE_KEY);
      if (saved === '1' || saved === '1.125' || saved === '1.25') return saved;
      if (window.localStorage.getItem(LEGACY_LARGE_TEXT_STORAGE_KEY) === '1') return '1.125';
    } catch {
      // Ignore storage read errors
    }
    return '1';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.fontScale = fontScale;
    if (fontScale === '1.125' || fontScale === '1.25') {
      root.classList.add('text-large-mode');
    } else {
      root.classList.remove('text-large-mode');
    }
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, fontScale);
    } catch {
      // Ignore storage write errors
    }
  }, [fontScale]);

  const refreshTurnstileConfig = useCallback(async () => {
    const cfg = await fetchPublicTurnstileConfig();
    setTurnstileSiteKey(cfg.enabled ? cfg.site_key : '');
    setTurnstileConfigLoaded(true);
  }, []);

  const refreshPublicData = useCallback(async () => {
    const [{ bundle: latest }, latestDepartures, turnstileCfg] = await Promise.all([
      fetchPublicTourBundle(),
      fetchPublicDepartures(),
      fetchPublicTurnstileConfig(),
    ]);
    setBundle(latest);
    setDepartures(latestDepartures);
    const resolvedSiteKey = turnstileCfg.enabled
      ? turnstileCfg.site_key
      : latest.turnstile_site_key || '';
    setTurnstileSiteKey(resolvedSiteKey);
    setTurnstileConfigLoaded(true);
    if (latestDepartures.length > 0) {
      setSelectedDepartureCode((prev) =>
        latestDepartures.some((d) => d.departure_code === prev)
          ? prev
          : (latestDepartures.find((d) => d.is_featured)?.departure_code ??
            latestDepartures[0].departure_code)
      );
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
      setCurrentSearch(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string, hash?: string) => {
    const [pathnameOnly, queryOnly = ''] = path.split('?');
    const searchStr = queryOnly ? `?${queryOnly}` : '';
    const fullUrl = `${pathnameOnly}${searchStr}${hash ?? ''}`;
    window.history.pushState({}, '', fullUrl);
    setCurrentPath(pathnameOnly || '/');
    setCurrentSearch(searchStr);

    if (hash) {
      const targetId = hash.replace(/^#/, '');
      window.setTimeout(() => {
        if (targetId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenArticle = useCallback(
    (slug: string) => {
      navigate(`/cam-nang/${encodeURIComponent(slug)}`);
    },
    [navigate]
  );

  const handleSelectSiteItinerary = useCallback(
    (siteId: string) => {
      setFocusedDayNumber(null);
      setFocusedSiteId(siteId);
      if (currentPath !== '/') {
        navigate('/', '#lich-trinh');
      } else {
        document.getElementById('lich-trinh')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [currentPath, navigate]
  );

  const handleJumpToDay = useCallback(
    (dayNumber: number) => {
      setFocusedSiteId(null);
      setFocusedDayNumber(dayNumber);
      if (currentPath !== '/') {
        navigate('/', '#lich-trinh');
      } else {
        document.getElementById('lich-trinh')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [currentPath, navigate]
  );

  const handleJumpToSite = useCallback(
    (siteId: string) => {
      setFocusedSiteId(siteId);
      if (currentPath !== '/') {
        navigate('/', '#tu-dong-tam');
      } else {
        document.getElementById('tu-dong-tam')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [currentPath, navigate]
  );

  const route = parseRoute(currentPath, currentSearch);

  // Sync client-side <title>, canonical, OG tags & JSON-LD structured data on SPA route transitions
  useEffect(() => {
    if (route.view === 'admin') return;
    const siteOrigin = window.location.origin || 'https://duongvedatphat.org';
    const defaultOgImage = toAbsoluteSiteUrl(DEFAULT_OG_IMAGE_PATH, siteOrigin);

    if (route.view === 'sacred-site' && route.sacredSiteSlug) {
      const code = getSacredSiteCodeBySlug(route.sacredSiteSlug);
      const site = bundle.holy_sites.find((s) => s.code === code);
      if (site) {
        const canonicalUrl = `${siteOrigin}${getSacredSitePathByCode(site.code)}`;
        applyClientSeo({
          title: `${site.name} (${site.meaning}) — Hành Hương Tứ Động Tâm | Đường Về Đất Phật`,
          description: `${site.short_desc} Khám phá ý nghĩa tâm linh và lịch trình chiêm bái (${site.itinerary_days_label}) tại ${site.name}, ${site.location}.`,
          canonicalUrl,
          ogType: 'article',
          ogImage: toAbsoluteSiteUrl(site.image_url, siteOrigin),
          ogImageAlt: site.image_alt || `${site.name} — ${site.meaning}`,
          jsonLdBlocks: [
            buildSacredSiteJsonLd({ site, siteUrl: siteOrigin }),
            buildBreadcrumbJsonLd([
              { name: 'Trang chủ', url: `${siteOrigin}/` },
              { name: 'Tứ Động Tâm', url: `${siteOrigin}/#tu-dong-tam` },
              { name: site.name, url: canonicalUrl },
            ]),
          ],
        });
        return;
      }
    }

    if (route.view === 'article' && route.articleSlug) {
      const art =
        (loadedArticleForSeo?.slug === route.articleSlug ? loadedArticleForSeo : null) ??
        getFallbackArticleBySlug(route.articleSlug);
      if (art) {
        const canonicalUrl = `${siteOrigin}/cam-nang/${encodeURIComponent(art.slug)}`;
        const ogImage = art.thumbnail_url
          ? toAbsoluteSiteUrl(art.thumbnail_url, siteOrigin)
          : art.youtube_video_id
            ? `https://i.ytimg.com/vi/${art.youtube_video_id}/hqdefault.jpg`
            : defaultOgImage;
        const videoJsonLd = buildVideoObjectJsonLd({ article: art, siteUrl: siteOrigin });
        const jsonLdBlocks: Array<Record<string, unknown>> = [
          buildArticleJsonLd({ article: art, siteUrl: siteOrigin }),
          buildBreadcrumbJsonLd([
            { name: 'Trang chủ', url: `${siteOrigin}/` },
            { name: 'Cẩm nang hành hương', url: `${siteOrigin}/#cam-nang` },
            { name: art.title, url: canonicalUrl },
          ]),
        ];
        if (videoJsonLd) {
          jsonLdBlocks.push(videoJsonLd);
        }
        applyClientSeo({
          title: `${art.title} — Cẩm Nang Hành Hương | Đường Về Đất Phật`,
          description: art.excerpt,
          canonicalUrl,
          ogType: 'article',
          ogImage,
          ogImageAlt: art.title,
          jsonLdBlocks,
        });
        return;
      }
    }

    if (route.view === 'lookup') {
      applyClientSeo({
        title: 'Tra Cứu Phiếu Giữ Chỗ & Nộp Hồ Sơ Visa — Đường Về Đất Phật',
        description:
          'Tra cứu trạng thái giữ chỗ, tạo mã VietQR thanh toán đợt 1 & đợt 2, và nộp ảnh hộ chiếu/ảnh thẻ e-Visa an toàn cho đoàn hành hương Ấn Độ – Nepal.',
        canonicalUrl: `${siteOrigin}/tra-cuu`,
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLdBlocks: [],
      });
      return;
    }

    if (route.view === 'itinerary-pdf') {
      applyClientSeo({
        title: `Lịch Trình PDF — ${bundle.tour.title} (${bundle.tour.solar_dates_label})`,
        description:
          'Bản lịch trình hành hương Ấn Độ – Nepal chi tiết từng ngày dạng Infographic chuẩn in PDF, đồng bộ trực tiếp từ Ban Tổ Chức Đường Về Đất Phật.',
        canonicalUrl: `${siteOrigin}/lich-trinh-pdf`,
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLdBlocks: [],
      });
      return;
    }

    applyClientSeo({
      title: `Đường Về Đất Phật — ${bundle.tour.title} (${bundle.tour.solar_dates_label})`,
      description:
        'Chương trình hành hương 12 ngày Đầu Xuân Đinh Mùi 2027 (02/03 – 14/03/2027) chiêm bái Tứ Động Tâm Ấn Độ – Nepal: Bồ Đề Đạo Tràng, Câu Thi Na, Lâm Tỳ Ni và Vườn Lộc Uyển. Trọn gói 28 triệu VNĐ, cơm chay Việt Nam thanh tịnh.',
      canonicalUrl: `${siteOrigin}/`,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: 'Đại tháp Mahabodhi tại Bồ Đề Đạo Tràng — Đường Về Đất Phật Đầu Xuân 2027',
      jsonLdBlocks: [
        buildOrganizationWebSiteJsonLd({
          tour: bundle.tour,
          siteUrl: siteOrigin,
        }),
        buildTouristTripJsonLd({
          tour: bundle.tour,
          holySites: bundle.holy_sites,
          siteUrl: siteOrigin,
          remainingSeats: bundle.remaining_seats,
        }),
        buildFaqPageJsonLd(bundle.faqs),
      ],
    });
  }, [route.view, route.sacredSiteSlug, route.articleSlug, bundle, loadedArticleForSeo]);

  // Standalone /admin console — completely isolated from public header/footer/mobile sticky bar
  if (route.view === 'admin') {
    return <AdminPortalPage onNavigatePublic={() => navigate('/', '#top')} />;
  }

  // Standalone printable /lich-trinh-pdf view synced live from Admin itinerary data
  if (route.view === 'itinerary-pdf') {
    return (
      <ItineraryPdfPage
        bundle={bundle}
        onNavigateHome={() => navigate('/', '#lich-trinh')}
        onRefresh={() => {
          void refreshPublicData();
        }}
      />
    );
  }

  const pinnedAnnouncement =
    bundle.announcements.find((a) => a.is_pinned && a.is_published) ??
    bundle.announcements[0] ??
    null;

  const activeSacredSite =
    route.view === 'sacred-site' && route.sacredSiteSlug
      ? bundle.holy_sites.find((s) => s.code === getSacredSiteCodeBySlug(route.sacredSiteSlug!)) ??
        null
      : null;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2A1E17] antialiased selection:bg-[#C9963B]/25 selection:text-[#551917]">
      <Header
        currentPath={currentPath}
        onNavigate={navigate}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
      />

      <main>
        {route.view === 'lookup' ? (
          <BookingLookupPage
            initialCode={route.lookupCode}
            onNavigateHome={() => navigate('/', '#top')}
          />
        ) : route.view === 'sacred-site' && activeSacredSite ? (
          <SacredSitePage
            site={activeSacredSite}
            tour={bundle.tour}
            allSites={bundle.holy_sites}
            itineraryDays={bundle.itinerary_days}
            articles={bundle.articles}
            onNavigate={navigate}
            onJumpToSiteItinerary={handleSelectSiteItinerary}
          />
        ) : route.view === 'article' && route.articleSlug ? (
          <ArticleDetailPage
            slug={route.articleSlug}
            holySites={bundle.holy_sites}
            allArticles={bundle.articles}
            onNavigate={navigate}
            onJumpToDay={handleJumpToDay}
            onArticleLoaded={setLoadedArticleForSeo}
          />
        ) : (
          <>
            <HeroSection
              tour={bundle.tour}
              itineraryMeta={bundle.itinerary_meta}
              remainingSeats={bundle.remaining_seats}
              phase2DeadlineDate={bundle.phase2_deadline_date}
              pinnedAnnouncement={pinnedAnnouncement}
              fontScale={fontScale}
              onChangeFontScale={setFontScale}
              onNavigateLookup={() => navigate('/tra-cuu')}
              onOpenPdf={() => navigate('/lich-trinh-pdf')}
            />

            <SacredSitesSection
              holySites={bundle.holy_sites}
              articles={bundle.articles}
              onSelectSiteItinerary={handleSelectSiteItinerary}
              onOpenArticle={handleOpenArticle}
              onOpenSacredSitePage={(path) => navigate(path)}
            />

            <ItinerarySection
              tour={bundle.tour}
              itineraryDays={bundle.itinerary_days}
              itineraryMeta={bundle.itinerary_meta}
              solarDatesLabel={bundle.tour.solar_dates_label}
              focusedSiteId={focusedSiteId}
              focusedDayNumber={focusedDayNumber}
              articles={bundle.articles}
              onClearFocusedSite={() => setFocusedSiteId(null)}
              onClearFocusedDay={() => setFocusedDayNumber(null)}
              onOpenArticle={handleOpenArticle}
              onOpenPdf={() => navigate('/lich-trinh-pdf')}
            />

            <ScheduleSubscribeSection
              solarDatesLabel={bundle.tour.solar_dates_label}
              onOpenPdf={() => navigate('/lich-trinh-pdf')}
            />

            <CostAndPrepSection
              tour={bundle.tour}
              itineraryMeta={bundle.itinerary_meta}
              phase2DeadlineDate={bundle.phase2_deadline_date}
            />

            <CamNangSection
              holySites={bundle.holy_sites}
              articles={bundle.articles}
              activeArticleSlug={null}
              onOpenArticle={handleOpenArticle}
              onCloseArticle={() => undefined}
              onJumpToDay={handleJumpToDay}
              onJumpToSite={handleJumpToSite}
            />

            <FaqSection faqs={bundle.faqs} />

            <RegistrationSection
              tour={bundle.tour}
              departures={departures}
              selectedDepartureCode={selectedDepartureCode}
              onSelectDepartureCode={setSelectedDepartureCode}
              remainingSeats={bundle.remaining_seats}
              phase2DeadlineDate={bundle.phase2_deadline_date}
              turnstileSiteKey={turnstileSiteKey || bundle.turnstile_site_key}
              turnstileConfigLoaded={turnstileConfigLoaded}
              onRefreshTurnstileConfig={() => {
                void refreshTurnstileConfig();
              }}
              onBookingCreated={() => {
                void refreshPublicData();
              }}
              onNavigateLookup={(code) =>
                navigate(code ? `/tra-cuu?code=${encodeURIComponent(code)}` : '/tra-cuu')
              }
            />
          </>
        )}
      </main>

      <Footer tour={bundle.tour} onNavigate={navigate} />

      {route.view === 'home' && (
        <MobileStickyBar onClickRegister={() => navigate('/', '#dang-ky')} />
      )}
    </div>
  );
}

export default App;
