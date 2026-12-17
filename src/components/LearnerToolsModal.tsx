import {
  AlertTriangle,
  Award,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  GraduationCap,
  Percent,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PLACEMENT_TRACKS } from '../data/onlineEventsData';
import { VoucherCampaign } from '../types/education';
import { formatDistanceKm, formatVnd } from '../utils/distance';
import { downloadCourseIcs } from '../utils/exportTools';
import { CourseWithDistance } from './CourseBoard';

export type LearnerToolTab = 'placement' | 'scheduler' | 'group' | 'vouchers';

interface LearnerToolsModalProps {
  open: boolean;
  initialTab: LearnerToolTab;
  allCourses: CourseWithDistance[];
  savedCourseIds: string[];
  vouchers: VoucherCampaign[];
  onSelectCourse: (course: CourseWithDistance) => void;
  onClose: () => void;
}

const WEEK_DAYS = [
  { key: 2, label: 'T2' },
  { key: 3, label: 'T3' },
  { key: 4, label: 'T4' },
  { key: 5, label: 'T5' },
  { key: 6, label: 'T6' },
  { key: 7, label: 'T7' },
  { key: 8, label: 'CN' },
];

const SLOTS = ['Sáng', 'Chiều', 'Tối'] as const;

function extractCourseDaysAndSlot(course: CourseWithDistance): {
  days: number[];
  slot: 'Sáng' | 'Chiều' | 'Tối';
} {
  const txt = `${course.scheduleText} ${course.timeSlot}`.toLowerCase();
  const days = new Set<number>();

  if (txt.includes('2 - 4 - 6') || txt.includes('2-4-6') || txt.includes('thứ 2')) {
    days.add(2);
  }
  if (txt.includes('2 - 4 - 6') || txt.includes('2-4-6') || txt.includes('thứ 4')) {
    days.add(4);
  }
  if (txt.includes('2 - 4 - 6') || txt.includes('2-4-6') || txt.includes('thứ 6')) {
    days.add(6);
  }
  if (txt.includes('3 - 5 - 7') || txt.includes('3-5-7') || txt.includes('thứ 3')) {
    days.add(3);
  }
  if (txt.includes('3 - 5 - 7') || txt.includes('3-5-7') || txt.includes('thứ 5')) {
    days.add(5);
  }
  if (
    txt.includes('3 - 5 - 7') ||
    txt.includes('3-5-7') ||
    txt.includes('thứ 7') ||
    txt.includes('t7') ||
    txt.includes('cuối tuần')
  ) {
    days.add(7);
  }
  if (txt.includes('chủ nhật') || txt.includes('cn') || txt.includes('cuối tuần')) {
    days.add(8);
  }

  if (days.size === 0) {
    if (course.timeSlot === 'Cuối tuần') {
      days.add(7);
      days.add(8);
    } else {
      days.add(2);
      days.add(4);
      days.add(6);
    }
  }

  let slot: 'Sáng' | 'Chiều' | 'Tối' = 'Tối';
  if (course.timeSlot === 'Sáng' || txt.includes('sáng')) slot = 'Sáng';
  else if (course.timeSlot === 'Chiều' || txt.includes('chiều')) slot = 'Chiều';
  else slot = 'Tối';

  return { days: Array.from(days).sort(), slot };
}

