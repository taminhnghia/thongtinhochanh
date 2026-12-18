import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ActiveSection, AppView } from '../types/education';

interface HeaderProps {
  appView: AppView;
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onOpenStorefront: () => void;
  onOpenCms: () => void;
  onOpenPostModal: () => void;
}

const NAV_ITEMS: { id: ActiveSection | 'storefront' | 'cms'; label: string }[] = [
  { id: 'home', label: 'Tìm khóa học' },
  { id: 'events', label: 'Sự kiện & Live' },
  { id: 'career', label: 'Lộ trình & Lương' },
  { id: 'storefront', label: 'Gian hàng Trường' },
  { id: 'cms', label: 'Quản trị CMS' },
];

export default function Header({
  appView,
  activeSection,
  onNavigate,
  onOpenStorefront,
  onOpenCms,
  onOpenPostModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (target: ActiveSection | 'storefront' | 'cms') => {
    if (target === 'cms') {
      onOpenCms();
    } else if (target === 'storefront') {
      onOpenStorefront();
    } else {
      onNavigate(target);
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="lg:sticky lg:top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand Logo + Editorial Wordmark (Royal Navy + Vermilion) */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B3B8C]"
        >
          <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
            <img
              src="/brand-logo.jpg"
              alt="Logo ThôngTinHọcHành"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain scale-[1.22]"
            />
          </span>
          <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#0B3B8C]">
            ThôngTin<span className="text-[#DC2626]">HọcHành</span>
          </span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#475569]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.id === 'cms'
                ? appView === 'cms'
                : item.id === 'storefront'
                ? appView === 'storefront'
                : appView === 'portal' && activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B3B8C] ${
                  isActive
                    ? 'text-[#0B3B8C] font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#DC2626]'
                    : 'hover:text-[#0B3B8C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA (+ mobile menu trigger on small screens) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPostModal}
            className="min-h-[38px] sm:min-h-0 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
          >
            <span className="sm:hidden">Đăng tin</span>
            <span className="hidden sm:inline">Đăng tin tuyển sinh</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#0F172A] hover:bg-[#EEF2F7] rounded transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.id === 'cms'
                ? appView === 'cms'
                : item.id === 'storefront'
                ? appView === 'storefront'
                : appView === 'portal' && activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`min-h-[42px] text-left px-3 py-2 text-sm rounded transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EEF4FF] text-[#0B3B8C] font-semibold'
                    : 'text-[#0F172A] hover:bg-[#F7F9FC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
