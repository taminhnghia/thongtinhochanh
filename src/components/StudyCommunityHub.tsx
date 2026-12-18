import {
  CheckCircle2,
  MessageSquarePlus,
  Plus,
  Star,
  UserPlus,
  Users,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  StudyBuddyGroup,
  VerifiedReviewItem,
} from '../data/learningSuiteData';
import { CourseProgram } from '../types/education';

interface StudyCommunityHubProps {
  reviews: VerifiedReviewItem[];
  groups: StudyBuddyGroup[];
  courses: CourseProgram[];
  defaultLearnerName: string;
  onAddReview: (review: VerifiedReviewItem) => void;
  onJoinGroup: (groupId: string, memberName: string) => void;
  onCreateGroup: (group: StudyBuddyGroup) => void;
  onOpenCourseById: (courseId: string) => void;
}

export default function StudyCommunityHub({
  reviews,
  groups,
  courses,
  defaultLearnerName,
  onAddReview,
  onJoinGroup,
  onCreateGroup,
  onOpenCourseById,
}: StudyCommunityHubProps) {
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>([]);

  // Review Form State
  const [revCourseId, setRevCourseId] = useState(courses[0]?.id || '');
  const [revName, setRevName] = useState(defaultLearnerName || '');
  const [revRating, setRevRating] = useState(5);
  const [revOutcome, setRevOutcome] = useState('');
  const [revComment, setRevComment] = useState('');

  // Group Form State
  const [grpCourseId, setGrpCourseId] = useState(courses[0]?.id || '');
  const [grpLeader, setGrpLeader] = useState(defaultLearnerName || '');
  const [grpDistrict, setGrpDistrict] = useState('Quận 10, TP.HCM');
  const [grpTargetSize, setGrpTargetSize] = useState(3);
  const [grpNote, setGrpNote] = useState('');

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    const selectedCourse = courses.find((c) => c.id === revCourseId);
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    onAddReview({
      id: `vrev-${Date.now()}`,
      courseTitle: selectedCourse?.title || 'Khóa học chuyên đề thực chiến',
      institutionName:
        selectedCourse?.campusName || 'Đối tác Đào tạo ThôngTinHọcHành',
      alumniName: revName.trim(),
      batchLabel: 'Học viên đã chia sẻ trải nghiệm',
      rating: revRating,
      outcomeNote: revOutcome.trim() || 'Hoàn thành đầy đủ đồ án thực hành cuối khóa',
      comment: revComment.trim(),
      createdAt: dateStr,
    });
    setRevOutcome('');
    setRevComment('');
    setShowReviewForm(false);
  };

  const handleCreateGroupSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!grpLeader.trim()) return;
    const selectedCourse = courses.find((c) => c.id === grpCourseId);
    const newGroup: StudyBuddyGroup = {
      id: `sbg-${Date.now()}`,
      courseId: selectedCourse?.id || courses[0]?.id || 'c-ueh-01',
      courseTitle: selectedCourse?.title || 'Khóa học kỹ năng thực chiến',
      institutionName:
        selectedCourse?.campusName || 'Đối tác Đào tạo ThôngTinHọcHành',
      leaderName: grpLeader.trim(),
      district: grpDistrict.trim() || 'TP.HCM',
      targetSize: grpTargetSize,
      currentMembers: [grpLeader.trim()],
      groupDiscountPercent: grpTargetSize >= 4 ? 15 : 10,
      startDate: selectedCourse?.startDate || '20/01/2027',
      note:
        grpNote.trim() ||
        `Tìm thêm ${grpTargetSize - 1} bạn đăng ký chung để nhận ưu đãi học nhóm ${
          grpTargetSize >= 4 ? 15 : 10
        }%.`,
    };
    onCreateGroup(newGroup);
    setJoinedGroupIds((prev) => [...prev, newGroup.id]);
    setGrpNote('');
    setShowGroupForm(false);
  };

  const handleJoinClick = (group: StudyBuddyGroup) => {
    const memberName = (defaultLearnerName || 'Học viên mới').trim();
    onJoinGroup(group.id, memberName);
    setJoinedGroupIds((prev) => Array.from(new Set([...prev, group.id])));
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#DC2626]">
              Cộng Đồng Học Viên Thực Tế
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5 text-balance">
              Review cựu học viên xác thực &amp; Ghép nhóm học chung giảm 10–15%
            </h3>
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            {reviews.length} đánh giá thật · {groups.length} nhóm đang ghép
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Verified Alumni Reviews */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-serif text-base font-bold text-[#0F172A]">
                Review học thật &amp; kết quả đầu ra
              </h4>
              <button
                type="button"
                onClick={() => setShowReviewForm((prev) => !prev)}
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md bg-[#F1F5F9] text-[#0B3B8C] hover:bg-[#0B3B8C] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                {showReviewForm ? 'Đóng biểu mẫu' : 'Viết review'}
              </button>
            </div>

            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={revCourseId}
                    onChange={(e) => setRevCourseId(e.target.value)}
                    className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  >
                    {courses.slice(0, 12).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Họ tên của bạn"
                    className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  >
                    <option value={5}>5.0 ★ — Rất hài lòng</option>
                    <option value={4.5}>4.5 ★ — Hài lòng</option>
                    <option value={4}>4.0 ★ — Khá tốt</option>
                  </select>
                  <input
                    type="text"
                    value={revOutcome}
                    onChange={(e) => setRevOutcome(e.target.value)}
                    placeholder="Kết quả đạt được (VD: Đạt 6.5 IELTS, chuyển sang BA...)"
                    className="sm:col-span-2 min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm giảng viên, bài tập thực hành và mức độ ứng dụng..."
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#CBD5E1] rounded-md"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-1.5 text-xs font-semibold bg-[#0B3B8C] text-white rounded-md hover:bg-[#092E6E] cursor-pointer"
                >
                  Đăng đánh giá học viên
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {reviews.slice(0, 4).map((rev) => (
                <article
                  key={rev.id}
                  className="editorial-card rounded-lg p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#0F172A]">
                        {rev.alumniName}
                        <span className="font-normal text-[#64748B] ml-1.5">
                          · {rev.createdAt}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#0B3B8C] font-medium">
                        {rev.batchLabel}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626] tabular-nums shrink-0">
                      <Star className="w-3.5 h-3.5 fill-[#DC2626] text-[#DC2626]" />
                      {rev.rating.toFixed(1)}
                    </div>
                  </div>

                  <div className="text-xs font-semibold text-[#0F172A]">
                    {rev.courseTitle} —{' '}
                    <span className="font-normal text-[#475569]">
                      {rev.institutionName}
                    </span>
                  </div>

                  <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1.5">
                    Kết quả: {rev.outcomeNote}
                  </div>

                  <p className="text-xs text-[#475569] leading-relaxed">
                    “{rev.comment}”
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Right: Study Buddy Group-Buy */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-serif text-base font-bold text-[#0F172A]">
                Ghép nhóm học chung (Study Buddy)
              </h4>
              <button
                type="button"
                onClick={() => setShowGroupForm((prev) => !prev)}
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md bg-[#DC2626] text-white hover:bg-[#B91C1C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {showGroupForm ? 'Đóng' : 'Tạo nhóm mới'}
              </button>
            </div>

            {showGroupForm && (
              <form
                onSubmit={handleCreateGroupSubmit}
                className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg p-3.5 space-y-2.5"
              >
                <select
                  value={grpCourseId}
                  onChange={(e) => setGrpCourseId(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                >
                  {courses.slice(0, 12).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={grpLeader}
                    onChange={(e) => setGrpLeader(e.target.value)}
                    placeholder="Tên trưởng nhóm"
                    className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  />
                  <input
                    type="text"
                    value={grpDistrict}
                    onChange={(e) => setGrpDistrict(e.target.value)}
                    placeholder="Khu vực học"
                    className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  />
                  <select
                    value={grpTargetSize}
                    onChange={(e) => setGrpTargetSize(Number(e.target.value))}
                    className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  >
                    <option value={3}>Nhóm 3 người (Giảm 10%)</option>
                    <option value={4}>Nhóm 4 người (Giảm 15%)</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={grpNote}
                  onChange={(e) => setGrpNote(e.target.value)}
                  placeholder="Lời nhắn tìm bạn học cùng (khung giờ, mục tiêu)..."
                  className="w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-1.5 text-xs font-semibold bg-[#DC2626] text-white rounded-md hover:bg-[#B91C1C] cursor-pointer"
                >
                  Mở nhóm ghép học chung
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {groups.map((grp) => {
                const count = grp.currentMembers.length;
                const isFull = count >= grp.targetSize;
                const pct = Math.min(100, Math.round((count / grp.targetSize) * 100));
                const joined = joinedGroupIds.includes(grp.id);

                return (
                  <article
                    key={grp.id}
                    className="editorial-card rounded-lg p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[#0B3B8C]">
                          {grp.institutionName} · {grp.district} · KG {grp.startDate}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenCourseById(grp.courseId)}
                          className="text-left font-serif text-sm font-bold text-[#0F172A] hover:text-[#0B3B8C] mt-0.5 cursor-pointer"
                        >
                          {grp.courseTitle}
                        </button>
                      </div>
                      <span className="text-xs font-bold text-[#DC2626] shrink-0 tabular-nums">
                        Giảm {grp.groupDiscountPercent}%
                      </span>
                    </div>

                    <p className="text-xs text-[#475569]">{grp.note}</p>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#334155] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#0B3B8C]" />
                          Thành viên: {grp.currentMembers.join(', ')}
                        </span>
                        <span>
                          {count}/{grp.targetSize} người
                        </span>
                      </div>
                      <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            isFull ? 'bg-emerald-600' : 'bg-[#0B3B8C]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#64748B]">
                        Trưởng nhóm: {grp.leaderName}
                      </span>

                      {joined ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã vào nhóm
                        </span>
                      ) : isFull ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          Đã đủ nhóm mở ưu đãi!
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleJoinClick(grp)}
                          className="min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0B3B8C] text-white hover:bg-[#092E6E] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Tham gia nhóm ({grp.targetSize - count} chỗ)
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
