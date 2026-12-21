import { Bell, BellRing, Calendar, Flame, MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDistanceKm, formatVnd, parseDateParts } from '../utils/distance';
import { getRemainingSeats } from '../utils/catalogCounting';
import { CourseWithDistance } from './CourseBoard';

export interface SeatAlertPreferences {
  notifyLowSeats: boolean;
  notifyEarlyBird: boolean;
  notifyWeekendNear: boolean;
}

interface SeatAlertRadarHubProps {
  courses: CourseWithDistance[];
  watchedCourseIds: string[];
  alertPrefs: SeatAlertPreferences;
  onToggleWatchCourse: (courseId: string) => void;
  onUpdateAlertPrefs: (prefs: SeatAlertPreferences) => void;
  onSelectCourse: (course: CourseWithDistance) => void;
}

type RadarFilter = 'scarce' | 'soon' | 'weekend-near' | 'watching';

export default function SeatAlertRadarHub({
  courses,
  watchedCourseIds,
  alertPrefs,
  onToggleWatchCourse,
  onUpdateAlertPrefs,
  onSelectCourse,
}: SeatAlertRadarHubProps) {
  const [filter, setFilter] = useState<RadarFilter>('scarce');

  const radarLists = useMemo(() => {
    const scarce = [...courses]
      .filter((c) => {
        const s = getRemainingSeats(c);
        return s.status === 'available' && typeof s.count === 'number' && s.count <= 7;
      })
      .sort((a, b) => (getRemainingSeats(a).count ?? 999) - (getRemainingSeats(b).count ?? 999));
    const soon = [...courses]
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 12);
    const weekendNear = [...courses]
      .filter(
        (c) =>
          (c.scheduleText.toLowerCase().includes('thứ 7') ||
            c.scheduleText.toLowerCase().includes('chủ nhật') ||
            c.scheduleText.toLowerCase().includes('cuối tuần')) &&
          (c.isOnline || c.distanceKm <= 15)
      )
      .sort((a, b) => a.distanceKm - b.distanceKm);
    const watching = courses.filter((c) => watchedCourseIds.includes(c.id));

    return { scarce, soon, weekendNear, watching };
  }, [courses, watchedCourseIds]);

  const activeList =
    filter === 'scarce'
      ? radarLists.scarce
      : filter === 'soon'
      ? radarLists.soon
      : filter === 'weekend-near'
      ? radarLists.weekendNear
      : radarLists.watching;

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
              Enrollment Radar · Theo dõi biến động chỉ tiêu &amp; ưu đãi khai giảng sớm
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Cảnh báo Sắp hết chỗ, Early Bird &amp; Ca Cuối tuần gần bạn
            </h3>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-0.5 bg-[#E2E8F0]/70 rounded-lg overflow-x-auto no-scrollbar">
            {[
              { id: 'scarce' as const, label: `Sắp hết chỗ (${radarLists.scarce.length})` },
              { id: 'soon' as const, label: `Khai giảng sớm (${radarLists.soon.length})` },
              { id: 'weekend-near' as const, label: `Cuối tuần gần (${radarLists.weekendNear.length})` },
              { id: 'watching' as const, label: `Đang theo dõi (${radarLists.watching.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Alert Rule Toggles */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#E2E8F0] bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#334155]">
            Điều kiện tự động nhắc lịch:
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#475569]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alertPrefs.notifyLowSeats}
                onChange={(e) =>
                  onUpdateAlertPrefs({
                    ...alertPrefs,
                    notifyLowSeats: e.target.checked,
                  })
                }
                className="accent-[#DC2626]"
              />
              <span>Còn ≤ 5 suất giữ chỗ</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alertPrefs.notifyEarlyBird}
                onChange={(e) =>
                  onUpdateAlertPrefs({
                    ...alertPrefs,
                    notifyEarlyBird: e.target.checked,
                  })
                }
                className="accent-[#0B3B8C]"
              />
              <span>Mở ưu đãi học phí Early Bird</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={alertPrefs.notifyWeekendNear}
                onChange={(e) =>
                  onUpdateAlertPrefs({
                    ...alertPrefs,
                    notifyWeekendNear: e.target.checked,
                  })
                }
                className="accent-[#0B3B8C]"
              />
              <span>Mở thêm ca Thứ 7 &amp; CN gần bạn</span>
            </label>
          </div>
        </div>

        {/* Courses List */}
        <div className="p-4 sm:p-6">
          {activeList.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-lg">
              {filter === 'watching'
                ? 'Bạn chưa bật theo dõi lớp nào. Bấm "Bật cảnh báo" ở các lớp sắp hết chỗ để theo dõi biến động.'
                : 'Không có khóa học nào thuộc nhóm cảnh báo này.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {activeList.slice(0, 9).map((course) => {
                const isWatched = watchedCourseIds.includes(course.id);
                const seatInfo = getRemainingSeats(course);
                const isCritical =
                  seatInfo.status === 'available' &&
                  typeof seatInfo.count === 'number' &&
                  seatInfo.count <= 5;
                return (
                  <div
                    key={course.id}
                    className="p-3.5 bg-white border border-[#E2E8F0] rounded-lg flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isCritical ? 'text-[#DC2626]' : 'text-[#0B3B8C]'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          {seatInfo.label}
                        </span>
                        <span className="text-[#64748B] inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          KG {parseDateParts(course.startDate).fullDisplay}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="font-serif text-sm font-bold text-[#0F172A] hover:text-[#0B3B8C] text-left leading-snug line-clamp-2 cursor-pointer"
                      >
                        {course.title}
                      </button>

                      <div className="text-xs text-[#475569] flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                        <span className="truncate">
                          {course.institution?.shortName || course.campusName} ·{' '}
                          {formatDistanceKm(course.distanceKm, course.isOnline)}
                        </span>
                      </div>

                      <div className="text-xs font-mono font-bold text-[#0F172A] tabular-nums">
                        {formatVnd(course.tuitionVnd)}
                        <span className="font-sans font-normal text-[#64748B] ml-1.5">
                          · {course.scheduleText}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F1F5F9]">
                      <button
                        type="button"
                        onClick={() => onToggleWatchCourse(course.id)}
                        className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                          isWatched
                            ? 'bg-[#EFF6FF] text-[#0B3B8C] border border-[#BFDBFE]'
                            : 'bg-white text-[#475569] border border-[#CBD5E1] hover:border-[#0B3B8C] hover:text-[#0B3B8C]'
                        }`}
                      >
                        {isWatched ? (
                          <>
                            <BellRing className="w-3.5 h-3.5 text-[#0B3B8C]" />
                            Đang theo dõi
                          </>
                        ) : (
                          <>
                            <Bell className="w-3.5 h-3.5" />
                            Bật cảnh báo
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Giữ chỗ ngay →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
