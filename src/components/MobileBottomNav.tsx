import { Calendar, Compass, Home, Sparkles, User } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ActiveSection, AppView } from '../types/education';

interface MobileBottomNavProps {
  appView: AppView;
  activeSection: ActiveSection;
  savedTotalCount: number;
  onNavigate: (section: ActiveSection) => void;
  onOpenAi: () => void;
  onOpenProfile: () => void;
}

export default function MobileBottomNav({
  appView,
  activeSection,
  savedTotalCount,
  onNavigate,
  onOpenAi,
  onOpenProfile,
}: MobileBottomNavProps) {
  const { tn } = useLanguage();

  return (
    <nav
      aria-label={tn('navigation.bottomAria')}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] h-14 px-1"
    >
      <div className="grid grid-cols-5 h-full items-center">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-current={appView === 'portal' && activeSection === 'home' ? 'page' : undefined}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B3B8C] ${
            appView === 'portal' && activeSection === 'home'
              ? 'text-[#0B3B8C] font-semibold'
              : 'text-[#64748B]'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-none">{tn('navigation.bottomHome')}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('categories')}
          aria-current={appView === 'portal' && activeSection === 'categories' ? 'page' : undefined}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B3B8C] ${
            appView === 'portal' && activeSection === 'categories'
              ? 'text-[#0B3B8C] font-semibold'
              : 'text-[#64748B]'
          }`}
        >
          <Compass className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-none">{tn('navigation.bottomExplore')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAi}
          aria-current={appView === 'ai-navigator' ? 'page' : undefined}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B3B8C] ${
            appView === 'ai-navigator' ? 'text-[#DC2626] font-semibold' : 'text-[#0B3B8C]'
          }`}
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-none">{tn('navigation.bottomAi')}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('schedule')}
          aria-current={appView === 'portal' && activeSection === 'schedule' ? 'page' : undefined}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B3B8C] ${
            appView === 'portal' && activeSection === 'schedule'
              ? 'text-[#0B3B8C] font-semibold'
              : 'text-[#64748B]'
          }`}
        >
          <Calendar className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-none">{tn('navigation.bottomSchedule')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          aria-current={appView === 'passport' ? 'page' : undefined}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B3B8C] ${
            appView === 'passport' ? 'text-[#0B3B8C] font-semibold' : 'text-[#64748B]'
          }`}
        >
          <User className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-none tabular-nums">
            {tn('navigation.bottomProfile')}{savedTotalCount > 0 ? ` (${savedTotalCount})` : ''}
          </span>
        </button>
      </div>
    </nav>
  );
}
