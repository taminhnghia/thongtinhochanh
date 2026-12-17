import {
  Bookmark,
  Compass,
  Crosshair,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import {
  GENERATED_IMAGES,
  LEARNER_LOCATIONS,
  PROGRAM_TYPE_LABELS,
} from '../data/educationData';
import {
  AdmissionNews,
  Institution,
  LearnerLocation,
  ProgramType,
} from '../types/education';

export type SortMode = 'distance' | 'date' | 'tuition' | 'views';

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
}

const PROGRAM_TABS: { id: ProgramType | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả chương trình' },
  { id: 'chung-chi', label: PROGRAM_TYPE_LABELS['chung-chi'] },
  { id: 'chuyen-de', label: PROGRAM_TYPE_LABELS['chuyen-de'] },
  { id: 'he-dao-tao', label: PROGRAM_TYPE_LABELS['he-dao-tao'] },
  { id: 'ky-nang', label: PROGRAM_TYPE_LABELS['ky-nang'] },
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
}: HeroMastheadProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="top" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8">
      {/* Operational Broadsheet Utility Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-b border-[#E4E1DA] text-xs text-[#57534E]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-[#18181B]">
            Chuyên trang Tuyển sinh &amp; Đào tạo
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Số thứ Tư, 16/12/2026</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline tabular-nums">
            <strong className="font-semibold text-[#C8232C]">
              {(30980 + totalCoursesCount).toLocaleString('vi-VN')}
            </strong>{' '}
            lượt khóa học đang tuyển sinh tại {totalInstitutionsCount} cơ sở uy tín
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSavedDrawer}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18181B] hover:text-[#C8232C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span className="tabular-nums">
            Hồ sơ học tập ({savedCount + registrationsCount})
          </span>
        </button>
      </div>

      {/* Editorial Front-Page 2-Column Showcase */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Dominant Focal Feature (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[#E4E1DA] overflow-hidden">
          <div className="relative aspect-[16/9] w-full bg-[#EAE6DD] overflow-hidden">
            {!heroImgFailed ? (
              <img
                src={GENERATED_IMAGES.heroCampus}
                alt="Học viên và sinh viên tại khuôn viên trường đại học Việt Nam vào buổi sáng"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#EAE6DD] p-8 text-center">
                <span className="font-serif text-2xl font-semibold text-[#18181B]">
                  Chuyên trang Thông Tin Học Hành
                </span>
                <span className="text-sm text-[#57534E] mt-1">
                  Tuyển sinh đại học, chứng chỉ quốc tế &amp; khóa chuyên đề toàn quốc
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7 text-white">
              <p className="text-xs font-medium tracking-wide text-white/85 mb-2">
                Ấn phẩm Tuyển sinh Mùa Đông — Xuân 2027 · Ưu tiên vị trí gần học viên
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold leading-tight text-white max-w-2xl">
                Tra cứu khóa học gần bạn, chứng chỉ uy tín và lịch khai giảng mới nhất
              </h1>
            </div>
          </div>

          <div className="p-5 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E4E1DA] bg-white">
            <p className="text-sm text-[#57534E] leading-relaxed max-w-xl">
              Tổng hợp minh bạch các hệ đào tạo dài hạn, chứng chỉ hành nghề, khóa chuyên đề ngắn hạn và địa điểm học theo khoảng cách thực tế từ vị trí của bạn.
            </p>
            <div className="flex items-center gap-4 shrink-0 text-xs text-[#57534E] tabular-nums">
              <div>
                <div className="text-lg font-serif font-bold text-[#18181B]">
                  {matchingCount}
                </div>
                <div>Khóa phù hợp</div>
              </div>
              <div className="h-8 w-px bg-[#E4E1DA]" />
              <div>
                <div className="text-lg font-serif font-bold text-[#0F4C81]">
                  {learnerLocation.district}
                </div>
                <div>Tâm định vị</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Editorial Column: Numbered Admission Bulletins (5 cols) */}
        <aside className="lg:col-span-5 bg-white border border-[#E4E1DA] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#18181B]">
              <h2 className="font-serif text-lg font-bold text-[#18181B]">
                Tin tức Tuyển sinh
              </h2>
              <span className="text-xs text-[#57534E] tabular-nums">
                Cập nhật 16/12/2026
              </span>
            </div>

            <ol className="divide-y divide-[#E4E1DA] mt-1">
              {newsItems.map((news) => (
                <li key={news.id} className="py-3 first:pt-3 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onSelectNews(news)}
                    className="group w-full text-left flex items-start gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8232C]"
                  >
                    <span className="font-mono text-xs font-medium text-[#C8232C] pt-0.5 tabular-nums shrink-0">
                      {news.index}.
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#18181B] group-hover:text-[#C8232C] transition-colors leading-snug">
                        {news.title}
                      </p>
                      <p className="text-xs text-[#57534E] mt-1 tabular-nums">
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

      {/* Full-Width Proximity & Course Search Workbench */}
      <div className="mt-6 bg-white border border-[#E4E1DA] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E4E1DA]">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B]">
              Tìm kiếm khóa học &amp; Ưu tiên khoảng cách gần bạn
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Hệ thống tự động đo khoảng cách đường chim bay và ước tính thời gian di chuyển đến từng cơ sở đào tạo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRequestGps}
              disabled={gpsStatus === 'locating'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F4C81] bg-[#F3F1EC] hover:bg-[#E7E3DA] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Crosshair className="w-3.5 h-3.5" />
              {gpsStatus === 'locating' ? 'Đang định vị...' : 'Định vị gần tôi (GPS)'}
            </button>

            <button
              type="button"
              onClick={onToggleRadar}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showRadar
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F3F1EC] text-[#18181B] hover:bg-[#E7E3DA]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {showRadar ? 'Ẩn bản đồ khoảng cách' : 'Xem bản đồ khoảng cách'}
            </button>
          </div>
        </div>

        {gpsMessage && (
          <p
            className={`mt-3 text-xs ${
              gpsStatus === 'error' ? 'text-[#C8232C]' : 'text-[#0F4C81]'
            }`}
          >
            {gpsMessage}
          </p>
        )}

        {/* Search + Location + Radius + Institution Controls */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Nhập khóa học, chứng chỉ, chuyên đề..."
              aria-label="Tìm kiếm khóa học"
              className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded text-[#18181B] placeholder:text-[#78716C] focus:outline-none focus:border-[#18181B] focus:bg-white transition-colors"
            />
          </div>

          <div className="md:col-span-3 relative">
            <MapPin className="w-4 h-4 text-[#C8232C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Chọn vị trí hiện tại của học viên"
              value={learnerLocation.id}
              onChange={(e) => {
                const found = LEARNER_LOCATIONS.find((l) => l.id === e.target.value);
                if (found) onSelectLocation(found);
              }}
              className="w-full h-11 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded text-[#18181B] focus:outline-none focus:border-[#18181B] focus:bg-white cursor-pointer"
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

          <div className="md:col-span-2">
            <select
              aria-label="Lọc theo bán kính khoảng cách"
              value={radiusFilter}
              onChange={(e) => onRadiusChange(e.target.value)}
              className="w-full h-11 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded text-[#18181B] focus:outline-none focus:border-[#18181B] focus:bg-white cursor-pointer"
            >
              <option value="all">Mọi khoảng cách</option>
              <option value="2">Trong vòng 2 km</option>
              <option value="5">Trong vòng 5 km</option>
              <option value="10">Trong vòng 10 km</option>
              <option value="20">Trong vòng 20 km</option>
              <option value="online">Chỉ lớp trực tuyến</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Lọc theo trường hoặc trung tâm đào tạo"
              value={selectedInstitutionId}
              onChange={(e) => onSelectInstitutionId(e.target.value)}
              className="w-full h-11 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded text-[#18181B] focus:outline-none focus:border-[#18181B] focus:bg-white cursor-pointer"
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

        {/* Interactive Program Type Segmented Tabs + Sort */}
        <div className="mt-4 pt-4 border-t border-[#E4E1DA] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Phân loại chương trình đào tạo"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] rounded-md"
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
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#18181B] font-semibold shadow-xs'
                      : 'text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#57534E] shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <label htmlFor="sort-mode" className="whitespace-nowrap">
              Sắp xếp:
            </label>
            <select
              id="sort-mode"
              value={sortMode}
              onChange={(e) => onSortModeChange(e.target.value as SortMode)}
              className="h-9 px-2.5 text-xs font-medium bg-[#FAF9F6] border border-[#D6D2C9] rounded text-[#18181B] cursor-pointer focus:outline-none focus:border-[#18181B]"
            >
              <option value="distance">Gần bạn nhất</option>
              <option value="date">Sắp khai giảng nhất</option>
              <option value="tuition">Học phí thấp đến cao</option>
              <option value="views">Xem nhiều nhất</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
