import { Check, Copy, Plus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatVnd } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

export interface GroupBuyCohort {
  id: string;
  courseId: string;
  courseTitle: string;
  institutionName: string;
  originalTuitionVnd: number;
  targetSize: number;
  tier1DiscountPct: number; // at 3 members
  tier2DiscountPct: number; // at targetSize (5 members)
  members: string[];
  deadline: string;
  inviteCode: string;
}

export const INITIAL_GROUP_BUY_COHORTS: GroupBuyCohort[] = [
  {
    id: 'gb-ueh-ba',
    courseId: 'ueh-bi-powerbi',
    courseTitle: 'Phân tích Dữ liệu Kinh doanh với Power BI & SQL',
    institutionName: 'ĐH Kinh tế TP.HCM (UEH)',
    originalTuitionVnd: 5_200_000,
    targetSize: 5,
    tier1DiscountPct: 10,
    tier2DiscountPct: 18,
    members: ['Hoàng Nam (Q.3)', 'Minh Thư (Bình Thạnh)', 'Quốc Đạt (Q.1)', 'Lan Anh (Tân Bình)'],
    deadline: '28/12/2026',
    inviteCode: 'NHOM-UEH-BI27',
  },
  {
    id: 'gb-csc-ai',
    courseId: 'csc-ai-gen',
    courseTitle: 'Ứng dụng AI Tạo sinh & Tự động hóa Công việc Doanh nghiệp',
    institutionName: 'TT Tin học ĐH KHTN',
    originalTuitionVnd: 4_500_000,
    targetSize: 5,
    tier1DiscountPct: 10,
    tier2DiscountPct: 20,
    members: ['Thanh Hải (Q.10)', 'Ngọc Hân (Q.5)', 'Đức Trung (Thủ Đức)'],
    deadline: '30/12/2026',
    inviteCode: 'NHOM-CSC-AI27',
  },
  {
    id: 'gb-ftu-xnk',
    courseId: 'ftu2-xnk-thuc-hanh',
    courseTitle: 'Nghiệp vụ Xuất nhập khẩu & Logistics Thực hành Chuẩn Quốc tế',
    institutionName: 'ĐH Ngoại thương CS2 (FTU2)',
    originalTuitionVnd: 4_800_000,
    targetSize: 5,
    tier1DiscountPct: 12,
    tier2DiscountPct: 20,
    members: ['Phương Linh (Bình Thạnh)', 'Gia Bảo (Gò Vấp)'],
    deadline: '04/01/2027',
    inviteCode: 'NHOM-FTU-LOG27',
  },
  {
    id: 'gb-ussh-ielts',
    courseId: 'ussh-ielts-65',
    courseTitle: 'Luyện thi IELTS Academic Cam kết 6.5+ (Tăng tốc 10 tuần)',
    institutionName: 'ĐH KHXH&NV TP.HCM',
    originalTuitionVnd: 6_800_000,
    targetSize: 5,
    tier1DiscountPct: 10,
    tier2DiscountPct: 15,
    members: ['Khánh Vy (Q.1)', 'Tấn Phát (Q.3)', 'Yến Nhi (Q.7)'],
    deadline: '05/01/2027',
    inviteCode: 'NHOM-USSH-IE27',
  },
];

interface GroupBuyTuitionHubProps {
  courses: CourseWithDistance[];
  cohorts: GroupBuyCohort[];
  defaultLearnerName: string;
  onJoinCohort: (cohortId: string, memberName: string) => void;
  onCreateCohort: (cohort: GroupBuyCohort) => void;
  onOpenCourseById: (courseId: string) => void;
}

