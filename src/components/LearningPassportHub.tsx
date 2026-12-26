import {
  Award,
  Bookmark,
  Briefcase,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  FileText,
  MapPin,
  MessageSquare,
  Printer,
  QrCode,
  Send,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PARTNER_JOB_OPPORTUNITIES } from '../data/learningSuiteData';
import { ECOSYSTEM_INTEGRATION_ADAPTERS } from '../data/v6EcosystemData';
import { useLanguage } from '../i18n/LanguageContext';
import { CertificateRecord, LmsEnrollmentState } from '../types/education';
import { SKILL_GRAPH_CATALOG } from '../utils/dataQuality';
import LearningWalletPanel from './LearningWalletPanel';

interface LearningPassportHubProps {
  userUid?: string | null;
  learnerName: string;
  learnerEmail?: string;
  issuedCertificates: CertificateRecord[];
  lmsEnrollments: LmsEnrollmentState[];
  savedCoursesCount: number;
  registrationsCount: number;
  appliedJobIds: string[];
  onApplyJob: (jobId: string) => void;
  onOpenVerifyCert: () => void;
  onJumpToLms: () => void;
  onOpenDrivingAcademy?: () => void;
  onOpenAiNavigator?: () => void;
  onOpenRequests?: () => void;
  onOpenCertifications?: () => void;
}

type WorkspaceTab = 'overview' | 'courses_schedule' | 'docs_skills' | 'career_ai';

