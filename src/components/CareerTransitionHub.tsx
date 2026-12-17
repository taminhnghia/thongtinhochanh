import {
  ArrowRight,
  BookmarkPlus,
  Briefcase,
  CheckCircle2,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CAREER_ROADMAPS,
  MARKET_SALARY_BENCHMARKS,
} from '../data/careerMarketData';
import { LearnerLocation } from '../types/education';
import { formatDistanceKm, formatVnd, parseDateParts } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface CareerTransitionHubProps {
  allCourses: CourseWithDistance[];
  learnerLocation: LearnerLocation;
  onSelectCourse: (course: CourseWithDistance) => void;
  onSaveCourseIds: (courseIds: string[]) => void;
  onFilterByCategory: (categoryId: string) => void;
}

export default function CareerTransitionHub({
  allCourses,
  learnerLocation,
  onSelectCourse,
  onSaveCourseIds,
  onFilterByCategory,
}: CareerTransitionHubProps) {
  const [selectedRoadmapId, setSelectedRoadmapId] = useState(CAREER_ROADMAPS[0].id);
  const [activeSubTab, setActiveSubTab] = useState<'roadmap' | 'market'>('roadmap');
  const [industryFilter, setIndustryFilter] = useState<string>('Tất cả');
  const [savedPathToast, setSavedPathToast] = useState(false);

  const roadmap =
    CAREER_ROADMAPS.find((r) => r.id === selectedRoadmapId) || CAREER_ROADMAPS[0];

  const industries = useMemo(() => {
    const unique = Array.from(
      new Set(MARKET_SALARY_BENCHMARKS.map((m) => m.industry))
    );
    return ['Tất cả', ...unique];
  }, []);

  const filteredBenchmarks = useMemo(() => {
    if (industryFilter === 'Tất cả') return MARKET_SALARY_BENCHMARKS;
    return MARKET_SALARY_BENCHMARKS.filter((m) => m.industry === industryFilter);
  }, [industryFilter]);

  const stageCoursesMap = useMemo(() => {
    return roadmap.stages.map((stage) => {
      const matched = stage.courseIds
        .map((id) => allCourses.find((c) => c.id === id))
        .filter((c): c is CourseWithDistance => Boolean(c));
      if (matched.length > 0) return matched;
      return allCourses
        .filter((c) => c.categoryId === stage.fallbackCategoryId)
        .slice(0, 2);
    });
  }, [roadmap, allCourses]);

  const allPathCourseIds = useMemo(() => {
    return Array.from(
      new Set(stageCoursesMap.flat().map((c) => c.id))
    );
  }, [stageCoursesMap]);

  const handleSaveEntirePath = () => {
    onSaveCourseIds(allPathCourseIds);
    setSavedPathToast(true);
    setTimeout(() => setSavedPathToast(false), 3000);
  };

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
            Hoạch định Nghề nghiệp &amp; Dữ liệu Thị trường Lao động 2026–2027
          </p>
          <h2 className="font-serif text-xl sm:text-3xl font-bold text-[#0F172A]">
            Lộ trình chuyển đổi việc làm, phân tích mức lương &amp; nhu cầu tuyển dụng
          </h2>
        </div>

        {/* Sub-view Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#EEF2F7] rounded-md w-fit">
          <button
            type="button"
            onClick={() => setActiveSubTab('roadmap')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'roadmap'
                ? 'bg-white text-[#0B3B8C] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Lộ trình chuyển nghề
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('market')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'market'
                ? 'bg-white text-[#0B3B8C] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Bảng lương &amp; Nhu cầu thị trường
          </button>
        </div>
      </div>

      {/* ========================================================================
          SUB-TAB 1: INTERACTIVE CAREER TRANSITION ROADMAP
         ======================================================================== */}
      {activeSubTab === 'roadmap' && (
        <div className="mt-5 space-y-5">
          {/* Transition Selector Strip (horizontally scrollable on mobile) */}
          <div className="flex flex-nowrap lg:grid lg:grid-cols-4 gap-2.5 overflow-x-auto pb-1">
            {CAREER_ROADMAPS.map((item) => {
              const active = item.id === roadmap.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoadmapId(item.id);
                    setSavedPathToast(false);
                  }}
                  className={`min-w-[240px] lg:min-w-0 text-left p-3.5 border transition-colors cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                      : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#0B3B8C]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-medium ${
                      active ? 'text-white/80' : 'text-[#64748B]'
                    }`}
                  >
                    Từ: {item.fromRole}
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
                    <span>{item.targetSalaryM}</span>
                    <span>{item.salaryJumpPercent}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Roadmap Analytical Dossier */}
          <div className="bg-white border border-[#E2E8F0] p-4 sm:p-6 space-y-6">
            {/* Headline + Save Full Roadmap CTA */}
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
                <button
                  type="button"
                  onClick={handleSaveEntirePath}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  Lưu trọn lộ trình ({allPathCourseIds.length} khóa)
                </button>
                {savedPathToast && (
                  <span className="text-xs text-[#15803D] font-medium">
                    Đã lưu các khóa học vào Hồ sơ học tập!
                  </span>
                )}
              </div>
            </div>

            {/* Market Salary, Demand & ROI Telemetry Bar */}
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 p-4 bg-[#F7F9FC] border border-[#E2E8F0] tabular-nums">
              <div>
                <dt className="text-xs text-[#64748B]">Thu nhập vị trí hiện tại</dt>
                <dd className="font-mono text-sm sm:text-base font-semibold text-[#0F172A] mt-0.5">
                  {roadmap.currentSalaryM}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Mức lương vị trí mục tiêu</dt>
                <dd className="font-mono text-sm sm:text-base font-bold text-[#DC2626] mt-0.5">
                  {roadmap.targetSalaryM}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Thời gian &amp; Ngân sách dự kiến</dt>
                <dd className="text-sm sm:text-base font-bold text-[#0B3B8C] mt-0.5">
                  {roadmap.estimatedMonths} · ~{formatVnd(roadmap.estimatedBudgetVnd)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Nhu cầu tuyển dụng &amp; Hoàn vốn</dt>
                <dd className="text-xs font-semibold text-[#0F172A] mt-0.5 leading-snug">
                  {roadmap.roiPaybackNote}
                </dd>
                <dd className="text-[11px] text-[#475569] mt-0.5">
                  {roadmap.hiringVolumeNote}
                </dd>
              </div>
            </dl>

            {/* Skill Gap Analysis: Transferable vs Missing */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-[#E2E8F0] bg-[#FFFFFF]">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#0B3B8C] pb-2 border-b border-[#E2E8F0]">
                  Lợi thế kỹ năng bạn đã có sẵn ({roadmap.fromRole})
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

              <div className="p-4 border border-[#E2E8F0] bg-[#FFFFFF]">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#DC2626] pb-2 border-b border-[#E2E8F0]">
                  Khoảng trống kỹ năng cần học để đạt chuẩn {roadmap.toRole.split('(')[0].trim()}
                </h4>
                <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#0F172A]">
                  {roadmap.missingSkills.map((sk, idx) => (
                    <li
                      key={idx}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="flex items-start gap-2">
                        <span className="text-[#DC2626] font-bold">▪</span>
                        <span>{sk.name}</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                          sk.priority === 'Bắt buộc'
                            ? 'text-[#DC2626]'
                            : 'text-[#0B3B8C]'
                        }`}
                      >
                        {sk.priority}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Stage-by-Stage Curriculum Mapped to Live Portal Courses */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <h4 className="font-serif text-lg font-bold text-[#0F172A]">
                  Lộ trình khóa học đề xuất theo từng giai đoạn (tính khoảng cách từ {learnerLocation.district})
                </h4>
              </div>

              <div className="mt-4 space-y-4">
                {roadmap.stages.map((stage, idx) => {
                  const coursesForStage = stageCoursesMap[idx] || [];
                  return (
                    <div
                      key={stage.stageNumber}
                      className="border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h5 className="font-serif text-base font-bold text-[#0F172A]">
                          {stage.title}
                        </h5>
                        <span className="font-mono text-xs font-semibold text-[#0B3B8C] tabular-nums">
                          {stage.duration}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                        {stage.objective}
                      </p>
                      <p className="text-xs text-[#0B3B8C] font-medium mt-1.5">
                        Đầu ra kỹ năng: {stage.skillsGained.join(' · ')}
                      </p>

                      {/* Real Matched Courses in This Stage */}
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                        {coursesForStage.map((course) => (
                          <div
                            key={course.id}
                            className="bg-white border border-[#E2E8F0] p-3.5 flex flex-col justify-between gap-2.5 hover:border-[#0B3B8C] transition-colors"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] tabular-nums">
                                <span className="font-semibold text-[#0B3B8C] truncate">
                                  {course.institution?.shortName || course.campusName}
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
                                  {course.district}
                                </span>
                                <span>·</span>
                                <span>
                                  KG {parseDateParts(course.startDate).fullDisplay}
                                </span>
                                <span>·</span>
                                <span>{course.duration}</span>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#DC2626] tabular-nums">
                                {formatVnd(course.tuitionVnd)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectCourse(course)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                              >
                                Xem &amp; Đăng ký <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          SUB-TAB 2: VIETNAM JOB MARKET SALARY & HIRING DEMAND BENCHMARKS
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
                  className={`min-h-[36px] px-3 py-1.5 text-xs rounded border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white font-semibold'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0B3B8C]'
                  }`}
                >
                  {ind}
                </button>
              );
            })}
          </div>

          {/* Mobile Compact Salary Cards (< md) */}
          <div className="md:hidden divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0]">
            {filteredBenchmarks.map((row) => (
              <div key={row.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#0B3B8C] font-semibold">{row.industry}</span>
                  <span className="font-mono font-bold text-[#15803D] inline-flex items-center gap-1 tabular-nums">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {row.demandGrowth} ({row.demandLevel})
                  </span>
                </div>
                <h3 className="font-serif text-base font-bold text-[#0F172A]">
                  {row.roleTitle}
                </h3>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
                  <div className="bg-[#F8FAFC] p-2 border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#64748B]">Mới vào nghề</div>
                    <div className="font-mono font-semibold text-[#0F172A]">
                      {row.juniorSalaryM}
                    </div>
                  </div>
                  <div className="bg-[#F8FAFC] p-2 border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#64748B]">3–5 năm</div>
                    <div className="font-mono font-semibold text-[#0B3B8C]">
                      {row.midSalaryM}
                    </div>
                  </div>
                  <div className="bg-[#F8FAFC] p-2 border border-[#E2E8F0]">
                    <div className="text-[10px] text-[#64748B]">Trưởng phòng</div>
                    <div className="font-mono font-bold text-[#DC2626]">
                      {row.managerSalaryM}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#475569]">
                  Kỹ năng cần có: {row.topSkills.join(' · ')}
                </p>
                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="text-[#64748B] tabular-nums">
                    {row.openJobsEstimate}
                  </span>
                  <button
                    type="button"
                    onClick={() => onFilterByCategory(row.recommendedCategoryId)}
                    className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                  >
                    Tìm khóa học ngành này &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Editorial Salary & Demand Matrix (md+) */}
          <div className="hidden md:block bg-white border border-[#E2E8F0] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#0B3B8C] text-xs font-semibold text-[#334155]">
                  <th className="py-3 px-4">Vị trí &amp; Kỹ năng nhà tuyển dụng cần</th>
                  <th className="py-3 px-4">Mới vào nghề</th>
                  <th className="py-3 px-4">3–5 năm KN</th>
                  <th className="py-3 px-4">Trưởng phòng / QL</th>
                  <th className="py-3 px-4">Nhu cầu 2026–2027</th>
                  <th className="py-3 px-4 text-right">Khóa học</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filteredBenchmarks.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-[#0F172A]">{row.roleTitle}</div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        {row.industry} · {row.topSkills.join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      {row.juniorSalaryM}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B3B8C] tabular-nums whitespace-nowrap">
                      {row.midSalaryM}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#DC2626] tabular-nums whitespace-nowrap">
                      {row.managerSalaryM}
                    </td>
                    <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#15803D] inline-flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {row.demandGrowth} · {row.demandLevel}
                      </div>
                      <div className="text-[#64748B] mt-0.5">{row.openJobsEstimate}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onFilterByCategory(row.recommendedCategoryId)}
                        className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                      >
                        Xem khóa học &rarr;
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