export default function LearnerToolsModal({
  open,
  initialTab,
  allCourses,
  savedCourseIds,
  vouchers,
  onSelectCourse,
  onClose,
}: LearnerToolsModalProps) {
  const [activeTab, setActiveTab] = useState<LearnerToolTab>(initialTab);

  // Tab 1: Placement Test state
  const [trackId, setTrackId] = useState(PLACEMENT_TRACKS[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [testCompleted, setTestCompleted] = useState(false);

  // Tab 2: Smart Anti-Conflict Schedule Builder
  const [selectedScheduleIds, setSelectedScheduleIds] = useState<string[]>([]);
  const [addCourseId, setAddCourseId] = useState('');

  // Tab 3: Group Discount & 0% Installment Calculator
  const [groupCourseId, setGroupCourseId] = useState(allCourses[0]?.id || '');
  const [groupSize, setGroupSize] = useState(3);
  const [installmentMonths, setInstallmentMonths] = useState<3 | 6 | 9 | 12>(6);
  const [groupCode, setGroupCode] = useState('');
  const [copiedText, setCopiedText] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (open && selectedScheduleIds.length === 0) {
      if (savedCourseIds.length > 0) {
        setSelectedScheduleIds(savedCourseIds.slice(0, 4));
      } else if (allCourses.length >= 2) {
        setSelectedScheduleIds([allCourses[0].id, allCourses[1].id]);
      }
    }
    if (!groupCourseId && allCourses[0]) {
      setGroupCourseId(allCourses[0].id);
    }
    if (!addCourseId && allCourses[0]) {
      setAddCourseId(allCourses[0].id);
    }
  }, [open, savedCourseIds, allCourses, selectedScheduleIds.length, groupCourseId, addCourseId]);

  const activeTrack = useMemo(
    () => PLACEMENT_TRACKS.find((t) => t.id === trackId) || PLACEMENT_TRACKS[0],
    [trackId]
  );

  const totalScore = useMemo(() => {
    return activeTrack.questions.reduce((sum, q) => sum + (answers[q.id] || 0), 0);
  }, [activeTrack, answers]);

  const allAnswered = activeTrack.questions.every((q) => typeof answers[q.id] === 'number');

  const matchedLevel = useMemo(() => {
    return (
      activeTrack.levels.find(
        (l) => totalScore >= l.minScore && totalScore <= l.maxScore
      ) || activeTrack.levels[0]
    );
  }, [activeTrack, totalScore]);

  const recommendedCourses = useMemo(() => {
    const kws = matchedLevel.recommendedKeywords.map((k) => k.toLowerCase());
    const scored = allCourses.map((c) => {
      const hay = `${c.title} ${c.subcategory} ${c.trainingSystem} ${c.summary}`.toLowerCase();
      let match = c.categoryId === activeTrack.relatedCategoryId ? 3 : 0;
      kws.forEach((kw) => {
        if (hay.includes(kw)) match += 2;
      });
      return { course: c, match };
    });
    return scored
      .sort((a, b) => b.match - a.match || a.course.distanceKm - b.course.distanceKm)
      .slice(0, 3)
      .map((s) => s.course);
  }, [allCourses, activeTrack, matchedLevel]);

  // Timetable grid + conflict detection
  const scheduledCourses = useMemo(
    () =>
      selectedScheduleIds
        .map((id) => allCourses.find((c) => c.id === id))
        .filter((c): c is CourseWithDistance => Boolean(c)),
    [selectedScheduleIds, allCourses]
  );

  const timetableCells = useMemo(() => {
    const map: Record<string, CourseWithDistance[]> = {};
    scheduledCourses.forEach((course) => {
      const { days, slot } = extractCourseDaysAndSlot(course);
      days.forEach((d) => {
        const key = `${d}-${slot}`;
        if (!map[key]) map[key] = [];
        map[key].push(course);
      });
    });
    return map;
  }, [scheduledCourses]);

  const conflicts = useMemo(() => {
    return Object.entries(timetableCells)
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => {
        const [dayNum, slot] = key.split('-');
        const dayLabel = WEEK_DAYS.find((d) => String(d.key) === dayNum)?.label || dayNum;
        return {
          key,
          label: `${dayLabel} · Buổi ${slot}`,
          courses: list,
        };
      });
  }, [timetableCells]);

  // Group discount & installment math
  const groupCourse =
    allCourses.find((c) => c.id === groupCourseId) || allCourses[0] || null;
  const groupDiscountPercent = groupSize >= 5 ? 15 : groupSize >= 3 ? 10 : groupSize >= 2 ? 5 : 0;
  const groupPerPersonVnd = groupCourse
    ? Math.round(groupCourse.tuitionVnd * (1 - groupDiscountPercent / 100))
    : 0;
  const monthlyInstallmentVnd = Math.round(groupPerPersonVnd / installmentMonths);

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedText(label);
    setTimeout(() => setCopiedText(''), 2000);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bộ công cụ thông minh cho học viên"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E2E8F0] w-full sm:max-w-4xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#CBD5E1] rounded-full" />
        </div>

        {/* Sticky Modal Header */}
        <div className="sticky top-0 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 z-10">
          <div>
            <p className="text-xs font-semibold text-[#DC2626]">
              Trợ lý Học viên ThôngTinHọcHành
            </p>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
              Test trình độ 3 phút · Chống trùng lịch · Lập nhóm &amp; Học bổng
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bộ công cụ học viên"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] hover:bg-[#EEF2F7] rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Segmented Tabs */}
        <div className="px-4 sm:px-6 pt-4">
          <div className="flex flex-nowrap sm:flex-wrap gap-1 p-1 bg-[#EEF2F7] rounded-md overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('placement')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'placement'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Test trình độ 3 phút
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scheduler')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'scheduler'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Xếp lịch chống trùng ({scheduledCourses.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('group')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'group'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Lập nhóm &amp; Trả góp 0%
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vouchers')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'vouchers'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              Mã học bổng ({vouchers.filter((v) => v.active).length})
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {/* ==============================================================
              TAB 1: 3-MINUTE PLACEMENT TEST
             ============================================================== */}
          {activeTab === 'placement' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {PLACEMENT_TRACKS.map((track) => {
                  const active = track.id === trackId;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        setTrackId(track.id);
                        setAnswers({});
                        setTestCompleted(false);
                      }}
                      className={`px-3.5 py-2 text-left rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] hover:border-[#0B3B8C]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{track.title}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-white/80' : 'text-[#64748B]'
                        }`}
                      >
                        {track.durationText}
                      </div>
                    </button>
                  );
                })}
              </div>

              {!testCompleted ? (
                <div className="space-y-4">
                  <p className="text-xs text-[#475569] bg-[#F7F9FC] border border-[#E2E8F0] p-3">
                    {activeTrack.subtitle}. Chọn phương án sát nhất với trình độ hiện tại của bạn:
                  </p>

                  {activeTrack.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 bg-white border border-[#E2E8F0] space-y-2.5"
                    >
                      <p className="text-sm font-semibold text-[#0F172A]">
                        <span className="font-mono text-[#DC2626] mr-1.5">
                          0{idx + 1}.
                        </span>
                        {q.prompt}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => {
                          const picked = answers[q.id] === opt.score && optIdx === q.options.findIndex((o) => o.label === opt.label);
                          const isSelected = answers[`${q.id}-idx`] === optIdx;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: opt.score,
                                  [`${q.id}-idx`]: optIdx,
                                }))
                              }
                              className={`w-full text-left px-3 py-2.5 text-xs sm:text-sm rounded border transition-colors cursor-pointer ${
                                isSelected || (picked && answers[`${q.id}-idx`] === undefined)
                                  ? 'bg-[#EEF4FF] border-[#0B3B8C] text-[#0B3B8C] font-semibold'
                                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:border-[#94A3B8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#64748B] tabular-nums">
                      Đã trả lời:{' '}
                      <strong>
                        {activeTrack.questions.filter((q) => typeof answers[q.id] === 'number').length}/
                        {activeTrack.questions.length}
                      </strong>{' '}
                      câu
                    </span>
                    <button
                      type="button"
                      disabled={!allAnswered}
                      onClick={() => setTestCompleted(true)}
                      className="min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 rounded cursor-pointer"
                    >
                      Xem kết quả &amp; Khóa học phù hợp
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 bg-[#EEF4FF] border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C]">
                        <Award className="w-4 h-4 text-[#DC2626]" />
                        Kết quả đánh giá năng lực · {totalScore}/15 điểm
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#0F172A] mt-1">
                        {matchedLevel.levelLabel}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#334155] mt-1.5 leading-relaxed">
                        {matchedLevel.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers({});
                        setTestCompleted(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B3B8C] bg-white border border-[#BFDBFE] rounded hover:bg-[#F8FAFC] shrink-0 cursor-pointer self-start"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Làm lại test
                    </button>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B3B8C] mb-2.5">
                      Khóa học xếp đúng trình độ của bạn (ưu tiên gần vị trí hiện tại)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {recommendedCourses.map((course) => (
                        <div
                          key={course.id}
                          className="p-3.5 bg-white border border-[#E2E8F0] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="text-[11px] font-semibold text-[#DC2626] tabular-nums">
                              {formatDistanceKm(course.distanceKm, course.isOnline)} ·{' '}
                              {course.institution?.shortName}
                            </div>
                            <h5 className="font-serif text-sm font-bold text-[#0F172A] mt-1 leading-snug">
                              {course.title}
                            </h5>
                            <p className="text-xs text-[#475569] mt-1">
                              {course.scheduleText}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-[#0B3B8C] tabular-nums">
                              {formatVnd(course.tuitionVnd)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectCourse(course);
                              }}
                              className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                            >
                              Xem lớp &rarr;
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==============================================================
              TAB 2: SMART ANTI-CONFLICT SCHEDULE BUILDER
             ============================================================== */}
          {activeTab === 'scheduler' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Chọn khóa học để thêm vào thời khóa biểu"
                  value={addCourseId}
                  onChange={(e) => setAddCourseId(e.target.value)}
                  className="flex-1 h-11 px-3 text-xs sm:text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                >
                  {allCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} — {c.scheduleText} ({formatVnd(c.tuitionVnd)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (addCourseId && !selectedScheduleIds.includes(addCourseId)) {
                      setSelectedScheduleIds((prev) => [...prev, addCourseId]);
                    }
                  }}
                  className="min-h-[44px] px-4 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Thêm vào lịch
                </button>
              </div>

              {/* Conflict Banner */}
              {conflicts.length > 0 ? (
                <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Phát hiện {conflicts.length} khung giờ bị trùng lịch!
                  </div>
                  {conflicts.map((cf) => (
                    <p key={cf.key} className="text-[#991B1B]">
                      • <strong>{cf.label}:</strong> {cf.courses.map((c) => c.title).join(' ↔ ')}
                    </p>
                  ))}
                </div>
              ) : scheduledCourses.length > 0 ? (
                <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#15803D] flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Thời khóa biểu hợp lệ — không có buổi học nào bị trùng giờ!
                </div>
              ) : null}

              {/* Selected courses chips + export */}
              {scheduledCourses.length > 0 && (
                <div className="space-y-2">
                  {scheduledCourses.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0F172A]">{c.title}</span>
                        <span className="text-[#64748B] ml-2">
                          ({c.scheduleText} · {formatVnd(c.tuitionVnd)})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            downloadCourseIcs(c, c.institution?.shortName || c.campusName)
                          }
                          className="inline-flex items-center gap-1 text-[#0B3B8C] hover:underline cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          .ics
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedScheduleIds((prev) => prev.filter((id) => id !== c.id))
                          }
                          aria-label="Gỡ khỏi lịch"
                          className="text-[#DC2626] hover:text-[#991B1B] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Mon-Sun Visual Matrix */}
              <div className="overflow-x-auto border border-[#E2E8F0]">
                <table className="w-full text-left border-collapse text-xs min-w-[560px]">
                  <thead>
                    <tr className="bg-[#0B3B8C] text-white">
                      <th className="py-2 px-2.5 w-20">Buổi</th>
                      {WEEK_DAYS.map((d) => (
                        <th key={d.key} className="py-2 px-2 text-center border-l border-white/20">
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {SLOTS.map((slot) => (
                      <tr key={slot}>
                        <td className="py-3 px-2.5 font-semibold text-[#0F172A] bg-[#F8FAFC]">
                          {slot}
                        </td>
                        {WEEK_DAYS.map((d) => {
                          const cellCourses = timetableCells[`${d.key}-${slot}`] || [];
                          const isConflict = cellCourses.length > 1;
                          return (
                            <td
                              key={d.key}
                              className={`py-2 px-1.5 align-top border-l border-[#E2E8F0] ${
                                isConflict
                                  ? 'bg-[#FEF2F2]'
                                  : cellCourses.length === 1
                                  ? 'bg-[#EEF4FF]'
                                  : 'bg-white'
                              }`}
                            >
                              {cellCourses.map((c) => (
                                <div
                                  key={c.id}
                                  className={`p-1.5 mb-1 last:mb-0 rounded text-[11px] leading-tight font-medium ${
                                    isConflict
                                      ? 'bg-[#DC2626] text-white'
                                      : 'bg-white border border-[#BFDBFE] text-[#0B3B8C]'
                                  }`}
                                >
                                  {c.code} · {c.title.slice(0, 26)}…
                                </div>
                              ))}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] tabular-nums">
                <span>
                  Tổng học phí dự kiến ({scheduledCourses.length} khóa):{' '}
                  <strong className="font-mono text-sm text-[#DC2626]">
                    {formatVnd(scheduledCourses.reduce((s, c) => s + c.tuitionVnd, 0))}
                  </strong>
                </span>
                <span>Mẹo: Nhấn “.ics” từng lớp để đồng bộ thẳng vào Google Calendar.</span>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 3: GROUP DISCOUNT BUILDER & 0% INSTALLMENT CALCULATOR
             ============================================================== */}
          {activeTab === 'group' && groupCourse && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Chọn khóa học muốn lập nhóm / trả góp
                  </label>
                  <select
                    value={groupCourse.id}
                    onChange={(e) => {
                      setGroupCourseId(e.target.value);
                      setGroupCode('');
                    }}
                    className="w-full h-11 px-3 text-xs sm:text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  >
                    {allCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({formatVnd(c.tuitionVnd)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Số người cùng học
                    </label>
                    <select
                      value={groupSize}
                      onChange={(e) => setGroupSize(Number(e.target.value))}
                      className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    >
                      <option value={1}>1 người (0%)</option>
                      <option value={2}>Nhóm 2 người (-5%)</option>
                      <option value={3}>Nhóm 3 người (-10%)</option>
                      <option value={4}>Nhóm 4 người (-10%)</option>
                      <option value={5}>Nhóm 5+ người (-15%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Kỳ hạn trả góp 0%
                    </label>
                    <select
                      value={installmentMonths}
                      onChange={(e) =>
                        setInstallmentMonths(Number(e.target.value) as 3 | 6 | 9 | 12)
                      }
                      className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    >
                      <option value={3}>3 tháng (0%)</option>
                      <option value={6}>6 tháng (0%)</option>
                      <option value={9}>9 tháng (0%)</option>
                      <option value={12}>12 tháng (0%)</option>
                    </select>
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F7F9FC] border border-[#E2E8F0] tabular-nums">
                <div>
                  <dt className="text-xs text-[#64748B]">Học phí gốc / người</dt>
                  <dd className="font-mono text-base font-semibold text-[#475569] line-through mt-0.5">
                    {formatVnd(groupCourse.tuitionVnd)}
                  </dd>
                  <dd className="text-[11px] text-[#15803D] font-semibold">
                    Ưu đãi nhóm {groupSize} người: -{groupDiscountPercent}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Học phí sau giảm / người</dt>
                  <dd className="font-mono text-xl font-bold text-[#0B3B8C] mt-0.5">
                    {formatVnd(groupPerPersonVnd)}
                  </dd>
                  <dd className="text-[11px] text-[#64748B]">
                    Tiết kiệm {formatVnd(groupCourse.tuitionVnd - groupPerPersonVnd)}/người
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">
                    Trả góp 0% ({installmentMonths} tháng)
                  </dt>
                  <dd className="font-mono text-xl font-bold text-[#DC2626] mt-0.5">
                    {formatVnd(monthlyInstallmentVnd)}/tháng
                  </dd>
                  <dd className="text-[11px] text-[#64748B]">
                    Hỗ trợ thẻ tín dụng &amp; chia 2 đợt tại trường
                  </dd>
                </div>
              </dl>

              <div className="p-4 bg-white border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-[#0F172A]">
                    Tạo mã rủ đồng nghiệp / bạn bè lập nhóm học chung
                  </h4>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Gửi mã nhóm qua Zalo/Email để cùng hưởng mức giảm -{groupDiscountPercent}% cho khóa {groupCourse.code}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const generated = `NHOM-${groupCourse.code.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
                    setGroupCode(generated);
                  }}
                  className="min-h-[42px] px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded cursor-pointer whitespace-nowrap shrink-0"
                >
                  Tạo link rủ nhóm ngay
                </button>
              </div>

              {groupCode && (
                <div className="p-4 bg-[#EEF4FF] border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B3B8C]">
                      Mã nhóm đã khởi tạo: <span className="font-mono text-sm">{groupCode}</span>
                    </p>
                    <p className="text-[#334155] mt-0.5">
                      Gửi mã này khi điền form đăng ký khóa học để phòng tuyển sinh áp dụng giảm -{groupDiscountPercent}%.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'group',
                        `Mình đang lập nhóm học chung khóa "${groupCourse.title}" (${groupCourse.institution?.shortName}) để giảm ${groupDiscountPercent}% học phí! Mã nhóm: ${groupCode}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold bg-white border border-[#0B3B8C] text-[#0B3B8C] rounded hover:bg-[#F8FAFC] cursor-pointer shrink-0"
                  >
                    {copiedText === 'group' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        Đã sao chép lời mời
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Sao chép lời mời Zalo
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ==============================================================
              TAB 4: LIVE SCHOOL VOUCHERS & SCHOLARSHIPS
             ============================================================== */}
          {activeTab === 'vouchers' && (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-[#475569]">
                Sao chép mã ưu đãi bên dưới và dán trực tiếp vào ô <strong>Mã học bổng / Voucher</strong> khi đăng ký khóa học.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {vouchers
                  .filter((v) => v.active)
                  .map((v) => (
                    <div
                      key={v.id}
                      className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-[#0B3B8C]">
                            {v.code}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono text-xs font-bold text-[#DC2626] tabular-nums">
                            <Percent className="w-3 h-3" />
                            Giảm {v.discountPercent}%
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-[#0F172A] mt-1">
                          {v.title}
                        </h4>
                        <p className="text-xs text-[#475569] mt-0.5">
                          {v.institutionName}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
                        <span>
                          Hạn dùng: {v.expiresAt} · Còn {Math.max(0, v.maxUses - v.usedCount)} suất
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(v.id, v.code)}
                          className="inline-flex items-center gap-1 font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                        >
                          {copiedText === v.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#15803D]" />
                              Đã chép
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Sao chép mã
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
