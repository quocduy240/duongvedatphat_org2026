import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { LotusMark } from './BuddhistMotifs';
import { SITE_INFO } from '../data/pilgrimageData';

import type { FontScaleLevel } from '../App';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string, hash?: string) => void;
  fontScale: FontScaleLevel;
  onChangeFontScale: (level: FontScaleLevel) => void;
}

const NAV_ITEMS: Array<{ label: string; path: string; hash?: string }> = [
  { label: 'Tứ Động Tâm', path: '/', hash: '#tu-dong-tam' },
  { label: 'Lịch trình', path: '/', hash: '#lich-trinh' },
  { label: 'Chi phí', path: '/', hash: '#chi-phi' },
  { label: 'Cẩm nang', path: '/', hash: '#cam-nang' },
  { label: 'Tra cứu', path: '/tra-cuu' },
];

export function Header({
  currentPath,
  onNavigate,
  fontScale,
  onChangeFontScale,
}: HeaderProps) {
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

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: string,
    hash?: string
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(path, hash);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
        scrolled
          ? 'bg-[#FAF7F2]/95 backdrop-blur-md border-[#E4D9C8]'
          : 'bg-[#FAF7F2] border-[#E4D9C8]/75'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/', '#top')}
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
          {NAV_ITEMS.map((item) => {
            const isActiveRoute = item.path === '/tra-cuu' && currentPath === '/tra-cuu';
            const href = item.hash ? `${item.path}${item.hash}` : item.path;
            return (
              <a
                key={item.label}
                href={href}
                onClick={(e) => handleLinkClick(e, item.path, item.hash)}
                className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B86B1A] ${
                  isActiveRoute
                    ? 'text-[#6E2220] border-[#B86B1A] font-semibold'
                    : 'border-transparent hover:text-[#6E2220] hover:border-[#B86B1A]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile menu toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="/#dang-ky"
            onClick={(e) => handleLinkClick(e, '/', '#dang-ky')}
            className="inline-flex items-center justify-center px-4 sm:px-5 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
          >
            Đăng ký
          </a>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4D9C8] text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#B86B1A]"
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
            {NAV_ITEMS.map((item) => {
              const href = item.hash ? `${item.path}${item.hash}` : item.path;
              return (
                <a
                  key={item.label}
                  href={href}
                  onClick={(e) => handleLinkClick(e, item.path, item.hash)}
                  className="py-3.5 text-base font-medium text-[#2A1E17] hover:text-[#6E2220] transition-colors min-h-[44px] flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <span className="text-xs text-[#7A6A5F]" aria-hidden="true">
                    →
                  </span>
                </a>
              );
            })}
            <a
              href="/#hoi-dap"
              onClick={(e) => handleLinkClick(e, '/', '#hoi-dap')}
              className="py-3.5 text-base font-medium text-[#2A1E17] hover:text-[#6E2220] transition-colors min-h-[44px] flex items-center justify-between"
            >
              <span>Hỏi đáp thường gặp</span>
              <span className="text-xs text-[#7A6A5F]" aria-hidden="true">
                →
              </span>
            </a>
          </div>

          {/* Elder-friendly 3-Level Font Size Control in Mobile Drawer */}
          <div className="mt-4 pt-4 border-t border-[#E4D9C8] flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#57473D]">Cỡ chữ dễ đọc</span>
            <div className="inline-flex items-center rounded-md border border-[#E4D9C8] bg-[#F2EBE0] p-0.5">
              {(
                [
                  { id: '1', label: 'A', sizeClass: 'text-xs' },
                  { id: '1.125', label: 'A+', sizeClass: 'text-sm' },
                  { id: '1.25', label: 'A++', sizeClass: 'text-sm' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFontScale(opt.id)}
                  aria-pressed={fontScale === opt.id}
                  className={`px-2.5 py-1.5 min-h-[36px] ${opt.sizeClass} font-semibold rounded transition-colors ${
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

          <div className="mt-3 pt-3 border-t border-[#E4D9C8]/70 flex items-center justify-between text-xs text-[#7A6A5F]">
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
