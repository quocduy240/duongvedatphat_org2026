import { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { SacredSitesSection } from './components/SacredSitesSection';
import { ItinerarySection } from './components/ItinerarySection';
import { CostAndPrepSection } from './components/CostAndPrepSection';
import { CamNangSection } from './components/CamNangSection';
import { FaqSection } from './components/FaqSection';
import { RegistrationSection } from './components/RegistrationSection';
import { BookingLookupPage } from './components/BookingLookupPage';
import { MobileStickyBar } from './components/MobileStickyBar';
import { Footer } from './components/Footer';
import { FALLBACK_PUBLIC_BUNDLE } from './data/publicContentFallback';
import { fetchPublicTourBundle, type PublicTourBundleResponse } from './lib/publicApi';

const LARGE_TEXT_STORAGE_KEY = 'dvdp_large_text_mode_v1';

function parseRoute(pathname: string, search: string) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  if (cleanPath === '/tra-cuu') {
    return {
      view: 'lookup' as const,
      articleSlug: null,
      lookupCode: params.get('code')?.toUpperCase() || '',
    };
  }

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return {
      view: 'admin_pending' as const,
      articleSlug: null,
      lookupCode: '',
    };
  }

  if (cleanPath.startsWith('/cam-nang/')) {
    const slug = decodeURIComponent(cleanPath.slice('/cam-nang/'.length)).trim();
    return {
      view: 'home' as const,
      articleSlug: slug || null,
      lookupCode: '',
    };
  }

  return {
    view: 'home' as const,
    articleSlug: null,
    lookupCode: '',
  };
}