export default function GroupBuyTuitionHub({
  courses,
  cohorts,
  defaultLearnerName,
  onJoinCohort,
  onCreateCohort,
  onOpenCourseById,
}: GroupBuyTuitionHubProps) {
  const [memberName, setMemberName] = useState(
    defaultLearnerName || 'Học viên mới'
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id || ''
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId]
  );

  const handleCopyInvite = async (cohort: GroupBuyCohort) => {
    const shareText = `Rủ học chung "${cohort.courseTitle}" (${cohort.institutionName}) để mở khóa giảm tới ${cohort.tier2DiscountPct}% học phí! Mã nhóm: ${cohort.inviteCode}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(cohort.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    const cleanName = memberName.trim() || 'Trưởng nhóm mới';
    const newCohort: GroupBuyCohort = {
      id: `gb-${Date.now()}`,
      courseId: selectedCourse.id,
      courseTitle: selectedCourse.title,
      institutionName:
        selectedCourse.institution?.shortName || selectedCourse.campusName,
      originalTuitionVnd: selectedCourse.tuitionVnd,
      targetSize: 5,
      tier1DiscountPct: 10,
      tier2DiscountPct: 18,
      members: [cleanName],
      deadline: selectedCourse.startDate || '10/01/2027',
      inviteCode: `NHOM-${selectedCourse.code.slice(0, 6).toUpperCase()}-${String(
        Date.now()
      ).slice(-2)}`,
    };
    onCreateCohort(newCohort);
    setCreateOpen(false);
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
              Group-Buy Tuition · Đăng ký theo nhóm nhận ưu đãi chính thức từ nhà trường
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Săn Học bổng Nhóm &amp; Mua chung Khóa học (Giảm 10% – 20%)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Tên của bạn khi ghép nhóm"
              aria-label="Tên học viên ghép nhóm"
              className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C] w-48"
            />
            <button
              type="button"
              onClick={() => setCreateOpen((prev) => !prev)}
              className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#082B66] rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Mở nhóm khóa mới
            </button>
          </div>
        </div>

        {/* Optional Create New Cohort Strip */}
        {createOpen && (
          <form
            onSubmit={handleCreateSubmit}
            className="px-4 sm:px-6 py-3.5 bg-[#EFF6FF] border-b border-[#BFDBFE] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <select
              aria-label="Chọn khóa học mở nhóm mua chung"
              value={selectedCourse?.id || ''}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="flex-1 h-10 px-3 text-xs sm:text-sm border border-[#93C5FD] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.institution?.shortName || c.city}] {c.title} — {formatVnd(c.tuitionVnd)}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-10 px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-md cursor-pointer shrink-0"
            >
              Tạo nhóm 5 người (-18%)
            </button>
          </form>
        )}

        {/* Cohorts Grid */}
        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {cohorts.map((cohort) => {
            const count = cohort.members.length;
            const isFull = count >= cohort.targetSize;
            const alreadyJoined = cohort.members.includes(memberName.trim());
            const currentDiscount =
              count >= cohort.targetSize
                ? cohort.tier2DiscountPct
                : count >= 3
                ? cohort.tier1DiscountPct
                : 0;
            const discountedPrice = Math.round(
              cohort.originalTuitionVnd * (1 - currentDiscount / 100)
            );
            const maxDiscountPrice = Math.round(
              cohort.originalTuitionVnd * (1 - cohort.tier2DiscountPct / 100)
            );
            const pctFill = Math.min(100, Math.round((count / cohort.targetSize) * 100));

            return (
              <div
                key={cohort.id}
                className="p-4 bg-white border border-[#E2E8F0] rounded-lg flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span className="font-semibold text-[#0B3B8C] truncate">
                      {cohort.institutionName}
                    </span>
                    <span className="font-mono shrink-0">
                      Chốt nhóm: {cohort.deadline}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenCourseById(cohort.courseId)}
                    className="font-serif text-base font-bold text-[#0F172A] hover:text-[#0B3B8C] text-left leading-snug cursor-pointer"
                  >
                    {cohort.courseTitle}
                  </button>

                  {/* Pricing comparison */}
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
                    <span className="font-mono text-lg font-bold text-[#DC2626]">
                      {formatVnd(currentDiscount > 0 ? discountedPrice : maxDiscountPrice)}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] line-through">
                      {formatVnd(cohort.originalTuitionVnd)}
                    </span>
                    <span className="text-xs font-semibold text-[#0B3B8C]">
                      {currentDiscount > 0
                        ? `Đang áp dụng -${currentDiscount}% (Mục tiêu -${cohort.tier2DiscountPct}%)`
                        : `Đủ 3 người giảm -${cohort.tier1DiscountPct}% · 5 người -${cohort.tier2DiscountPct}%`}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#475569] tabular-nums">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Users className="w-3.5 h-3.5 text-[#0B3B8C]" />
                        {count}/{cohort.targetSize} học viên đã tham gia
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {cohort.inviteCode}
                      </span>
                    </div>
                    <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull ? 'bg-[#16A34A]' : 'bg-[#0B3B8C]'
                        }`}
                        style={{ width: `${pctFill}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate">
                      Thành viên: {cohort.members.join(' · ')}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F1F5F9]">
                  <button
                    type="button"
                    onClick={() => handleCopyInvite(cohort)}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0B3B8C] cursor-pointer inline-flex items-center gap-1"
                  >
                    {copiedId === cohort.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        Đã chép lời rủ
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Rủ bạn cùng học
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isFull || alreadyJoined}
                    onClick={() =>
                      onJoinCohort(cohort.id, memberName.trim() || 'Học viên mới')
                    }
                    className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      alreadyJoined
                        ? 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]'
                        : isFull
                        ? 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                    }`}
                  >
                    {alreadyJoined
                      ? 'Đã giữ suất trong nhóm'
                      : isFull
                      ? 'Đã đủ 5/5 người'
                      : `Tham gia (-${
                          count + 1 >= cohort.targetSize
                            ? cohort.tier2DiscountPct
                            : count + 1 >= 3
                            ? cohort.tier1DiscountPct
                            : cohort.tier1DiscountPct
                        }%)`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
