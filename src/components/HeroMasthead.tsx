import { User } from 'firebase/auth';
import {
  Bookmark,
  Compass,
  Crosshair,
  Filter,
  GraduationCap,
  LogIn,
  MapPin,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { APP_VERSION } from '../data/appVersion';
import {
  GENERATED_IMAGES,
  LEARNER_LOCATIONS,
} from '../data/educationData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AdmissionNews,
  CatalogLoadState,
  EffectiveAuthRole,
  Institution,
  LearnerLocation,
  ProgramType,
} from '../types/education';
import { LearnerToolTab } from './LearnerToolsModal';

export type SortMode = 'distance' | 'date' | 'tuition' | 'views';
export type UtilityTab = 'certificate' | 'roi' | 'alerts';

interface HeroMastheadProps {
  totalCoursesCount: number;
  totalInstitutionsCount: number;
  loadedCoursesCount?: number;
  isCompleteCatalog?: boolean;
  catalogLoadState?: CatalogLoadState;
  catalogError?: string;
  onRetryCatalog?: () => void;
  hasUserSelectedLocation?: boolean;
  isSeedCatalog?: boolean;
  showReferenceCatalog?: boolean;
  onToggleReferenceCatalog?: () => void;
  savedCount: number;
  registrationsCount: number;
  onOpenSavedDrawer: () => void;
  newsItems: AdmissionNews[];
  onSelectNews: (news: AdmissionNews) => void;
  onListenAllNews?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  learnerLocation: LearnerLocation;
  onSelectLocation: (loc: LearnerLocation) => void;
  onRequestGps: () => void;
  gpsStatus: 'idle' | 'locating' | 'active' | 'error';
  gpsMessage: string;
  radiusFilter: string;
  onRadiusChange: (r: string) => void;
  selectedInstitutionId: string;
  onSelectInstitutionId: (id: string) => void;
  institutions: Institution[];
  selectedProgramType: ProgramType | 'all';
  onSelectProgramType: (t: ProgramType | 'all') => void;
  sortMode: SortMode;
  onSortModeChange: (m: SortMode) => void;
  showRadar: boolean;
  onToggleRadar: () => void;
  matchingCount: number;
  user: User | null;
  effectiveRole: EffectiveAuthRole;
  onSignIn: () => void;
  onOpenCms: () => void;
  onOpenAdvisor: () => void;
  onJumpToCareer: () => void;
  onJumpToFlashSeats?: () => void;
  onJumpToLibrary?: () => void;
  onOpenUtility: (tab: UtilityTab) => void;
  onOpenLearnerTool: (tab: LearnerToolTab) => void;
  isSearchMode: boolean;
  onResetFilters: () => void;
}

const QUICK_SEARCH_KEYWORDS = [
  'Python & Power BI',
  'IELTS 6.5+',
  'Kế toán trưởng',
  'AI văn phòng',
];

