import { useMemo, useState } from 'react';
import { TimeSlot, TrainingSystem } from '../types/education';
import { formatDistanceKm, formatVnd, parseDateParts } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface ScheduleMatrixProps {
  courses: CourseWithDistance[];
  onSelectCourse: (course: CourseWithDistance) => void;
}

const TIME_SLOTS: ('Tất cả' | TimeSlot)[] = [
  'Tất cả',
  'Sáng',
  'Chiều',
  'Tối',
  'Cuối tuần',
  'Linh hoạt',
];

const TRAINING_SYSTEMS: ('Tất cả' | TrainingSystem)[] = [
  'Tất cả',
  'Sau Đại học',
  'Đại học - Cao đẳng',
  'Trung cấp',
  'Chứng chỉ quốc tế',
  'Chứng chỉ nghề',
  'Khóa chuyên đề',
  'Bồi dưỡng kỹ năng',
];

export default function ScheduleMatrix({
  courses,
  onSelectCourse,
}: ScheduleMatrixProps) {
  const [slotFilter, setSlotFilter] = useState<'Tất cả' | TimeSlot>('Tất cả');
  const [systemFilter, setSystemFilter] = useState<'Tất cả' | TrainingSystem>('Tất cả');

  const scheduledCourses = useMemo(() => {
    return courses
      .filter((c) => (slotFilter === 'Tất cả' ? true : c.timeSlot === slotFilter))
      .filter((c) =>
        systemFilter === 'Tất cả' ? true : c.trainingSystem === systemFilter
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [courses, slotFilter, systemFilter]);

  return (
    <section
      id="schedule"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 border-t border-[#E2E8F0]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b-2 border-[#0B3B8C]">
        <div>
          <p className="text-xs font-semibold text-[#0B3B8C] mb-1">
            Bảng tổng hợp lịch đào tạo &amp; các hệ đào tạo
          </p>
          <h2 className="font-serif text-xl sm:text-3xl font-bold text-[#0F172A]">
            Lịch khai giảng tháng 12/2026 &amp; tháng 01/2027
          </h2>
        </div>

        <div className="w-full lg:w-auto overflow-x-auto">
          <div className="inline-flex sm:flex sm:flex-wrap items-center gap-1 p-1 bg-[#EEF2F7] rounded-md">
            {TIME_SLOTS.map((slot) => {
              const active = slotFilter === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSlotFilter(slot)}
                  className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B3B8C] font-semibold shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {slot === 'Tất cả' ? 'Mọi ca học' : `Ca ${slot.toLowerCase()}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Training Systems Filter Strip (horizontally scrollable on mobile) */}
      <div className="mt-3.5 sm:mt-4 flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        <span className="text-xs text-[#64748B] mr-1 whitespace-nowrap shrink-0">Hệ đào tạo:</span>
        {TRAINING_SYSTEMS.map((sys) => {
          const active = systemFilter === sys;
          return (
            <button
              key={sys}
              type="button"
              onClick={() => setSystemFilter(sys)}
              className={`min-h-[34px] px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white font-semibold'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0B3B8C]'
              }`}
            >
              {sys}
            </button>
          );
        })}
      </div>

      {/* Mobile Compact Schedule Cards (< md) */}
      <div className="md:hidden mt-4 divide-y divide-[#E4E1DA] bg-white border border-[#E4E1DA]">
        {scheduledCourses.length === 0 ? (
          <div className="py-8 px-4 text-center text-xs text-[#57534E]">
            Không có lớp khai giảng phù hợp với bộ lọc đang chọn.
          </div>
        ) : (
          scheduledCourses.map((course) => {
            const { fullDisplay } = parseDateParts(course.startDate);
            return (
              <div key={course.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-mono font-semibold text-[#0F4C81]">
                    KG: {fullDisplay}
                  </span>
                  <span className="font-mono font-semibold text-[#C8232C]">
                    {formatDistanceKm(course.distanceKm, course.isOnline)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCourse(course)}
                  className="text-left font-serif text-base font-bold text-[#18181B] leading-snug block cursor-pointer"
                >
                  {course.title}
                </button>

                <p className="text-xs text-[#57534E]">
                  {course.institution?.shortName || course.campusName} · {course.district} ·{' '}
                  {course.trainingSystem}
                </p>

                <p className="text-xs text-[#44403C]">
                  {course.scheduleText} ({course.duration})
                </p>

                <div className="pt-2 border-t border-[#EAE6DD] flex items-center justify-between gap-3">
                  <span className="font-mono text-sm font-bold text-[#18181B] tabular-nums">
                    {formatVnd(course.tuitionVnd)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer"
                  >
                    Xem chi tiết &rarr;
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Editorial Schedule Table (md+) */}
      <div className="hidden md:block mt-5 bg-white border border-[#E2E8F0] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-[#0B3B8C] bg-[#F8FAFC] text-xs font-semibold text-[#334155]">
              <th className="py-3 px-4 w-28">Khai giảng</th>
              <th className="py-3 px-4">Chương trình &amp; Chứng chỉ</th>
              <th className="py-3 px-4">Hệ đào tạo</th>
              <th className="py-3 px-4">Thời khóa biểu</th>
              <th className="py-3 px-4">Nơi học &amp; Khoảng cách</th>
              <th className="py-3 px-4 text-right">Học phí</th>
              <th className="py-3 px-4 text-right w-24">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E1DA] text-sm">
            {scheduledCourses.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 px-4 text-center text-sm text-[#57534E]">
                  Không có lớp khai giảng phù hợp với bộ lọc ca học và hệ đào tạo đang chọn.
                </td>
              </tr>
            ) : (
              scheduledCourses.map((course) => {
                const { fullDisplay } = parseDateParts(course.startDate);
                return (
                  <tr
                    key={course.id}
                    className="hover:bg-[#FAF9F6] transition-colors"
                  >
                    <td className="py-3.5 px-4 align-top font-mono text-xs font-semibold text-[#0F4C81] tabular-nums whitespace-nowrap">
                      {fullDisplay}
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-sm">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-left font-medium text-[#18181B] hover:text-[#C8232C] transition-colors cursor-pointer leading-snug"
                      >
                        {course.title}
                      </button>
                      <div className="text-xs text-[#57534E] mt-0.5 line-clamp-1">
                        {course.certificateName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-[#44403C] whitespace-nowrap">
                      {course.trainingSystem}
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-[#44403C]">
                      <div>{course.scheduleText}</div>
                      <div className="text-[#78716C] mt-0.5">{course.duration}</div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs">
                      <div className="font-medium text-[#18181B]">
                        {course.institution?.shortName || course.campusName}
                      </div>
                      <div className="text-[#57534E] mt-0.5 tabular-nums">
                        {course.district}, {course.city} ·{' '}
                        <span className="font-mono font-semibold text-[#C8232C]">
                          {formatDistanceKm(course.distanceKm, course.isOnline)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                      {formatVnd(course.tuitionVnd)}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-xs font-semibold text-[#0F4C81] hover:text-[#C8232C] cursor-pointer"
                      >
                        Xem &rarr;
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
