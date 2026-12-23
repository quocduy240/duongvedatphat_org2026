import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { LotusMark } from './BuddhistMotifs';
import { SITE_INFO } from '../data/pilgrimageData';

const NAV_LINKS = [
  { label: 'Tứ Động Tâm', href: '#tu-dong-tam' },
  { label: 'Lịch trình', href: '#lich-trinh' },
  { label: 'Chi phí', href: '#chi-phi' },
  { label: 'Chuẩn bị', href: '#chuan-bi' },
  { label: 'Liên hệ', href: '#dang-ky' },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
        scrolled
          ? 'bg-[#FAF7F2]/95 backdrop-blur-md border-[#E4D9C8]'
          : 'bg-[#FAF7F2] border-[#E4D9C8]/70'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[#551917] font-serif text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B86B1A]"
        >
          <LotusMark className="w-6 h-6 text-[#B86B1A] shrink-0" />
          <span>{SITE_INFO.brandName}</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#57473D]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-1 whitespace-nowrap shrink-0 hover:text-[#6E2220] border-b border-transparent hover:border-[#B86B1A] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B86B1A]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#dang-ky"
            className="inline-flex items-center justify-center px-4 sm:px-5 py-2.5 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
          >
            Đăng ký
          </a>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-[#E4D9C8] text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#B86B1A]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="lg:hidden border-t border-[#E4D9C8] bg-[#FAF7F2] px-4 pt-3 pb-5"
        >
          <div className="flex flex-col divide-y divide-[#E4D9C8]/70">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-3.5 text-base font-medium text-[#2A1E17] hover:text-[#6E2220] transition-colors min-h-[44px] flex items-center justify-between"
              >
                <span>{link.label}</span>
                <span className="text-xs text-[#7A6A5F]" aria-hidden="true">
                  →
                </span>
              </a>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-[#E4D9C8] flex items-center justify-between text-xs text-[#7A6A5F]">
            <span>{SITE_INFO.domain}</span>
            <a
              href={`tel:${SITE_INFO.coordinatorPhoneRaw}`}
              className="font-semibold text-[#6E2220] tabular-nums"
            >
              {SITE_INFO.coordinatorName}: {SITE_INFO.coordinatorPhoneDisplay}
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
