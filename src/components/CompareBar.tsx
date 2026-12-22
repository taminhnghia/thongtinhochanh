import { Award, CheckCircle2, GitCompare, Sparkles, TrendingUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { getRemainingSeats } from '../utils/catalogCounting';
import { CourseWithDistance } from './CourseBoard';

interface CompareBarProps {
  courses: CourseWithDistance[];
  onRemove: (courseId: string) => void;
  onClearAll: () => void;
  onSelectCourse: (course: CourseWithDistance) => void;
}

interface CourseValueMetrics {
  courseId: string;
  estimatedHours: number;
  costPerHourVnd: number;
  trustValueScore: number;
  roiMonths: number;
  highlights: string[];
}

function parseEstimatedHours(duration: string): number {
  const lower = duration.toLowerCase();
  const numMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  const value = numMatch ? Number(numMatch[1].replace(',', '.')) : 0;

  if (!value) return 48;
  if (lower.includes('giờ') || lower.includes('tiết')) {
    return Math.max(12, Math.round(value));
  }
  if (lower.includes('buổi')) {
    return Math.max(12, Math.round(value * 2.5));
  }
  if (lower.includes('tuần')) {
    return Math.max(18, Math.round(value * 6));
  }
  if (lower.includes('tháng')) {
    return Math.max(24, Math.round(value * 24));
  }
  if (lower.includes('năm')) {
    return Math.max(180, Math.round(value * 360));
  }
  return 48;
}

function computeCourseMetrics(
  course: CourseWithDistance,
  allCompared: CourseWithDistance[]
): CourseValueMetrics {
  const estimatedHours = parseEstimatedHours(course.duration);
  const costPerHourVnd = Math.round(course.tuitionVnd / estimatedHours);

  // 1. Accreditation & verified rating (max 38 pts) — never default to fabricated 4.6
  const hasVerifiedRating = (course.reviewCount || 0) > 0 && course.rating > 0;
  const ratingScore = hasVerifiedRating ? Math.min(26, Math.round((course.rating / 5) * 26)) : 0;
  const verifiedScore = course.institution?.verified ? 12 : 6;

  // 2. Cost efficiency relative to compared set & market benchmark (max 28 pts)
  const minCostPerHour = Math.min(
    ...allCompared.map((c) => Math.round(c.tuitionVnd / parseEstimatedHours(c.duration)))
  );
  const efficiencyRatio =
    costPerHourVnd > 0 ? Math.min(1, minCostPerHour / costPerHourVnd) : 1;
  const costScore = Math.round(14 + efficiencyRatio * 14);

  // 3. Location / flexibility advantage (max 20 pts)
  let proximityScore = 15;
  if (course.isOnline) {
    proximityScore = 18;
  } else if (course.distanceKm <= 3) {
    proximityScore = 20;
  } else if (course.distanceKm <= 7) {
    proximityScore = 16;
  } else if (course.distanceKm <= 14) {
    proximityScore = 12;
  } else {
    proximityScore = 8;
  }

  // 4. Syllabus clarity & open seats (max 14 pts)
  const syllabusScore = Math.min(8, (course.modules?.length || 2) * 2);
  const seatStatus = getRemainingSeats(course);
  const seatScore = seatStatus.status === 'available' ? 6 : 2;

  const trustValueScore = Math.min(
    99,
    ratingScore + verifiedScore + costScore + proximityScore + syllabusScore + seatScore
  );

  // Estimated ROI payback in months based on tuition vs conservative skill salary uplift
  const monthlySalaryUplift =
    course.categoryId === 'cntt-do-hoa' || course.categoryId === 'tai-chinh'
      ? 2_800_000
      : course.categoryId === 'kinh-doanh' || course.categoryId === 'tieng-anh'
      ? 2_400_000
      : 1_900_000;
  const roiMonths = Math.max(
    1,
    Math.round((course.tuitionVnd / monthlySalaryUplift) * 10) / 10
  );

  const highlights: string[] = [];
  if (costPerHourVnd === minCostPerHour && allCompared.length > 1) {
    highlights.push('Chi phí/giờ tối ưu nhất');
  }
  if (!course.isOnline && course.distanceKm <= 5) {
    highlights.push('Di chuyển gần dưới 5 km');
  }
  if (course.isOnline) {
    highlights.push('Linh hoạt học trực tuyến');
  }
  if (course.institution?.verified) {
    highlights.push('Đơn vị đã xác thực hồ sơ');
  }

  return {
    courseId: course.id,
    estimatedHours,
    costPerHourVnd,
    trustValueScore,
    roiMonths,
    highlights: highlights.slice(0, 2),
  };
}

export default function CompareBar({
  courses,
  onRemove,
  onClearAll,
  onSelectCourse,
}: CompareBarProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const metricsMap = useMemo(() => {
    const map = new Map<string, CourseValueMetrics>();
    courses.forEach((course) => {
      map.set(course.id, computeCourseMetrics(course, courses));
    });
    return map;
  }, [courses]);

  const bestCourseId = useMemo(() => {
    if (courses.length < 2) return null;
    let topId: string | null = null;
    let topScore = -1;
    courses.forEach((c) => {
      const m = metricsMap.get(c.id);
      if (m && m.trustValueScore > topScore) {
        topScore = m.trustValueScore;
        topId = c.id;
      }
    });
    return topId;
  }, [courses, metricsMap]);

  if (courses.length === 0) return null;

  return (
    <>
      {/* Compact Bottom Compare Tray */}
      <div className="fixed bottom-16 lg:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-[#0F172A] text-white border border-[#1E293B] px-3.5 sm:px-4 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-lg">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <GitCompare className="w-4 h-4 text-[#FCA5A5] shrink-0" />
          <div className="text-xs truncate">
            <span className="font-semibold tabular-nums">
              So sánh thông minh ({courses.length}/4):
            </span>{' '}
            <span className="text-white/80">
              {courses.map((c) => c.code).join(' · ')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[36px] px-2.5 py-1.5 text-xs text-white/75 hover:text-white cursor-pointer"
          >
            Bỏ chọn
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-md transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Chấm điểm &amp; So sánh
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal with Trust & Value Index */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="So sánh thông minh & Chấm điểm Minh bạch"
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-[#CBD5E1] w-full sm:max-w-5xl max-h-[92vh] rounded-t-2xl sm:rounded-lg overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden pt-2.5 flex justify-center">
              <div className="w-10 h-1 bg-[#CBD5E1] rounded-full" />
            </div>

            <div className="sticky top-0 z-10 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
                  Trust &amp; Value Index · Đối chiếu học phí thực
                </div>
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
                  So sánh Khóa học Thông minh &amp; Chấm điểm Minh bạch
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng bảng so sánh"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b-2 border-[#0F172A]">
                    <th className="py-3 pr-4 text-xs font-bold uppercase tracking-wider text-[#64748B] w-44 align-bottom">
                      Tiêu chí định lượng
                    </th>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      return (
                        <th
                          key={c.id}
                          className={`py-3 px-4 align-top ${
                            isWinner ? 'bg-[#EFF6FF]' : ''
                          }`}
                        >
                          {isWinner && (
                            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#0B3B8C] mb-1.5">
                              <Award className="w-3.5 h-3.5 text-[#DC2626]" />
                              Lựa chọn Đáng tiền nhất
                            </div>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-serif text-base font-bold text-[#0F172A] leading-snug">
                              {c.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRemove(c.id)}
                              aria-label={`Bỏ ${c.title}`}
                              className="p-1 text-[#94A3B8] hover:text-[#DC2626] shrink-0 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-xs font-normal text-[#475569] mt-1">
                            {c.institution?.shortName || c.campusName} · {c.code}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs sm:text-sm">
                  {/* Trust & Value Index Row */}
                  <tr className="bg-[#F8FAFC]">
                    <td className="py-3.5 pr-4 font-semibold text-[#0F172A]">
                      Điểm Minh bạch &amp; Giá trị
                      <div className="text-[11px] font-normal text-[#64748B]">
                        Thang điểm /100
                      </div>
                    </td>
                    {courses.map((c) => {
                      const m = metricsMap.get(c.id)!;
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3.5 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/70' : ''
                          }`}
                        >
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={`text-xl font-bold font-mono ${
                                isWinner ? 'text-[#0B3B8C]' : 'text-[#0F172A]'
                              }`}
                            >
                              {m.trustValueScore}
                            </span>
                            <span className="text-xs text-[#64748B]">/100 điểm</span>
                          </div>
                          <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full mt-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isWinner ? 'bg-[#0B3B8C]' : 'bg-[#64748B]'
                              }`}
                              style={{ width: `${m.trustValueScore}%` }}
                            />
                          </div>
                          {m.highlights.length > 0 && (
                            <div className="mt-1.5 flex flex-col gap-0.5 text-[11px] text-[#334155]">
                              {m.highlights.map((h) => (
                                <span key={h} className="inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-[#0B3B8C] shrink-0" />
                                  {h}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Tuition & Cost Per Hour */}
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Học phí &amp; Giá / giờ học
                    </td>
                    {courses.map((c) => {
                      const m = metricsMap.get(c.id)!;
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/40' : ''
                          }`}
                        >
                          <div className="font-mono font-bold text-[#0F172A]">
                            {formatVnd(c.tuitionVnd)}
                          </div>
                          <div className="text-xs text-[#0B3B8C] font-medium mt-0.5">
                            ≈ {formatVnd(m.costPerHourVnd)} / giờ ({m.estimatedHours} giờ)
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* ROI Payback */}
                  <tr className="bg-[#F8FAFC]">
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Ước tính hoàn vốn (ROI)
                    </td>
                    {courses.map((c) => {
                      const m = metricsMap.get(c.id)!;
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/70' : ''
                          }`}
                        >
                          <div className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                            <TrendingUp className="w-3.5 h-3.5 text-[#DC2626]" />
                            ~{m.roiMonths} tháng đi làm
                          </div>
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            Dựa trên mức tăng thu nhập kỹ năng cùng nhóm ngành
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Distance & Commute */}
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Khoảng cách &amp; Di chuyển
                    </td>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/40' : ''
                          }`}
                        >
                          <div className="font-mono font-semibold text-[#DC2626]">
                            {formatDistanceKm(c.distanceKm, c.isOnline)}
                          </div>
                          <div className="text-xs text-[#475569]">
                            {estimateCommuteText(c.distanceKm, c.isOnline)} · {c.district}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Certificate & System */}
                  <tr className="bg-[#F8FAFC]">
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Văn bằng &amp; Hệ đào tạo
                    </td>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 text-[#0F172A] ${
                            isWinner ? 'bg-[#EFF6FF]/70' : ''
                          }`}
                        >
                          <div className="font-medium">{c.certificateName}</div>
                          <div className="text-xs text-[#64748B] mt-0.5">
                            {c.trainingSystem}
                            {(c.reviewCount || 0) > 0 && c.rating > 0
                              ? ` · Đánh giá ${c.rating.toFixed(1)}/5`
                              : ' · Chưa có đánh giá xác thực'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Schedule */}
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Khai giảng &amp; Lịch học
                    </td>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/40' : ''
                          }`}
                        >
                          <div className="font-semibold text-[#0B3B8C]">
                            {parseDateParts(c.startDate).fullDisplay}
                          </div>
                          <div className="text-xs text-[#475569] mt-0.5">
                            {c.scheduleText} ({c.duration})
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Total Fee / Material / Refund Disclosure */}
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Chi phí phát sinh &amp; Hoàn phí
                    </td>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      const tuitionLabel =
                        c.tuitionVnd > 0 && c.tuitionKnown !== false
                          ? `Học phí niêm yết: ${formatVnd(c.tuitionVnd)}`
                          : c.tuitionNote || 'Học phí: Liên hệ trường';
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/40' : ''
                          }`}
                        >
                          <div className="font-mono font-semibold text-[#0F172A]">
                            {tuitionLabel}
                          </div>
                          <div className="text-[11px] text-[#475569] mt-0.5">
                            Phí phát sinh: {c.extraFeesNote || 'Chưa công bố tách riêng — cần xác nhận trực tiếp'}
                          </div>
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            Hoàn phí: {c.feeRefundPolicy || 'Cần xác nhận trực tiếp với trường'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Seats */}
                  <tr className="bg-[#F8FAFC]">
                    <td className="py-3 pr-4 font-semibold text-[#475569]">
                      Chỉ tiêu còn lại
                    </td>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-3 px-4 tabular-nums ${
                            isWinner ? 'bg-[#EFF6FF]/70' : ''
                          }`}
                        >
                          <strong className="text-[#0F172A]">{getRemainingSeats(c).label}</strong>
                        </td>
                      );
                    })}
                  </tr>

                  {/* Action */}
                  <tr>
                    <td className="py-4 pr-4 font-semibold text-[#475569]">
                      Hành động
                    </td>
                    {courses.map((c) => {
                      const isWinner = bestCourseId === c.id;
                      return (
                        <td
                          key={c.id}
                          className={`py-4 px-4 ${isWinner ? 'bg-[#EFF6FF]/40' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setModalOpen(false);
                              onSelectCourse(c);
                            }}
                            className={`px-4 py-2 text-xs font-semibold text-white rounded-md transition-colors cursor-pointer ${
                              isWinner
                                ? 'bg-[#0B3B8C] hover:bg-[#082B66]'
                                : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                            }`}
                          >
                            Xem chi tiết &amp; Đăng ký
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
