import { User } from 'firebase/auth';
import {
  Bookmark,
  BookmarkCheck,
  Calculator,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Copy,
  MapPin,
  MessageSquare,
  Phone,
  QrCode,
  Send,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { AudioBulletinTrack } from './AudioNewsPlayerBar';
import { FormEvent, useEffect, useState } from 'react';
import {
  CATEGORY_GROUPS,
  INSTITUTIONS,
  LEARNER_LOCATIONS,
  PROGRAM_TYPE_LABELS,
} from '../data/educationData';
import { InstitutionLogo, resolveCourseImage } from './InstitutionLogo';
import {
  CAREER_ROADMAPS,
  LIVE_JOB_OPENINGS,
  MARKET_SALARY_BENCHMARKS,
} from '../data/careerMarketData';
import {
  computeCourseCareerImpact,
  formatSalaryRangeM,
} from '../utils/careerSyncEngine';
import {
  getRemainingSeats,
  getVerifiedOutcomeIfPublishable,
} from '../utils/catalogCounting';
import { InFlightSubmissionGuard } from '../utils/submissionGuard';
import {
  createCourseReviewInFirestore,
  loadCourseReviewsFromFirestore,
  replyToCourseReviewInFirestore,
} from '../services/firestoreService';
import {
  AdmissionNews,
  CareerArticle,
  ClassifiedNotice,
  CourseProgram,
  CourseRegistration,
  CourseReviewRecord,
  EffectiveAuthRole,
  ProgramType,
  TimeSlot,
  TrainingSystem,
  VoucherCampaign,
} from '../types/education';
import {
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { downloadCourseIcs } from '../utils/exportTools';
import { CourseWithDistance } from './CourseBoard';

/* ============================================================================
   1. Course Prospectus, Tuition Estimator, Reviews/Q&A & Registration Modal
============================================================================ */
interface CourseDetailModalProps {
  course: CourseWithDistance | null;
  isSaved: boolean;
  user: User | null;
  effectiveRole: EffectiveAuthRole;
  isFirestoreSeeded: boolean;
  isReferenceMode?: boolean;
  onSignIn: () => void;
  onToggleSave: (courseId: string) => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
  onOpenCareerRoadmap?: (roadmapId?: string) => void;
  onRegister: (
    reg: Omit<CourseRegistration, 'id' | 'createdAt' | 'status' | 'staffNote'>
  ) => Promise<{ ok: true; id: string; persistenceMode: 'firestore' | 'local_legacy' } | { ok: false; error: string; requiresAuth?: boolean } | void>;
  vouchers?: VoucherCampaign[];
  onClose: () => void;
}

type TuitionPlan = 'standard' | 'student' | 'group3' | 'installment2';
type RegistrationIntent = 'enroll' | 'trial' | 'callback';

export function CourseDetailModal({
  course,
  isSaved,
  user,
  effectiveRole,
  isFirestoreSeeded,
  isReferenceMode = false,
  onSignIn,
  onToggleSave,
  onOpenSchoolSubpage,
  onOpenCareerRoadmap,
  onRegister,
  vouchers = [],
  onClose,
}: CourseDetailModalProps) {
  const [learnerName, setLearnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [regIntent, setRegIntent] = useState<RegistrationIntent>('enroll');
  const [callbackSlot, setCallbackSlot] = useState('Chiều 15:00 – 17:00');
  const [trialMode, setTrialMode] = useState('Học thử Online qua Phòng Live');
  const [submitted, setSubmitted] = useState(false);
  const [submittedRecordId, setSubmittedRecordId] = useState('');
  const [submittedPersistenceMode, setSubmittedPersistenceMode] = useState<'firestore' | 'local_legacy'>('firestore');
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitRequiresAuth, setSubmitRequiresAuth] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(true);
  const [submissionGuard] = useState(() => new InFlightSubmissionGuard());

  // Tuition discount / installment estimator, voucher & VietQR deposit state
  const [tuitionPlan, setTuitionPlan] = useState<TuitionPlan>('standard');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherCampaign | null>(null);
  const [voucherError, setVoucherError] = useState('');
  const [showVietQr, setShowVietQr] = useState(false);
  const [copiedField, setCopiedField] = useState<string>('');

  // Verified Reviews & Q&A state
  const [reviews, setReviews] = useState<CourseReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewKind, setReviewKind] = useState<'review' | 'question'>('question');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const courseId = course?.id || '';

  useEffect(() => {
    setSubmitted(false);
    setSubmittedRecordId('');
    setSubmitBusy(false);
    setSubmitError('');
    setSubmitRequiresAuth(false);
    submissionGuard.reset();
    setTuitionPlan('standard');
    setRegIntent('enroll');
    setVoucherInput('');
    setAppliedVoucher(null);
    setVoucherError('');
    setReviewFeedback('');
    setReviewComment('');
    if (!courseId) {
      setReviews([]);
      return;
    }
    let cancelled = false;
    setReviewsLoading(true);
    loadCourseReviewsFromFirestore(courseId)
      .then((list) => {
        if (!cancelled) setReviews(list);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  if (!course) return null;

  const { fullDisplay } = parseDateParts(course.startDate);

  const canOfficialReply =
    Boolean(user) &&
    (effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      (effectiveRole.role === 'school_manager' &&
        effectiveRole.managedInstitutionId === course.institutionId));

  const basePlanTuition =
    tuitionPlan === 'student'
      ? Math.round(course.tuitionVnd * 0.9)
      : tuitionPlan === 'group3'
      ? Math.round(course.tuitionVnd * 0.85)
      : tuitionPlan === 'installment2'
      ? Math.round(course.tuitionVnd * 0.5)
      : course.tuitionVnd;

  const computedTuition = appliedVoucher
    ? Math.round(basePlanTuition * (1 - appliedVoucher.discountPercent / 100))
    : basePlanTuition;

  const verifiedOutcome = getVerifiedOutcomeIfPublishable(course);
  const seatInfo = getRemainingSeats(course);

  const handleApplyVoucher = () => {
    const cleaned = voucherInput.trim().toUpperCase();
    if (!cleaned) {
      setAppliedVoucher(null);
      setVoucherError('');
      return;
    }
    const found = vouchers.find(
      (v) => v.active && v.code.toUpperCase() === cleaned
    );
    if (found) {
      setAppliedVoucher(found);
      setVoucherError('');
    } else {
      setAppliedVoucher(null);
      setVoucherError('Mã ưu đãi không tồn tại hoặc đã hết hạn.');
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim() || !user) return;
    setReviewSubmitting(true);
    setReviewFeedback('');
    try {
      if (isFirestoreSeeded) {
        const created = await createCourseReviewInFirestore(
          {
            courseId: course.id,
            institutionId: course.institutionId,
            kind: reviewKind,
            rating: reviewRating,
            comment: reviewComment.trim(),
          },
          user
        );
        setReviews((prev) => [created, ...prev]);
      } else {
        setReviews((prev) => [
          {
            id: `local-rev-${Date.now()}`,
            courseId: course.id,
            institutionId: course.institutionId,
            authorUid: user.uid,
            authorName: user.displayName || user.email?.split('@')[0] || 'Học viên',
            kind: reviewKind,
            rating: reviewKind === 'question' ? 0 : reviewRating,
            comment: reviewComment.trim(),
            officialReply: '',
            repliedBy: '',
            createdAt: 'Vừa gửi',
          },
          ...prev,
        ]);
      }
      setReviewComment('');
      setReviewFeedback('Đã gửi thành công! Phản hồi sẽ hiển thị ngay bên dưới.');
    } catch {
      setReviewFeedback(
        'Chưa thể lưu lên Firestore (khóa học chưa được đồng bộ từ Admin CMS).'
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleSendOfficialReply = async (reviewId: string) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text || !user) return;
    const replierLabel =
      effectiveRole.role === 'school_manager'
        ? `Ban Tuyển sinh ${course.institution?.shortName || course.campusName}`
        : `Ban Biên tập ThôngTinHọcHành`;
    try {
      if (isFirestoreSeeded && !reviewId.startsWith('local-')) {
        await replyToCourseReviewInFirestore(reviewId, text, replierLabel);
      }
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, officialReply: text, repliedBy: replierLabel }
            : r
        )
      );
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
    } catch {
      setReviewFeedback('Không thể gửi phản hồi chính thức lúc này.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!learnerName.trim() || !phone.trim()) return;
    if (!consentAccepted) {
      setSubmitError('Vui lòng đồng ý chia sẻ thông tin liên hệ với cơ sở đào tạo được chọn.');
      return;
    }
    if (!submissionGuard.tryAcquire()) return;

    const intentKey = `${course.id}-${regIntent}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    const idempotencyKey = submissionGuard.getOrCreateKey(intentKey);

    setSubmitBusy(true);
    setSubmitError('');
    setSubmitRequiresAuth(false);

    try {
      const outcome = await onRegister({
        courseId: course.id,
        programId: course.programId,
        cohortId: course.cohortId,
        courseTitle: course.title,
        institutionId: course.institutionId,
        institutionName: course.institution?.name || course.campusName,
        recipientInstitutionId: course.institutionId,
        learnerName: learnerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        preferredSlot: regIntent === 'callback' ? callbackSlot : course.scheduleText,
        intent: regIntent,
        ...(regIntent === 'trial' ? { trialMode } : {}),
        ...(regIntent === 'callback' ? { callbackSlot } : {}),
        ...(appliedVoucher ? { voucherId: appliedVoucher.id, voucherCode: appliedVoucher.code } : {}),
        consentVersion: '2026-12-v1',
        idempotencyKey,
        note: note.trim(),
      });

      if (outcome && !outcome.ok) {
        submissionGuard.release(false);
        setSubmitError(outcome.error);
        setSubmitRequiresAuth(Boolean(outcome.requiresAuth));
        return;
      }

      submissionGuard.release(true);
      setSubmittedRecordId(outcome && 'id' in outcome ? outcome.id : '');
      setSubmittedPersistenceMode(
        outcome && 'persistenceMode' in outcome ? outcome.persistenceMode : 'firestore'
      );
      setSubmitted(true);
    } catch (err) {
      submissionGuard.release(false);
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu lúc này. Vui lòng kiểm tra kết nối và thử lại.'
      );
    } finally {
      setSubmitBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={course.title}
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full sm:max-w-3xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#D6D2C9] rounded-full" />
        </div>
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2 sm:gap-4 z-10">
          <div className="text-xs text-[#57534E] truncate">
            <span className="font-semibold text-[#0F4C81]">{course.trainingSystem}</span>
            <span aria-hidden="true"> · </span>
            <span className="hidden sm:inline">Mã lớp {course.code} · </span>
            <span className="font-mono text-[#C8232C] font-semibold tabular-nums">
              {formatDistanceKm(course.distanceKm, course.isOnline)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadCourseIcs(
                  course,
                  course.institution?.shortName || course.campusName
                )
              }
              title="Tải lịch khai giảng (.ics)"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#0F4C81] border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lưu lịch (.ics)</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(course.id)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] cursor-pointer"
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#C8232C]" />
                  <span className="hidden sm:inline">Đã lưu</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Lưu khóa học</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ chi tiết"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          <div className="relative h-40 sm:h-48 w-full rounded-lg overflow-hidden bg-[#0F172A] border border-[#E4E1DA]">
            <img
              src={resolveCourseImage(course, course.institution)}
              alt={course.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white">
              <span className="font-semibold truncate">
                {course.campusName} · {course.district}, {course.city}
              </span>
              <span className="font-mono font-semibold shrink-0 tabular-nums">
                {getRemainingSeats(course).label}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            {course.institution && (
              <InstitutionLogo institution={course.institution} size="md" />
            )}
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-2xl font-bold text-[#18181B] leading-snug">
                {course.title}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-medium text-[#44403C]">
                  {course.institution?.name || course.campusName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSchoolSubpage(course.institutionId);
                  }}
                  className="text-xs font-semibold text-[#0F4C81] hover:text-[#C8232C] hover:underline cursor-pointer"
                >
                  Xem trang con của trường &rarr;
                </button>
              </div>
              <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
                {course.summary}
              </p>
            </div>
          </div>

          {/* Core Key-Value Prospectus Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#FAF9F6] border border-[#E4E1DA] text-xs">
            <div>
              <dt className="text-[#78716C]">Ngày khai giảng &amp; Lịch học</dt>
              <dd className="text-sm font-semibold text-[#18181B] mt-0.5 flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#0F4C81] shrink-0" />
                {fullDisplay} — {course.scheduleText}
              </dd>
              <dd className="text-[#57534E] mt-0.5">Thời lượng: {course.duration}</dd>
            </div>
            <div>
              <dt className="text-[#78716C]">Địa điểm học &amp; Khoảng cách</dt>
              <dd className="text-sm font-semibold text-[#18181B] mt-0.5 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C8232C] shrink-0 mt-0.5" />
                <span>
                  {course.address}, {course.city}
                </span>
              </dd>
              <dd className="text-[#DC2626] font-medium mt-0.5 tabular-nums">
                Cách bạn {formatDistanceKm(course.distanceKm, course.isOnline)} (
                {estimateCommuteText(course.distanceKm, course.isOnline)})
              </dd>
              {!course.isOnline && (
                <dd className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                  Giờ cao điểm 17h30–19h30: dự phòng thêm ~
                  {Math.max(5, Math.min(25, Math.round(course.distanceKm * 2.2)))} phút di chuyển
                </dd>
              )}
            </div>
            <div>
              <dt className="text-[#78716C]">Chứng chỉ / Văn bằng cấp sau khóa</dt>
              <dd className="text-sm font-semibold text-[#18181B] mt-0.5">
                {course.certificateName}
              </dd>
              <dd className="text-[#57534E] mt-0.5">
                Đối tượng: {course.targetAudience}
              </dd>
            </div>
            <div>
              <dt className="text-[#78716C]">Học phí &amp; Ghi chú ưu đãi</dt>
              <dd className="font-mono text-base font-bold text-[#C8232C] mt-0.5 tabular-nums">
                {formatVnd(course.tuitionVnd)}
              </dd>
              {course.tuitionNote && (
                <dd className="text-[#57534E] mt-0.5">{course.tuitionNote}</dd>
              )}
            </div>
          </dl>

          {/* Dynamic Career Roadmap, City-Adjusted Salary & Live Hiring Impact */}
          {(() => {
            const careerImpact = computeCourseCareerImpact(
              course,
              MARKET_SALARY_BENCHMARKS,
              LIVE_JOB_OPENINGS,
              CAREER_ROADMAPS
            );
            return (
              <div className="p-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                  <div>
                    <p className="text-[11px] font-semibold text-[#0B3B8C]">
                      Lộ trình Nghề nghiệp &amp; Mặt bằng Lương tại {careerImpact.cityKey}
                    </p>
                    <h3 className="font-serif text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                      {careerImpact.matchedRole.roleTitle}
                    </h3>
                  </div>
                  {onOpenCareerRoadmap && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCareerRoadmap(careerImpact.matchedRoadmap?.id);
                      }}
                      className="text-xs font-semibold text-[#DC2626] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Mở Lộ trình &amp; Bảng lương &rarr;
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                  <div className="bg-white p-2.5 border border-[#E2E8F0] rounded">
                    <div className="text-[11px] text-[#64748B]">Junior (0–2 năm)</div>
                    <div className="font-mono font-semibold text-[#0F172A] mt-0.5">
                      {formatSalaryRangeM(
                        careerImpact.juniorRangeM[0],
                        careerImpact.juniorRangeM[1],
                        'tr'
                      )}
                    </div>
                  </div>
                  <div className="bg-white p-2.5 border border-[#E2E8F0] rounded">
                    <div className="text-[11px] text-[#64748B]">Mid (3–5 năm)</div>
                    <div className="font-mono font-semibold text-[#0B3B8C] mt-0.5">
                      {formatSalaryRangeM(
                        careerImpact.midRangeM[0],
                        careerImpact.midRangeM[1],
                        'tr'
                      )}
                    </div>
                  </div>
                  <div className="bg-white p-2.5 border border-[#E2E8F0] rounded">
                    <div className="text-[11px] text-[#64748B]">Trưởng phòng / QL</div>
                    <div className="font-mono font-bold text-[#DC2626] mt-0.5">
                      {formatSalaryRangeM(
                        careerImpact.managerRangeM[0],
                        careerImpact.managerRangeM[1],
                        'tr'
                      )}
                    </div>
                  </div>
                  <div className="bg-white p-2.5 border border-[#E2E8F0] rounded">
                    <div className="text-[11px] text-[#64748B]">Hoàn vốn học phí</div>
                    <div className="font-mono font-bold text-[#15803D] mt-0.5">
                      ~{careerImpact.estimatedPaybackMonths} tháng
                    </div>
                  </div>
                </div>

                {careerImpact.matchingJobs.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold text-[#475569]">
                      Tuyển dụng đang mở khớp kỹ năng khóa này ({careerImpact.totalOpenSlots} vị trí):
                    </p>
                    <div className="divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded">
                      {careerImpact.matchingJobs.slice(0, 2).map((job) => (
                        <div
                          key={job.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0F172A] truncate">
                              {job.title}
                            </div>
                            <div className="text-[11px] text-[#64748B] truncate">
                              {job.company} · {job.city} · Tuyển {job.openSlots} nhân sự
                            </div>
                          </div>
                          <span className="font-mono font-bold text-[#DC2626] shrink-0 tabular-nums">
                            {formatSalaryRangeM(job.salaryMinM, job.salaryMaxM, 'tr')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Interactive Tuition Estimator (Discount & Installment Calculator) */}
          {course.tuitionVnd > 0 && (
            <div className="p-4 bg-[#FAF9F6] border border-[#E4E1DA]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E4E1DA]">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
                  <Calculator className="w-3.5 h-3.5 text-[#0F4C81]" />
                  Dự toán học phí &amp; Chia đợt đóng
                </span>
                <span className="font-mono text-sm font-bold text-[#C8232C] tabular-nums">
                  {formatVnd(computedTuition)}
                  {tuitionPlan === 'installment2' ? ' / đợt (2 đợt)' : ''}
                </span>
              </div>
              <div className="mt-2.5 flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { id: 'standard', label: 'Cá nhân (100%)' },
                  { id: 'student', label: 'Sinh viên (-10%)' },
                  { id: 'group3', label: 'Nhóm 3+ (-15%)' },
                  { id: 'installment2', label: 'Chia 2 đợt (50%)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTuitionPlan(opt.id as TuitionPlan)}
                    className={`min-h-[34px] px-2.5 py-1 text-xs rounded border whitespace-nowrap shrink-0 cursor-pointer ${
                      tuitionPlan === opt.id
                        ? 'border-[#18181B] bg-[#18181B] text-white font-semibold'
                        : 'border-[#D6D2C9] bg-white text-[#44403C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Voucher / Scholarship Code Input */}
              <div className="mt-3 pt-3 border-t border-[#E2E8F0] space-y-1.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value)}
                    placeholder="Nhập mã học bổng / Voucher (VD: TUYENSINH2027, NHOM3KHTN)..."
                    className="flex-1 h-9 px-3 text-xs font-mono uppercase bg-white border border-[#CBD5E1] rounded"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="h-9 px-3.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded cursor-pointer whitespace-nowrap"
                  >
                    Áp dụng mã
                  </button>
                </div>
                {appliedVoucher && (
                  <p className="text-[11px] font-semibold text-[#15803D]">
                    Đã áp dụng mã {appliedVoucher.code} (-{appliedVoucher.discountPercent}% · {appliedVoucher.title})
                  </p>
                )}
                {voucherError && (
                  <p className="text-[11px] text-[#DC2626]">{voucherError}</p>
                )}
              </div>

              {/* VietQR Quick Seat Deposit Toggle */}
              <div className="mt-3 pt-3 border-t border-[#E2E8F0]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#475569]">
                    Giữ suất ưu đãi học phí ngay qua chuyển khoản đối soát VietQR:
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowVietQr((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {showVietQr ? 'Ẩn mã VietQR giữ chỗ' : 'Tạo mã VietQR đặt cọc 500.000 đ'}
                  </button>
                </div>

                {showVietQr && (
                  <div className="mt-3 p-3.5 bg-white border border-[#CBD5E1] flex flex-col sm:flex-row gap-4 items-center sm:items-start justify-between text-xs">
                    <div className="space-y-1.5 flex-1">
                      <div className="font-semibold text-[#0B3B8C]">
                        Phiếu đặt cọc giữ chỗ đối soát tự động (VietQR 24/7)
                      </div>
                      <p className="text-[#475569]">
                        Ngân hàng: <strong className="text-[#0F172A]">Vietcombank (VCB) — CN TP.HCM</strong>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 tabular-nums">
                        <span className="text-[#475569]">Số tài khoản:</span>
                        <strong className="font-mono text-[#0F172A]">0071 0009 88688</strong>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText('0071000988688').catch(() => {});
                            setCopiedField('stk');
                            setTimeout(() => setCopiedField(''), 2000);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedField === 'stk' ? 'Đã chép' : 'Sao chép'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 tabular-nums">
                        <span className="text-[#475569]">Nội dung CK:</span>
                        <strong className="font-mono text-[#DC2626]">
                          TTHH {course.code} {phone || 'SDT'}
                        </strong>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              ?.writeText(`TTHH ${course.code} ${phone || 'SDT'}`)
                              .catch(() => {});
                            setCopiedField('memo');
                            setTimeout(() => setCopiedField(''), 2000);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedField === 'memo' ? 'Đã chép' : 'Sao chép'}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        Số tiền đặt cọc giữ suất: <strong className="font-mono text-[#0F172A]">500.000 đ</strong> (trừ thẳng vào học phí khi nhập học).
                      </p>
                    </div>

                    <div className="shrink-0 bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 text-center">
                      <QrCode className="w-20 h-20 text-[#0B3B8C] mx-auto" />
                      <div className="font-mono text-[10px] font-semibold text-[#DC2626] mt-1">
                        VietQR · {course.code}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Curriculum Modules */}
          <div>
            <h3 className="font-serif text-lg font-bold text-[#18181B] pb-2 border-b border-[#E4E1DA]">
              Nội dung chương trình đào tạo
            </h3>
            <ol className="mt-3 space-y-2 text-sm text-[#44403C]">
              {course.modules.map((mod, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#0F4C81] pt-0.5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{mod}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Registration Form with 3 Modes: Official / 1-Session Demo / 1-on-1 Callback */}
          <div className="pt-5 border-t border-[#E2E8F0]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                Đăng ký giữ chỗ · Học thử 1 buổi · Đặt lịch tư vấn 1-1
              </h3>
              {course.institution?.hotline && (
                <span className="inline-flex items-center gap-1 text-xs text-[#475569] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#0B3B8C]" />
                  Hotline cơ sở: {course.institution.hotline}
                </span>
              )}
            </div>

            {!submitted && (
              <div className="mb-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'enroll', label: 'Ghi danh chính thức', desc: 'Giữ suất & ưu đãi học phí' },
                  { id: 'trial', label: 'Học thử 1 buổi (Demo)', desc: 'Trải nghiệm miễn phí trước khi đóng phí' },
                  { id: 'callback', label: 'Hẹn gọi tư vấn 1-1', desc: 'Chọn giờ chuyên viên gọi lại' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRegIntent(m.id as RegistrationIntent)}
                    className={`p-2.5 text-left rounded border transition-colors cursor-pointer ${
                      regIntent === m.id
                        ? 'bg-[#EEF4FF] border-[#0B3B8C] text-[#0B3B8C]'
                        : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155] hover:border-[#0B3B8C]'
                    }`}
                  >
                    <div className="text-xs font-bold">{m.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{m.desc}</div>
                  </button>
                ))}
              </div>
            )}

            {submitted ? (
              <div className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#15803D] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {submittedPersistenceMode === 'firestore'
                      ? 'Đã gửi yêu cầu thành công lên hệ thống'
                      : 'Chưa xác nhận ghi máy chủ'}
                  </p>
                  <p className="text-xs text-[#334155] mt-1">
                    {submittedRecordId ? (
                      <>
                        Mã yêu cầu: <strong className="font-mono text-[#0F172A]">{submittedRecordId}</strong>.{' '}
                      </>
                    ) : null}
                    Hồ sơ của <strong>{learnerName}</strong> cho <strong>{course.title}</strong> đã được ghi nhận ở trạng thái <strong>chờ tư vấn</strong> (chưa phải giữ chỗ cuối cùng hay xác nhận nhập học). Đơn vị sẽ liên hệ qua số {phone}.
                  </p>
                </div>
              </div>
            ) : isReferenceMode ||
              course.dataSource === 'editorial_seed' ||
              course.dataSource === 'demo' ||
              course.isDemo ? (
              <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg text-xs text-[#92400E] space-y-2">
                <p className="font-semibold">
                  Bản ghi tham khảo — chưa mở nhận hồ sơ chính thức trực tuyến
                </p>
                <p>
                  Thông tin khóa học này đang thuộc danh mục biên tập tham khảo hoặc chưa hoàn tất xác minh thời hạn tuyển sinh với trường. Để bảo đảm an toàn dữ liệu, hệ thống tạm khóa gửi hồ sơ chính thức cho mục này.
                </p>
                {course.officialSourceUrl && (
                  <p>
                    Nguồn tham khảo chính thức:{' '}
                    <a
                      href={course.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-[#0B3B8C]"
                    >
                      {course.officialSourceUrl}
                    </a>
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(course.feeRefundPolicy || course.extraFeesNote || course.instructorSummary || course.officialSourceUrl) && (
                  <div className="sm:col-span-2 p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-[11px] text-[#475569] space-y-1">
                    {course.instructorSummary && <div><strong>Giảng viên / đơn vị:</strong> {course.instructorSummary}</div>}
                    {course.extraFeesNote && <div><strong>Phí phát sinh (nếu có):</strong> {course.extraFeesNote}</div>}
                    {course.feeRefundPolicy && <div><strong>Chính sách hoàn / bảo lưu:</strong> {course.feeRefundPolicy}</div>}
                    {course.officialSourceUrl && (
                      <div>
                        <strong>Nguồn đối chiếu:</strong>{' '}
                        <a href={course.officialSourceUrl} target="_blank" rel="noopener noreferrer" className="text-[#0B3B8C] underline">
                          {course.officialSourceUrl}
                        </a>
                      </div>
                    )}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Họ và tên học viên *
                  </label>
                  <input
                    required
                    type="text"
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Số điện thoại liên hệ *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0909 xxx xxx"
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>

                {regIntent === 'trial' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Hình thức học thử ưu tiên
                    </label>
                    <select
                      value={trialMode}
                      onChange={(e) => setTrialMode(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    >
                      <option value="Học thử Online qua Phòng Live">Học thử Online qua Phòng Live</option>
                      <option value="Dự thính trực tiếp tại cơ sở">Dự thính trực tiếp tại cơ sở</option>
                    </select>
                  </div>
                ) : regIntent === 'callback' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Khung giờ muốn nhận cuộc gọi 1-1
                    </label>
                    <select
                      value={callbackSlot}
                      onChange={(e) => setCallbackSlot(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    >
                      <option value="Sáng 09:00 – 11:00">Sáng 09:00 – 11:00</option>
                      <option value="Trưa 12:00 – 13:30">Trưa 12:00 – 13:30</option>
                      <option value="Chiều 15:00 – 17:00">Chiều 15:00 – 17:00</option>
                      <option value="Tối 19:00 – 21:00">Tối 19:00 – 21:00</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Email nhận đề cương chi tiết
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="hocvien@email.com"
                      className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Ghi chú (mã nhóm / câu hỏi thêm)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Cần tư vấn học phí sinh viên / mã nhóm..."
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2 pt-1 space-y-2.5">
                  <label className="flex items-start gap-2 text-xs text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentAccepted}
                      onChange={(e) => setConsentAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-[#CBD5E1]"
                    />
                    <span>
                      Tôi đồng ý gửi thông tin liên hệ tới{' '}
                      <strong className="text-[#0F172A]">
                        {course.institution?.shortName || course.campusName}
                      </strong>{' '}
                      để nhận tư vấn tuyển sinh (phiên bản đồng ý 2026-12-v1).
                    </span>
                  </label>

                  {submitError && (
                    <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded text-xs text-[#991B1B] space-y-2">
                      <p>{submitError}</p>
                      <div className="flex flex-wrap gap-2">
                        {submitRequiresAuth && (
                          <button
                            type="button"
                            onClick={onSignIn}
                            className="px-3 py-1.5 bg-[#0B3B8C] text-white font-semibold rounded cursor-pointer"
                          >
                            Đăng nhập Google (giữ nguyên dữ liệu đã nhập)
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B] tabular-nums">
                      Chỉ tiêu: <strong className="text-[#0F172A]">{seatInfo.label}</strong> · Khai giảng {fullDisplay}.
                    </span>
                    <button
                      type="submit"
                      disabled={submitBusy || seatInfo.status === 'full'}
                      className="min-h-[42px] px-5 py-2.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 rounded transition-colors cursor-pointer"
                    >
                      {submitBusy
                        ? 'Đang gửi yêu cầu…'
                        : seatInfo.status === 'full'
                        ? 'Đã đủ chỉ tiêu'
                        : seatInfo.status === 'waitlist'
                        ? 'Đăng ký danh sách chờ'
                        : regIntent === 'trial'
                        ? 'Gửi yêu cầu học thử'
                        : regIntent === 'callback'
                        ? 'Gửi yêu cầu hẹn gọi 1-1'
                        : 'Gửi yêu cầu tư vấn / đăng ký'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Verified Alumni Outcome — Strictly hidden unless verified survey metadata exists */}
          <div className="pt-5 border-t border-[#E2E8F0] space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                Kết quả đầu ra &amp; Khảo sát cựu học viên
              </h3>
              {verifiedOutcome ? (
                <span className="text-xs font-semibold text-[#15803D] tabular-nums">
                  Cỡ mẫu n={verifiedOutcome.sampleSize} · Kỳ {verifiedOutcome.period}
                </span>
              ) : (
                <span className="text-xs text-[#64748B]">
                  Chưa có khảo sát xác minh
                </span>
              )}
            </div>

            {verifiedOutcome ? (
              <>
                <p className="text-[11px] text-[#64748B]">
                  Nguồn: {verifiedOutcome.source} · Phương pháp: {verifiedOutcome.method}
                </p>
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-[#F7F9FC] border border-[#E2E8F0] text-xs tabular-nums">
                  <div>
                    <dt className="text-[#64748B]">Tỷ lệ hoàn thành</dt>
                    <dd className="font-mono text-base font-bold text-[#0B3B8C] mt-0.5">
                      {verifiedOutcome.completionRate}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Giảng viên</dt>
                    <dd className="font-mono text-base font-bold text-[#0F172A] mt-0.5">
                      {verifiedOutcome.instructorRating}/5.0
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Cơ sở vật chất</dt>
                    <dd className="font-mono text-base font-bold text-[#0F172A] mt-0.5">
                      {verifiedOutcome.facilityRating}/5.0
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Thu nhập trước → sau</dt>
                    <dd className="font-mono text-base font-bold text-[#DC2626] mt-0.5">
                      {verifiedOutcome.salaryBeforeM}tr → {verifiedOutcome.salaryAfterM}tr
                    </dd>
                  </div>
                </dl>
                {verifiedOutcome.highlightQuote && verifiedOutcome.alumniName && (
                  <blockquote className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#334155] leading-relaxed">
                    “{verifiedOutcome.highlightQuote}”
                    <footer className="mt-1.5 font-semibold text-[#0F172A]">
                      — {verifiedOutcome.alumniName}
                      {verifiedOutcome.alumniRoleAfter ? (
                        <>
                          {' '}·{' '}
                          <span className="font-normal text-[#475569]">
                            {verifiedOutcome.alumniRoleAfter}
                          </span>
                        </>
                      ) : null}
                    </footer>
                  </blockquote>
                )}
              </>
            ) : (
              <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#64748B] leading-relaxed">
                Chưa có dữ liệu khảo sát đầu ra đã xác minh (nguồn, cỡ mẫu, thời kỳ, phương pháp và quyền công bố) cho khóa học này. Nền tảng không hiển thị số liệu ước tính hoặc giả lập.
              </div>
            )}
          </div>

          {/* Verified Reviews & Admissions Q&A (Firestore-backed) */}
          <div className="pt-5 border-t border-[#E4E1DA] space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-[#18181B] inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#0F4C81]" />
                Đánh giá &amp; Hỏi – Đáp Tuyển sinh ({reviews.length})
              </h3>
              <span className="text-xs text-[#78716C]">
                Xác thực qua tài khoản Google
              </span>
            </div>

            {user ? (
              <form
                onSubmit={handleSubmitReview}
                className="p-3.5 bg-[#FAF9F6] border border-[#E4E1DA] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReviewKind('question')}
                      className={`min-h-[34px] px-3 py-1 text-xs rounded border cursor-pointer ${
                        reviewKind === 'question'
                          ? 'border-[#0F4C81] bg-[#0F4C81] text-white font-semibold'
                          : 'border-[#D6D2C9] bg-white text-[#44403C]'
                      }`}
                    >
                      Đặt câu hỏi tư vấn
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewKind('review')}
                      className={`min-h-[34px] px-3 py-1 text-xs rounded border cursor-pointer ${
                        reviewKind === 'review'
                          ? 'border-[#18181B] bg-[#18181B] text-white font-semibold'
                          : 'border-[#D6D2C9] bg-white text-[#44403C]'
                      }`}
                    >
                      Đánh giá khóa học
                    </button>
                  </div>

                  {reviewKind === 'review' && (
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Đánh giá ${star} sao`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= reviewRating
                                ? 'fill-[#B45309] text-[#B45309]'
                                : 'text-[#D6D2C9]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    required
                    type="text"
                    minLength={6}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={
                      reviewKind === 'question'
                        ? 'Hỏi về lịch học, điều kiện đầu vào, ưu đãi học phí...'
                        : 'Chia sẻ trải nghiệm thực tế về giảng viên, giáo trình và cơ sở vật chất...'
                    }
                    className="flex-1 h-10 px-3 text-xs bg-white border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B]"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Gửi
                  </button>
                </div>
                {reviewFeedback && (
                  <p className="text-xs text-[#0F4C81]">{reviewFeedback}</p>
                )}
              </form>
            ) : (
              <div className="p-3.5 bg-[#FAF9F6] border border-[#E4E1DA] flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-[#44403C]">
                  Đăng nhập Google để đặt câu hỏi trực tiếp với Ban Tuyển sinh hoặc chia sẻ đánh giá.
                </span>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="min-h-[36px] px-3.5 py-1.5 font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer"
                >
                  Đăng nhập Google
                </button>
              </div>
            )}

            {reviewsLoading ? (
              <p className="text-xs text-[#78716C]">Đang tải trao đổi học viên...</p>
            ) : reviews.length === 0 ? (
              <p className="text-xs text-[#78716C]">
                Chưa có câu hỏi hay đánh giá nào cho khóa học này. Hãy là người đầu tiên đặt câu hỏi!
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E1DA] border border-[#E4E1DA]">
                {reviews.map((rev) => (
                  <li key={rev.id} className="p-3.5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#18181B]">
                          {rev.authorName}
                        </span>
                        <span className="text-[#78716C]">
                          · {rev.kind === 'question' ? 'Câu hỏi tuyển sinh' : `Đánh giá ${rev.rating}/5 ★`}
                        </span>
                      </div>
                      <span className="text-[#78716C] tabular-nums">{rev.createdAt}</span>
                    </div>
                    <p className="text-sm text-[#292524] leading-relaxed">{rev.comment}</p>

                    {rev.officialReply ? (
                      <div className="mt-2 p-3 bg-[#FAF9F6] border border-[#E4E1DA]">
                        <div className="font-semibold text-[#0F4C81]">
                          Phản hồi chính thức · {rev.repliedBy}
                        </div>
                        <p className="text-[#44403C] mt-1 leading-relaxed">
                          {rev.officialReply}
                        </p>
                      </div>
                    ) : (
                      canOfficialReply && (
                        <div className="pt-1 flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[rev.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [rev.id]: e.target.value,
                              }))
                            }
                            placeholder="Nhập phản hồi chính thức từ Ban Tuyển sinh / Biên tập..."
                            className="flex-1 h-9 px-2.5 text-xs bg-[#FAF9F6] border border-[#D6D2C9] rounded"
                          />
                          <button
                            type="button"
                            onClick={() => handleSendOfficialReply(rev.id)}
                            className="px-3 h-9 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer"
                          >
                            Trả lời
                          </button>
                        </div>
                      )
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. Post Admission Notice Modal ("Đăng tin tuyển sinh cho Trung tâm / Trường")
============================================================================ */
interface PostCourseModalProps {
  open: boolean;
  onClose: () => void;
  onPublish: (course: CourseProgram) => void;
}

export function PostCourseModal({ open, onClose, onPublish }: PostCourseModalProps) {
  const [title, setTitle] = useState('');
  const [institutionId, setInstitutionId] = useState(INSTITUTIONS[0].id);
  const [categoryId, setCategoryId] = useState(CATEGORY_GROUPS[0].id);
  const [programType, setProgramType] = useState<ProgramType>('chung-chi');
  const [trainingSystem, setTrainingSystem] = useState<TrainingSystem>('Chứng chỉ nghề');
  const [certificateName, setCertificateName] = useState('');
  const [startDate, setStartDate] = useState('2027-01-08');
  const [scheduleText, setScheduleText] = useState('Tối Thứ 2 - 4 - 6 (18:30 – 21:00)');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('Tối');
  const [duration, setDuration] = useState('08 tuần (24 buổi)');
  const [tuitionVnd, setTuitionVnd] = useState('4500000');
  const [locationId, setLocationId] = useState(LEARNER_LOCATIONS[0].id);
  const [address, setAddress] = useState('');
  const [summary, setSummary] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;

    const loc =
      LEARNER_LOCATIONS.find((l) => l.id === locationId) || LEARNER_LOCATIONS[0];
    const inst =
      INSTITUTIONS.find((i) => i.id === institutionId) || INSTITUTIONS[0];
    const cat =
      CATEGORY_GROUPS.find((c) => c.id === categoryId) || CATEGORY_GROUPS[0];

    const newCourse: CourseProgram = {
      id: `user-course-${Date.now()}`,
      title: title.trim(),
      code: `TS-${String(Math.floor(1000 + Math.random() * 9000))}`,
      institutionId: inst.id,
      categoryId: cat.id,
      subcategory: cat.subcategories[0] || cat.name,
      programType,
      trainingSystem,
      certificateName:
        certificateName.trim() || `Chứng nhận hoàn thành khóa học — ${inst.shortName}`,
      startDate,
      scheduleText: scheduleText.trim(),
      timeSlot,
      duration: duration.trim(),
      tuitionVnd: Number(tuitionVnd) || 0,
      targetAudience: 'Học viên, sinh viên và người đi làm có nhu cầu nâng cao chuyên môn.',
      summary: summary.trim(),
      modules: [
        'Học phần nền tảng lý thuyết & chuẩn mực nghề nghiệp',
        'Thực hành chuyên sâu trên dự án và tình huống thực tế',
        'Đánh giá cuối khóa và cấp chứng chỉ / giấy chứng nhận',
      ],
      campusName: inst.shortName,
      address: address.trim() || inst.address,
      district: loc.district,
      city: loc.city,
      lat: loc.lat + (Math.random() - 0.5) * 0.008,
      lng: loc.lng + (Math.random() - 0.5) * 0.008,
      views: 0,
      rating: 0,
      seatsLeft: 0,
      postedDate: new Date().toISOString().slice(0, 10),
    };

    onPublish(newCourse);
    setTitle('');
    setCertificateName('');
    setAddress('');
    setSummary('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đăng tin tuyển sinh khóa học mới"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#D6D2C9] rounded-full" />
        </div>
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#18181B]">
              Đăng tin tuyển sinh khóa học
            </h2>
            <p className="text-xs text-[#57534E]">
              Dành cho trường đại học, cao đẳng và trung tâm đào tạo cập nhật lịch khai giảng mới.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu đăng tin"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Tên khóa học / Chương trình tuyển sinh *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Chuyên đề Quản trị Tài chính Doanh nghiệp nhỏ & vừa"
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Đơn vị đào tạo
            </label>
            <select
              value={institutionId}
              onChange={(e) => setInstitutionId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {INSTITUTIONS.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Nhóm ngành đào tạo
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {CATEGORY_GROUPS.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Loại hình chương trình
            </label>
            <select
              value={programType}
              onChange={(e) => setProgramType(e.target.value as ProgramType)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {Object.entries(PROGRAM_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Hệ đào tạo
            </label>
            <select
              value={trainingSystem}
              onChange={(e) => setTrainingSystem(e.target.value as TrainingSystem)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {[
                'Sau Đại học',
                'Đại học - Cao đẳng',
                'Trung cấp',
                'Chứng chỉ quốc tế',
                'Chứng chỉ nghề',
                'Khóa chuyên đề',
                'Bồi dưỡng kỹ năng',
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Khu vực giảng dạy (để tính khoảng cách)
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {LEARNER_LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Địa chỉ cơ sở chi tiết
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, tên đường, phường..."
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Ngày khai giảng
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Ca học chính
            </label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {['Sáng', 'Chiều', 'Tối', 'Cuối tuần', 'Linh hoạt'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Thời khóa biểu chi tiết
            </label>
            <input
              type="text"
              value={scheduleText}
              onChange={(e) => setScheduleText(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Học phí (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={tuitionVnd}
              onChange={(e) => setTuitionVnd(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Thời lượng khóa học
            </label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Văn bằng / Chứng chỉ cấp sau khóa
            </label>
            <input
              type="text"
              value={certificateName}
              onChange={(e) => setCertificateName(e.target.value)}
              placeholder="VD: Chứng chỉ nghề quốc gia..."
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Tóm tắt nội dung đào tạo *
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Mô tả mục tiêu đầu ra, điểm nổi bật của chương trình và đối tượng phù hợp..."
              className="w-full p-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 pt-2 flex justify-end gap-3 border-t border-[#E4E1DA]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#44403C] hover:bg-[#F3F1EC] rounded cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer"
            >
              Đăng lên chuyên trang ngay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
   3. Saved & Registered Learner Folder Drawer
============================================================================ */
interface SavedDrawerProps {
  open: boolean;
  onClose: () => void;
  savedCourses: CourseWithDistance[];
  registrations: CourseRegistration[];
  onSelectCourse: (course: CourseWithDistance) => void;
  onRemoveSaved: (courseId: string) => void;
  onRemoveRegistration: (regId: string) => void;
  legacyLocalRegistrationsCount?: number;
}

export function SavedDrawer({
  open,
  onClose,
  savedCourses,
  registrations,
  onSelectCourse,
  onRemoveSaved,
  onRemoveRegistration,
  legacyLocalRegistrationsCount = 0,
}: SavedDrawerProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hồ sơ học tập của bạn"
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md h-full overflow-y-auto border-l border-[#E4E1DA] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B]">
              Hồ sơ học tập của bạn
            </h2>
            <p className="text-xs text-[#57534E]">
              Khóa học đã đánh dấu và danh sách phiếu đăng ký giữ chỗ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hồ sơ học tập"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 flex-1">
          <div>
            <h3 className="text-xs font-semibold text-[#0F4C81] pb-2 border-b border-[#E4E1DA] tabular-nums">
              Khóa học đã lưu ({savedCourses.length})
            </h3>
            {savedCourses.length === 0 ? (
              <p className="text-xs text-[#78716C] mt-3">
                Bạn chưa đánh dấu khóa học nào. Nhấn biểu tượng lưu trên mỗi khóa học để so sánh khoảng cách và học phí.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E4E1DA]">
                {savedCourses.map((c) => (
                  <li key={c.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCourse(c);
                          onClose();
                        }}
                        className="text-left text-sm font-semibold text-[#18181B] hover:text-[#C8232C] leading-snug cursor-pointer"
                      >
                        {c.title}
                      </button>
                      <p className="text-xs text-[#57534E] mt-1 tabular-nums">
                        {formatDistanceKm(c.distanceKm, c.isOnline)} ·{' '}
                        {formatVnd(c.tuitionVnd)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(c.id)}
                      aria-label="Bỏ lưu"
                      className="p-1.5 text-[#78716C] hover:text-[#C8232C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#14532D] pb-2 border-b border-[#E4E1DA] tabular-nums">
              Phiếu đăng ký giữ chỗ ({registrations.length})
            </h3>
            {legacyLocalRegistrationsCount > 0 && (
              <div className="mt-3 p-3 bg-[#FFFBEB] border border-[#F5E0A3] text-[11px] text-[#78350F] leading-relaxed">
                Phát hiện <strong className="tabular-nums">{legacyLocalRegistrationsCount}</strong> bản ghi cũ từng lưu trên trình duyệt này. Để đảm bảo cách ly dữ liệu theo tài khoản, hệ thống không tự động gán vào tài khoản hiện tại, không tự gửi lên máy chủ và không tự xóa.
              </div>
            )}
            {registrations.length === 0 ? (
              <p className="text-xs text-[#78716C] mt-3">
                Chưa có phiếu đăng ký nào. Chọn một khóa học bất kỳ để gửi thông tin tư vấn.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {registrations.map((reg) => (
                  <li
                    key={reg.id}
                    className="p-3.5 bg-[#FAF9F6] border border-[#E4E1DA] text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#18181B]">
                        {reg.courseTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveRegistration(reg.id)}
                        aria-label="Xóa phiếu đăng ký"
                        className="text-[#78716C] hover:text-[#C8232C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[#57534E] mt-1">{reg.institutionName}</p>
                    <p className="text-[#44403C] mt-1.5 tabular-nums">
                      Học viên: <strong>{reg.learnerName}</strong> · ĐT: {reg.phone}
                    </p>
                    <p className="text-[#78716C] mt-0.5 tabular-nums">
                      Trạng thái:{' '}
                      <strong className="text-[#0F4C81]">
                        {reg.status === 'enrolled'
                          ? 'Đã ghi danh'
                          : reg.status === 'contacted'
                          ? 'Đã liên hệ'
                          : reg.status === 'cancelled'
                          ? 'Đã hủy'
                          : 'Mới nhận'}
                      </strong>{' '}
                      · {reg.createdAt}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. Editorial Reader Modal (News, Career Articles & Classified Notices)
============================================================================ */
export type EditorialReaderItem =
  | { kind: 'news'; data: AdmissionNews }
  | { kind: 'article'; data: CareerArticle }
  | { kind: 'classified'; data: ClassifiedNotice };

interface EditorialReaderModalProps {
  item: EditorialReaderItem | null;
  onClose: () => void;
  onApplyFilter: (filter: { categoryId?: string; programType?: ProgramType }) => void;
  onListenTrack?: (track: AudioBulletinTrack) => void;
}

export function EditorialReaderModal({
  item,
  onClose,
  onApplyFilter,
  onListenTrack,
}: EditorialReaderModalProps) {
  if (!item) return null;

  const buildAudioTrack = (): AudioBulletinTrack => {
    if (item.kind === 'news') {
      return {
        id: `reader-news-${item.data.id}`,
        title: item.data.title,
        category: item.data.category,
        text: `${item.data.summary} ${item.data.body.join(' ')}`,
      };
    }
    if (item.kind === 'article') {
      return {
        id: `reader-article-${item.data.id}`,
        title: item.data.title,
        category: 'Tư vấn ngành nghề',
        text: item.data.paragraphs.join(' '),
      };
    }
    return {
      id: `reader-classified-${item.data.id}`,
      title: item.data.headline,
      category: item.data.kicker,
      text: `${item.data.subline} ${item.data.details.join(' ')}`,
    };
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#D6D2C9] rounded-full" />
        </div>
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#C8232C] truncate">
            {item.kind === 'news'
              ? `Tin tức Tuyển sinh · ${item.data.category}`
              : item.kind === 'article'
              ? 'Tư vấn ngành nghề'
              : item.data.kicker}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {onListenTrack && (
              <button
                type="button"
                onClick={() => onListenTrack(buildAudioTrack())}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#0B3B8C] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#93C5FD]" />
                Nghe bài viết
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bài đọc"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <article className="p-5 sm:p-8 max-w-prose">
          {item.kind === 'news' && (
            <>
              <p className="text-xs text-[#78716C] tabular-nums">
                Cập nhật ngày {item.data.date}
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#18181B] mt-2 leading-snug">
                {item.data.title}
              </h2>
              <p className="text-sm font-medium text-[#44403C] mt-3 pb-4 border-b border-[#E4E1DA] leading-relaxed">
                {item.data.summary}
              </p>
              <div className="mt-4 space-y-4 text-sm text-[#292524] leading-relaxed">
                {item.data.body.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              {item.data.relatedCategoryId && (
                <div className="mt-6 pt-4 border-t border-[#E4E1DA]">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyFilter({ categoryId: item.data.relatedCategoryId });
                      onClose();
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer"
                  >
                    Xem các khóa học liên quan &rarr;
                  </button>
                </div>
              )}
            </>
          )}

          {item.kind === 'article' && (
            <>
              <p className="text-xs text-[#78716C] tabular-nums">
                {item.data.author} · {item.data.date} · {item.data.readTime}
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#18181B] mt-2 leading-snug">
                {item.data.title}
              </h2>
              <div className="mt-5 space-y-4 text-[15px] text-[#292524] leading-relaxed">
                {item.data.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none first-letter:text-[#C8232C]'
                        : undefined
                    }
                  >
                    {p}
                  </p>
                ))}
              </div>
              <div className="mt-6 p-4 bg-[#FAF9F6] border border-[#E4E1DA]">
                <h3 className="font-serif text-sm font-bold text-[#18181B] mb-2">
                  Ghi chú nhanh cho học viên
                </h3>
                <ul className="space-y-1.5 text-xs text-[#44403C]">
                  {item.data.takeaways.map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#C8232C]">▪</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {item.kind === 'classified' && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[#18181B] leading-snug">
                {item.data.headline}
              </h2>
              <p className="text-sm text-[#44403C] mt-2 leading-relaxed">
                {item.data.subline}
              </p>

              <dl className="mt-4 p-4 bg-[#FAF9F6] border border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#78716C]">Đơn vị tổ chức</dt>
                  <dd className="font-semibold text-[#18181B] mt-0.5">
                    {item.data.organizer}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#78716C]">Địa điểm tiếp nhận</dt>
                  <dd className="font-semibold text-[#18181B] mt-0.5">
                    {item.data.venue}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#78716C]">Thời hạn / Khai giảng</dt>
                  <dd className="font-semibold text-[#C8232C] mt-0.5 tabular-nums">
                    {item.data.deadline}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#78716C]">Chỉ tiêu / Quy mô</dt>
                  <dd className="font-semibold text-[#0F4C81] mt-0.5">
                    {item.data.highlightMetric}
                  </dd>
                </div>
              </dl>

              <ul className="mt-5 space-y-2.5 text-sm text-[#292524] leading-relaxed">
                {item.data.details.map((d, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="text-[#C8232C] font-bold">▪</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-4 border-t border-[#E4E1DA]">
                <button
                  type="button"
                  onClick={() => {
                    onApplyFilter({
                      categoryId: item.data.filterCategoryId,
                      programType: item.data.filterProgramType,
                    });
                    onClose();
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer"
                >
                  Lọc các khóa học thuộc thông báo này &rarr;
                </button>
              </div>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
