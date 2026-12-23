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
import { AdminPortalPage } from './components/admin/AdminPortalPage';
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
      view: 'admin' as const,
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

  // Standalone /admin console — completely isolated from public header/footer/mobile sticky bar
  if (route.view === 'admin') {
    return <AdminPortalPage onNavigatePublic={() => navigate('/', '#top')} />;
  }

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
              holySites={bundle.holy_sites}
              articles={bundle.articles}
              onSelectSiteItinerary={handleSelectSiteItinerary}
              onOpenArticle={handleOpenArticle}
            />

            <ItinerarySection
              itineraryDays={bundle.itinerary_days}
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
              holySites={bundle.holy_sites}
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
