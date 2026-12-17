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
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { LearnerToolTab } from './LearnerToolsModal';
import { useState } from 'react';
import { APP_VERSION } from '../data/appVersion';
import {
  GENERATED_IMAGES,
  LEARNER_LOCATIONS,
  PROGRAM_TYPE_LABELS,
} from '../data/educationData';
import {
  AdmissionNews,
  EffectiveAuthRole,
  Institution,
  LearnerLocation,
  ProgramType,
} from '../types/education';

export type SortMode = 'distance' | 'date' | 'tuition' | 'views';
export type UtilityTab = 'certificate' | 'roi' | 'alerts';

interface HeroMastheadProps {
  totalCoursesCount: number;
  totalInstitutionsCount: number;
  savedCount: number;
  registrationsCount: number;
  onOpenSavedDrawer: () => void;
  newsItems: AdmissionNews[];
  onSelectNews: (news: AdmissionNews) => void;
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
  onOpenUtility: (tab: UtilityTab) => void;
  onOpenLearnerTool: (tab: LearnerToolTab) => void;
  isSearchMode: boolean;
  onResetFilters: () => void;
}

const PROGRAM_TABS: { id: ProgramType | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả chương trình' },
  { id: 'chung-chi', label: PROGRAM_TYPE_LABELS['chung-chi'] },
  { id: 'chuyen-de', label: PROGRAM_TYPE_LABELS['chuyen-de'] },
  { id: 'he-dao-tao', label: PROGRAM_TYPE_LABELS['he-dao-tao'] },
  { id: 'ky-nang', label: PROGRAM_TYPE_LABELS['ky-nang'] },
];

const QUICK_SEARCH_KEYWORDS = [
  'Kinh doanh',
  'Python & Power BI',
  'IELTS 6.5+',
  'Kế toán trưởng',
  'AI văn phòng',
  'MBA',
];

