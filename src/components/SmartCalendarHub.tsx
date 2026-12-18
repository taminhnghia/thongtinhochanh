import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDistanceKm } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface SmartCalendarHubProps {
  courses: CourseWithDistance[];
  savedCourseIds: string[];
  onSelectCourse: (course: CourseWithDistance) => void;
}

type WorkShiftId = 'office' | 'morning' | 'afternoon' | 'flexible';
type DayKey = 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'CN';
type SlotKey = 'Sáng' | 'Chiều' | 'Tối';

const DAYS: DayKey[] = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SLOTS: SlotKey[] = ['Sáng', 'Chiều', 'Tối'];

const WORK_SHIFTS: { id: WorkShiftId; label: string; desc: string }[] = [
  { id: 'office', label: 'Hành chính T2–T6', desc: 'Bận Sáng & Chiều T2–T6 (08:00–17:30)' },
  { id: 'morning', label: 'Ca sáng T2–T7', desc: 'Bận Sáng T2–T7 (07:30–12:00)' },
  { id: 'afternoon', label: 'Ca chiều T2–T7', desc: 'Bận Chiều T2–T7 (13:00–17:30)' },
  { id: 'flexible', label: 'Linh hoạt / Sinh viên', desc: 'Chủ động sắp xếp mọi khung giờ' },
];

function parseCourseSessions(course: CourseWithDistance): { day: DayKey; slot: SlotKey }[] {
  const text = `${course.scheduleText} ${course.timeSlot}`.toLowerCase();
  const days: DayKey[] = [];

  if (text.includes('2 - 4 - 6') || text.includes('t2-4-6') || text.includes('2, 4, 6')) {
    days.push('T2', 'T4', 'T6');
  } else if (text.includes('3 - 5 - 7') || text.includes('t3-5-7') || text.includes('3, 5, 7')) {
    days.push('T3', 'T5', 'T7');
  } else if (text.includes('3 - 5') || text.includes('t3-5') || text.includes('3, 5')) {
    days.push('T3', 'T5');
  } else if (text.includes('2 - 4') || text.includes('t2-4')) {
    days.push('T2', 'T4');
  } else if (text.includes('7 & chủ nhật') || text.includes('thứ 7 - cn') || text.includes('cuối tuần') || text.includes('t7 & cn') || text.includes('t7 - cn')) {
    days.push('T7', 'CN');
  } else {
    if (text.includes('thứ 2')) days.push('T2');
    if (text.includes('thứ 3')) days.push('T3');
    if (text.includes('thứ 4')) days.push('T4');
    if (text.includes('thứ 5')) days.push('T5');
    if (text.includes('thứ 6')) days.push('T6');
    if (text.includes('thứ 7')) days.push('T7');
    if (text.includes('chủ nhật') || text.includes('cn')) days.push('CN');
  }

  if (days.length === 0) {
    days.push('T3', 'T5');
  }

  const slots: SlotKey[] = [];
  if (text.includes('sáng') || text.includes('08:') || text.includes('07:')) slots.push('Sáng');
  if (text.includes('chiều') || text.includes('13:') || text.includes('14:')) slots.push('Chiều');
  if (text.includes('tối') || text.includes('18:') || text.includes('19:')) slots.push('Tối');
  if (slots.length === 0) {
    slots.push(text.includes('cuối tuần') ? 'Sáng' : 'Tối');
  }

  const sessions: { day: DayKey; slot: SlotKey }[] = [];
  days.forEach((day) => {
    slots.forEach((slot) => {
      sessions.push({ day, slot });
    });
  });
  return sessions;
}

function isWorkBusy(shift: WorkShiftId, day: DayKey, slot: SlotKey): boolean {
  if (shift === 'flexible') return false;
  if (shift === 'office') {
    return ['T2', 'T3', 'T4', 'T5', 'T6'].includes(day) && (slot === 'Sáng' || slot === 'Chiều');
  }
  if (shift === 'morning') {
    return day !== 'CN' && slot === 'Sáng';
  }
  if (shift === 'afternoon') {
    return day !== 'CN' && slot === 'Chiều';
  }
  return false;
}

