import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Loader2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { formatDistanceKm, formatVnd } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface MissingSkillItem {
  skill: string;
  priority: 'Cao' | 'Trung bình' | string;
  reason: string;
}

interface SkillGapAnalysisResult {
  readinessScore: number;
  roleSummary: string;
  missingSkills: MissingSkillItem[];
  recommendedCourseIds: string[];
  recommendedExam: string;
  actionPlan: string[];
  estimatedSalaryImpact: string;
}

interface AiSkillGapHubProps {
  courses: CourseWithDistance[];
  learnerCity: string;
  onSelectCourse: (course: CourseWithDistance) => void;
  onJumpToExams: () => void;
}

const PRESET_PROFILES = [
  {
    id: 'sales-to-ba',
    label: 'Sales Admin → Business Analyst',
    targetRole: 'Business Analyst / Data Analyst',
    budgetVnd: 8_000_000,
    text: 'Hiện làm Sales Admin 2 năm, thành thạo Excel cơ bản, báo cáo doanh số hằng tuần. Mục tiêu JD tuyển Business Analyst yêu cầu SQL truy vấn dữ liệu, trực quan hóa Power BI, phân tích quy trình nghiệp vụ và viết tài liệu SRS/BRD.',
  },
  {
    id: 'acct-to-chief',
    label: 'Kế toán viên → Kế toán trưởng',
    targetRole: 'Kế toán trưởng / Kiểm soát tài chính',
    budgetVnd: 6_000_000,
    text: 'Đã tốt nghiệp ĐH Kế toán, có 3 năm kinh nghiệm kế toán tổng hợp và kê khai thuế GTGT/TNCN. Muốn ứng tuyển vị trí Kế toán trưởng doanh nghiệp vừa, JD yêu cầu chứng chỉ Kế toán trưởng Bộ Tài chính, lập báo cáo tài chính hợp nhất và kiểm soát rủi ro thuế.',
  },
  {
    id: 'mkt-to-ai',
    label: 'Content Marketing → Fullstack Digital AI',
    targetRole: 'Performance & Digital Marketing Lead',
    budgetVnd: 10_000_000,
    text: 'Đang làm Content & Social Media 1.5 năm, viết bài fanpage và quản lý nội dung cơ bản. JD mới yêu cầu chạy Facebook/Google Ads tối ưu ROAS, SEO tổng thể, ứng dụng AI tự động hóa nội dung và đọc báo cáo GA4.',
  },
];