export default function HeroMasthead({
  totalCoursesCount,
  totalInstitutionsCount,
  savedCount,
  registrationsCount,
  onOpenSavedDrawer,
  newsItems,
  onSelectNews,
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
  onOpenUtility,
  onOpenLearnerTool,
  isSearchMode,
  onResetFilters,
}: HeroMastheadProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const extraFilterCount =
    (radiusFilter !== 'all' ? 1 : 0) + (selectedInstitutionId !== 'all' ? 1 : 0);

  return (
    <section
      id="top"
      className={`max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-3 ${
        isSearchMode ? 'pb-3 sm:pb-4' : 'pb-5 sm:pb-6'
      }`}
    >
      {/* Compact Utility Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#E2E8F0] text-xs text-[#64748B]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold text-[#0B3B8C]">
            Tuyển sinh &amp; Nghề nghiệp 2026–2027
          </span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="hidden sm:inline tabular-nums">
            <strong className="font-semibold text-[#DC2626]">
              {(30980 + totalCoursesCount).toLocaleString('vi-VN')}
            </strong>{' '}
            khóa học tại {totalInstitutionsCount} trường &amp; trung tâm uy tín
          </span>
        </div>

        <div className="flex items-center gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={onOpenSavedDrawer}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#0B3B8C]" />
            <span className="tabular-nums">
              Hồ sơ ({savedCount + registrationsCount})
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
                <span className="max-w-[160px] sm:max-w-none truncate">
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
                  Phiên bản {APP_VERSION}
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
              <span className="sm:hidden">Đăng nhập</span>
              <span className="hidden sm:inline">Đăng nhập Google</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================
          PRIMARY SEARCH-FIRST WORKBENCH (Clean, Compact, Elevated)
         ======================================================================== */}
      <div className="mt-3 sm:mt-4 bg-white border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 pb-3.5 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-[#DC2626] tracking-wide mb-0.5">
              {isSearchMode
                ? 'Chế độ tìm kiếm tập trung · Đang ẩn phần giới thiệu'
                : 'Tra cứu khóa học ưu tiên vị trí gần bạn · Lịch khai giảng mới nhất'}
            </p>
            <h1 className="font-serif text-xl sm:text-2xl lg:text-[28px] font-bold text-[#0F172A] leading-tight text-balance">
              {isSearchMode
                ? searchQuery.trim()
                  ? `Kết quả tìm kiếm cho “${searchQuery.trim()}”`
                  : 'Kết quả lọc khóa học phù hợp'
                : 'Tìm khóa học, chứng chỉ uy tín và địa điểm học gần bạn nhất'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs text-[#475569] tabular-nums">
            <div>
              <span className="font-serif text-lg font-bold text-[#0B3B8C]">
                {matchingCount}
              </span>{' '}
              <span>khóa phù hợp</span>
            </div>
            <div className="h-4 w-px bg-[#E2E8F0]" />
            <div>
              <span className="font-semibold text-[#0F172A]">
                {learnerLocation.district}
              </span>
              <span className="text-[#64748B]"> ({learnerLocation.city})</span>
            </div>
            {isSearchMode && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {/* Search + Location + Collapsible Mobile Filters */}
        <div className="mt-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#0B3B8C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm khóa học, chứng chỉ, kỹ năng..."
              aria-label="Tìm kiếm khóa học"
              className="w-full h-11 pl-10 pr-9 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0B3B8C] focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3 flex gap-2">
            <div className="relative flex-1 min-w-0">
              <MapPin className="w-4 h-4 text-[#DC2626] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Chọn vị trí hiện tại của học viên"
                value={learnerLocation.id}
                onChange={(e) => {
                  const found = LEARNER_LOCATIONS.find((l) => l.id === e.target.value);
                  if (found) onSelectLocation(found);
                }}
                className="w-full h-11 pl-9 pr-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0B3B8C] focus:bg-white cursor-pointer"
              >
                {learnerLocation.id === 'gps-live' && (
                  <option value="gps-live">{learnerLocation.label}</option>
                )}
                {LEARNER_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    Gần {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-expanded={mobileFiltersOpen}
              className={`md:hidden h-11 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                mobileFiltersOpen || extraFilterCount > 0
                  ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Lọc{extraFilterCount > 0 ? ` (${extraFilterCount})` : ''}
            </button>
          </div>

          <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} md:block md:col-span-2`}>
            <select
              aria-label="Lọc theo bán kính khoảng cách"
              value={radiusFilter}
              onChange={(e) => onRadiusChange(e.target.value)}
              className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0B3B8C] focus:bg-white cursor-pointer"
            >
              <option value="all">Mọi khoảng cách</option>
              <option value="2">Trong vòng 2 km</option>
              <option value="5">Trong vòng 5 km</option>
              <option value="10">Trong vòng 10 km</option>
              <option value="20">Trong vòng 20 km</option>
              <option value="online">Chỉ lớp trực tuyến</option>
            </select>
          </div>

          <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} md:block md:col-span-3`}>
            <select
              aria-label="Lọc theo trường hoặc trung tâm đào tạo"
              value={selectedInstitutionId}
              onChange={(e) => onSelectInstitutionId(e.target.value)}
              className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0B3B8C] focus:bg-white cursor-pointer"
            >
              <option value="all">Tất cả trường &amp; trung tâm</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.shortName} ({inst.district})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Concise Quick Keywords + Consolidated 5-Control Utility Row */}
        <div className="mt-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-3 border-t border-[#E2E8F0]">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={onRequestGps}
              disabled={gpsStatus === 'locating'}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Crosshair className="w-3.5 h-3.5" />
              {gpsStatus === 'locating' ? 'Đang định vị...' : 'Định vị GPS'}
            </button>

            <button
              type="button"
              onClick={onOpenAdvisor}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Gợi ý 30s
            </button>

            <button
              type="button"
              onClick={() => onOpenLearnerTool('placement')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#DCE8FF] border border-[#BFDBFE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Công cụ học viên
            </button>

            <button
              type="button"
              onClick={() => onOpenUtility('certificate')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] hover:bg-[#EEF2F7] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C]" />
              Chứng chỉ QR &amp; ROI
            </button>

            <button
              type="button"
              onClick={onToggleRadar}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showRadar
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {showRadar ? 'Ẩn bản đồ' : 'Bản đồ khoảng cách'}
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-xs text-[#64748B] shrink-0">
            <span className="font-medium text-[#475569]">Gợi ý:</span>
            {QUICK_SEARCH_KEYWORDS.slice(0, 4).map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => onSearchChange(kw)}
                className="hover:text-[#0B3B8C] hover:underline whitespace-nowrap cursor-pointer"
              >
                {kw}
              </button>
            ))}
          </div>
        </div>

        {gpsMessage && (
          <p
            className={`mt-2 text-xs ${
              gpsStatus === 'error' ? 'text-[#DC2626]' : 'text-[#0B3B8C]'
            }`}
          >
            {gpsMessage}
          </p>
        )}

        {/* Program Type Tabs + Sort */}
        <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div
            role="tablist"
            aria-label="Phân loại chương trình đào tạo"
            className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto"
          >
            {PROGRAM_TABS.map((tab) => {
              const active = selectedProgramType === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onSelectProgramType(tab.id)}
                  className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B3B8C] font-semibold shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 text-xs text-[#475569] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0B3B8C]" />
              <label htmlFor="sort-mode" className="whitespace-nowrap">
                Sắp xếp:
              </label>
            </span>
            <select
              id="sort-mode"
              value={sortMode}
              onChange={(e) => onSortModeChange(e.target.value as SortMode)}
              className="h-9 px-2.5 text-xs font-medium bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] cursor-pointer focus:outline-none focus:border-[#0B3B8C]"
            >
              <option value="distance">Gần bạn nhất</option>
              <option value="date">Sắp khai giảng nhất</option>
              <option value="tuition">Học phí thấp đến cao</option>
              <option value="views">Xem nhiều nhất</option>
            </select>
          </div>
        </div>
      </div>

      {/* ========================================================================
          COMPACT EDITORIAL 2-COLUMN SHOWCASE (Hidden automatically when searching)
         ======================================================================== */}
      {!isSearchMode && (
        <div className="mt-4 sm:mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
          {/* Dominant Focal Feature (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full bg-[#E2E8F0] overflow-hidden">
              {!heroImgFailed ? (
                <img
                  src={GENERATED_IMAGES.heroCampus}
                  alt="Học viên và sinh viên tại khuôn viên trường đại học Việt Nam vào buổi sáng"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#EEF2F7] p-6 text-center">
                  <span className="font-serif text-xl font-semibold text-[#0F172A]">
                    Chuyên trang Thông Tin Học Hành
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 text-white">
                <p className="text-[11px] font-medium tracking-wide text-white/85 mb-0.5">
                  Ấn phẩm Tuyển sinh &amp; Nghề nghiệp 2027
                </p>
                <h2 className="font-serif text-base sm:text-xl font-semibold leading-snug text-white max-w-xl text-balance">
                  Kết nối lịch khai giảng uy tín, định vị cơ sở gần nhà và lộ trình tăng thu nhập thực tế
                </h2>
              </div>
            </div>

            <div className="px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white">
              <p className="text-xs text-[#475569] leading-relaxed">
                So sánh minh bạch học phí, văn bằng và đăng ký giữ chỗ trực tiếp với trường.
              </p>
              <button
                type="button"
                onClick={onJumpToCareer}
                className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-right"
              >
                Lộ trình chuyển nghề &rarr;
              </button>
            </div>
          </div>

          {/* Right Editorial Column: 4 Concise Admission Bulletins (5 cols) */}
          <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div>
              <div className="flex items-baseline justify-between pb-2 border-b-2 border-[#0B3B8C]">
                <h2 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                  Tin tức Tuyển sinh
                </h2>
                <span className="text-xs text-[#64748B] tabular-nums">17/12/2026</span>
              </div>

              <ol className="divide-y divide-[#E2E8F0] mt-1">
                {newsItems.slice(0, 4).map((news) => (
                  <li key={news.id} className="py-2 first:pt-2 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onSelectNews(news)}
                      className="group w-full text-left flex items-start gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B3B8C]"
                    >
                      <span className="font-mono text-xs font-semibold text-[#DC2626] pt-0.5 tabular-nums shrink-0">
                        {news.index}.
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-[#0F172A] group-hover:text-[#0B3B8C] transition-colors leading-snug line-clamp-2">
                          {news.title}
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                          {news.category} · {news.date}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
