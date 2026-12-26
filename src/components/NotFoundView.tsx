import { ArrowLeft, Compass, Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppView } from '../types/education';

interface NotFoundViewProps {
  attemptedPath: string;
  onGoHome: () => void;
  onNavigateView: (view: AppView) => void;
}

export default function NotFoundView({
  attemptedPath,
  onGoHome,
  onNavigateView,
}: NotFoundViewProps) {
  const { tn } = useLanguage();

  const quickHubs: Array<{ view: AppView; label: string; path: string }> = [
    { view: 'driving', label: tn('driving.sectorLabel'), path: '/lai-xe' },
    { view: 'vocational', label: tn('vocational.badge'), path: '/hoc-nghe' },
    { view: 'professional', label: tn('professional.badge'), path: '/nghiep-vu' },
    { view: 'language', label: tn('languages.badge'), path: '/ngoai-ngu' },
    { view: 'digital', label: tn('digital.badge'), path: '/cong-nghe' },
    { view: 'corporate', label: tn('corporate.badge'), path: '/dao-tao-doanh-nghiep' },
    { view: 'certifications', label: tn('courses.certificateLabel'), path: '/chung-chi' },
    { view: 'requests', label: tn('navigation.shortcutMarketTitle').replace(/^\d+\.\s*/, ''), path: '/dang-nhu-cau' },
  ];

  const bodyTemplate = tn('errors.notFoundBody', { path: attemptedPath || '/' });

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-6">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#EEF4FF] border border-[#BFDBFE] text-[#0B3B8C] mx-auto">
        <Compass className="w-7 h-7" />
      </div>
      <div className="space-y-2">
        <p className="font-mono text-xs font-bold tracking-wider uppercase text-[#DC2626]">
          {tn('errors.notFoundCode')}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A]">
          {tn('errors.notFoundTitle')}
        </h1>
        <p className="text-sm text-[#475569] max-w-lg mx-auto">
          {bodyTemplate}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {tn('common.backHome')}
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('ai-navigator')}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] rounded-lg cursor-pointer"
        >
          <Search className="w-4 h-4" />
          {tn('errors.notFoundAiCta')}
        </button>
      </div>

      <div className="pt-6 border-t border-[#E2E8F0]">
        <p className="text-xs font-semibold text-[#64748B] mb-3">
          {tn('errors.notFoundQuickTitle')}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {quickHubs.map((hub) => (
            <button
              key={hub.view}
              type="button"
              onClick={() => onNavigateView(hub.view)}
              className="p-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#0B3B8C] hover:text-[#0B3B8C] transition-colors text-left cursor-pointer"
            >
              <div className="font-semibold text-[#0F172A]">{hub.label}</div>
              <div className="font-mono text-[10px] text-[#64748B]">{hub.path}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