export default function LearningPassportHub({
  userUid = null,
  learnerName,
  learnerEmail,
  issuedCertificates,
  lmsEnrollments,
  savedCoursesCount,
  registrationsCount,
  appliedJobIds,
  onApplyJob,
  onOpenVerifyCert,
  onJumpToLms,
  onOpenDrivingAcademy,
  onOpenAiNavigator,
  onOpenRequests,
  onOpenCertifications,
}: LearningPassportHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [copiedPassport, setCopiedPassport] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('overview');

  const lmsStats = useMemo(() => {
    const totalSessions = lmsEnrollments.reduce(
      (sum, item) => sum + item.sessions.length,
      0
    );
    const attendedSessions = lmsEnrollments.reduce(
      (sum, item) =>
        sum + item.sessions.filter((s) => s.attended).length,
      0
    );
    const completionPct =
      totalSessions > 0
        ? Math.round((attendedSessions / totalSessions) * 100)
        : 0;
    return { totalSessions, attendedSessions, completionPct };
  }, [lmsEnrollments]);

  const verifiedSkillTags = useMemo(() => {
    const bag = new Set<string>();
    const combinedText = [
      ...issuedCertificates.map((c) => c.courseTitle),
      ...lmsEnrollments.map((e) => e.courseTitle),
    ]
      .join(' ')
      .toLowerCase();

    if (combinedText.includes('dữ liệu') || combinedText.includes('power bi')) {
      bag.add('Power BI & SQL');
    }
    if (combinedText.includes('ai')) {
      bag.add('AI Tạo sinh & Automation');
    }
    if (combinedText.includes('ielts') || combinedText.includes('tiếng anh')) {
      bag.add('Tiếng Anh học thuật / Công sở');
    }
    if (combinedText.includes('kế toán') || combinedText.includes('tài chính')) {
      bag.add('Phân tích Tài chính & Kế toán');
    }
    if (bag.size === 0) {
      bag.add('Tự học chủ động');
      bag.add('Phát triển kỹ năng nghề nghiệp');
    }
    return Array.from(bag);
  }, [issuedCertificates, lmsEnrollments]);

  const hasMatchForJob = (keyword: string) => {
    const k = keyword.toLowerCase();
    return (
      issuedCertificates.some((c) => c.courseTitle.toLowerCase().includes(k)) ||
      lmsEnrollments.some((e) => e.courseTitle.toLowerCase().includes(k))
    );
  };

  const handleCopyPassportSummary = async () => {
    const summary = [
      `HỒ SƠ NĂNG LỰC HỌC TẬP (LEARNING PASSPORT) — THÔNG TIN HỌC HÀNH`,
      `Học viên: ${learnerName}${learnerEmail ? ` (${learnerEmail})` : ''}`,
      `Chứng chỉ QR đã xác thực: ${issuedCertificates.length}`,
      `Tiến độ Mini-LMS: ${lmsStats.attendedSessions}/${lmsStats.totalSessions} buổi (${lmsStats.completionPct}%)`,
      `Kỹ năng nổi bật: ${verifiedSkillTags.join(', ')}`,
      ...(issuedCertificates.length > 0
        ? [
            `Danh sách chứng chỉ QR:`,
            ...issuedCertificates.map(
              (c) =>
                `- [${c.code}] ${c.courseTitle} (${c.institutionShortName} · Xếp loại: ${c.grade})`
            ),
          ]
        : []),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedPassport(true);
      setTimeout(() => setCopiedPassport(false), 2400);
    } catch {
      setCopiedPassport(true);
      setTimeout(() => setCopiedPassport(false), 2400);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#DC2626]">
              {isEn
                ? 'Learning Workspace 360 · Learning Passport'
                : 'Không gian học tập 360 · Hồ sơ học tập'}
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5 text-balance">
              {isEn
                ? 'Manage your learning journey, QR certificates & career opportunities'
                : 'Quản lý toàn diện hành trình học tập, chứng chỉ QR và cơ hội nghề nghiệp'}
            </h3>
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            {isEn
              ? `Applied: ${appliedJobIds.length}/${PARTNER_JOB_OPPORTUNITIES.length} positions`
              : `Đã ứng tuyển: ${appliedJobIds.length}/${PARTNER_JOB_OPPORTUNITIES.length} vị trí`}
          </span>
        </div>

        {/* Compact Workspace 360 Navigation */}
        <div
          role="tablist"
          aria-label={isEn ? 'Learning Workspace 360 sections' : 'Phân mục Không gian học tập 360'}
          className="flex items-center gap-4 border-b border-[#E2E8F0] overflow-x-auto no-scrollbar text-xs"
        >
          {(
            [
              ['overview', isEn ? 'Overview & Passport' : 'Tổng quan & Hồ sơ học tập'],
              ['courses_schedule', isEn ? 'Courses, Schedule & Driving' : 'Khóa học, Lịch học & Lái xe'],
              ['docs_skills', isEn ? 'Documents, Certificates & Skills' : 'Tài liệu, Chứng chỉ & Kỹ năng'],
              ['career_ai', isEn ? 'AI Advisor & Jobs' : 'Trợ lý AI & Việc làm'],
            ] as Array<[WorkspaceTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={workspaceTab === id}
              onClick={() => setWorkspaceTab(id)}
              className={`relative py-2.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                workspaceTab === id
                  ? 'text-[#0B3B8C] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#DC2626]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Quick status strip */}
        {workspaceTab === 'courses_schedule' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#0B3B8C]" />
                {isEn ? `Saved courses (${savedCoursesCount})` : `Khóa học đã lưu (${savedCoursesCount})`}
              </div>
              <p className="text-[#475569]">
                {isEn ? 'Isolated per signed-in account.' : 'Được cô lập riêng theo tài khoản đang đăng nhập.'}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#0B3B8C]" />
                {isEn ? `Submitted enrollments (${registrationsCount})` : `Hồ sơ đã đăng ký (${registrationsCount})`}
              </div>
              <p className="text-[#475569]">
                {isEn
                  ? 'Track intake status, consultation appointments, and enrollment.'
                  : 'Theo dõi trạng thái tiếp nhận, hẹn tư vấn và nhập học.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRequests}
              className="text-left p-3.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E2E8F0] space-y-1 cursor-pointer"
            >
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#0B3B8C]" />
                {isEn ? 'Consultation & Quote Requests' : 'Yêu cầu tư vấn và báo giá'}
              </div>
              <p className="text-[#475569]">
                {isEn ? 'View proposals from training partners →' : 'Xem đề xuất báo giá từ các đối tác đào tạo →'}
              </p>
            </button>
            <button
              type="button"
              onClick={onJumpToLms}
              className="text-left p-3.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E2E8F0] space-y-1 cursor-pointer"
            >
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0B3B8C]" />
                {isEn
                  ? `Schedule & Attendance (${lmsStats.completionPct}%)`
                  : `Lịch học & Điểm danh (${lmsStats.completionPct}%)`}
              </div>
              <p className="text-[#475569]">
                {isEn
                  ? `Attended ${lmsStats.attendedSessions}/${lmsStats.totalSessions} sessions.`
                  : `Đã tham dự ${lmsStats.attendedSessions}/${lmsStats.totalSessions} buổi học.`}
              </p>
            </button>
            <button
              type="button"
              onClick={onOpenDrivingAcademy}
              className="text-left p-3.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E2E8F0] space-y-1 cursor-pointer"
            >
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-[#DC2626]" />
                {isEn ? 'Driving practice schedule (HH03)' : 'Lịch tập lái xe (HH03)'}
              </div>
              <p className="text-[#475569]">
                {isEn
                  ? 'Manage personal plans & official center bookings →'
                  : 'Quản lý lịch tự lập và đặt lịch chính thức tại trung tâm →'}
              </p>
            </button>
            <button
              type="button"
              onClick={onOpenCertifications || onOpenVerifyCert}
              className="text-left p-3.5 rounded-lg bg-[#F8FAFC] hover:bg-[#EEF4FF] border border-[#E2E8F0] space-y-1 cursor-pointer"
            >
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-700" />
                {isEn ? 'Exam schedule & certificate lookup' : 'Lịch thi và tra cứu chứng chỉ'}
              </div>
              <p className="text-[#475569]">
                {isEn
                  ? 'Distinguish verified records from self-declared items →'
                  : 'Phân biệt rõ chứng chỉ đã xác minh và tự khai báo →'}
              </p>
            </button>
          </div>
        )}

        {workspaceTab === 'career_ai' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={onOpenAiNavigator}
              className="text-left p-4 rounded-xl bg-[#EEF4FF] border border-[#BFDBFE] hover:border-[#0B3B8C] space-y-1 cursor-pointer"
            >
              <div className="font-bold text-[#0B3B8C] flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                {isEn ? 'AI Learning Navigator' : 'Cố vấn Lộ trình AI'}
              </div>
              <p className="text-[#334155]">
                {isEn
                  ? '7-step pathway guidance, skill-gap analysis, and transparent rule-based fallback when AI is unavailable.'
                  : 'Gợi ý lộ trình 7 bước, phân tích khoảng trống kỹ năng và chế độ quy tắc minh bạch khi chưa bật AI.'}
              </p>
            </button>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-[#0B3B8C]" />
                Cơ hội việc làm phù hợp
              </div>
              <p className="text-[#475569]">
                Xem bên dưới danh sách vị trí thực tập &amp; tuyển dụng tham khảo từ doanh nghiệp đối tác (ưu tiên hồ sơ có chứng chỉ QR).
              </p>
            </div>
          </div>
        )}

        {workspaceTab === 'docs_skills' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <div className="font-bold text-[#0F172A]">Tài liệu &amp; Chứng chỉ đã cấp ({issuedCertificates.length})</div>
              <p className="text-[#475569]">
                {issuedCertificates.length > 0
                  ? issuedCertificates.map((c) => `${c.courseTitle} [${c.code}]`).join(' · ')
                  : 'Chưa có chứng chỉ QR nào. Hoàn thành điểm danh LMS để nhận chứng chỉ điện tử.'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <div className="font-bold text-[#0F172A]">Kỹ năng đang tích lũy</div>
              <p className="text-[#475569]">{verifiedSkillTags.join(' · ')}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Learner Passport Card */}
          <div className="lg:col-span-5">
            <div className="bg-[#0B3B8C] text-white rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-white/75 font-semibold">
                    Learning Passport · ThôngTinHọcHành
                  </div>
                  <h4 className="font-serif text-lg font-bold mt-1">
                    {learnerName}
                  </h4>
                  {learnerEmail && (
                    <p className="text-xs text-white/80">{learnerEmail}</p>
                  )}
                </div>
                <Award className="w-7 h-7 text-amber-300 shrink-0" />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/20 text-center">
                <div className="bg-white/10 rounded-lg p-2">
                  <div className="text-lg font-bold tabular-nums">
                    {issuedCertificates.length}
                  </div>
                  <div className="text-[11px] text-white/80">Chứng chỉ QR</div>
                </div>
                <div className="bg-white/10 rounded-lg p-2">
                  <div className="text-lg font-bold tabular-nums">
                    {lmsStats.completionPct}%
                  </div>
                  <div className="text-[11px] text-white/80">Tiến độ LMS</div>
                </div>
                <div className="bg-white/10 rounded-lg p-2">
                  <div className="text-lg font-bold tabular-nums">
                    {savedCoursesCount + registrationsCount}
                  </div>
                  <div className="text-[11px] text-white/80">Khóa quan tâm</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                  Năng lực &amp; học phần đang tích lũy
                </div>
                <p className="text-xs text-white/95 leading-relaxed">
                  {verifiedSkillTags.join(' · ')}
                </p>
              </div>

              {issuedCertificates.length > 0 ? (
                <div className="space-y-1.5 pt-2 border-t border-white/20">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                    Chứng chỉ điện tử đã cấp ({issuedCertificates.length})
                  </div>
                  {issuedCertificates.slice(0, 3).map((cert) => (
                    <div
                      key={cert.code}
                      className="bg-white/10 rounded-md px-2.5 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium">
                        {cert.courseTitle}
                      </span>
                      <span className="text-[11px] font-mono text-amber-200 shrink-0">
                        {cert.code}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/10 rounded-md p-3 text-xs text-white/90">
                  Hoàn thành điểm danh QR trong mục <strong>Điểm danh QR (LMS)</strong> để hệ thống tự động cấp chứng chỉ điện tử gắn vào Hồ sơ này.
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyPassportSummary}
                  className="min-h-[40px] flex-1 px-3 py-2 rounded-md text-xs font-semibold bg-white text-[#0B3B8C] hover:bg-[#F8FAFC] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedPassport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Đã chép tóm tắt CV!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Sao chép CV Học tập
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenVerifyCert}
                  className="min-h-[40px] px-3 py-2 rounded-md text-xs font-semibold bg-white/15 text-white hover:bg-white/25 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Tra cứu QR
                </button>
                <button
                  type="button"
                  onClick={onJumpToLms}
                  className="min-h-[40px] px-3 py-2 rounded-md text-xs font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] cursor-pointer"
                >
                  Vào LMS
                </button>
              </div>
            </div>
          </div>

          {/* Right: Partner Job Board */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-[#0B3B8C]" />
                Việc làm &amp; Thực tập từ Doanh nghiệp Đối tác
              </h4>
              <span className="text-[11px] font-semibold text-[#0B3B8C]">
                Ưu tiên hồ sơ có chứng chỉ QR
              </span>
            </div>

            <div className="space-y-2.5">
              {PARTNER_JOB_OPPORTUNITIES.map((job) => {
                const isApplied = appliedJobIds.includes(job.id);
                const isMatched = hasMatchForJob(job.preferredCertificateKeyword);

                return (
                  <article
                    key={job.id}
                    className="editorial-card rounded-lg p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                          <span className="text-[#0B3B8C] uppercase tracking-wider">
                            {job.level}
                          </span>
                          <span className="text-[#94A3B8]">·</span>
                          <span className="text-[#475569] inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {job.city}
                          </span>
                          {isMatched && (
                            <>
                              <span className="text-[#94A3B8]">·</span>
                              <span className="text-emerald-700 inline-flex items-center gap-1">
                                <Sparkles className="w-3 h-3" />
                                Khớp hồ sơ học tập của bạn
                              </span>
                            </>
                          )}
                        </div>
                        <h5 className="font-serif text-[15px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                          {job.title}
                        </h5>
                        <div className="text-xs font-medium text-[#334155]">
                          {job.company}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-[#DC2626] tabular-nums">
                          {job.salaryRange}
                        </div>
                        <div className="text-[11px] text-[#64748B] tabular-nums">
                          Hạn nộp: {job.deadline}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#475569] leading-relaxed">
                      {job.summary}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                      <div className="text-[11px] font-medium text-[#334155]">
                        Kỹ năng: {job.requiredSkills.join(' · ')}
                      </div>

                      {isApplied ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Đã gửi Hồ sơ Học tập
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApplyJob(job.id)}
                          className="min-h-[38px] px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0B3B8C] text-white hover:bg-[#092E6E] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Ứng tuyển bằng Hồ sơ Học tập
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        {/* V6.0 Learning Passport 360: Consent-based Career & ERP Integration Adapters */}
        <div className="pt-5 mt-5 border-t border-[#E2E8F0] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-serif text-base font-bold text-[#0F172A]">
                Kết nối Hệ sinh thái Nghề nghiệp (Integration Adapters)
              </h4>
              <p className="text-xs text-[#64748B]">
                Chỉ chia sẻ khi có sự đồng ý của người dùng · Không phụ thuộc bắt buộc vào API bên ngoài ở giai đoạn thử nghiệm.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.print();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              In / Lưu PDF CV Học tập
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ECOSYSTEM_INTEGRATION_ADAPTERS.map((adapter) => (
              <div
                key={adapter.id}
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A]">{adapter.name}</span>
                  <span className="text-[10px] font-mono text-[#0B3B8C]">
                    {adapter.status === 'sandbox_ready' ? 'Sandbox' : 'Chưa nối'}
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">{adapter.purpose}</p>
                <p className="text-[11px] text-[#64748B]">{adapter.note}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#64748B] border-t border-[#F1F5F9] pt-2.5">
            Phân biệt minh bạch trong Learning Passport 360: chứng nhận hoàn thành tự khai báo luôn được gắn nhãn khác với chứng chỉ đã có cơ sở đào tạo xác nhận. Liên kết chia sẻ hồ sơ có thể thu hồi quyền bất cứ lúc nào từ mục Hồ sơ gia đình / chia sẻ tuyển sinh.
          </p>
        </div>

        {/* V7.5 Skill Graph Explorer (Occupation -> Competency -> Skill -> Course -> Certificate -> Career) */}
        <div className="pt-5 mt-5 border-t border-[#E2E8F0] space-y-3">
          <div>
            <h4 className="font-serif text-base font-bold text-[#0F172A]">
              Bản đồ Năng lực (Skill Graph — Tham khảo)
            </h4>
            <p className="text-xs text-[#64748B]">
              Liên kết: Nghề nghiệp → Năng lực → Kỹ năng → Khóa học → Chứng chỉ → Cơ hội nghề nghiệp. Mọi dự báo đều gắn nhãn giả định, không cam kết lương hay việc làm.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {SKILL_GRAPH_CATALOG.map((sg) => (
              <div key={sg.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#0F172A]">{sg.occupation}</strong>
                  <span className="text-[10px] font-mono text-[#0B3B8C]">{sg.trustTier}</span>
                </div>
                <div className="text-[#475569]"><strong>Kỹ năng:</strong> {sg.skills.join(', ')}</div>
                <div className="text-[#475569]"><strong>Chứng chỉ gợi ý:</strong> {sg.certificateHints.join('; ')}</div>
                <div className="text-[#64748B] text-[11px]">{sg.assumptionsNote}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* V7.4 Learning Wallet (Sandbox Planning Tool Only) */}
      <LearningWalletPanel userUid={userUid} />
    </section>
  );
}
