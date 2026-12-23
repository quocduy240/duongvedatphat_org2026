import { useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { SacredSitesSection } from './components/SacredSitesSection';
import { ItinerarySection } from './components/ItinerarySection';
import { CostAndPrepSection } from './components/CostAndPrepSection';
import { PilgrimageJournalSection } from './components/PilgrimageJournalSection';
import { RegistrationSection } from './components/RegistrationSection';
import { Footer } from './components/Footer';

export default function App() {
  const [focusedSiteId, setFocusedSiteId] = useState<string | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const handleSelectSiteItinerary = (siteId: string) => {
    setFocusedSiteId(siteId);
    requestAnimationFrame(() => {
      const target = document.getElementById('lich-trinh');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#2A1E17]">
      <a
        href="#noi-dung-chinh"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#6E2220] focus:text-[#FAF7F2] focus:text-sm"
      >
        Chuyển đến nội dung chính
      </a>

      <Header />

      <main id="noi-dung-chinh" className="flex-1">
        <HeroSection />
        <SacredSitesSection onSelectSiteItinerary={handleSelectSiteItinerary} />
        <ItinerarySection
          focusedSiteId={focusedSiteId}
          onClearFocusedSite={() => setFocusedSiteId(null)}
        />
        <CostAndPrepSection />
        <PilgrimageJournalSection
          adminModalOpen={adminModalOpen}
          onOpenAdminModal={() => setAdminModalOpen(true)}
          onCloseAdminModal={() => setAdminModalOpen(false)}
        />
        <RegistrationSection />
      </main>

      <Footer onOpenAdminModal={() => setAdminModalOpen(true)} />
    </div>
  );
}