export default function HeroMasthead({
  totalCoursesCount,
  totalInstitutionsCount,
  loadedCoursesCount,
  isCompleteCatalog = true,
  catalogLoadState = 'ready',
  catalogError,
  onRetryCatalog,
  hasUserSelectedLocation = false,
  isSeedCatalog = false,
  showReferenceCatalog = false,
  onToggleReferenceCatalog,
  savedCount,
  registrationsCount,
  onOpenSavedDrawer,
  newsItems,
  onSelectNews,
  onListenAllNews,
  searchQuery,
  onSearchChange,
  learnerLocation,
  onSelectLocation,
  onRequestGps,
  gpsStatus,
  gpsMessage,
  radiusFilter,
  onRadiusChange,
  selectedInstitutionId,
  onSelectInstitutionId,
  institutions,
  selectedProgramType,
  onSelectProgramType,
  sortMode,
  onSortModeChange,
  showRadar,
  onToggleRadar,
  matchingCount,
  user,
  effectiveRole,
  onSignIn,
  onOpenCms,
  onOpenAdvisor,
  onJumpToCareer,
  onJumpToFlashSeats,
  onJumpToLibrary,
  onOpenUtility,
  onOpenLearnerTool,
  isSearchMode,
  onResetFilters,
}: HeroMastheadProps) {
  const { lang, setLang, t } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const programTabs: { id: ProgramType | 'all'; label: string }[] = [
    { id: 'all', label: t.tabAllPrograms },
    { id: 'chung-chi', label: t.tabCert },
    { id: 'chuyen-de', label: t.tabSpecialty },
    { id: 'he-dao-tao', label: t.tabDegree },
    { id: 'ky-nang', label: t.tabSkills },
  ];

  const extraFilterCount =
    (radiusFilter !== 'all' ? 1 : 0) + (selectedInstitutionId !== 'all' ? 1 : 0);

  return (
    <section
      id="top"
      className={`max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-1.5 ${
        isSearchMode ? 'pb-2' : 'pb-3'
      }`}
    >
      {/* Ultra-Clean Operational Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#E5E7EB] text-xs text-[#64748B]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold text-[#0B3B8C]">
            {t.admissionsSeason}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
            ·
          </span>
          <span className="hidden sm:inline tabular-nums">
            {catalogLoadState === 'loading' ? (
              <span>{lang === 'en' ? 'Loading catalog counts…' : 'Đang tải số liệu thật…'}</span>
            ) : catalogLoadState === 'error' ? (
              <span className="inline-flex items-center gap-1.5 text-[#DC2626] font-medium">
                {lang === 'en' ? 'Unable to load live counts' : 'Không tải được số liệu'}
                {onRetryCatalog && (
                  <button
                    type="button"
                    onClick={onRetryCatalog}
                    className="underline font-semibold cursor-pointer"
                  >
                    {lang === 'en' ? 'Retry' : 'Thử lại'}
                  </button>
                )}
              </span>
            ) : (
              <>
                {showReferenceCatalog ? (
                  <span className="text-[#B45309] font-medium">
                    {lang === 'en'
                      ? `Preview mode — all reference courses open (not live): ${loadedCoursesCount ?? 0} entries`
                      : `Đang mở xem tạm tất cả khóa học tham khảo (không cộng số tuyển thật): ${loadedCoursesCount ?? 0} mục`}
                  </span>
                ) : !isCompleteCatalog ? (
                  <>
                    <strong className="font-semibold text-[#0F172A]">
                      {lang === 'en'
                        ? `Loaded ${(loadedCoursesCount ?? totalCoursesCount).toLocaleString('en-US')}`
                        : `Đã tải ${(loadedCoursesCount ?? totalCoursesCount).toLocaleString('vi-VN')}`}
                    </strong>{' '}
                    · {lang === 'en' ? 'Total pending pagination' : 'Chưa thể chốt tổng toàn hệ thống'}
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-[#0F172A]">
                      {totalCoursesCount.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN')}
                    </strong>{' '}
                    {t.coursesAcrossPrefix}{' '}
                    {totalInstitutionsCount.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN')}{' '}
                    {t.coursesAcrossSuffix}
                    {typeof loadedCoursesCount === 'number' && loadedCoursesCount !== totalCoursesCount ? (
                      <span className="text-[#64748B]">
                        {' '}({lang === 'en' ? `Loaded ${loadedCoursesCount}` : `Đã tải ${loadedCoursesCount}`})
                      </span>
                    ) : null}
                  </>
                )}
                {isSeedCatalog && !showReferenceCatalog && onToggleReferenceCatalog ? (
                  <button
                    type="button"
                    onClick={onToggleReferenceCatalog}
                    className="ml-2 underline text-[#0B3B8C] font-medium cursor-pointer"
                  >
                    {lang === 'en' ? 'Open reference catalog' : 'Xem danh mục tham khảo'}
                  </button>
                ) : showReferenceCatalog && onToggleReferenceCatalog ? (
                  <button
                    type="button"
                    onClick={onToggleReferenceCatalog}
                    className="ml-2 underline text-[#0B3B8C] font-medium cursor-pointer"
                  >
                    {lang === 'en' ? 'Back to live data' : 'Quay lại số liệu live'}
                  </button>
                ) : totalCoursesCount === 0 && !isSeedCatalog && onToggleReferenceCatalog ? (
                  <button
                    type="button"
                    onClick={onToggleReferenceCatalog}
                    className="ml-2 underline text-[#64748B] hover:text-[#0B3B8C] font-medium cursor-pointer"
                  >
                    {lang === 'en' ? 'View reference list' : 'Xem danh mục biên tập tham khảo'}
                  </button>
                ) : null}
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-x-2.5 sm:gap-x-3">
          {/* Clean VI / EN Language Switcher */}
          <div
            role="group"
            aria-label="Language switcher VI / EN"
            className="inline-flex items-center p-0.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-md text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang('vi')}
              aria-pressed={lang === 'vi'}
              className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'vi'
                  ? 'bg-white text-[#0B3B8C] shadow-2xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-[#0B3B8C] shadow-2xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              EN
            </button>
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
            |
          </span>

          <button
            type="button"
            onClick={onOpenSavedDrawer}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] hover:text-[#0B3B8C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#0B3B8C]" />
            <span className="tabular-nums">
              {t.savedProfile} ({savedCount + registrationsCount})
            </span>
          </button>

          <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
            |
          </span>

          {user ? (
            <button
              type="button"
              onClick={onOpenCms}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <img
                src={user.photoURL || '/brand-avatar.jpg'}
                alt="Avatar tài khoản"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = '/brand-avatar.jpg';
                }}
                className="w-5 h-5 rounded-full object-cover border border-[#CBD5E1] shrink-0"
              />
              <Shield className="w-3.5 h-3.5 hidden sm:inline" />
              <span className="flex flex-col items-start leading-tight">
                <span className="max-w-[155px] sm:max-w-none truncate">
                  {user.displayName || user.email?.split('@')[0]} (
                  {effectiveRole.role === 'super_admin'
                    ? 'Super Admin'
                    : effectiveRole.role === 'editor'
                    ? 'Biên tập'
                    : effectiveRole.role === 'school_manager'
                    ? 'QL Trường'
                    : 'Học viên'}
                  )
                </span>
                <span className="font-mono text-[10px] font-normal text-[#64748B] tabular-nums">
                  {t.versionLabel} {APP_VERSION}
                </span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="sm:hidden">{t.signIn}</span>
              <span className="hidden sm:inline">{lang === 'en' ? 'Sign in with Google' : 'Đăng nhập Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================
          COMPACT PREMIUM UNIFIED COMMAND WORKBENCH
         ======================================================================== */}
      <div className="mt-2.5 editorial-panel rounded-xl px-3.5 py-3 sm:px-5 sm:py-4">
        {/* Compact Headline + Live Metric */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
          <h1 className="font-serif text-lg sm:text-[22px] font-bold text-[#0F172A] leading-snug text-balance">
            {isSearchMode
              ? searchQuery.trim()
                ? lang === 'en'
                  ? `Results for “${searchQuery.trim()}”`
                  : `Kết quả cho “${searchQuery.trim()}”`
                : lang === 'en'
                ? 'Filtered course results'
                : 'Kết quả lọc khóa học phù hợp'
              : t.heroTitle}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#64748B] tabular-nums shrink-0">
            {radiusFilter === 'online' ? (
              <span>
                <strong className="font-semibold text-[#0B3B8C]">
                  {matchingCount}
                </strong>{' '}
                {lang === 'en' ? 'online courses' : 'khóa trực tuyến'}
              </span>
            ) : hasUserSelectedLocation && radiusFilter !== 'all' ? (
              <>
                <span>
                  <strong className="font-semibold text-[#0B3B8C]">
                    {matchingCount}
                  </strong>{' '}
                  {lang === 'en'
                    ? `courses within ${radiusFilter} km`
                    : `khóa trong ${radiusFilter} km`}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <span className="font-medium text-[#0F172A]">
                  {learnerLocation.district}
                </span>
              </>
            ) : hasUserSelectedLocation ? (
              <>
                <span>
                  <strong className="font-semibold text-[#0B3B8C]">
                    {matchingCount}
                  </strong>{' '}
                  {lang === 'en' ? 'courses (all areas)' : 'khóa (mọi khu vực)'}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <span className="font-medium text-[#0F172A]">
                  {lang === 'en'
                    ? `nearest ${learnerLocation.district}`
                    : `xếp gần ${learnerLocation.district}`}
                </span>
              </>
            ) : (
              <>
                <span>
                  <strong className="font-semibold text-[#0B3B8C]">
                    {matchingCount}
                  </strong>{' '}
                  {t.matchingCourses}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <span className="font-medium text-[#0F172A]">
                  {lang === 'en' ? 'All areas' : 'Chưa chọn vị trí'}
                </span>
              </>
            )}
            {isSearchMode && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {t.resetFilters}
              </button>
            )}
          </div>
        </div>

        {/* Single Unified Architectural Search Bar (Zero Button Clutter) */}
        <div className="mt-2.5 premium-command-bar rounded-lg flex flex-col lg:flex-row lg:items-center divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
          {/* Segment 1: Keyword Input */}
          <div className="relative flex-[1.45] min-w-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full h-11 pl-10 pr-8 text-[13.5px] bg-transparent text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Segment 2: Location + Inline GPS Crosshair */}
          <div className="flex items-center flex-[1.05] min-w-0 pr-1.5">
            <div className="relative flex-1 min-w-0">
              <MapPin className="w-4 h-4 text-[#DC2626] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Chọn vị trí hiện tại của học viên"
                value={learnerLocation.id}
                onChange={(e) => {
                  const found = LEARNER_LOCATIONS.find(
                    (l) => l.id === e.target.value
                  );
                  if (found) onSelectLocation(found);
                }}
                className="w-full h-11 pl-8 pr-2 text-[13px] font-medium bg-transparent text-[#0F172A] focus:outline-none cursor-pointer truncate"
              >
                {learnerLocation.id === 'gps-live' && (
                  <option value="gps-live">{learnerLocation.label}</option>
                )}
                {LEARNER_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {t.nearPrefix} {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onRequestGps}
              disabled={gpsStatus === 'locating'}
              title="Định vị GPS hiện tại"
              aria-label="Định vị GPS hiện tại"
              className={`min-h-[34px] min-w-[34px] px-2 rounded-md inline-flex items-center justify-center gap-1 text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                gpsStatus === 'active'
                  ? 'text-[#DC2626] bg-[#FEF2F2]'
                  : 'text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden xl:inline text-[11px]">
                {gpsStatus === 'locating' ? '...' : 'GPS'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className={`lg:hidden ml-1 min-h-[34px] px-2.5 inline-flex items-center gap-1 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                mobileFiltersOpen || extraFilterCount > 0
                  ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Lọc{extraFilterCount > 0 ? ` (${extraFilterCount})` : ''}
            </button>
          </div>

          {/* Segment 3: Radius */}
          <div
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block lg:w-[155px] shrink-0`}
          >
            <select
              aria-label="Lọc theo bán kính khoảng cách"
              value={radiusFilter}
              onChange={(e) => onRadiusChange(e.target.value)}
              className="w-full h-11 px-3 text-[13px] bg-transparent text-[#334155] focus:outline-none cursor-pointer"
            >
              <option value="all">{t.allDistances}</option>
              <option value="2">{lang === 'en' ? 'Within 2 km' : 'Trong vòng 2 km'}</option>
              <option value="5">{lang === 'en' ? 'Within 5 km' : 'Trong vòng 5 km'}</option>
              <option value="10">{lang === 'en' ? 'Within 10 km' : 'Trong vòng 10 km'}</option>
              <option value="20">{lang === 'en' ? 'Within 20 km' : 'Trong vòng 20 km'}</option>
              <option value="online">{lang === 'en' ? 'Online classes only' : 'Chỉ lớp trực tuyến'}</option>
            </select>
          </div>

          {/* Segment 4: Institution */}
          <div
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block lg:w-[195px] shrink-0`}
          >
            <select
              aria-label="Lọc theo trường hoặc trung tâm đào tạo"
              value={selectedInstitutionId}
              onChange={(e) => onSelectInstitutionId(e.target.value)}
              className="w-full h-11 px-3 text-[13px] bg-transparent text-[#334155] focus:outline-none cursor-pointer truncate"
            >
              <option value="all">{t.allSchools}</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.shortName} ({inst.district})
                </option>
              ))}
            </select>
          </div>

          {/* Segment 5: Single Primary Focal Action inside the Bar */}
          <div className="p-1.5 shrink-0 flex items-center">
            <button
              type="button"
              onClick={onOpenAdvisor}
              className="w-full lg:w-auto min-h-[36px] px-4 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t.advisor30s}
            </button>
          </div>
        </div>

        {gpsMessage && (
          <p
            className={`mt-1.5 text-xs ${
              gpsStatus === 'error' ? 'text-[#DC2626]' : 'text-[#0B3B8C]'
            }`}
          >
            {gpsMessage}
          </p>
        )}

        {/* Row 2: Minimalist Editorial Tabs + Quiet Text Tools + Sort */}
        <div className="mt-2.5 pt-2.5 border-t border-[#F1F5F9] flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          {/* Program Underline Tabs */}
          <div
            role="tablist"
            aria-label="Phân loại chương trình đào tạo"
            className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar"
          >
            {programTabs.map((tab) => {
              const active = selectedProgramType === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onSelectProgramType(tab.id)}
                  className={`relative py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#0B3B8C] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#0B3B8C]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Quiet Editorial Tool Links & Sort (Zero Button Noise) */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-3.5 gap-y-1.5 text-xs">
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={onToggleRadar}
                className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  showRadar
                    ? 'text-[#DC2626] font-semibold'
                    : 'text-[#475569] hover:text-[#0B3B8C]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                {showRadar
                  ? lang === 'en'
                    ? 'Hide Map'
                    : 'Ẩn bản đồ'
                  : lang === 'en'
                  ? 'Map'
                  : 'Bản đồ'}
              </button>

              <span aria-hidden="true" className="text-[#E2E8F0]">
                |
              </span>

              <button
                type="button"
                onClick={() => onOpenUtility('certificate')}
                className="inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#0B3B8C] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C]" />
                QR &amp; ROI
              </button>

              <span aria-hidden="true" className="text-[#E2E8F0]">
                |
              </span>

              <button
                type="button"
                onClick={() => onOpenLearnerTool('placement')}
                className="inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#0B3B8C] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#0B3B8C]" />
                {t.learnerTools}
              </button>
            </div>

            <div className="flex items-center gap-1.5 pl-2 lg:border-l lg:border-[#E2E8F0] shrink-0">
              <label htmlFor="sort-mode" className="text-[#94A3B8] whitespace-nowrap">
                {t.sortLabel}
              </label>
              <select
                id="sort-mode"
                value={sortMode}
                onChange={(e) => onSortModeChange(e.target.value as SortMode)}
                className="py-0.5 pr-1 text-xs font-semibold bg-transparent text-[#0F172A] cursor-pointer focus:outline-none"
              >
                <option value="distance">{t.sortDistance}</option>
                <option value="date">{t.sortDate}</option>
                <option value="tuition">{t.sortTuition}</option>
                <option value="views">{t.sortViews}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Quiet Inline Quick Keywords (Desktop only, subtle single line) */}
        {!isSearchMode && (
          <div className="hidden lg:flex items-center gap-2 mt-2 pt-2 border-t border-[#F8FAFC] text-[11.5px] text-[#94A3B8]">
            <span>Tìm nhanh:</span>
            {QUICK_SEARCH_KEYWORDS.map((kw, i) => (
              <span key={kw} className="inline-flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">·</span>}
                <button
                  type="button"
                  onClick={() => onSearchChange(kw)}
                  className="text-[#64748B] hover:text-[#0B3B8C] transition-colors cursor-pointer"
                >
                  {kw}
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================================
          COMPACT EDITORIAL SPOTLIGHT & NEWS STRIP (Hidden when filtering)
         ======================================================================== */}
      {!isSearchMode && (
        <div className="mt-2.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Dominant Feature Banner (7 cols) — ultra-sleek widescreen */}
          <div className="lg:col-span-7 flex flex-col justify-between editorial-card rounded-xl overflow-hidden">
            <div className="relative aspect-[24/9] sm:aspect-[28/9] w-full bg-[#E2E8F0] overflow-hidden">
              {!heroImgFailed ? (
                <img
                  src={GENERATED_IMAGES.heroCampus}
                  alt="Học viên và sinh viên tại khuôn viên trường đại học Việt Nam vào buổi sáng"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#EEF2F7] p-4 text-center">
                  <span className="font-serif text-base font-semibold text-[#0F172A]">
                    Chuyên trang Thông Tin Học Hành
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 px-4 py-3 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-white/80">
                    Ấn phẩm Tuyển sinh 2027
                  </p>
                  <h2 className="font-serif text-sm sm:text-base font-semibold leading-snug text-white max-w-lg text-balance">
                    Lịch khai giảng minh bạch, cơ sở gần nhà &amp; lộ trình tăng thu nhập thực tế
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs font-semibold">
                  {onJumpToLibrary && (
                    <button
                      type="button"
                      onClick={onJumpToLibrary}
                      className="text-white hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'en' ? 'Book & PDF Library →' : 'Thư viện Sách & PDF →'}
                    </button>
                  )}
                  {onJumpToFlashSeats && (
                    <button
                      type="button"
                      onClick={onJumpToFlashSeats}
                      className="text-amber-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Học bổng Flash-Seat &rarr;
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onJumpToCareer}
                    className="text-white/90 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Lộ trình nghề &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Editorial News Desk: 3 Single-Line Bulletins (5 cols) */}
          <aside className="lg:col-span-5 editorial-panel rounded-xl px-4 py-3 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E5E7EB]">
              <h2 className="font-serif text-sm sm:text-[15px] font-bold text-[#0F172A]">
                {lang === 'en' ? 'Admissions News Desk' : 'Điểm tin Tuyển sinh'}
              </h2>
              <div className="flex items-center gap-2.5 shrink-0">
                {onListenAllNews && (
                  <button
                    type="button"
                    onClick={onListenAllNews}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {lang === 'en' ? 'Listen' : 'Nghe điểm tin'}
                  </button>
                )}
                <span className="text-[11px] text-[#94A3B8] tabular-nums">
                  18/12/2026
                </span>
              </div>
            </div>

            <ol className="divide-y divide-[#F1F5F9] mt-0.5">
              {newsItems.slice(0, 3).map((news) => (
                <li key={news.id} className="py-1.5 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onSelectNews(news)}
                    className="group w-full text-left flex items-baseline gap-2 cursor-pointer"
                  >
                    <span className="font-mono text-[11px] font-semibold text-[#DC2626] tabular-nums shrink-0">
                      {news.index}
                    </span>
                    <span className="text-xs font-medium text-[#0F172A] group-hover:text-[#0B3B8C] transition-colors truncate flex-1">
                      {news.title}
                    </span>
                    <span className="text-[10.5px] text-[#94A3B8] tabular-nums shrink-0 hidden sm:inline">
                      {news.date}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </section>
  );
}
