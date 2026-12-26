import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitCompare,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Star,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
const EducationMap360 = lazy(() => import('./EducationMap360'));
import { useLanguage } from '../i18n/LanguageContext';
import { localizeProgramTypeLabel } from '../i18n/localizedText';
import {
  CategoryGroup,
  CourseProgram,
  Institution,
  LearnerLocation,
} from '../types/education';
import {
  calculateDistanceKm,
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { getRemainingSeats } from '../utils/catalogCounting';
import InstitutionLogo, { resolveCourseImage } from './InstitutionLogo';

export interface CourseWithDistance extends CourseProgram {
  distanceKm: number;
  institution?: Institution;
}

interface CourseBoardProps {
  courses: CourseWithDistance[];
  allCoursesWithDistance: CourseWithDistance[];
  institutions: Institution[];
  categories: CategoryGroup[];
  learnerLocation: LearnerLocation;
  savedCourseIds: string[];
  compareCourseIds: string[];
  onToggleSave: (courseId: string) => void;
  onToggleCompare: (courseId: string) => void;
  onSelectCourse: (course: CourseWithDistance) => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
  selectedInstitutionId: string;
  onSelectInstitutionId: (id: string) => void;
  selectedCategoryId: string;
  selectedSubcategory: string;
  onSelectCategory: (catId: string, sub?: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const DEFAULT_VISIBLE_COURSES = 4;
const DEFAULT_VISIBLE_INSTITUTIONS = 4;

export default function CourseBoard({
  courses,
  allCoursesWithDistance,
  institutions,
  categories,
  learnerLocation,
  savedCourseIds,
  compareCourseIds,
  onToggleSave,
  onToggleCompare,
  onSelectCourse,
  onOpenSchoolSubpage,
  selectedInstitutionId,
  onSelectInstitutionId,
  selectedCategoryId,
  selectedSubcategory,
  onSelectCategory,
  hasActiveFilters,
  onResetFilters,
}: CourseBoardProps) {
  const { lang, tn } = useLanguage();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [showAllInstitutions, setShowAllInstitutions] = useState(false);
  const [showMap360, setShowMap360] = useState(false);

  const featuredCourses = allCoursesWithDistance
    .filter((c) => c.featured)
    .slice(0, 1);

  const sortedInstitutions = [...institutions]
    .map((inst) => ({
      ...inst,
      distanceKm: calculateDistanceKm(
        learnerLocation.lat,
        learnerLocation.lng,
        inst.lat,
        inst.lng
      ),
      courseCount: allCoursesWithDistance.filter((c) => c.institutionId === inst.id)
        .length,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const visibleCourses =
    hasActiveFilters || showAllCourses
      ? courses
      : courses.slice(0, DEFAULT_VISIBLE_COURSES);
  const remainingCoursesCount = Math.max(0, courses.length - visibleCourses.length);

  const visibleInstitutions = showAllInstitutions
    ? sortedInstitutions
    : sortedInstitutions.slice(0, DEFAULT_VISIBLE_INSTITUTIONS);

  const activeCategoryName =
    selectedCategoryId !== 'all'
      ? categories.find((c) => c.id === selectedCategoryId)?.name
      : null;
  const activeInstitutionName =
    selectedInstitutionId !== 'all'
      ? institutions.find((i) => i.id === selectedInstitutionId)?.shortName
      : null;

  return (
    <section
      id="courses-board"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pb-4"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Editorial Course Listing Column (8 cols) */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#0B3B8C]">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
                {tn('courses.upcomingTitle')}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {tn('courses.showingCount', {
                  shown: visibleCourses.length,
                  total: courses.length,
                })}{' '}
                · {learnerLocation.label}
                {activeCategoryName ? ` · ${tn('courses.filterCategory')}: ${activeCategoryName}` : ''}
                {selectedSubcategory ? ` (${selectedSubcategory})` : ''}
                {activeInstitutionName ? ` · ${tn('courses.filterSchool')}: ${activeInstitutionName}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowMap360((prev) => !prev)}
                aria-expanded={showMap360}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showMap360
                    ? 'bg-[#0B3B8C] border-[#0B3B8C] text-white'
                    : 'bg-white border-[#CBD5E1] text-[#0B3B8C] hover:bg-[#EEF4FF]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                {showMap360 ? tn('courses.closeMap360') : tn('courses.openMap360')}
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {tn('common.resetFilters')}
                </button>
              )}
            </div>
          </div>

          {showMap360 && (
            <div className="mt-3">
              <Suspense
                fallback={
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#64748B]">
                    {tn('courses.mapLoading')}
                  </div>
                }
              >
                <EducationMap360
                  institutions={institutions}
                  courses={courses}
                  learnerLocation={learnerLocation}
                  onSelectInstitution={(id) => onSelectInstitutionId(id)}
                  onOpenSchoolSubpage={onOpenSchoolSubpage}
                  onSelectCourse={onSelectCourse}
                  onClose={() => setShowMap360(false)}
                />
              </Suspense>
            </div>
          )}

          {courses.length === 0 ? (
            <div className="mt-3 editorial-panel rounded-xl p-7 text-center">
              <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                {tn('courses.emptyTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] mt-1.5 max-w-md mx-auto">
                {tn('courses.emptyHint')}
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg transition-colors cursor-pointer"
              >
                {tn('common.viewAll')}
              </button>
            </div>
          ) : (
            <div className="mt-3 editorial-panel rounded-xl overflow-hidden">
              <div className="divide-y divide-[#F1F5F9]">
                {visibleCourses.map((course) => {
                  const dateParts = parseDateParts(course.startDate, lang);
                  const isSaved = savedCourseIds.includes(course.id);
                  const isNearby = !course.isOnline && course.distanceKm <= 3.5;
                  const coursePhoto = resolveCourseImage(course, course.institution);

                  return (
                    <article
                      key={course.id}
                      className="p-3.5 sm:p-4 hover:bg-[#F8FAFC] transition-colors duration-150"
                    >
                      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                        {/* Crisp Calendar Date + Authentic Photo Column */}
                        <div className="flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2 shrink-0 sm:w-[116px]">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="w-24 sm:w-full aspect-[16/10] rounded-lg overflow-hidden bg-[#EEF2F7] border border-[#E2E8F0] shrink-0 cursor-pointer"
                          >
                            <img
                              src={coursePhoto}
                              alt={course.title}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-200"
                            />
                          </button>

                          <div className="flex-1 sm:flex-none flex sm:flex-col items-center sm:items-stretch justify-between gap-2">
                            <div className="flex items-center justify-between gap-1.5 px-2 py-1 border border-[#E2E8F0] rounded-md bg-[#F8FAFC] text-xs tabular-nums">
                              <span className="text-[10px] font-semibold text-[#0B3B8C] uppercase">
                                {lang === 'en' ? 'ST' : 'KG'}
                              </span>
                              <span className="font-mono font-bold text-[#0F172A]">
                                {lang === 'en' ? `${dateParts.day} ${dateParts.monthYear.slice(0, 3)}` : `${dateParts.day}/${dateParts.monthYear.slice(0, 2)}`}
                              </span>
                            </div>

                            <div className="text-right sm:text-center tabular-nums">
                              <div
                                className={`font-mono text-xs font-semibold ${
                                  isNearby
                                    ? 'text-[#DC2626]'
                                    : course.isOnline
                                    ? 'text-[#0B3B8C]'
                                    : 'text-[#0F172A]'
                                }`}
                              >
                                {formatDistanceKm(course.distanceKm, course.isOnline, lang)}
                              </div>
                              <div className="text-[11px] text-[#64748B]">
                                {estimateCommuteText(course.distanceKm, course.isOnline, lang)}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Main Course Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs text-[#64748B] mb-1">
                                <span className="font-semibold text-[#0B3B8C]">
                                  {course.trainingSystem}
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span>{localizeProgramTypeLabel(course.programType, lang)}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{course.subcategory}</span>
                                {isNearby && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-semibold text-[#DC2626]">
                                      {lang === 'en' ? 'Very close' : 'Rất gần bạn'}
                                    </span>
                                  </>
                                )}
                              </p>

                              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                                <button
                                  type="button"
                                  onClick={() => onSelectCourse(course)}
                                  className="text-left hover:text-[#0B3B8C] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B3B8C]"
                                >
                                  {course.title}
                                </button>
                              </h3>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleCompare(course.id)}
                                aria-label={
                                  compareCourseIds.includes(course.id)
                                    ? `${tn('common.compared')} ${course.title}`
                                    : `${tn('common.compare')} ${course.title}`
                                }
                                className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                                  compareCourseIds.includes(course.id)
                                    ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                                    : 'border-[#E2E8F0] text-[#475569] hover:text-[#0B3B8C] hover:border-[#0B3B8C]'
                                }`}
                              >
                                <GitCompare className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                  {compareCourseIds.includes(course.id)
                                    ? tn('common.compared')
                                    : tn('common.compare')}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleSave(course.id)}
                                aria-label={
                                  isSaved
                                    ? `${tn('courses.removeSaved')} ${course.title}`
                                    : `${tn('courses.saveCourse')} ${course.title}`
                                }
                                className={`min-h-[36px] min-w-[36px] flex items-center justify-center p-2 rounded-lg transition-colors shrink-0 cursor-pointer ${
                                  isSaved
                                    ? 'text-[#DC2626] bg-[#FEF2F2]'
                                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#EEF2F7]'
                                }`}
                              >
                                {isSaved ? (
                                  <BookmarkCheck className="w-4 h-4" />
                                ) : (
                                  <Bookmark className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Institution & Location line with real official logo */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
                            <button
                              type="button"
                              onClick={() => onOpenSchoolSubpage(course.institutionId)}
                              className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] hover:text-[#0B3B8C] hover:underline cursor-pointer text-left"
                            >
                              <InstitutionLogo institution={course.institution} size="xs" />
                              <span>{course.institution?.name || course.campusName}</span>
                            </button>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#64748B]">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {course.address}, {course.city}
                            </span>
                          </div>

                          <p className="mt-2 text-xs sm:text-sm text-[#475569] leading-relaxed line-clamp-2">
                            {course.summary}
                          </p>

                          {/* Structured Specification Row */}
                          <dl className="mt-3 pt-2.5 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs">
                            <div>
                              <dt className="text-[#64748B]">
                                {lang === 'en' ? 'Schedule & Duration' : 'Lịch học & Thời lượng'}
                              </dt>
                              <dd className="font-medium text-[#0F172A] mt-0.5">
                                {course.scheduleText} ({course.duration})
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#64748B]">{tn('courses.certificateLabel')}</dt>
                              <dd className="font-medium text-[#0F172A] mt-0.5 line-clamp-1">
                                {course.certificateName}
                              </dd>
                            </div>
                            <div className="sm:text-right">
                              <dt className="text-[#64748B]">{tn('courses.tuitionLabel')}</dt>
                              <dd className="font-mono text-sm font-semibold text-[#DC2626] mt-0.5 tabular-nums">
                                {formatVnd(course.tuitionVnd, lang)}
                              </dd>
                            </div>
                          </dl>

                          {/* Quiet Footer Metadata + Action */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                              <span>{lang === 'en' ? 'Code' : 'Mã'}: {course.code}</span>
                              <span aria-hidden="true">·</span>
                              <span>{getRemainingSeats(course).label}</span>
                              {(course.reviewCount || 0) > 0 && course.rating > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 text-[#475569]">
                                    <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                                    {course.rating.toFixed(1)}
                                  </span>
                                </>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectCourse(course)}
                              className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {tn('courses.viewAndConsult')} &rarr;
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Clean Pagination Footer when not filtering */}
              {!hasActiveFilters && courses.length > DEFAULT_VISIBLE_COURSES && (
                <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllCourses((prev) => !prev)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B3B8C] bg-white hover:bg-[#EEF4FF] border border-[#CBD5E1] rounded-lg transition-colors cursor-pointer"
                  >
                    {showAllCourses ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        {tn('courses.collapseList')}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        {tn('courses.showMoreCount', { count: remainingCoursesCount })}
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Editorial Sidebar (4 cols): Compact Featured + Institutions + Categories */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Featured Course (1 crisp highlight) */}
          <div className="editorial-panel rounded-xl p-3.5 sm:p-4">
            <div className="flex items-baseline justify-between pb-2 border-b border-[#0B3B8C]">
              <h3 className="font-serif text-[15px] font-bold text-[#0F172A]">
                {tn('courses.featuredBadge')}
              </h3>
              <span className="text-[11px] text-[#94A3B8]">{lang === 'en' ? 'Weekly pick' : 'Nổi bật tuần'}</span>
            </div>

            <div className="divide-y divide-[#F1F5F9] mt-2">
              {featuredCourses.map((course) => {
                const imgFailed = failedImages[course.id];
                const featuredPhoto = resolveCourseImage(course, course.institution);
                return (
                  <div key={course.id} className="pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course)}
                      className="block w-full aspect-[16/9] bg-[#EEF2F7] rounded-lg overflow-hidden mb-2 cursor-pointer"
                    >
                      {!imgFailed ? (
                        <img
                          src={featuredPhoto}
                          alt={course.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [course.id]: true }))
                          }
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#64748B]">
                          {course.title}
                        </div>
                      )}
                    </button>

                    <p className="text-[11px] text-[#64748B] tabular-nums">
                      {tn('courses.featuredBadge')} · {formatDistanceKm(course.distanceKm, course.isOnline, lang)}
                    </p>

                    <h4 className="font-serif text-sm font-bold text-[#0F172A] mt-0.5 leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-left hover:text-[#0B3B8C] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </button>
                    </h4>

                    <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#64748B]">{course.duration}</span>
                      <span className="font-mono font-semibold text-[#DC2626]">
                        {formatVnd(course.tuitionVnd, lang)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Partner Institutions Directory */}
          <div
            id="institutions"
            className="editorial-panel rounded-xl p-3.5 sm:p-4"
          >
            <div className="flex items-baseline justify-between pb-2 border-b border-[#0B3B8C]">
              <h3 className="font-serif text-[15px] font-bold text-[#0F172A]">
                {tn('institutions.nearbyTitle')}
              </h3>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                {sortedInstitutions.length}
              </span>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {visibleInstitutions.map((inst) => {
                const isSelected = selectedInstitutionId === inst.id;
                return (
                  <div
                    key={inst.id}
                    className={`w-full p-2 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-[#0B3B8C] bg-[#EEF4FF]/60'
                        : 'border-[#F1F5F9] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectInstitutionId(isSelected ? 'all' : inst.id)
                        }
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <InstitutionLogo
                          institution={inst}
                          size="sm"
                          selected={isSelected}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#0F172A] truncate">
                            {inst.shortName}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">
                            {inst.district} · {tn('institutions.coursesCount', { count: inst.courseCount })}
                          </div>
                        </div>
                      </button>

                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-mono text-[11px] font-semibold text-[#0B3B8C]">
                          {formatDistanceKm(inst.distanceKm, false, lang)}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSchoolSubpage(inst.id)}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                        >
                          {tn('institutions.viewProfile')} <ExternalLink className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {sortedInstitutions.length > DEFAULT_VISIBLE_INSTITUTIONS && (
              <button
                type="button"
                onClick={() => setShowAllInstitutions((prev) => !prev)}
                className="mt-2.5 w-full min-h-[34px] py-1 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E5E7EB] rounded-lg transition-colors cursor-pointer"
              >
                {showAllInstitutions
                  ? tn('institutions.collapseSchools')
                  : tn('institutions.showAllSchools', { count: sortedInstitutions.length })}
              </button>
            )}
          </div>

          {/* Quick Category Jump Index */}
          <div className="editorial-panel rounded-xl p-3.5 sm:p-4">
            <div className="flex items-baseline justify-between pb-2 border-b border-[#0B3B8C]">
              <h3 className="font-serif text-[15px] font-bold text-[#0F172A]">
                {tn('courses.filterCategory')}
              </h3>
            </div>
            <ul className="mt-1.5 divide-y divide-[#F1F5F9] text-xs">
              {categories.slice(0, 6).map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(active ? 'all' : cat.id, '')}
                      className={`w-full py-1.5 text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'text-[#DC2626] font-semibold'
                          : 'text-[#334155] hover:text-[#0B3B8C]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[11px] text-[#94A3B8] tabular-nums">
                        {
                          allCoursesWithDistance.filter((c) => c.categoryId === cat.id)
                            .length
                        }
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
