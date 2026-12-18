import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { ActiveSection, AppView } from '../types/education';

interface HeaderProps {
  appView: AppView;
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onOpenStorefront: () => void;
  onOpenCms: () => void;
  onOpenPostModal: () => void;
}

export default function Header({
  appView,
  activeSection,
  onNavigate,
  onOpenStorefront,
  onOpenCms,
  onOpenPostModal,
}: HeaderProps) {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActiveSection | 'storefront' | 'cms'; label: string }[] = [
    { id: 'home', label: t.navFindCourses },
    { id: 'events', label: t.navEvents },
    { id: 'career', label: t.navCareer },
    { id: 'storefront', label: t.navStorefront },
    { id: 'cms', label: t.navCms },
  ];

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
    <header className="lg:sticky lg:top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-[60px] flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Logo + Editorial Wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B3B8C]"
        >
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
            <img
              src="/brand-logo.jpg"
              alt="Logo ThôngTinHọcHành"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain scale-[1.22]"
            />
          </span>
          <span className="font-serif text-lg sm:text-[23px] font-bold tracking-tight text-[#0B3B8C]">
            ThôngTin<span className="text-[#DC2626]">HọcHành</span>
          </span>
        </a>

        {/* Zone 2: Clean single-line editorial navigation */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium text-[#475569]"
        >
          {navItems.map((item) => {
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
                    : 'hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPostModal}
            className="min-h-[38px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-[13px] font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
          >
            <span className="sm:hidden">{t.ctaPostShort}</span>
            <span className="hidden sm:inline">{t.ctaPostFull}</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden min-h-[42px] min-w-[42px] flex items-center justify-center text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 py-2.5 flex flex-col gap-1"
        >
          {navItems.map((item) => {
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
                className={`min-h-[40px] text-left px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EEF4FF] text-[#0B3B8C] font-semibold'
                    : 'text-[#0F172A] hover:bg-[#F8FAFC]'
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
