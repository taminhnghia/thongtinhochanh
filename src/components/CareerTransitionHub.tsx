import {
  ArrowRight,
  BookmarkPlus,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CAREER_ROADMAPS,
  LIVE_JOB_OPENINGS,
  MARKET_SALARY_BENCHMARKS,
} from '../data/careerMarketData';
import { useLanguage } from '../i18n/LanguageContext';
import { LearnerLocation } from '../types/education';
import {
  adjustSalaryRange,
  CITY_SALARY_MULTIPLIERS,
  computeDynamicRoadmapSummary,
  formatSalaryRangeM,
  MarketCityKey,
  matchCoursesDynamically,
  matchCoursesForStage,
  normalizeMarketCity,
  parseSalaryRangeM,
} from '../utils/careerSyncEngine';
import { formatDistanceKm, formatVnd, parseDateParts } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';
import { InstitutionLogo } from './InstitutionLogo';

interface CareerTransitionHubProps {
  allCourses: CourseWithDistance[];
  learnerLocation: LearnerLocation;
  initialRoadmapId?: string | null;
  onSelectCourse: (course: CourseWithDistance) => void;
  onSaveCourseIds: (courseIds: string[]) => void;
  onFilterByCategory: (categoryId: string) => void;
}

const MARKET_CITY_OPTIONS: MarketCityKey[] = [
  'Tất cả',
  'TP.HCM',
  'Hà Nội',
  'Đà Nẵng',
  'Cần Thơ',
  'Remote',
];

