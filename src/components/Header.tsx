import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ActiveSection } from '../types/education';

interface HeaderProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onOpenPostModal: () => void;
}

const NAV_ITEMS: { id: ActiveSection; label: string }[] = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'categories', label: 'Danh mục ngành' },
  { id: 'schedule', label: 'Lịch khai giảng' },
  { id: 'institutions', label: 'Trường đào tạo' },
  { id: 'guide', label: 'Cẩm nang' },
];

export default function Header({
  activeSection,
  onNavigate,
  onOpenPostModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (section: ActiveSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E4E1DA]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element editorial wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8232C]"
        >
          ThôngTin<span className="text-[#C8232C]">HọcHành</span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8232C] ${
                  isActive
                    ? 'text-[#18181B] font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#C8232C]'
                    : 'hover:text-[#18181B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA (+ mobile menu trigger on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPostModal}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8232C]"
          >
            Đăng tin tuyển sinh
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 text-[#18181B] hover:bg-[#F3F1EC] rounded transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="lg:hidden border-t border-[#E4E1DA] bg-white px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`text-left px-3 py-2.5 text-sm rounded transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#F3F1EC] text-[#C8232C] font-semibold'
                    : 'text-[#18181B] hover:bg-[#FAF9F6]'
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