export function App() {
  const [bundle, setBundle] = useState<PublicTourBundleResponse>(FALLBACK_PUBLIC_BUNDLE);
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [currentSearch, setCurrentSearch] = useState<string>(() => window.location.search || '');
  const [focusedSiteId, setFocusedSiteId] = useState<string | null>(null);
  const [focusedDayNumber, setFocusedDayNumber] = useState<number | null>(null);
  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(
    () => parseRoute(window.location.pathname, window.location.search).articleSlug
  );

  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('text-large-mode');
    } else {
      root.classList.remove('text-large-mode');
    }
    try {
      window.localStorage.setItem(LARGE_TEXT_STORAGE_KEY, largeText ? '1' : '0');
    } catch {
      // Ignore storage write errors
    }
  }, [largeText]);

  const refreshTourBundle = useCallback(async () => {
    const { bundle: latest } = await fetchPublicTourBundle();
    setBundle(latest);
  }, []);

  useEffect(() => {
    void refreshTourBundle();
  }, [refreshTourBundle]);

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname || '/';
      const nextSearch = window.location.search || '';
      setCurrentPath(nextPath);
      setCurrentSearch(nextSearch);
      const parsed = parseRoute(nextPath, nextSearch);
      setActiveArticleSlug(parsed.articleSlug);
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

    const parsed = parseRoute(pathnameOnly || '/', searchStr);
    setActiveArticleSlug(parsed.articleSlug);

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

  const handleOpenArticle = useCallback((slug: string) => {
    setActiveArticleSlug(slug);
    window.history.pushState({}, '', `/cam-nang/${encodeURIComponent(slug)}`);
    setCurrentPath(`/cam-nang/${encodeURIComponent(slug)}`);
  }, []);

  const handleCloseArticle = useCallback(() => {
    setActiveArticleSlug(null);
    if (window.location.pathname.startsWith('/cam-nang/')) {
      window.history.pushState({}, '', '/#cam-nang');
      setCurrentPath('/');
    }
  }, []);

  const handleSelectSiteItinerary = useCallback((siteId: string) => {
    setFocusedDayNumber(null);
    setFocusedSiteId(siteId);
    const el = document.getElementById('lich-trinh');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleJumpToDay = useCallback((dayNumber: number) => {
    setFocusedSiteId(null);
    setFocusedDayNumber(dayNumber);
  }, []);

  const handleJumpToSite = useCallback((siteId: string) => {
    setFocusedSiteId(siteId);
    const el = document.getElementById('tu-dong-tam');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const route = parseRoute(currentPath, currentSearch);
  const pinnedAnnouncement =
    bundle.announcements.find((a) => a.is_pinned && a.is_published) ??
    bundle.announcements[0] ??
    null;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2A1E17] antialiased selection:bg-[#C9963B]/25 selection:text-[#551917]">
      <Header
        currentPath={currentPath}
        onNavigate={navigate}
        largeText={largeText}
        onToggleLargeText={setLargeText}
      />

      <main>
        {route.view === 'lookup' ? (
          <BookingLookupPage
            initialCode={route.lookupCode}
            onNavigateHome={() => navigate('/', '#top')}
          />
        ) : route.view === 'admin_pending' ? (
          <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-xl mx-auto text-center">
            <p className="text-xs font-medium text-[#965310] tracking-wide">
              Khu vực Quản trị Nội bộ
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-[#2A1E17]">
              Cổng Quản trị Ban Tổ Chức (/admin)
            </h1>
            <p className="mt-3 text-sm text-[#57473D] leading-relaxed">
              Hệ thống xác thực Google Gmail OAuth, phân quyền SuperAdmin/Admin và các API quản trị
              đã sẵn sàng ở tầng backend. Giao diện bảng điều khiển /admin sẽ được hoàn thiện ở Giai
              đoạn 3.
            </p>
            <button
              type="button"
              onClick={() => navigate('/', '#top')}
              className="mt-6 px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors"
            >
              Về trang chủ Đường Về Đất Phật
            </button>
          </section>
        ) : (
          <>
            <HeroSection
              tour={bundle.tour}
              remainingSeats={bundle.remaining_seats}
              pinnedAnnouncement={pinnedAnnouncement}
              largeText={largeText}
              onToggleLargeText={setLargeText}
              onNavigateLookup={() => navigate('/tra-cuu')}
            />

            <SacredSitesSection
              articles={bundle.articles}
              onSelectSiteItinerary={handleSelectSiteItinerary}
              onOpenArticle={handleOpenArticle}
            />

            <ItinerarySection
              focusedSiteId={focusedSiteId}
              focusedDayNumber={focusedDayNumber}
              articles={bundle.articles}
              pdfUrl={bundle.tour.pdf_url}
              onClearFocusedSite={() => setFocusedSiteId(null)}
              onClearFocusedDay={() => setFocusedDayNumber(null)}
              onOpenArticle={handleOpenArticle}
            />

            <CostAndPrepSection
              tour={bundle.tour}
              phase2DeadlineDate={bundle.phase2_deadline_date}
            />

            <CamNangSection
              articles={bundle.articles}
              activeArticleSlug={activeArticleSlug}
              onOpenArticle={handleOpenArticle}
              onCloseArticle={handleCloseArticle}
              onJumpToDay={handleJumpToDay}
              onJumpToSite={handleJumpToSite}
            />

            <FaqSection faqs={bundle.faqs} />

            <RegistrationSection
              tour={bundle.tour}
              remainingSeats={bundle.remaining_seats}
              phase2DeadlineDate={bundle.phase2_deadline_date}
              turnstileSiteKey={bundle.turnstile_site_key}
              onBookingCreated={() => {
                void refreshTourBundle();
              }}
              onNavigateLookup={(code) =>
                navigate(code ? `/tra-cuu?code=${encodeURIComponent(code)}` : '/tra-cuu')
              }
            />
          </>
        )}
      </main>

      <Footer pdfUrl={bundle.tour.pdf_url} onNavigate={navigate} />

      {route.view === 'home' && (
        <MobileStickyBar onClickRegister={() => navigate('/', '#dang-ky')} />
      )}
    </div>
  );
}

export default App;
