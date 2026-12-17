import { ArrowRight, Compass, GitCompare, MapPin, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LearnerLocation, ProgramType, TimeSlot } from '../types/education';
import {
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface CourseAdvisorModalProps {
  open: boolean;
  courses: CourseWithDistance[];
  learnerLocation: LearnerLocation;
  onClose: () => void;
  onSelectCourse: (course: CourseWithDistance) => void;
  onCompareTopThree: (courseIds: string[]) => void;
}

type BudgetBucket = 'any' | 'under4' | '4to10' | 'over10';
type DistanceBucket = 'any' | '3' | '5' | '10';

export default function CourseAdvisorModal({
  open,
  courses,
  learnerLocation,
  onClose,
  onSelectCourse,
  onCompareTopThree,
}: CourseAdvisorModalProps) {
  const [goal, setGoal] = useState<'all' | ProgramType>('all');
  const [slot, setSlot] = useState<'all' | TimeSlot>('all');
  const [budget, setBudget] = useState<BudgetBucket>('any');
  const [maxDist, setMaxDist] = useState<DistanceBucket>('5');

  const recommendations = useMemo(() => {
    return courses
      .map((c) => {
        let score = 0;
        const reasons: string[] = [];

        if (goal === 'all' || c.programType === goal) {
          score += 30;
          if (goal !== 'all') reasons.push('Đúng mục tiêu đào tạo');
        }

        if (slot === 'all' || c.timeSlot === slot) {
          score += 25;
          if (slot !== 'all') reasons.push(`Khớp lịch ca ${slot.toLowerCase()}`);
        }

        const inBudget =
          budget === 'any' ||
          (budget === 'under4' && c.tuitionVnd <= 4000000) ||
          (budget === '4to10' && c.tuitionVnd > 4000000 && c.tuitionVnd <= 10000000) ||
          (budget === 'over10' && c.tuitionVnd > 10000000);
        if (inBudget) {
          score += 20;
          if (budget !== 'any') reasons.push('Đúng ngân sách dự kiến');
        }

        if (c.isOnline) {
          score += 18;
          reasons.push('Học trực tuyến tiện lợi');
        } else if (maxDist === 'any' || c.distanceKm <= Number(maxDist)) {
          score += Math.max(10, 35 - c.distanceKm * 2.5);
          reasons.push(
            `Cách ${formatDistanceKm(c.distanceKm)} (${estimateCommuteText(c.distanceKm)})`
          );
        } else {
          score -= Math.min(20, c.distanceKm);
        }

        return { course: c, score, reasons: reasons.slice(0, 3) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [courses, goal, slot, budget, maxDist]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gợi ý khóa học phù hợp trong 30 giây"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full sm:max-w-3xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#D6D2C9] rounded-full" />
        </div>

        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-5 py-4 flex items-center justify-between gap-4 z-10">
          <div>
            <p className="text-xs font-semibold text-[#C8232C] inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              Gợi ý khóa học nhanh (30 giây)
            </p>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#18181B] mt-0.5">
              Chọn nhu cầu để lọc lớp phù hợp gần {learnerLocation.district}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng gợi ý khóa học"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Interactive Criteria Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF9F6] border border-[#E4E1DA] p-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-2">
                1. Mục tiêu học tập
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Mọi mục tiêu' },
                  { id: 'chung-chi', label: 'Lấy chứng chỉ' },
                  { id: 'chuyen-de', label: 'Chuyên đề ngắn hạn' },
                  { id: 'he-dao-tao', label: 'Bằng ĐH / Sau ĐH' },
                  { id: 'ky-nang', label: 'Kỹ năng & Trẻ em' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGoal(opt.id as 'all' | ProgramType)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                      goal === opt.id
                        ? 'border-[#18181B] bg-[#18181B] text-white font-semibold'
                        : 'border-[#D6D2C9] bg-white text-[#44403C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-2">
                2. Khung giờ rảnh ưu tiên
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Mọi ca' },
                  { id: 'Tối', label: 'Buổi tối' },
                  { id: 'Cuối tuần', label: 'Cuối tuần T7-CN' },
                  { id: 'Sáng', label: 'Buổi sáng' },
                  { id: 'Linh hoạt', label: 'Trực tuyến' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSlot(opt.id as 'all' | TimeSlot)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                      slot === opt.id
                        ? 'border-[#0F4C81] bg-[#0F4C81] text-white font-semibold'
                        : 'border-[#D6D2C9] bg-white text-[#44403C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-2">
                3. Ngân sách dự kiến
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'any', label: 'Linh hoạt' },
                  { id: 'under4', label: '≤ 4 triệu đ' },
                  { id: '4to10', label: '4 – 10 triệu đ' },
                  { id: 'over10', label: '> 10 triệu đ' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBudget(opt.id as BudgetBucket)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                      budget === opt.id
                        ? 'border-[#18181B] bg-[#18181B] text-white font-semibold'
                        : 'border-[#D6D2C9] bg-white text-[#44403C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-2">
                4. Bán kính di chuyển từ {learnerLocation.district}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: '3', label: '≤ 3 km' },
                  { id: '5', label: '≤ 5 km' },
                  { id: '10', label: '≤ 10 km' },
                  { id: 'any', label: 'Toàn quốc' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMaxDist(opt.id as DistanceBucket)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                      maxDist === opt.id
                        ? 'border-[#C8232C] bg-[#C8232C] text-white font-semibold'
                        : 'border-[#D6D2C9] bg-white text-[#44403C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ranked Results */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E4E1DA]">
              <h3 className="font-serif text-base font-bold text-[#18181B]">
                Khóa học phù hợp nhất cho bạn
              </h3>
              {recommendations.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    onCompareTopThree(
                      recommendations.slice(0, 3).map((r) => r.course.id)
                    );
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C81] hover:text-[#C8232C] cursor-pointer"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  Đưa Top 3 vào so sánh
                </button>
              )}
            </div>

            <div className="divide-y divide-[#E4E1DA] mt-1">
              {recommendations.map(({ course, reasons }, idx) => (
                <div
                  key={course.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#0F4C81] font-medium">
                      #{idx + 1} · {reasons.join(' · ')}
                    </p>
                    <h4 className="font-serif text-base font-bold text-[#18181B] mt-0.5 leading-snug">
                      {course.title}
                    </h4>
                    <p className="text-xs text-[#57534E] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#C8232C]" />
                        {course.institution?.shortName || course.campusName} ({course.district})
                      </span>
                      <span>·</span>
                      <span>Khai giảng {parseDateParts(course.startDate).fullDisplay}</span>
                      <span>·</span>
                      <span className="font-mono font-semibold text-[#C8232C]">
                        {formatVnd(course.tuitionVnd)}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCourse(course);
                    }}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Xem lớp <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
