import { Bookmark, Briefcase, Search, Shield, Video } from 'lucide-react';
import { ActiveSection, AppView } from '../types/education';

interface MobileBottomNavProps {
  appView: AppView;
  activeSection: ActiveSection;
  savedTotalCount: number;
  onNavigate: (section: ActiveSection) => void;
  onOpenSaved: () => void;
  onOpenCms: () => void;
}

export default function MobileBottomNav({
  appView,
  activeSection,
  savedTotalCount,
  onNavigate,
  onOpenSaved,
  onOpenCms,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Thanh điều hướng di động"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] h-14 px-1"
    >
      <div className="grid grid-cols-5 h-full items-center">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            appView === 'portal' && activeSection === 'home'
              ? 'text-[#0B3B8C] font-semibold'
              : 'text-[#64748B]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px] leading-none">Tìm khóa</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('career')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            appView === 'portal' && activeSection === 'career'
              ? 'text-[#DC2626] font-semibold'
              : 'text-[#0B3B8C]'
          }`}
        >
          <Briefcase className="w-5 h-5" />
          <span className="text-[10px] leading-none">Lộ trình</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('events')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            appView === 'portal' && activeSection === 'events'
              ? 'text-[#DC2626] font-semibold'
              : 'text-[#64748B]'
          }`}
        >
          <Video className="w-5 h-5" />
          <span className="text-[10px] leading-none">Live &amp; SK</span>
        </button>

        <button
          type="button"
          onClick={onOpenSaved}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#64748B] cursor-pointer"
        >
          <Bookmark className="w-5 h-5" />
          <span className="text-[10px] leading-none tabular-nums">
            Hồ sơ{savedTotalCount > 0 ? ` (${savedTotalCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenCms}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            appView === 'cms' ? 'text-[#DC2626] font-semibold' : 'text-[#64748B]'
          }`}
        >
          <Shield className="w-5 h-5" />
          <span className="text-[10px] leading-none">CMS</span>
        </button>
      </div>
    </nav>
  );
}
