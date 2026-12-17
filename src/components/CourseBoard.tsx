import { Bookmark, BookmarkCheck, MapPin, RotateCcw, Star } from 'lucide-react';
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
  onToggleSave: (courseId: string) => void;
  onSelectCourse: (course: CourseWithDistance) => void;
  selectedInstitutionId: string;
  onSelectInstitutionId: (id: string) => void;
  selectedCategoryId: string;
  selectedSubcategory: string;
  onSelectCategory: (catId: string, sub?: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export default function CourseBoard({
  courses,
  allCoursesWithDistance,
  institutions,
  categories,
  learnerLocation,
  savedCourseIds,
  onToggleSave,
  onSelectCourse,
  selectedInstitutionId,
  onSelectInstitutionId,
  selectedCategoryId,
  selectedSubcategory,
  onSelectCategory,
  hasActiveFilters,
  onResetFilters,
}: CourseBoardProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const featuredCourses = allCoursesWithDistance
    .filter((c) => c.featured || c.mostViewed)
    .slice(0, 3);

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
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-12"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Editorial Course Listing Column (8 cols) */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b-2 border-[#18181B]">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#18181B]">
                Khóa học sắp khai giảng
              </h2>
              <p className="text-xs text-[#57534E] mt-1">
                Đang hiển thị{' '}
                <strong className="font-semibold text-[#18181B] tabular-nums">
                  {courses.length}
                </strong>{' '}
                khóa học tính khoảng cách từ {learnerLocation.label}
                {activeCategoryName ? ` · Ngành: ${activeCategoryName}` : ''}
                {selectedSubcategory ? ` (${selectedSubcategory})` : ''}
                {activeInstitutionName ? ` · Cơ sở: ${activeInstitutionName}` : ''}
              </p>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8232C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa bộ lọc
              </button>
            )}
          </div>

          {courses.length === 0 ? (
            <div className="mt-6 bg-white border border-[#E4E1DA] p-8 sm:p-10 text-center">
              <h3 className="font-serif text-xl font-bold text-[#18181B]">
                Chưa có khóa học phù hợp trong phạm vi lọc hiện tại
              </h3>
              <p className="text-sm text-[#57534E] mt-2 max-w-md mx-auto">
                Thử mở rộng bán kính khoảng cách lên 10 km, chuyển sang khu vực khác hoặc đặt lại bộ lọc để xem toàn bộ lịch khai giảng.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded transition-colors cursor-pointer"
              >
                Hiển thị tất cả khóa học
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E4E1DA] bg-white border-x border-b border-[#E4E1DA]">
              {courses.map((course) => {
                const dateParts = parseDateParts(course.startDate);
                const isSaved = savedCourseIds.includes(course.id);
                const isNearby = !course.isOnline && course.distanceKm <= 3.5;

                return (
                  <article
                    key={course.id}
                    className="p-5 sm:p-6 hover:bg-[#FAF9F6]/70 transition-colors duration-150"
                  >
                    <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                      {/* Iconic Calendar Date Block (Modernized from mockup #1) */}
                      <div className="flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 shrink-0">
                        <div className="w-16 sm:w-[70px] border border-[#D6D2C9] bg-[#FAF9F6] text-center overflow-hidden shrink-0">
                          <div className="bg-[#0F4C81] text-white text-[10px] font-medium py-0.5 tracking-wide">
                            Khai giảng
                          </div>
                          <div className="py-1.5 px-1">
                            <div className="font-serif text-2xl font-bold leading-none text-[#18181B] tabular-nums">
                              {dateParts.day}
                            </div>
                            <div className="font-mono text-[11px] text-[#57534E] mt-1 tabular-nums">
                              {dateParts.monthYear}
                            </div>
                          </div>
                        </div>

                        {/* Distance Readout under calendar on desktop */}
                        <div className="sm:mt-2 text-left sm:text-center tabular-nums">
                          <div
                            className={`font-mono text-xs font-semibold ${
                              isNearby
                                ? 'text-[#C8232C]'
                                : course.isOnline
                                ? 'text-[#0F4C81]'
                                : 'text-[#18181B]'
                            }`}
                          >
                            {formatDistanceKm(course.distanceKm, course.isOnline)}
                          </div>
                          <div className="text-[11px] text-[#57534E]">
                            {estimateCommuteText(course.distanceKm, course.isOnline)}
                          </div>
                        </div>
                      </div>

                      {/* Main Course Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-[#57534E] mb-1">
                              <span className="font-semibold text-[#0F4C81]">
                                {course.trainingSystem}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>{PROGRAM_TYPE_LABELS[course.programType]}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{course.subcategory}</span>
                              {isNearby && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-semibold text-[#C8232C]">
                                    Rất gần bạn
                                  </span>
                                </>
                              )}
                            </p>

                            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#18181B] leading-snug">
                              <button
                                type="button"
                                onClick={() => onSelectCourse(course)}
                                className="text-left hover:text-[#C8232C] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8232C]"
                              >
                                {course.title}
                              </button>
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleSave(course.id)}
                            aria-label={
                              isSaved
                                ? `Bỏ lưu ${course.title}`
                                : `Lưu khóa học ${course.title}`
                            }
                            className={`p-2 rounded transition-colors shrink-0 cursor-pointer ${
                              isSaved
                                ? 'text-[#C8232C] bg-[#C8232C]/8'
                                : 'text-[#78716C] hover:text-[#18181B] hover:bg-[#F3F1EC]'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-4 h-4" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        {/* Institution & Location line */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#44403C]">
                          <span className="font-semibold text-[#18181B]">
                            {course.institution?.name || course.campusName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#57534E]">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {course.address}, {course.city}
                          </span>
                        </div>

                        <p className="mt-2.5 text-sm text-[#44403C] leading-relaxed line-clamp-2">
                          {course.summary}
                        </p>

                        {/* Structured Broadsheet Specification Row */}
                        <dl className="mt-3.5 pt-3 border-t border-[#EAE6DD] grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs">
                          <div>
                            <dt className="text-[#78716C]">Lịch học &amp; Thời lượng</dt>
                            <dd className="font-medium text-[#18181B] mt-0.5">
                              {course.scheduleText} ({course.duration})
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#78716C]">Văn bằng / Chứng chỉ</dt>
                            <dd className="font-medium text-[#18181B] mt-0.5 line-clamp-2">
                              {course.certificateName}
                            </dd>
                          </div>
                          <div className="sm:text-right">
                            <dt className="text-[#78716C]">Học phí niêm yết</dt>
                            <dd className="font-mono text-sm font-semibold text-[#C8232C] mt-0.5 tabular-nums">
                              {formatVnd(course.tuitionVnd)}
                            </dd>
                          </div>
                        </dl>

                        {/* Quiet Editorial Footer Metadata + Action */}
                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#78716C]">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                            <span>Mã lớp: {course.code}</span>
                            <span aria-hidden="true">·</span>
                            <span>Còn {course.seatsLeft} chỗ</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#44403C]">
                              <Star className="w-3 h-3 fill-[#B45309] text-[#B45309]" />
                              {course.rating.toFixed(1)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{course.views.toLocaleString('vi-VN')} lượt xem</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="text-xs font-semibold text-[#0F4C81] hover:text-[#C8232C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Xem chương trình &amp; Đăng ký &rarr;
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Editorial Sidebar (4 cols): Featured Photo Courses + Institutions Grid */}
        <aside className="lg:col-span-4 space-y-8">
          {/* Featured & Most Viewed Courses (matching mockup #3 left rail) */}
          <div className="bg-white border border-[#E4E1DA] p-5">
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#18181B]">
              <h3 className="font-serif text-lg font-bold text-[#18181B]">
                Khóa học nổi bật
              </h3>
              <span className="text-xs text-[#57534E]">Tiêu điểm tuần</span>
            </div>

            <div className="divide-y divide-[#E4E1DA] mt-3">
              {featuredCourses.map((course, index) => {
                const imgFailed = failedImages[course.id];
                return (
                  <div
                    key={course.id}
                    className="py-4 first:pt-1 last:pb-0"
                  >
                    {course.image && (
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="block w-full aspect-[4/3] bg-[#EAE6DD] overflow-hidden mb-3 cursor-pointer"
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
                          <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#57534E]">
                            {course.title}
                          </div>
                        )}
                      </button>
                    )}

                    <p className="text-xs text-[#57534E] tabular-nums">
                      {index === 0
                        ? 'Khóa học tiêu điểm'
                        : index === 1
                        ? 'Xem nhiều nhất'
                        : 'Thực hành chuyên sâu'}{' '}
                      · {formatDistanceKm(course.distanceKm, course.isOnline)}
                    </p>

                    <h4 className="font-serif text-base font-bold text-[#18181B] mt-1 leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-left hover:text-[#C8232C] transition-colors cursor-pointer"
                      >
                        {course.title}
                      </button>
                    </h4>

                    <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                      Đối tượng: {course.targetAudience}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#44403C]">
                        Thời lượng: <strong>{course.duration}</strong>
                      </span>
                      <span className="font-mono font-semibold text-[#C8232C]">
                        {formatVnd(course.tuitionVnd)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Partner Institutions Directory (matching mockups #1 & #3 "Các trường đào tạo") */}
          <div id="institutions" className="bg-white border border-[#E4E1DA] p-5">
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#18181B]">
              <h3 className="font-serif text-lg font-bold text-[#18181B]">
                Các trường &amp; Trung tâm
              </h3>
              <span className="text-xs text-[#57534E]">Gần bạn nhất</span>
            </div>

            <p className="text-xs text-[#57534E] mt-2.5">
              Chọn trường hoặc trung tâm để xem toàn bộ lịch khai giảng tại cơ sở đó.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2">
              {sortedInstitutions.map((inst) => {
                const isSelected = selectedInstitutionId === inst.id;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() =>
                      onSelectInstitutionId(isSelected ? 'all' : inst.id)
                    }
                    className={`w-full p-3 text-left border transition-colors flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-[#C8232C] bg-[#FAF9F6]'
                        : 'border-[#E4E1DA] bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    {/* Institutional Monogram Seal */}
                    <div
                      className="w-11 h-11 rounded-sm border flex items-center justify-center font-serif text-xs font-bold tracking-tight shrink-0"
                      style={{
                        borderColor: inst.emblemAccent,
                        color: isSelected ? '#FFFFFF' : inst.emblemAccent,
                        backgroundColor: isSelected ? inst.emblemAccent : '#FAF9F6',
                      }}
                    >
                      {inst.monogram}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#18181B] truncate">
                        {inst.shortName}
                      </div>
                      <div className="text-xs text-[#57534E] truncate mt-0.5">
                        {inst.district}, {inst.city} · {inst.courseCount} khóa
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-mono text-xs font-semibold text-[#0F4C81]">
                        {formatDistanceKm(inst.distanceKm)}
                      </div>
                      <div className="text-[11px] text-[#78716C]">
                        {estimateCommuteText(inst.distanceKm)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Category Jump Index (matching mockup #1 middle column) */}
          <div className="bg-white border border-[#E4E1DA] p-5">
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#18181B]">
              <h3 className="font-serif text-lg font-bold text-[#18181B]">
                Ngành đào tạo tiêu biểu
              </h3>
            </div>
            <ul className="mt-3 divide-y divide-[#EAE6DD] text-sm">
              {categories.slice(0, 8).map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(active ? 'all' : cat.id, '')}
                      className={`w-full py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'text-[#C8232C] font-semibold'
                          : 'text-[#18181B] hover:text-[#C8232C]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-[#78716C] tabular-nums">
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