export default function CareerTransitionHub({
  allCourses,
  learnerLocation,
  initialRoadmapId,
  onSelectCourse,
  onSaveCourseIds,
  onFilterByCategory,
}: CareerTransitionHubProps) {
  const { lang, t } = useLanguage();
  const [selectedRoadmapId, setSelectedRoadmapId] = useState(
    initialRoadmapId || CAREER_ROADMAPS[0].id
  );
  const [activeSubTab, setActiveSubTab] = useState<'roadmap' | 'market' | 'jobs'>('roadmap');
  const [marketCity, setMarketCity] = useState<MarketCityKey>(() =>
    normalizeMarketCity(learnerLocation.city)
  );
  const [userCurrentSalaryM, setUserCurrentSalaryM] = useState<number>(12);
  const [hasEnglishCert, setHasEnglishCert] = useState<boolean>(false);
  const [industryFilter, setIndustryFilter] = useState<string>('Tất cả');
  const [jobIndustryFilter, setJobIndustryFilter] = useState<string>('Tất cả');
  const [savedPathToast, setSavedPathToast] = useState(false);

  // Sync when learner jumps from a specific course modal
  useEffect(() => {
    if (initialRoadmapId && CAREER_ROADMAPS.some((r) => r.id === initialRoadmapId)) {
      setSelectedRoadmapId(initialRoadmapId);
      setActiveSubTab('roadmap');
    }
  }, [initialRoadmapId]);

  // Sync default market city when learner switches city in hero bar
  useEffect(() => {
    setMarketCity(normalizeMarketCity(learnerLocation.city));
  }, [learnerLocation.city]);

  const roadmap =
    CAREER_ROADMAPS.find((r) => r.id === selectedRoadmapId) || CAREER_ROADMAPS[0];

  // Dynamically match all 108+ live courses to each stage of the active roadmap
  const stageCoursesMap = useMemo(() => {
    return roadmap.stages.map((stage) =>
      matchCoursesForStage(stage, allCourses, marketCity, 4)
    );
  }, [roadmap, allCourses, marketCity]);

  const allStageCandidateCourses = useMemo(() => {
    const map = new Map<string, CourseWithDistance>();
    stageCoursesMap.flat().forEach((c) => map.set(c.id, c));
    return Array.from(map.values());
  }, [stageCoursesMap]);

  // Default selected courses: pick top 1–2 highest-match courses per stage
  const defaultSelectedIds = useMemo(() => {
    const ids = new Set<string>();
    stageCoursesMap.forEach((courses) => {
      courses.slice(0, 2).forEach((c) => ids.add(c.id));
    });
    return Array.from(ids);
  }, [stageCoursesMap]);

  const [selectedCourseIdsByRoadmap, setSelectedCourseIdsByRoadmap] = useState<
    Record<string, string[]>
  >({});

  const activeSelectedIds =
    selectedCourseIdsByRoadmap[roadmap.id] ?? defaultSelectedIds;

  const activeSelectedSet = useMemo(
    () => new Set(activeSelectedIds),
    [activeSelectedIds]
  );

  const selectedCourses = useMemo(
    () => allStageCandidateCourses.filter((c) => activeSelectedSet.has(c.id)),
    [allStageCandidateCourses, activeSelectedSet]
  );

  const toggleCourseInRoadmap = (courseId: string) => {
    setSelectedCourseIdsByRoadmap((prev) => {
      const current = prev[roadmap.id] ?? defaultSelectedIds;
      const exists = current.includes(courseId);
      const next = exists
        ? current.filter((id) => id !== courseId)
        : [...current, courseId];
      return { ...prev, [roadmap.id]: next };
    });
    setSavedPathToast(false);
  };

  const resetRoadmapSelection = () => {
    setSelectedCourseIdsByRoadmap((prev) => {
      const copy = { ...prev };
      delete copy[roadmap.id];
      return copy;
    });
  };

  // Live dynamic roadmap metrics synced to selected courses, city, English cert & live job openings
  const liveSummary = useMemo(
    () =>
      computeDynamicRoadmapSummary(
        roadmap,
        selectedCourses,
        allStageCandidateCourses,
        LIVE_JOB_OPENINGS,
        {
          city: marketCity,
          userCurrentSalaryM,
          hasEnglishCert,
        }
      ),
    [
      roadmap,
      selectedCourses,
      allStageCandidateCourses,
      marketCity,
      userCurrentSalaryM,
      hasEnglishCert,
    ]
  );

  // Dynamic salary benchmarks synced to city, English cert & live courses count
  const industries = useMemo(() => {
    const unique = Array.from(
      new Set(MARKET_SALARY_BENCHMARKS.map((m) => m.industry))
    );
    return ['Tất cả', ...unique];
  }, []);

  const dynamicBenchmarks = useMemo(() => {
    const baseList =
      industryFilter === 'Tất cả'
        ? MARKET_SALARY_BENCHMARKS
        : MARKET_SALARY_BENCHMARKS.filter((m) => m.industry === industryFilter);

    return baseList.map((row) => {
      const juniorBase = row.juniorRangeM || parseSalaryRangeM(row.juniorSalaryM);
      const midBase = row.midRangeM || parseSalaryRangeM(row.midSalaryM);
      const mgrBase = row.managerRangeM || parseSalaryRangeM(row.managerSalaryM);

      const juniorAdj = adjustSalaryRange(juniorBase, {
        city: marketCity,
        hasEnglishCert,
      });
      const midAdj = adjustSalaryRange(midBase, {
        city: marketCity,
        hasEnglishCert,
      });
      const mgrAdj = adjustSalaryRange(mgrBase, {
        city: marketCity,
        hasEnglishCert,
      });

      const matchedCourses = matchCoursesDynamically(allCourses, {
        keywords: [...(row.matchKeywords || []), ...row.topSkills],
        categoryIds: [row.recommendedCategoryId],
        city: marketCity,
        limit: 12,
      });

      const matchingJobs = LIVE_JOB_OPENINGS.filter((j) => {
        const cityOk = marketCity === 'Tất cả' || j.city === marketCity || j.city === 'Remote';
        const indOk = j.industry === row.industry || j.relatedRoadmapId === row.relatedRoadmapId;
        return cityOk && indOk;
      });

      const lowestTuition =
        matchedCourses.length > 0
          ? Math.min(...matchedCourses.map((c) => c.tuitionVnd))
          : 0;

      return {
        row,
        juniorText: formatSalaryRangeM(juniorAdj[0], juniorAdj[1]),
        midText: formatSalaryRangeM(midAdj[0], midAdj[1]),
        mgrText: formatSalaryRangeM(mgrAdj[0], mgrAdj[1]),
        matchedCoursesCount: matchedCourses.length,
        lowestTuition,
        topCourse: matchedCourses[0],
        liveJobsCount: matchingJobs.reduce((acc, j) => acc + j.openSlots, 0),
      };
    });
  }, [industryFilter, marketCity, hasEnglishCert, allCourses]);

  // Dynamic Live Jobs Tab synced to city, industry, English boost & live course recommendations
  const jobIndustries = useMemo(() => {
    const unique = Array.from(new Set(LIVE_JOB_OPENINGS.map((j) => j.industry)));
    return ['Tất cả', ...unique];
  }, []);

  const filteredLiveJobs = useMemo(() => {
    return LIVE_JOB_OPENINGS.filter((job) => {
      const cityOk =
        marketCity === 'Tất cả' || job.city === marketCity || job.city === 'Remote';
      const indOk = jobIndustryFilter === 'Tất cả' || job.industry === jobIndustryFilter;
      return cityOk && indOk;
    }).map((job) => {
      const adjSalary = adjustSalaryRange([job.salaryMinM, job.salaryMaxM], {
        city: 'Tất cả', // job already reflects its local city; apply English boost if enabled
        hasEnglishCert,
      });
      const matchedCourses = matchCoursesDynamically(allCourses, {
        keywords: [...job.matchKeywords, ...job.requiredSkills],
        categoryIds: job.recommendedCategoryIds,
        city: job.city,
        limit: 3,
      });
      return {
        job,
        salaryText: formatSalaryRangeM(adjSalary[0], adjSalary[1], lang === 'en' ? 'M VND/mo' : 'tr/tháng'),
        matchedCourses,
      };
    });
  }, [marketCity, jobIndustryFilter, hasEnglishCert, allCourses, lang]);

  const handleSaveEntirePath = () => {
    const idsToSave =
      activeSelectedIds.length > 0
        ? activeSelectedIds
        : allStageCandidateCourses.slice(0, 4).map((c) => c.id);
    onSaveCourseIds(idsToSave);
    setSavedPathToast(true);
    setTimeout(() => setSavedPathToast(false), 3000);
  };

  const cityMeta = CITY_SALARY_MULTIPLIERS[marketCity];

  return (
    <section
      id="career"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 border-t border-[#E2E8F0]"
    >
      {/* Editorial Section Masthead */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b-2 border-[#0B3B8C]">
        <div>
          <p className="text-xs font-semibold text-[#DC2626] mb-1 inline-flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5" />
            {t.careerKicker}
          </p>
          <h2 className="font-serif text-xl sm:text-3xl font-bold text-[#0F172A] text-balance">
            {t.careerTitle}
          </h2>
        </div>

        {/* 3-Tab Segmented Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#EEF2F7] rounded-lg w-fit overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('roadmap')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'roadmap'
                ? 'bg-white text-[#0B3B8C] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {t.careerSubRoadmap} ({CAREER_ROADMAPS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('market')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'market'
                ? 'bg-white text-[#0B3B8C] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {t.careerSubMarket} ({MARKET_SALARY_BENCHMARKS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('jobs')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'jobs'
                ? 'bg-white text-[#0B3B8C] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {t.careerSubJobs} ({filteredLiveJobs.length})
          </button>
        </div>
      </div>

      {/* ========================================================================
          LIVE MARKET CALIBRATION BAR (Recalculates Roadmaps, Salaries & Jobs Live)
         ======================================================================== */}
      <div className="mt-4 p-3.5 sm:p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B3B8C]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t.careerRegionLabel}:
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {MARKET_CITY_OPTIONS.map((cityKey) => {
              const active = marketCity === cityKey;
              return (
                <button
                  key={cityKey}
                  type="button"
                  onClick={() => setMarketCity(cityKey)}
                  className={`min-h-[32px] px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B3B8C] text-white border-[#0B3B8C] font-semibold'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#0B3B8C]'
                  }`}
                >
                  {cityKey === 'Tất cả' && lang === 'en' ? 'Nationwide' : cityKey}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <label className="inline-flex items-center gap-2 text-[#334155]">
            <span className="whitespace-nowrap">{t.careerCurrentSalaryLabel}:</span>
            <input
              type="number"
              min={5}
              max={80}
              value={userCurrentSalaryM}
              onChange={(e) =>
                setUserCurrentSalaryM(Math.max(5, Math.min(80, Number(e.target.value) || 10)))
              }
              className="w-16 h-8 px-2 font-mono font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md text-center tabular-nums focus:outline-none focus:border-[#0B3B8C]"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-[#0F172A] font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasEnglishCert}
              onChange={(e) => setHasEnglishCert(e.target.checked)}
              className="w-4 h-4 accent-[#0B3B8C] rounded cursor-pointer"
            />
            <span>{t.careerEnglishBoost}</span>
          </label>
        </div>
      </div>

      <p className="mt-2 text-xs text-[#64748B] tabular-nums">
        {cityMeta.label} · {cityMeta.note} ·{' '}
        {lang === 'en'
          ? `Synced live with ${allCourses.length} enrolling courses & ${LIVE_JOB_OPENINGS.length} active hiring roles.`
          : `Đang đồng bộ trực tiếp từ ${allCourses.length} khóa học đang tuyển sinh & ${LIVE_JOB_OPENINGS.length} đầu mối tuyển dụng doanh nghiệp.`}
      </p>

      {/* ========================================================================
          SUB-TAB 1: DYNAMIC INTERACTIVE CAREER ROADMAP (8 TRACKS)
         ======================================================================== */}
      {activeSubTab === 'roadmap' && (
        <div className="mt-4 space-y-5">
          {/* 8 Career Tracks Selector */}
          <div className="flex flex-nowrap lg:grid lg:grid-cols-4 gap-2.5 overflow-x-auto pb-1">
            {CAREER_ROADMAPS.map((item) => {
              const active = item.id === roadmap.id;
              const baseTgt: [number, number] =
                item.baseTargetMinM && item.baseTargetMaxM
                  ? [item.baseTargetMinM, item.baseTargetMaxM]
                  : parseSalaryRangeM(item.targetSalaryM);
              const adjTgt = adjustSalaryRange(baseTgt, {
                city: marketCity,
                hasEnglishCert,
              });
              const adjJump = Math.max(
                0,
                Math.round(
                  (((adjTgt[0] + adjTgt[1]) / 2 - userCurrentSalaryM) /
                    Math.max(1, userCurrentSalaryM)) *
                    100
                )
              );

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoadmapId(item.id);
                    setSavedPathToast(false);
                  }}
                  className={`min-w-[240px] lg:min-w-0 text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#0B3B8C]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-medium truncate ${
                      active ? 'text-white/80' : 'text-[#64748B]'
                    }`}
                  >
                    {lang === 'en' ? 'From:' : 'Từ:'} {item.fromRole}
                  </div>
                  <div className="font-serif text-sm font-bold leading-snug mt-1">
                    &rarr; {item.toRole}
                  </div>
                  <div
                    className={`mt-2 pt-2 border-t text-[11px] font-mono tabular-nums flex items-center justify-between ${
                      active
                        ? 'border-white/20 text-[#FDE68A]'
                        : 'border-[#E2E8F0] text-[#DC2626]'
                    }`}
                  >
                    <span>{formatSalaryRangeM(adjTgt[0], adjTgt[1], 'tr/tháng')}</span>
                    <span>+{adjJump}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Roadmap Analytical Dossier */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-6">
            {/* Headline + Save Custom Path CTA */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold text-[#0B3B8C]">
                  {roadmap.industry} · {roadmap.marketDemandTag}
                </p>
                <h3 className="font-serif text-lg sm:text-2xl font-bold text-[#0F172A] mt-1 leading-snug">
                  {roadmap.headline}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">
                  {roadmap.summary}
                </p>
              </div>

              <div className="shrink-0 flex flex-col items-start md:items-end gap-1.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetRoadmapSelection}
                    title={lang === 'en' ? 'Reset recommended selection' : 'Đặt lại gợi ý chuẩn'}
                    className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#475569] bg-[#F8FAFC] hover:text-[#0B3B8C] border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {lang === 'en' ? 'Reset' : 'Gợi ý chuẩn'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEntirePath}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookmarkPlus className="w-4 h-4" />
                    {t.careerSaveRoadmap} ({liveSummary.selectedCourseCount})
                  </button>
                </div>
                {savedPathToast && (
                  <span className="text-xs text-[#15803D] font-medium">
                    {t.careerSavedToast}
                  </span>
                )}
              </div>
            </div>

            {/* Live Recalculating KPI Strip */}
            <dl className="grid grid-cols-2 lg:grid-cols-6 gap-3 p-4 bg-[#F7F9FC] border border-[#E2E8F0] rounded-lg tabular-nums">
              <div>
                <dt className="text-[11px] text-[#64748B]">{t.careerLiveTargetSalary}</dt>
                <dd className="font-mono text-sm sm:text-base font-bold text-[#DC2626] mt-0.5">
                  {formatSalaryRangeM(liveSummary.targetMinM, liveSummary.targetMaxM, 'tr')}
                </dd>
                <dd className="text-[11px] text-[#15803D] font-semibold">
                  +{liveSummary.salaryJumpPercent}% vs {userCurrentSalaryM}tr
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">{t.careerLiveTuition}</dt>
                <dd className="font-mono text-sm sm:text-base font-bold text-[#0B3B8C] mt-0.5">
                  {liveSummary.totalTuitionVnd > 0
                    ? formatVnd(liveSummary.totalTuitionVnd)
                    : '0 đ'}
                </dd>
                <dd className="text-[11px] text-[#64748B]">
                  {liveSummary.selectedCourseCount}/{liveSummary.totalAvailableCourseCount}{' '}
                  {lang === 'en' ? 'courses' : 'khóa chọn'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">{t.careerLiveDuration}</dt>
                <dd className="font-mono text-sm sm:text-base font-semibold text-[#0F172A] mt-0.5">
                  ~{liveSummary.totalMonths} {lang === 'en' ? 'mos' : 'tháng'}
                </dd>
                <dd className="text-[11px] text-[#64748B]">
                  {lang === 'en' ? 'Evening / Weekend' : 'Học tối / cuối tuần'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">{t.careerLivePayback}</dt>
                <dd className="font-mono text-sm sm:text-base font-bold text-[#15803D] mt-0.5">
                  {liveSummary.paybackMonths > 0
                    ? `~${liveSummary.paybackMonths} ${lang === 'en' ? 'mos' : 'tháng'}`
                    : '—'}
                </dd>
                <dd className="text-[11px] text-[#64748B]">
                  {lang === 'en' ? 'From salary uplift' : 'Từ phần lương tăng'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">{t.careerLiveSkillMatch}</dt>
                <dd className="font-mono text-sm sm:text-base font-bold text-[#0B3B8C] mt-0.5">
                  {liveSummary.skillCoveragePercent}%
                </dd>
                <div className="mt-1 h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0B3B8C] transition-all duration-200"
                    style={{ width: `${liveSummary.skillCoveragePercent}%` }}
                  />
                </div>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">{t.careerLiveJobsCount}</dt>
                <dd className="font-mono text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                  {liveSummary.totalOpenSlots} {lang === 'en' ? 'slots' : 'vị trí'}
                </dd>
                <dd className="text-[11px] text-[#0B3B8C] font-medium">
                  {liveSummary.matchingJobs.length}{' '}
                  {lang === 'en' ? 'companies hiring' : 'doanh nghiệp tuyển'}
                </dd>
              </div>
            </dl>

            {/* Skill Gap Analysis: Transferable vs Missing */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-[#E2E8F0] rounded-lg bg-white">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#0B3B8C] pb-2 border-b border-[#E2E8F0]">
                  {lang === 'en'
                    ? `Transferable strengths (${roadmap.fromRole})`
                    : `Lợi thế kỹ năng bạn đã có sẵn (${roadmap.fromRole})`}
                </h4>
                <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#334155]">
                  {roadmap.transferableSkills.map((sk, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{sk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 border border-[#E2E8F0] rounded-lg bg-white">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#DC2626] pb-2 border-b border-[#E2E8F0]">
                  {lang === 'en'
                    ? `Skills to close for ${roadmap.toRole.split('(')[0].trim()}`
                    : `Khoảng trống kỹ năng cần học để đạt chuẩn ${roadmap.toRole.split('(')[0].trim()}`}
                </h4>
                <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#0F172A]">
                  {roadmap.missingSkills.map((sk, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2">
                      <span className="flex items-start gap-2">
                        <span className="text-[#DC2626] font-bold">▪</span>
                        <span>{sk.name}</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                          sk.priority === 'Bắt buộc' ? 'text-[#DC2626]' : 'text-[#0B3B8C]'
                        }`}
                      >
                        {sk.priority}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive Stage-by-Stage Live Courses (Toggle to Recalculate Tuition, Timeline & Salary) */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <div>
                  <h4 className="font-serif text-lg font-bold text-[#0F172A]">
                    {lang === 'en'
                      ? `Live Courses Matched by Stage (distance from ${learnerLocation.district})`
                      : `Khóa học thực tế tự động khớp từng giai đoạn (tính khoảng cách từ ${learnerLocation.district})`}
                  </h4>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {t.careerStageCustomizeHint}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {roadmap.stages.map((stage, idx) => {
                  const coursesForStage = stageCoursesMap[idx] || [];
                  return (
                    <div
                      key={stage.stageNumber}
                      className="border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h5 className="font-serif text-base font-bold text-[#0F172A]">
                          {stage.title}
                        </h5>
                        <span className="font-mono text-xs font-semibold text-[#0B3B8C] tabular-nums">
                          {stage.duration} · {coursesForStage.length}{' '}
                          {lang === 'en' ? 'matched courses' : 'khóa phù hợp'}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                        {stage.objective}
                      </p>
                      <p className="text-xs text-[#0B3B8C] font-medium mt-1.5">
                        {lang === 'en' ? 'Target skills:' : 'Đầu ra kỹ năng:'}{' '}
                        {stage.skillsGained.join(' · ')}
                      </p>

                      {/* Selectable Live Courses with Real Official Logos */}
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                        {coursesForStage.map((course) => {
                          const isChecked = activeSelectedSet.has(course.id);
                          return (
                            <div
                              key={course.id}
                              className={`bg-white border rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                                isChecked
                                  ? 'border-[#0B3B8C] ring-1 ring-[#0B3B8C]/15'
                                  : 'border-[#E2E8F0] opacity-80 hover:opacity-100'
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => toggleCourseInRoadmap(course.id)}
                                  aria-pressed={isChecked}
                                  title={
                                    isChecked
                                      ? 'Bỏ khóa này khỏi lộ trình'
                                      : 'Thêm khóa này vào lộ trình'
                                  }
                                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                    isChecked
                                      ? 'bg-[#0B3B8C] border-[#0B3B8C] text-white'
                                      : 'bg-white border-[#CBD5E1] text-transparent hover:border-[#0B3B8C]'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] tabular-nums">
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B3B8C] truncate">
                                      <InstitutionLogo
                                        institution={course.institution}
                                        size="xs"
                                      />
                                      <span className="truncate">
                                        {course.institution?.shortName || course.campusName}
                                      </span>
                                    </span>
                                    <span className="font-mono font-semibold text-[#DC2626] shrink-0">
                                      {formatDistanceKm(course.distanceKm, course.isOnline)}
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => onSelectCourse(course)}
                                    className="mt-1 text-left font-serif text-sm font-bold text-[#0F172A] hover:text-[#0B3B8C] leading-snug cursor-pointer"
                                  >
                                    {course.title}
                                  </button>

                                  <div className="mt-1 text-xs text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3 h-3" />
                                      {course.district}, {course.city}
                                    </span>
                                    <span>·</span>
                                    <span>
                                      KG {parseDateParts(course.startDate).fullDisplay}
                                    </span>
                                    <span>·</span>
                                    <span>{course.duration}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2 pl-7">
                                <span className="font-mono text-xs font-bold text-[#DC2626] tabular-nums">
                                  {formatVnd(course.tuitionVnd)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSelectCourse(course)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                                >
                                  {t.careerViewCourse} <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Job Openings Directly Linked to This Roadmap */}
            {liveSummary.matchingJobs.length > 0 && (
              <div className="pt-4 border-t border-[#E2E8F0]">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h4 className="font-serif text-lg font-bold text-[#0F172A]">
                    {t.careerMatchingJobsTitle} ({liveSummary.matchingJobs.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('jobs')}
                    className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                  >
                    {lang === 'en'
                      ? 'Explore all live hiring openings →'
                      : 'Xem toàn bộ bảng tin tuyển dụng →'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {liveSummary.matchingJobs.slice(0, 4).map((job) => {
                    const adjJobSalary = adjustSalaryRange(
                      [job.salaryMinM, job.salaryMaxM],
                      { city: 'Tất cả', hasEnglishCert }
                    );
                    return (
                      <div
                        key={job.id}
                        className="p-4 bg-[#FAFBFD] border border-[#E2E8F0] rounded-lg flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#0B3B8C] inline-flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5 shrink-0" />
                              {job.company}
                            </span>
                            <span className="font-mono font-bold text-[#DC2626] tabular-nums">
                              {formatSalaryRangeM(adjJobSalary[0], adjJobSalary[1], 'tr/tháng')}
                            </span>
                          </div>
                          <h5 className="font-serif text-sm font-bold text-[#0F172A] mt-1">
                            {job.title}
                          </h5>
                          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                            {job.city} · {job.workMode} · {job.level} · Tuyển {job.openSlots} nhân sự
                          </p>
                          <p className="text-xs text-[#334155] mt-1.5">
                            Kỹ năng: {job.requiredSkills.join(' · ')}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                          <span className="text-[#15803D] font-semibold tabular-nums">
                            Khớp {liveSummary.skillCoveragePercent}% sau lộ trình
                          </span>
                          <span className="text-[#64748B]">
                            Đăng {job.postedDaysAgo} ngày trước
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================
          SUB-TAB 2: DYNAMIC REGIONAL SALARY & HIRING MATRIX (12 ROLES)
         ======================================================================== */}
      {activeSubTab === 'market' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
            {industries.map((ind) => {
              const active = industryFilter === ind;
              return (
                <button
                  key={ind}
                  type="button"
                  onClick={() => setIndustryFilter(ind)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white font-semibold'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0B3B8C]'
                  }`}
                >
                  {ind === 'Tất cả' && lang === 'en' ? 'All industries' : ind}
                </button>
              );
            })}
          </div>

          {/* Mobile Compact Cards */}
          <div className="md:hidden divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            {dynamicBenchmarks.map((item) => (
              <div key={item.row.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#0B3B8C] font-semibold">{item.row.industry}</span>
                  <span className="font-mono font-bold text-[#15803D] inline-flex items-center gap-1 tabular-nums">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {item.row.demandGrowth} ({item.row.demandLevel})
                  </span>
                </div>
                <h3 className="font-serif text-base font-bold text-[#0F172A]">
                  {item.row.roleTitle}
                </h3>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
                  <div className="bg-[#F8FAFC] p-2 border border-[#E2E8F0] rounded">
                    <div className="text-[10px] text-[#64748B]">Junior</div>
                    <div className="font-mono font-semibold text-[#0F172A]">
                      {item.juniorText}
                    </div>
                  </div>
                  <div className="bg-[#F8FAFC] p-2 border border-[#E2E8F0] rounded">
                    <div className="text-[10px] text-[#64748B]">3–5 năm</div>
                    <div className="font-mono font-semibold text-[#0B3B8C]">
                      {item.midText}
                    </div>
                  </div>
                  <div className="bg-[#F8FAFC] p-2 border border-[#E2E8F0] rounded">
                    <div className="text-[10px] text-[#64748B]">Quản lý</div>
                    <div className="font-mono font-bold text-[#DC2626]">
                      {item.mgrText}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#475569]">
                  {item.row.topSkills.join(' · ')}
                </p>
                <div className="pt-2 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[#64748B]">
                    {item.matchedCoursesCount} khóa đang mở · từ{' '}
                    {item.lowestTuition > 0 ? formatVnd(item.lowestTuition) : 'Liên hệ'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.row.relatedRoadmapId) {
                        setSelectedRoadmapId(item.row.relatedRoadmapId);
                        setActiveSubTab('roadmap');
                      } else {
                        onFilterByCategory(item.row.recommendedCategoryId);
                      }
                    }}
                    className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                  >
                    Xem lộ trình &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Editorial Matrix */}
          <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#0B3B8C] text-xs font-semibold text-[#334155]">
                  <th className="py-3 px-4">
                    {lang === 'en' ? 'Role & Required Skills' : 'Vị trí & Kỹ năng tuyển dụng'}
                  </th>
                  <th className="py-3 px-4">Junior (0–2y)</th>
                  <th className="py-3 px-4">Mid (3–5y)</th>
                  <th className="py-3 px-4">Lead / Manager</th>
                  <th className="py-3 px-4">
                    {lang === 'en' ? 'Demand & Hiring' : 'Nhu cầu & Tuyển dụng'}
                  </th>
                  <th className="py-3 px-4 text-right">
                    {lang === 'en' ? 'Matched Courses' : 'Khóa học khớp'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {dynamicBenchmarks.map((item) => (
                  <tr key={item.row.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-[#0F172A]">{item.row.roleTitle}</div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        {item.row.industry} · {item.row.topSkills.join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      {item.juniorText}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B3B8C] tabular-nums whitespace-nowrap">
                      {item.midText}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#DC2626] tabular-nums whitespace-nowrap">
                      {item.mgrText}
                    </td>
                    <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#15803D] inline-flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {item.row.demandGrowth} · {item.row.demandLevel}
                      </div>
                      <div className="text-[#64748B] mt-0.5">
                        {item.row.openJobsEstimate}
                        {item.liveJobsCount > 0 ? ` · ${item.liveJobsCount} suất đang mở` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                      <div className="text-xs font-semibold text-[#0F172A]">
                        {item.matchedCoursesCount}{' '}
                        {lang === 'en' ? 'active courses' : 'khóa đang tuyển'}
                      </div>
                      <div className="mt-0.5 flex items-center justify-end gap-2.5 text-xs">
                        {item.row.relatedRoadmapId && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRoadmapId(item.row.relatedRoadmapId!);
                              setActiveSubTab('roadmap');
                            }}
                            className="font-semibold text-[#DC2626] hover:underline cursor-pointer"
                          >
                            Lộ trình
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onFilterByCategory(item.row.recommendedCategoryId)}
                          className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                        >
                          Xem khóa &rarr;
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================
          SUB-TAB 3: LIVE HIRING OPENINGS DIRECTLY MATCHED TO ACTIVE COURSES
         ======================================================================== */}
      {activeSubTab === 'jobs' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
            {jobIndustries.map((ind) => {
              const active = jobIndustryFilter === ind;
              return (
                <button
                  key={ind}
                  type="button"
                  onClick={() => setJobIndustryFilter(ind)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white font-semibold'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0B3B8C]'
                  }`}
                >
                  {ind === 'Tất cả' && lang === 'en' ? 'All sectors' : ind}
                </button>
              );
            })}
          </div>

          {filteredLiveJobs.length === 0 ? (
            <div className="p-8 bg-white border border-[#E2E8F0] rounded-xl text-center text-sm text-[#64748B]">
              {lang === 'en'
                ? 'No live openings match this region and industry yet. Try selecting Nationwide.'
                : 'Chưa có tin tuyển dụng khớp đồng thời khu vực và ngành này. Hãy chọn Toàn quốc để xem thêm.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredLiveJobs.map(({ job, salaryText, matchedCourses }) => (
                <article
                  key={job.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs text-[#64748B]">
                        <span className="font-semibold text-[#0B3B8C]">{job.company}</span>
                        <span> · </span>
                        <span>{job.city}</span>
                        <span> · </span>
                        <span>{job.workMode}</span>
                        {job.urgent && (
                          <>
                            <span> · </span>
                            <span className="font-semibold text-[#DC2626]">
                              {lang === 'en' ? 'Urgent' : 'Tuyển gấp'}
                            </span>
                          </>
                        )}
                      </div>
                      <span className="font-mono text-sm font-bold text-[#DC2626] tabular-nums shrink-0">
                        {salaryText}
                      </span>
                    </div>

                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] mt-1.5 leading-snug">
                      {job.title}
                    </h3>

                    <p className="text-xs text-[#475569] mt-1 tabular-nums">
                      {job.level} · {job.companySector} ·{' '}
                      <strong className="text-[#0F172A]">
                        {job.openSlots} {lang === 'en' ? 'openings' : 'vị trí'}
                      </strong>{' '}
                      · {job.postedDaysAgo} {lang === 'en' ? 'days ago' : 'ngày trước'}
                    </p>

                    <p className="text-xs text-[#334155] mt-2 leading-relaxed">
                      <strong className="text-[#0F172A]">
                        {lang === 'en' ? 'Required skills:' : 'Kỹ năng yêu cầu:'}
                      </strong>{' '}
                      {job.requiredSkills.join(' · ')}
                    </p>
                  </div>

                  {/* Dynamically Matched Real Courses Closing This Job's Skill Gap */}
                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0B3B8C]">
                        {t.careerJobsMatchedCourses}
                      </span>
                      {job.relatedRoadmapId && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoadmapId(job.relatedRoadmapId!);
                            setActiveSubTab('roadmap');
                          }}
                          className="font-semibold text-[#DC2626] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          {lang === 'en' ? 'Open roadmap' : 'Mở lộ trình'} &rarr;
                        </button>
                      )}
                    </div>

                    <div className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-lg bg-[#FAFBFD]">
                      {matchedCourses.map((course) => (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="w-full text-left px-3 py-2 hover:bg-white transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <InstitutionLogo institution={course.institution} size="xs" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#0F172A] truncate">
                                {course.title}
                              </div>
                              <div className="text-[11px] text-[#64748B] truncate tabular-nums">
                                {course.institution?.shortName} · {course.district} ·{' '}
                                {formatDistanceKm(course.distanceKm, course.isOnline)}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#0B3B8C] tabular-nums shrink-0">
                            {formatVnd(course.tuitionVnd)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
