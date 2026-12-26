import { AlertTriangle, ArrowLeft, MapPin, Search, ShieldCheck } from 'lucide-react';
import { ReactNode } from 'react';
import { ADMIN_DIVISIONS, ADMIN_DIVISIONS_VERSION } from '../data/adminDivisions';
import { useLanguage } from '../i18n/LanguageContext';
import type { CourseWithDistance } from './CourseBoard';
import { formatVnd } from '../utils/distance';

interface DynamicAcademyShellProps {
  sectorCode: string;
  title: string;
  subtitle: string;
  trustNotice: string;
  backLabel?: string;
  onBack: () => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  cityFilter: string;
  onCityFilterChange: (city: string) => void;
  showLocalFilter?: boolean;
  onAiTrigger?: () => void;
  aiTriggerLabel?: string;
  matchedCourses: CourseWithDistance[];
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
  headerBadge?: string;
  children: ReactNode;
}

/**
 * Shared Dynamic Academy Engine wrapper powering all 6 specialized training hubs
 * and Certification Center with consistent bilingual labels, trust disclosures,
 * local province filtering, and grounded course matching.
 */
export default function DynamicAcademyShell({
  sectorCode,
  title,
  subtitle,
  trustNotice,
  backLabel,
  onBack,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  cityFilter,
  onCityFilterChange,
  showLocalFilter = true,
  onAiTrigger,
  aiTriggerLabel,
  matchedCourses,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds = [],
  headerBadge,
  children,
}: DynamicAcademyShellProps) {
  const { lang, tn } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334155] hover:text-[#0B3B8C] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {backLabel || tn('common.backPortal')}
        </button>
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <span className="font-mono px-2 py-0.5 border border-[#CBD5E1] rounded bg-[#F8FAFC] text-[#0F172A]">
            {sectorCode}
          </span>
          {headerBadge && (
            <span className="px-2 py-0.5 rounded bg-[#EEF4FF] text-[#0B3B8C] font-medium">
              {headerBadge}
            </span>
          )}
        </div>
      </div>

      {/* Institutional Masthead */}
      <header className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">{subtitle}</p>
          </div>
          {onAiTrigger && (
            <button
              type="button"
              onClick={onAiTrigger}
              className="shrink-0 px-4 py-2 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-sm font-semibold cursor-pointer"
            >
              {aiTriggerLabel || tn('ai.navigatorTitle')}
            </button>
          )}
        </div>

        {/* Honest Trust Banner */}
        <div className="flex items-start gap-2.5 p-3 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{trustNotice}</p>
        </div>

        {/* Shared Local + Keyword Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <div className={showLocalFilter ? 'sm:col-span-8 relative' : 'sm:col-span-12 relative'}>
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder || tn('home.searchPlaceholder')}
              aria-label={searchPlaceholder || tn('home.searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
            />
          </div>
          {showLocalFilter && (
            <div className="sm:col-span-4 relative">
              <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={cityFilter}
                onChange={(e) => onCityFilterChange(e.target.value)}
                aria-label={tn('map.allCities')}
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#0B3B8C]"
              >
                <option value="all">
                  {lang === 'en'
                    ? `All Vietnam (${ADMIN_DIVISIONS_VERSION})`
                    : `Toàn quốc (Địa giới ${ADMIN_DIVISIONS_VERSION})`}
                </option>
                {ADMIN_DIVISIONS.map((d) => (
                  <option key={d.code} value={d.name}>
                    {d.name}
                  </option>
                ))}
                <option value="online">{tn('common.online')}</option>
              </select>
            </div>
          )}
        </div>
      </header>

      {/* Hub-specific body */}
      {children}

      {/* Grounded Course Matches Strip from Unified Catalog */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#0F172A]">
              {tn('courses.relatedTitle', { count: matchedCourses.length })}
            </h2>
            <p className="text-xs text-[#64748B]">
              {tn('courses.relatedSubtitle')}
            </p>
          </div>
        </div>
        {matchedCourses.length === 0 ? (
          <p className="text-sm text-[#64748B] py-4 text-center border border-dashed border-[#CBD5E1] rounded-lg">
            {tn('courses.noMatchHint')}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matchedCourses.slice(0, 6).map((c) => {
              const isCompared = compareCourseIds.includes(c.id);
              const isOfficial =
                c.approvalStatus === 'approved' &&
                c.dataSource !== 'editorial_seed' &&
                c.dataSource !== 'demo';
              return (
                <article
                  key={c.id}
                  className="border border-[#E2E8F0] rounded-lg p-4 flex flex-col justify-between gap-3 hover:border-[#0B3B8C]/40 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-[#64748B]">
                        {c.city}{c.isOnline ? ` · ${tn('common.online')}` : ''}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isOfficial ? 'text-emerald-700' : 'text-amber-800'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {isOfficial ? tn('common.verified') : tn('common.reference')}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-[#0F172A] line-clamp-2">{c.title}</h3>
                    <p className="text-xs text-[#475569]">
                      {c.scheduleText || tn('courses.scheduleFallback')}
                    </p>
                    <div className="text-xs font-mono font-semibold text-[#0B3B8C]">
                      {c.tuitionVnd > 0 && c.tuitionKnown !== false
                        ? formatVnd(c.tuitionVnd, lang)
                        : c.tuitionNote || tn('common.contactForPrice')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#F1F5F9]">
                    {onSelectCourse && (
                      <button
                        type="button"
                        onClick={() => onSelectCourse(c)}
                        className="flex-1 text-xs font-semibold py-1.5 px-2.5 rounded bg-[#0B3B8C] text-white hover:bg-[#082D6B] cursor-pointer"
                      >
                        {tn('courses.viewAndConsult')}
                      </button>
                    )}
                    {onToggleCompare && (
                      <button
                        type="button"
                        onClick={() => onToggleCompare(c)}
                        className={`text-xs font-medium py-1.5 px-2.5 rounded border cursor-pointer ${
                          isCompared
                            ? 'border-[#0B3B8C] bg-[#EEF4FF] text-[#0B3B8C]'
                            : 'border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        {isCompared ? tn('common.compared') : tn('common.compare')}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