function generateIcsContent(selectedCourses: CourseWithDistance[]): string {
  const dayToByDay: Record<DayKey, string> = {
    T2: 'MO',
    T3: 'TU',
    T4: 'WE',
    T5: 'TH',
    T6: 'FR',
    T7: 'SA',
    CN: 'SU',
  };
  const slotToTimes: Record<SlotKey, { start: string; end: string }> = {
    Sáng: { start: '083000', end: '113000' },
    Chiều: { start: '133000', end: '163000' },
    Tối: { start: '183000', end: '210000' },
  };

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ThongTinHocHanh//SmartCalendar v3.0//VI',
    'CALSCALE:GREGORIAN',
  ];

  selectedCourses.forEach((course) => {
    const sessions = parseCourseSessions(course);
    const byDays = Array.from(new Set(sessions.map((s) => dayToByDay[s.day]))).join(',');
    const firstSlot = sessions[0]?.slot || 'Tối';
    const times = slotToTimes[firstSlot];
    const startCompact = (course.startDate || '2027-01-12').replace(/-/g, '');
    const safeSummary = `${course.title} (${course.institution?.shortName || course.code})`.replace(
      /[,;]/g,
      ' '
    );
    const safeLocation = `${course.address}, ${course.district}, ${course.city}`.replace(
      /[,;]/g,
      ' '
    );

    lines.push(
      'BEGIN:VEVENT',
      `UID:${course.id}@thongtinhochanh.vn`,
      `DTSTAMP:20261218T000000Z`,
      `DTSTART:${startCompact}T${times.start}`,
      `DTEND:${startCompact}T${times.end}`,
      `RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=${byDays}`,
      `SUMMARY:${safeSummary}`,
      `LOCATION:${safeLocation}`,
      `DESCRIPTION:Lich hoc: ${course.scheduleText} (${course.duration}) - Chung chi: ${course.certificateName}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export default function SmartCalendarHub({
  courses,
  savedCourseIds,
  onSelectCourse,
}: SmartCalendarHubProps) {
  const [workShift, setWorkShift] = useState<WorkShiftId>('office');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const initial = savedCourseIds.filter((id) => courses.some((c) => c.id === id)).slice(0, 2);
    if (initial.length > 0) return initial;
    return courses.slice(0, 2).map((c) => c.id);
  });
  const [courseToAdd, setCourseToAdd] = useState<string>(courses[2]?.id || courses[0]?.id || '');

  const selectedCourses = useMemo(
    () =>
      selectedIds
        .map((id) => courses.find((c) => c.id === id))
        .filter((c): c is CourseWithDistance => Boolean(c)),
    [selectedIds, courses]
  );

  // Build cell map & detect conflicts
  const scheduleAnalysis = useMemo(() => {
    const cellCourses = new Map<string, CourseWithDistance[]>();
    const conflicts: string[] = [];
    const commuteWarnings: string[] = [];

    selectedCourses.forEach((course) => {
      const sessions = parseCourseSessions(course);
      sessions.forEach(({ day, slot }) => {
        const key = `${day}-${slot}`;
        const existing = cellCourses.get(key) || [];
        existing.push(course);
        cellCourses.set(key, existing);

        if (isWorkBusy(workShift, day, slot)) {
          conflicts.push(
            `Trùng giờ làm việc (${slot} ${day}): "${course.title}" (${course.scheduleText})`
          );
        }
      });

      if (!course.isOnline && course.distanceKm > 8 && workShift === 'office') {
        commuteWarnings.push(
          `"${course.title}" cách ${formatDistanceKm(course.distanceKm, false)} — cần dự phòng 30–40 phút di chuyển giờ cao điểm sau 17:30.`
        );
      }
    });

    cellCourses.forEach((list, key) => {
      if (list.length > 1) {
        const [day, slot] = key.split('-');
        conflicts.push(
          `Trùng giữa 2 khóa học (${slot} ${day}): ${list.map((c) => c.code).join(' và ')}`
        );
      }
    });

    return {
      cellCourses,
      conflicts: Array.from(new Set(conflicts)),
      commuteWarnings: Array.from(new Set(commuteWarnings)),
    };
  }, [selectedCourses, workShift]);

  const handleAddCourse = () => {
    if (!courseToAdd || selectedIds.includes(courseToAdd) || selectedIds.length >= 3) {
      return;
    }
    setSelectedIds((prev) => [...prev, courseToAdd]);
  };

  const handleExportIcs = () => {
    if (selectedCourses.length === 0) return;
    const content = generateIcsContent(selectedCourses);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Lich-hoc-ThongTinHocHanh.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B3B8C]">
              Smart Conflict-Free Calendar · Chuẩn RFC 5545 (.ics)
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Lịch học Thông minh Chống Trùng Ca &amp; Xuất Google / Apple Calendar
            </h3>
          </div>
          <button
            type="button"
            disabled={selectedCourses.length === 0}
            onClick={handleExportIcs}
            className="self-start md:self-auto min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#082B66] disabled:opacity-50 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất file lịch .ics ({selectedCourses.length} khóa)
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Controls Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-1.5">
              <div className="text-xs font-semibold text-[#334155]">
                1. Chọn khung giờ đi làm / bận cố định của bạn
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {WORK_SHIFTS.map((shift) => (
                  <button
                    key={shift.id}
                    type="button"
                    onClick={() => setWorkShift(shift.id)}
                    className={`p-2 text-left rounded-md border transition-colors cursor-pointer ${
                      workShift === shift.id
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0B3B8C]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{shift.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        workShift === shift.id ? 'text-white/75' : 'text-[#64748B]'
                      }`}
                    >
                      {shift.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2">
              <div className="text-xs font-semibold text-[#334155]">
                2. Xếp tối đa 3 khóa học thật vào thời khóa biểu tuần ({selectedCourses.length}/3)
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Chọn khóa học để xếp lịch"
                  value={courseToAdd}
                  onChange={(e) => setCourseToAdd(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs sm:text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {savedCourseIds.includes(c.id) ? '★ [Đã lưu] ' : ''}[
                      {c.institution?.shortName || c.city}] {c.title} ({c.scheduleText})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={selectedIds.length >= 3 || selectedIds.includes(courseToAdd)}
                  onClick={handleAddCourse}
                  className="h-10 px-3.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-45 rounded-md cursor-pointer inline-flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm vào lịch
                </button>
              </div>

              {/* Active Course Chips */}
              <div className="flex flex-wrap gap-2 pt-0.5">
                {selectedCourses.map((c, idx) => (
                  <div
                    key={c.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-md text-xs"
                  >
                    <span className="font-mono font-bold text-[#0B3B8C]">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(c)}
                      className="font-semibold text-[#0F172A] hover:text-[#DC2626] max-w-[220px] truncate cursor-pointer"
                    >
                      {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds((prev) => prev.filter((id) => id !== c.id))
                      }
                      aria-label={`Xóa ${c.title} khỏi lịch`}
                      className="text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Conflict / Clear Banner */}
          {scheduleAnalysis.conflicts.length > 0 ? (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg space-y-1">
              <div className="text-xs font-bold text-[#991B1B] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Phát hiện {scheduleAnalysis.conflicts.length} xung đột lịch học / ca làm việc
              </div>
              <ul className="text-xs text-[#7F1D1D] space-y-0.5 pl-5 list-disc">
                {scheduleAnalysis.conflicts.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-[#166534]">
              <span className="font-semibold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Lịch học hoàn toàn thông thoáng — không trùng ca làm việc và không chồng chéo lớp!
              </span>
              <span className="text-[11px] inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Sẵn sàng xuất file .ics sang điện thoại
              </span>
            </div>
          )}

          {scheduleAnalysis.commuteWarnings.length > 0 && (
            <div className="p-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {scheduleAnalysis.commuteWarnings.map((w, idx) => (
                  <div key={idx}>{w}</div>
                ))}
              </div>
            </div>
          )}

          {/* Mon–Sun Timetable Grid */}
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#334155]">
                  <th className="py-2.5 px-3 w-20">Khung giờ</th>
                  {DAYS.map((day) => (
                    <th key={day} className="py-2.5 px-2.5 text-center border-l border-[#E2E8F0]">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {SLOTS.map((slot) => (
                  <tr key={slot}>
                    <td className="py-3 px-3 font-semibold text-[#0F172A] bg-[#F8FAFC]">
                      {slot}
                    </td>
                    {DAYS.map((day) => {
                      const busy = isWorkBusy(workShift, day, slot);
                      const cellList =
                        scheduleAnalysis.cellCourses.get(`${day}-${slot}`) || [];
                      const hasConflict =
                        cellList.length > 1 || (busy && cellList.length > 0);

                      return (
                        <td
                          key={`${day}-${slot}`}
                          className={`py-2 px-2 align-top border-l border-[#E2E8F0] min-h-[64px] ${
                            hasConflict
                              ? 'bg-[#FEF2F2]'
                              : busy
                              ? 'bg-[#F1F5F9]/80'
                              : 'bg-white'
                          }`}
                        >
                          {busy && (
                            <div className="text-[10px] font-medium text-[#64748B] mb-1">
                              Giờ đi làm
                            </div>
                          )}
                          {cellList.map((course) => (
                            <button
                              key={course.id}
                              type="button"
                              onClick={() => onSelectCourse(course)}
                              className={`w-full text-left p-1.5 rounded mb-1 text-[11px] leading-tight cursor-pointer transition-colors ${
                                hasConflict
                                  ? 'bg-[#DC2626] text-white'
                                  : 'bg-[#0B3B8C] text-white hover:bg-[#082B66]'
                              }`}
                            >
                              <div className="font-bold truncate">{course.code}</div>
                              <div className="truncate opacity-90">{course.title}</div>
                            </button>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
