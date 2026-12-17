import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitCompare,
  MapPin,
  RotateCcw,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { PROGRAM_TYPE_LABELS } from '../data/educationData';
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

const DEFAULT_VISIBLE_COURSES = 6;
const DEFAULT_VISIBLE_INSTITUTIONS = 5;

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
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [showAllInstitutions, setShowAllInstitutions] = useState(false);

  const featuredCourses = allCoursesWithDistance
    .filter((c) => c.featured || c.mostViewed)
    .slice(0, 2);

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
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pb-8 sm:pb-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Editorial Course Listing Column (8 cols) */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b-2 border-[#0B3B8C]">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A]">
                Khóa học sắp khai giảng
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Hiển thị{' '}
                <strong className="font-semibold text-[#0F172A] tabular-nums">
                  {visibleCourses.length}/{courses.length}
                </strong>{' '}
                khóa học · tính từ {learnerLocation.label}
                {activeCategoryName ? ` · Ngành: ${activeCategoryName}` : ''}
                {selectedSubcategory ? ` (${selectedSubcategory})` : ''}
                {activeInstitutionName ? ` · Cơ sở: ${activeInstitutionName}` : ''}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa bộ lọc
              </button>
            )}
          </div>

          {courses.length === 0 ? (
            <div className="mt-4 bg-white border border-[#E2E8F0] rounded-xl p-8 sm:p-10 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <h3 className="font-serif text-xl font-bold text-[#0F172A]">
                Chưa có khóa học phù hợp trong phạm vi lọc hiện tại
              </h3>
              <p className="text-sm text-[#475569] mt-2 max-w-md mx-auto">
                Thử mở rộng bán kính khoảng cách lên 10 km, chuyển sang khu vực khác hoặc đặt lại bộ lọc để xem toàn bộ lịch khai giảng.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors cursor-pointer"
              >
                Hiển thị tất cả khóa học
              </button>
            </div>
          ) : (
            <div className="mt-4 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="divide-y divide-[#E2E8F0]">
                {visibleCourses.map((course) => {
                  const dateParts = parseDateParts(course.startDate);
                  const isSaved = savedCourseIds.includes(course.id);
                  const isNearby = !course.isOnline && course.distanceKm <= 3.5;

                  return (
                    <article
                      key={course.id}
                      className="p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors duration-150"
                    >
                      <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-5">
                        {/* Crisp Calendar Date Block */}
                        <div className="flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 shrink-0">
                          <div className="w-16 sm:w-[68px] border border-[#CBD5E1] rounded-lg bg-[#F8FAFC] text-center overflow-hidden shrink-0">
                            <div className="bg-[#0B3B8C] text-white text-[10px] font-semibold py-0.5 tracking-wide">
                              Khai giảng
                            </div>
                            <div className="py-1.5 px-1">
                              <div className="font-serif text-xl sm:text-2xl font-bold leading-none text-[#0F172A] tabular-nums">
                                {dateParts.day}
                              </div>
                              <div className="font-mono text-[11px] text-[#475569] mt-0.5 tabular-nums">
                                {dateParts.monthYear}
                              </div>
                            </div>
                          </div>

                          <div className="sm:mt-2 text-left sm:text-center tabular-nums">
                            <div
                              className={`font-mono text-xs font-semibold ${
                                isNearby
                                  ? 'text-[#DC2626]'
                                  : course.isOnline
                                  ? 'text-[#0B3B8C]'
                                  : 'text-[#0F172A]'
                              }`}
                            >
                              {formatDistanceKm(course.distanceKm, course.isOnline)}
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              {estimateCommuteText(course.distanceKm, course.isOnline)}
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
                                <span>{PROGRAM_TYPE_LABELS[course.programType]}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{course.subcategory}</span>
                                {isNearby && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-semibold text-[#DC2626]">
                                      Rất gần bạn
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
                                    ? `Bỏ so sánh ${course.title}`
                                    : `So sánh ${course.title}`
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
                                    ? 'Đã chọn'
                                    : 'So sánh'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleSave(course.id)}
                                aria-label={
                                  isSaved
                                    ? `Bỏ lưu ${course.title}`
                                    : `Lưu khóa học ${course.title}`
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

                          {/* Institution & Location line */}
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475569]">
                            <button
                              type="button"
                              onClick={() => onOpenSchoolSubpage(course.institutionId)}
                              className="font-semibold text-[#0F172A] hover:text-[#0B3B8C] hover:underline cursor-pointer text-left"
                            >
                              {course.institution?.name || course.campusName}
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
                              <dt className="text-[#64748B]">Lịch học &amp; Thời lượng</dt>
                              <dd className="font-medium text-[#0F172A] mt-0.5">
                                {course.scheduleText} ({course.duration})
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#64748B]">Văn bằng / Chứng chỉ</dt>
                              <dd className="font-medium text-[#0F172A] mt-0.5 line-clamp-1">
                                {course.certificateName}
                              </dd>
                            </div>
                            <div className="sm:text-right">
                              <dt className="text-[#64748B]">Học phí niêm yết</dt>
                              <dd className="font-mono text-sm font-semibold text-[#DC2626] mt-0.5 tabular-nums">
                                {formatVnd(course.tuitionVnd)}
                              </dd>
                            </div>
                          </dl>

                          {/* Quiet Footer Metadata + Action */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                              <span>Mã: {course.code}</span>
                              <span aria-hidden="true">·</span>
                              <span>Còn {course.seatsLeft} chỗ</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#475569]">
                                <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                                {course.rating.toFixed(1)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectCourse(course)}
                              className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Xem chi tiết &amp; Đăng ký &rarr;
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
                        Thu gọn danh sách khóa học
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        Xem thêm {remainingCoursesCount} khóa học sắp khai giảng
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Editorial Sidebar (4 cols): Compact Featured + Institutions + Categories */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Featured Courses (2 compact highlights) */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-baseline justify-between pb-2.5 border-b-2 border-[#0B3B8C]">
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                Khóa học tiêu điểm
              </h3>
              <span className="text-xs text-[#64748B]">Nổi bật tuần</span>
            </div>

            <div className="divide-y divide-[#E2E8F0] mt-2">
              {featuredCourses.map((course, index) => {
                const imgFailed = failedImages[course.id];
                return (
                  <div key={course.id} className="py-3.5 first:pt-1.5 last:pb-0">
                    {course.image && (
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="block w-full aspect-[16/9] bg-[#EEF2F7] rounded-lg overflow-hidden mb-2.5 cursor-pointer"
                      >
                        {!imgFailed ? (
                          <img
                            src={course.image}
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
                    )}

                    <p className="text-[11px] text-[#64748B] tabular-nums">
                      {index === 0 ? 'Tiêu điểm' : 'Xem nhiều nhất'} ·{' '}
                      {formatDistanceKm(course.distanceKm, course.isOnline)}
                    </p>

                    <h4 className="font-serif text-sm sm:text-base font-bold text-[#0F172A] mt-0.5 leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-left hover:text-[#0B3B8C] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </button>
                    </h4>

                    <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#475569]">{course.duration}</span>
                      <span className="font-mono font-semibold text-[#DC2626]">
                        {formatVnd(course.tuitionVnd)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Partner Institutions Directory (Top 5 nearest + toggle) */}
          <div
            id="institutions"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-baseline justify-between pb-2.5 border-b-2 border-[#0B3B8C]">
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                Trường &amp; Trung tâm gần bạn
              </h3>
              <span className="text-xs text-[#64748B] tabular-nums">
                {sortedInstitutions.length} đơn vị
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {visibleInstitutions.map((inst) => {
                const isSelected = selectedInstitutionId === inst.id;
                return (
                  <div
                    key={inst.id}
                    className={`w-full p-2.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-[#0B3B8C] bg-[#EEF4FF]/60'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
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
                        <div
                          className="w-9 h-9 rounded-md border flex items-center justify-center font-serif text-[11px] font-bold tracking-tight shrink-0"
                          style={{
                            borderColor: inst.emblemAccent,
                            color: isSelected ? '#FFFFFF' : inst.emblemAccent,
                            backgroundColor: isSelected ? inst.emblemAccent : '#F8FAFC',
                          }}
                        >
                          {inst.monogram}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                            {inst.shortName}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">
                            {inst.district} · {inst.courseCount} khóa
                          </div>
                        </div>
                      </button>

                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-mono text-[11px] font-semibold text-[#0B3B8C]">
                          {formatDistanceKm(inst.distanceKm)}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSchoolSubpage(inst.id)}
                          className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                        >
                          Trang trường <ExternalLink className="w-2.5 h-2.5" />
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
                className="mt-3 w-full min-h-[36px] py-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
              >
                {showAllInstitutions
                  ? 'Thu gọn danh sách trường'
                  : `Xem tất cả ${sortedInstitutions.length} trường đối tác`}
              </button>
            )}
          </div>

          {/* Quick Category Jump Index */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-baseline justify-between pb-2.5 border-b-2 border-[#0B3B8C]">
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                Ngành đào tạo nhanh
              </h3>
            </div>
            <ul className="mt-2 divide-y divide-[#E2E8F0] text-xs sm:text-sm">
              {categories.slice(0, 7).map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(active ? 'all' : cat.id, '')}
                      className={`w-full py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'text-[#DC2626] font-semibold'
                          : 'text-[#0F172A] hover:text-[#0B3B8C]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-[#64748B] tabular-nums">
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
