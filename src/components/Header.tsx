import { ChevronDown, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { EDUCATION_ECOSYSTEM_CATEGORIES } from '../data/v6EcosystemData';
import { useLanguage } from '../i18n/LanguageContext';
import { ActiveSection, AppView, EducationLevel } from '../types/education';

interface HeaderProps {
  appView: AppView;
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onNavigateView?: (view: AppView) => void;
  onApplyPortalFilter?: (opts: { educationLevel?: EducationLevel; searchKeyword?: string }) => void;
  onOpenStorefront: () => void;
  onOpenCms: () => void;
  onOpenPostModal: () => void;
}

export default function Header({
  appView,
  activeSection,
  onNavigate,
  onNavigateView,
  onApplyPortalFilter,
  onOpenStorefront,
  onOpenCms,
  onOpenPostModal,
}: HeaderProps) {
  const { lang, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);

  const navItems: { id: ActiveSection | 'storefront' | 'cms'; label: string }[] = [
    { id: 'home', label: t.navFindCourses },
    { id: 'career', label: t.navCareer },
    { id: 'storefront', label: t.navStorefront },
    { id: 'cms', label: t.navCms },
  ];

  const academyShortcuts: Array<{ view: AppView; label: string; desc: string }> = [
    { view: 'driving', label: 'Học lái xe (/lai-xe)', desc: 'Xe máy, ô tô, nâng hạng & mô phỏng' },
    { view: 'vocational', label: 'Học nghề (/hoc-nghe)', desc: '12 nghề thực hành, so sánh & ngân sách' },
    { view: 'professional', label: 'Nghiệp vụ (/nghiep-vu)', desc: 'Kế toán, HR, Logistics, 4 bậc pháp lý' },
    { view: 'certifications', label: 'Chứng chỉ (/chung-chi)', desc: 'Trung tâm tra cứu & nhắc hạn' },
    { view: 'ai-navigator', label: 'AI Lộ trình (/lo-trinh-ai)', desc: '10 chế độ định hướng học & nghề' },
    { view: 'requests', label: 'Đăng nhu cầu (/dang-nhu-cau)', desc: 'Nhận & so sánh đề xuất từ đối tác' },
    { view: 'partner-portal', label: 'Cổng Đối tác (/doi-tac)', desc: 'Đăng ký & quản trị đa chi nhánh' },
    { view: 'passport', label: 'Passport 360 (/ho-so-hoc-tap)', desc: 'Hồ sơ học tập & kỹ năng trọn đời' },
  ];

  const handleNavClick = (target: ActiveSection | 'storefront' | 'cms') => {
    setMegaMenuOpen(false);
    if (target === 'cms') {
      onOpenCms();
    } else if (target === 'storefront') {
      onOpenStorefront();
    } else {
      onNavigate(target);
    }
    setMobileMenuOpen(false);
  };

  const handleViewJump = (view: AppView, educationLevel?: EducationLevel, searchKeyword?: string) => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
    if (view === 'portal' && onApplyPortalFilter) {
      onApplyPortalFilter({ educationLevel, searchKeyword });
      return;
    }
    if (onNavigateView) {
      onNavigateView(view);
    } else {
      onNavigate('home');
    }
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
              alt="Logo Học Hành Asia - ThôngTinHọcHành"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain scale-[1.22]"
            />
          </span>
          <span className="font-serif text-lg sm:text-[22px] font-bold tracking-tight text-[#0B3B8C]">
            Học Hành <span className="text-[#DC2626]">Asia</span>
          </span>
        </a>

        {/* Zone 2: Clean single-line editorial navigation + Mega Menu */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium text-[#475569]"
        >
          <button
            type="button"
            aria-expanded={megaMenuOpen}
            onClick={() => setMegaMenuOpen((v) => !v)}
            className={`inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              megaMenuOpen || ['driving', 'vocational', 'professional', 'certifications', 'ai-navigator', 'passport'].includes(appView)
                ? 'text-[#0B3B8C] font-semibold'
                : 'hover:text-[#0F172A]'
            }`}
          >
            {lang === 'en' ? 'Academies' : 'Hệ sinh thái'}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`} />
          </button>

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

      {/* Desktop Mega Menu (16 sectors + 6 specialized V6.0 destinations) */}
      {megaMenuOpen && (
        <div
          className="hidden lg:block absolute left-0 right-0 top-full bg-white border-b border-[#CBD5E1] shadow-xl z-50"
          onMouseLeave={() => setMegaMenuOpen(false)}
        >
          <div className="max-w-[1280px] mx-auto px-8 py-6 grid grid-cols-12 gap-8">
            <div className="col-span-4 space-y-2 border-r border-[#E2E8F0] pr-6">
              <p className="text-xs font-semibold text-[#DC2626]">Phân hệ chuyên biệt &amp; Sàn giáo dục</p>
              <div className="space-y-1">
                {academyShortcuts.map((s) => (
                  <button
                    key={s.view}
                    type="button"
                    onClick={() => handleViewJump(s.view)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#EEF4FF] transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-[#0F172A]">{s.label}</div>
                    <div className="text-xs text-[#64748B]">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-8">
              <p className="text-xs font-semibold text-[#0B3B8C] mb-3">
                16 nhóm ngành đào tạo (HH01 – HH16)
              </p>
              <div className="grid grid-cols-4 gap-x-4 gap-y-2.5">
                {EDUCATION_ECOSYSTEM_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      handleViewJump(cat.routeTarget, cat.defaultEducationLevel, cat.searchKeyword)
                    }
                    className="text-left group cursor-pointer"
                  >
                    <div className="font-mono text-[10px] text-[#94A3B8] tabular-nums">{cat.id}</div>
                    <div className="text-xs font-semibold text-[#0F172A] group-hover:text-[#0B3B8C] leading-snug">
                      {lang === 'en' ? cat.nameEn : cat.name.split('(')[0].trim()}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 py-3 flex flex-col gap-1 max-h-[80vh] overflow-y-auto"
        >
          <div className="text-[11px] font-semibold text-[#DC2626] px-3 pt-1 pb-1">
            Phân hệ chuyên biệt &amp; Sàn giáo dục
          </div>
          <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-[#F1F5F9]">
            {academyShortcuts.map((s) => (
              <button
                key={s.view}
                type="button"
                onClick={() => handleViewJump(s.view)}
                className={`text-left px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  appView === s.view
                    ? 'bg-[#EEF4FF] text-[#0B3B8C]'
                    : 'bg-[#F8FAFC] text-[#0F172A]'
                }`}
              >
                {s.label.split('(')[0].trim()}
              </button>
            ))}
          </div>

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
