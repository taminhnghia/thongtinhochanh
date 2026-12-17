import {
  ArrowLeft,
  Award,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  GitCompare,
  MapPin,
  Phone,
  Settings,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PROGRAM_TYPE_LABELS } from '../data/educationData';
import {
  Institution,
  LearnerLocation,
  ProgramType,
} from '../types/education';
import {
  calculateDistanceKm,
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface SchoolSubpageProps {
  institution: Institution;
  allInstitutions: Institution[];
  schoolCourses: CourseWithDistance[];
  learnerLocation: LearnerLocation;
  savedCourseIds: string[];
  compareCourseIds: string[];
  canManageThisSchool: boolean;
  onBackToPortal: () => void;
  onSwitchSchool: (institutionId: string) => void;
  onSelectCourse: (course: CourseWithDistance) => void;
  onToggleSave: (courseId: string) => void;
  onToggleCompare: (courseId: string) => void;
  onOpenSchoolCms: () => void;
}

const TABS: { id: 'all' | ProgramType; label: string }[] = [
  { id: 'all', label: 'Tất cả chương trình' },
  { id: 'chung-chi', label: PROGRAM_TYPE_LABELS['chung-chi'] },
  { id: 'chuyen-de', label: PROGRAM_TYPE_LABELS['chuyen-de'] },
  { id: 'he-dao-tao', label: PROGRAM_TYPE_LABELS['he-dao-tao'] },
  { id: 'ky-nang', label: PROGRAM_TYPE_LABELS['ky-nang'] },
];

export default function SchoolSubpage({
  institution,
  allInstitutions,
  schoolCourses,
  learnerLocation,
  savedCourseIds,
  compareCourseIds,
  canManageThisSchool,
  onBackToPortal,
  onSwitchSchool,
  onSelectCourse,
  onToggleSave,
  onToggleCompare,
  onOpenSchoolCms,
}: SchoolSubpageProps) {
  const [programFilter, setProgramFilter] = useState<'all' | ProgramType>('all');

  const distanceKm = calculateDistanceKm(
    learnerLocation.lat,
    learnerLocation.lng,
    institution.lat,
    institution.lng
  );

  const filteredCourses = useMemo(() => {
    return schoolCourses
      .filter((c) => (programFilter === 'all' ? true : c.programType === programFilter))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [schoolCourses, programFilter]);

  const lowestTuition = useMemo(() => {
    const paid = schoolCourses.filter((c) => c.tuitionVnd > 0);
    if (paid.length === 0) return 0;
    return Math.min(...paid.map((c) => c.tuitionVnd));
  }, [schoolCourses]);

  const otherSchools = useMemo(() => {
    return allInstitutions
      .filter((i) => i.id !== institution.id)
      .map((i) => ({
        ...i,
        distanceKm: calculateDistanceKm(
          learnerLocation.lat,
          learnerLocation.lng,
          i.lat,
          i.lng
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }, [allInstitutions, institution.id, learnerLocation]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E4E1DA] text-xs text-[#57534E]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 font-semibold text-[#18181B] hover:text-[#C8232C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Chuyên trang
          </button>
          <span aria-hidden="true">/</span>
          <span>Trường &amp; Trung tâm</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#18181B] font-medium truncate max-w-[260px]">
            {institution.shortName}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#78716C]">
            Trang con: /truong/{institution.id}
          </span>
          {canManageThisSchool && (
            <button
              type="button"
              onClick={onOpenSchoolCms}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              Quản trị trang trường này
            </button>
          )}
        </div>
      </div>

      {/* Broadsheet Institutional Masthead */}
      <section className="bg-white border border-[#E4E1DA] border-t-4 border-t-[#18181B] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-5">
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 border-2 flex items-center justify-center font-serif text-xl sm:text-2xl font-bold shrink-0 bg-[#FAF9F6]"
              style={{
                borderColor: institution.emblemAccent,
                color: institution.emblemAccent,
              }}
            >
              {institution.monogram}
            </div>

            <div className="min-w-0">
              <p className="text-xs text-[#57534E]">
                <span className="font-semibold text-[#0F4C81]">{institution.type}</span>
                <span aria-hidden="true"> · </span>
                <span>{institution.accreditation}</span>
                {institution.verified !== false && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-[#14532D]">
                      Đơn vị tuyển sinh xác thực
                    </span>
                  </>
                )}
              </p>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#18181B] mt-1.5 leading-tight">
                {institution.name}
              </h1>

              <p className="text-sm text-[#44403C] mt-3 leading-relaxed max-w-3xl">
                {institution.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#44403C]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C8232C] shrink-0" />
                  {institution.address}, {institution.city}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#0F4C81] shrink-0" />
                  Hotline tuyển sinh: <strong>{institution.hotline}</strong>
                </span>
                {institution.website && (
                  <a
                    href={institution.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0F4C81] hover:underline"
                  >
                    Cổng thông tin <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right Distance Summary Box */}
          <div className="lg:w-64 shrink-0 bg-[#FAF9F6] border border-[#E4E1DA] p-4 tabular-nums">
            <div className="text-xs text-[#78716C]">
              Khoảng cách từ {learnerLocation.district}
            </div>
            <div className="font-mono text-2xl font-bold text-[#C8232C] mt-1">
              {formatDistanceKm(distanceKm)}
            </div>
            <div className="text-xs text-[#44403C] mt-0.5">
              {estimateCommuteText(distanceKm)}
            </div>
            <div className="mt-3 pt-3 border-t border-[#E4E1DA] text-xs text-[#57534E]">
              <div>Các hệ đào tạo chính:</div>
              <div className="font-medium text-[#18181B] mt-1 leading-relaxed">
                {institution.systemsOffered.join(' · ')}
              </div>
            </div>
          </div>
        </div>

        {/* Admission Banner & Scholarship Notice */}
        {(institution.admissionBanner || institution.scholarshipNote) && (
          <div className="mt-6 pt-5 border-t border-[#E4E1DA] grid grid-cols-1 md:grid-cols-2 gap-4">
            {institution.admissionBanner && (
              <div className="p-4 bg-[#FAF9F6] border border-[#E4E1DA]">
                <p className="text-xs font-semibold text-[#C8232C]">
                  Thông báo tuyển sinh mới nhất
                </p>
                <p className="text-sm font-medium text-[#18181B] mt-1 leading-snug">
                  {institution.admissionBanner}
                </p>
              </div>
            )}
            {institution.scholarshipNote && (
              <div className="p-4 bg-[#FAF9F6] border border-[#E4E1DA]">
                <p className="text-xs font-semibold text-[#0F4C81] inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" />
                  Chính sách học bổng &amp; ưu đãi học phí
                </p>
                <p className="text-sm text-[#44403C] mt-1 leading-snug">
                  {institution.scholarshipNote}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Full-Width Quantitative Operational Strip */}
        <div className="mt-6 pt-5 border-t border-[#E4E1DA] grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
          <div>
            <div className="text-xs text-[#78716C]">Khóa học đang tuyển sinh</div>
            <div className="font-serif text-2xl font-bold text-[#18181B] mt-0.5">
              {schoolCourses.length} lớp
            </div>
          </div>
          <div>
            <div className="text-xs text-[#78716C]">Học phí tham khảo từ</div>
            <div className="font-mono text-lg font-bold text-[#C8232C] mt-1">
              {lowestTuition > 0 ? formatVnd(lowestTuition) : 'Liên hệ'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#78716C]">Tổng chỉ tiêu còn nhận</div>
            <div className="font-serif text-2xl font-bold text-[#0F4C81] mt-0.5">
              {schoolCourses.reduce((acc, c) => acc + c.seatsLeft, 0)} suất
            </div>
          </div>
          <div>
            <div className="text-xs text-[#78716C]">Khu vực cơ sở</div>
            <div className="font-serif text-xl font-bold text-[#18181B] mt-1">
              {institution.district}, {institution.city}
            </div>
          </div>
        </div>
      </section>

      {/* School Courses Directory & Schedule */}
      <section>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b-2 border-[#18181B]">
          <div>
            <p className="text-xs font-medium text-[#0F4C81] mb-1">
              Danh sách chương trình đang mở ghi danh
            </p>
            <h2 className="font-serif text-2xl font-bold text-[#18181B]">
              Các khóa học &amp; Lịch khai giảng tại {institution.shortName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] rounded-md">
            {TABS.map((tab) => {
              const active = programFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProgramFilter(tab.id)}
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
        </div>

        {filteredCourses.length === 0 ? (
          <div className="mt-5 bg-white border border-[#E4E1DA] p-8 text-center">
            <p className="text-sm text-[#57534E]">
              Chưa có lớp khai giảng thuộc nhóm chương trình này tại {institution.shortName}.
            </p>
            {programFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setProgramFilter('all')}
                className="mt-3 text-xs font-semibold text-[#C8232C] hover:underline cursor-pointer"
              >
                Xem tất cả chương trình của trường
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 divide-y divide-[#E4E1DA] bg-white border border-[#E4E1DA]">
            {filteredCourses.map((course) => {
              const dateParts = parseDateParts(course.startDate);
              const isSaved = savedCourseIds.includes(course.id);
              const isCompared = compareCourseIds.includes(course.id);

              return (
                <article
                  key={course.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5 hover:bg-[#FAF9F6]/60 transition-colors"
                >
                  <div className="w-16 sm:w-[70px] border border-[#D6D2C9] bg-[#FAF9F6] text-center overflow-hidden shrink-0 self-start">
                    <div className="bg-[#0F4C81] text-white text-[10px] font-medium py-0.5">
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

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#57534E]">
                          <span className="font-semibold text-[#0F4C81]">
                            {course.trainingSystem}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{PROGRAM_TYPE_LABELS[course.programType]}</span>
                          <span aria-hidden="true"> · </span>
                          <span>Mã lớp {course.code}</span>
                        </p>
                        <h3 className="font-serif text-lg sm:text-xl font-bold text-[#18181B] mt-1">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="text-left hover:text-[#C8232C] transition-colors cursor-pointer"
                          >
                            {course.title}
                          </button>
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(course.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                            isCompared
                              ? 'border-[#0F4C81] bg-[#0F4C81] text-white'
                              : 'border-[#E4E1DA] text-[#44403C] hover:border-[#18181B]'
                          }`}
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                          {isCompared ? 'Đang so sánh' : 'So sánh'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(course.id)}
                          aria-label={isSaved ? 'Bỏ lưu' : 'Lưu khóa học'}
                          className={`p-1.5 rounded border transition-colors cursor-pointer ${
                            isSaved
                              ? 'border-[#C8232C]/40 text-[#C8232C] bg-[#C8232C]/8'
                              : 'border-[#E4E1DA] text-[#78716C] hover:text-[#18181B]'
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

                    <p className="text-sm text-[#44403C] mt-2 leading-relaxed">
                      {course.summary}
                    </p>

                    <div className="mt-3.5 pt-3 border-t border-[#EAE6DD] flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#44403C]">
                        <span>
                          Lịch học: <strong>{course.scheduleText}</strong> ({course.duration})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Chứng chỉ: {course.certificateName}</span>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span className="font-mono text-sm font-bold text-[#C8232C] tabular-nums">
                          {formatVnd(course.tuitionVnd)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Đăng ký giữ chỗ
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Switch to Nearby Partner School Subpages */}
      <section className="pt-6 border-t border-[#E4E1DA]">
        <h2 className="font-serif text-xl font-bold text-[#18181B]">
          Trang con các trường &amp; trung tâm gần bạn khác
        </h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {otherSchools.map((school) => (
            <button
              key={school.id}
              type="button"
              onClick={() => onSwitchSchool(school.id)}
              className="group text-left p-4 bg-white border border-[#E4E1DA] hover:border-[#18181B] transition-colors flex items-center gap-3.5 cursor-pointer"
            >
              <div
                className="w-11 h-11 border flex items-center justify-center font-serif text-xs font-bold shrink-0 bg-[#FAF9F6]"
                style={{
                  borderColor: school.emblemAccent,
                  color: school.emblemAccent,
                }}
              >
                {school.monogram}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#18181B] group-hover:text-[#C8232C] truncate">
                  {school.shortName}
                </div>
                <div className="text-xs text-[#57534E] truncate mt-0.5 tabular-nums">
                  {school.district}, {school.city} · {formatDistanceKm(school.distanceKm)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