export default function AiSkillGapHub({
  courses,
  learnerCity,
  onSelectCourse,
  onJumpToExams,
}: AiSkillGapHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [targetRole, setTargetRole] = useState(PRESET_PROFILES[0].targetRole);
  const [budgetVnd, setBudgetVnd] = useState<number>(PRESET_PROFILES[0].budgetVnd);
  const [profileText, setProfileText] = useState(PRESET_PROFILES[0].text);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [result, setResult] = useState<SkillGapAnalysisResult | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileText.trim().length < 20) {
      setErrorMsg(
        isEn
          ? 'Please enter at least 20 characters describing your CV or job description for AI analysis.'
          : 'Vui lòng nhập mô tả hồ sơ hoặc công việc ít nhất 20 ký tự để AI phân tích.'
      );
      return;
    }
    if (!consentChecked) {
      setErrorMsg(
        isEn
          ? 'Please confirm your consent before sending CV/JD content to the server for AI analysis (avoid sharing ID numbers, home addresses, or bank accounts).'
          : 'Vui lòng đánh dấu xác nhận đồng ý trước khi gửi nội dung hồ sơ hoặc mô tả công việc lên máy chủ để AI phân tích (không nên dán CCCD, địa chỉ nhà riêng hay số tài khoản).'
      );
      return;
    }

    setLoading(true);
    setErrorMsg('');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);

    try {
      const catalogSummary = courses.slice(0, 45).map((c) => ({
        id: c.id,
        title: c.title,
        institution: c.institution?.shortName || c.campusName,
        category: c.subcategory || c.categoryId,
        tuitionVnd: c.tuitionVnd,
        city: c.city,
        isOnline: c.isOnline,
        certificate: c.certificateName,
      }));

      const resp = await fetch('/api/ai/skill-gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          locale: lang,
          consentGiven: true,
          profileText: profileText.trim(),
          targetRole: targetRole.trim(),
          city: learnerCity,
          budgetVnd,
          catalogSummary,
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          isEn
            ? 'The backend API (/api/ai/skill-gap) is not responding on this host.'
            : 'Máy chủ triển khai hiện chưa phục vụ API backend (/api/ai/skill-gap). Hãy kiểm tra cấu hình máy chủ.'
        );
      }

      const payload = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          payload.error ||
            (isEn ? 'Unable to connect to the AI analysis service right now.' : 'Không thể kết nối máy chủ phân tích AI lúc này.')
        );
      }

      setResult(payload as SkillGapAnalysisResult);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMsg(
          isEn ? 'The AI analysis request timed out after 30 seconds.' : 'Yêu cầu phân tích AI quá 30 giây. Vui lòng thử lại.'
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isEn ? 'An error occurred while calling the AI skill analysis service.' : 'Có lỗi xảy ra khi gọi dịch vụ AI phân tích kỹ năng.'
        );
      }
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  };

  const matchedCourses = result
    ? result.recommendedCourseIds
        .map((id) => courses.find((c) => c.id === id))
        .filter((c): c is CourseWithDistance => Boolean(c))
    : [];

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B3B8C]">
              AI Skill-Gap Radar · Khớp trực tiếp {courses.length} khóa học thực
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Trợ lý AI Đọc CV / JD &amp; Chẩn đoán Lỗ hổng Kỹ năng
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_PROFILES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setTargetRole(preset.targetRole);
                  setBudgetVnd(preset.budgetVnd);
                  setProfileText(preset.text);
                  setErrorMsg('');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[#334155] bg-white hover:bg-[#EFF6FF] hover:text-[#0B3B8C] border border-[#CBD5E1] rounded-md transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          {/* Input Column */}
          <form onSubmit={handleAnalyze} className="lg:col-span-5 p-4 sm:p-6 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Vị trí mục tiêu (JD)
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="VD: Business Analyst, Kế toán trưởng..."
                  className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Ngân sách học tối đa ({learnerCity})
                </label>
                <select
                  value={budgetVnd}
                  onChange={(e) => setBudgetVnd(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                >
                  <option value={3_000_000}>Dưới 3 triệu</option>
                  <option value={6_000_000}>Dưới 6 triệu</option>
                  <option value={10_000_000}>Dưới 10 triệu</option>
                  <option value={20_000_000}>Dưới 20 triệu</option>
                  <option value={50_000_000}>Linh hoạt / Dài hạn</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Dán tóm tắt CV hiện tại hoặc mô tả tuyển dụng (JD) *
              </label>
              <textarea
                rows={6}
                value={profileText}
                onChange={(e) => setProfileText(e.target.value)}
                placeholder="Mô tả kinh nghiệm hiện có, công cụ đã dùng và yêu cầu công việc bạn muốn ứng tuyển..."
                className="w-full p-3 text-sm leading-relaxed border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C] resize-y"
              />
            </div>

            <label className="flex items-start gap-2 text-[11px] text-[#475569] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded border-[#CBD5E1]"
              />
              <span>
                Tôi đồng ý gửi tóm tắt CV/JD tới máy chủ để AI phân tích kỹ năng (hệ thống không lưu nội dung CV; vui lòng xóa thông tin nhạy cảm trước khi gửi).
              </span>
            </label>

            {errorMsg && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md flex items-start gap-2 text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[42px] px-4 py-2.5 text-sm font-semibold text-white bg-[#0B3B8C] hover:bg-[#082B66] disabled:opacity-60 rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang phân tích hồ sơ &amp; đối chiếu {courses.length} khóa học...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Phân tích Lỗ hổng Kỹ năng &amp; Đề xuất Lộ trình
                </>
              )}
            </button>
          </form>

          {/* Output Column */}
          <div className="lg:col-span-7 p-4 sm:p-6 bg-[#FAFBFD]">
            {!result ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4">
                <Briefcase className="w-8 h-8 text-[#94A3B8] mb-2.5" />
                <h4 className="font-serif text-base font-bold text-[#0F172A]">
                  Chẩn đoán kỹ năng chính xác trong 5 giây
                </h4>
                <p className="text-xs text-[#64748B] max-w-md mt-1 leading-relaxed">
                  Chọn 1 hồ sơ mẫu ở góc trên hoặc dán trực tiếp CV/JD của bạn. Hệ thống sẽ chấm điểm mức sẵn sàng, chỉ ra 3 kỹ năng còn thiếu và lọc ra đúng các lớp đang tuyển sinh phù hợp nhất tại {learnerCity}.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Top Summary Bar */}
                <div className="p-4 bg-white border border-[#E2E8F0] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Đánh giá mức sẵn sàng ứng tuyển
                    </div>
                    <p className="text-xs sm:text-sm text-[#0F172A] leading-relaxed">
                      {result.roleSummary}
                    </p>
                  </div>
                  <div className="shrink-0 flex sm:flex-col items-baseline sm:items-end gap-2 sm:gap-0 border-t sm:border-t-0 sm:border-l border-[#E2E8F0] pt-2 sm:pt-0 sm:pl-4">
                    <div className="font-mono text-2xl font-bold text-[#0B3B8C] tabular-nums">
                      {result.readinessScore}
                      <span className="text-xs font-normal text-[#64748B]">/100</span>
                    </div>
                    {result.estimatedSalaryImpact && (
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626]">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {result.estimatedSalaryImpact}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3 Missing Skills */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2">
                    3 Kỹ năng cốt lõi cần bổ sung ngay
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {result.missingSkills.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white border border-[#E2E8F0] rounded-lg space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F172A]">
                            {item.skill}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase ${
                              item.priority === 'Cao'
                                ? 'text-[#DC2626]'
                                : 'text-[#0B3B8C]'
                            }`}
                          >
                            {item.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#475569] leading-relaxed">
                          {item.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Matched Real Courses */}
                {matchedCourses.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2">
                      Khóa học thực đang mở khớp lỗ hổng của bạn
                    </h4>
                    <div className="space-y-2">
                      {matchedCourses.map((course) => (
                        <div
                          key={course.id}
                          className="p-3 bg-white border border-[#E2E8F0] hover:border-[#0B3B8C] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#0F172A] truncate">
                              {course.title}
                            </div>
                            <div className="text-xs text-[#475569] mt-0.5 tabular-nums">
                              {course.institution?.shortName || course.campusName} ·{' '}
                              <strong className="text-[#0B3B8C]">
                                {formatVnd(course.tuitionVnd)}
                              </strong>{' '}
                              · {formatDistanceKm(course.distanceKm, course.isOnline)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="shrink-0 px-3 py-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-white bg-[#EFF6FF] hover:bg-[#0B3B8C] rounded-md transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            Xem khóa học
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 90-Day Action Plan & Exam */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                  <div className="sm:col-span-8 p-3 bg-white border border-[#E2E8F0] rounded-lg">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-1.5">
                      Lộ trình hành động 90 ngày
                    </div>
                    <ul className="space-y-1 text-xs text-[#334155]">
                      {result.actionPlan.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="sm:col-span-4 p-3 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B3B8C] inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        Chứng chỉ mục tiêu
                      </div>
                      <div className="text-xs font-semibold text-[#0F172A] mt-1">
                        {result.recommendedExam || 'Chứng chỉ chuyên môn ngành'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onJumpToExams}
                      className="mt-2.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] text-left inline-flex items-center gap-1 cursor-pointer"
                    >
                      Xem lịch thi chính thức
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
