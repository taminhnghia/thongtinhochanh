import { AlertTriangle, ArrowLeft, Compass, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { CourseWithDistance } from './CourseBoard';
import { LearningNavigatorPlan } from '../types/education';
import { useLanguage } from '../i18n/LanguageContext';

interface AiLearningNavigatorHubProps {
  allCourses: CourseWithDistance[];
  initialGoal?: string;
  onBackToPortal: () => void;
  onSelectCourse: (course: CourseWithDistance) => void;
}

const VERIFICATION_BADGE: Record<string, { label: string; className: string }> = {
  verified: { label: 'Đã xác minh', className: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
  reference: { label: 'Tham khảo', className: 'text-[#0B3B8C] bg-[#EEF4FF] border-[#BFDBFE]' },
  outdated_or_unverified: { label: 'Chưa cập nhật', className: 'text-[#92400E] bg-[#FFFBEB] border-[#FDE68A]' },
};

const CAREER_MODES: Array<{ id: string; label: string }> = [
  { id: 'choose-career', label: 'Chọn nghề' },
  { id: 'choose-course', label: 'Chọn khóa học' },
  { id: 'find-job', label: 'Học để tìm việc' },
  { id: 'promotion', label: 'Thăng tiến' },
  { id: 'career-switch', label: 'Chuyển nghề' },
  { id: 'business', label: 'Mở kinh doanh' },
  { id: 'global-work', label: 'Làm việc quốc tế' },
  { id: 'certification', label: 'Lấy chứng chỉ' },
  { id: 'by-budget', label: 'Theo ngân sách' },
  { id: 'by-schedule', label: 'Theo thời gian rảnh' },
];

export default function AiLearningNavigatorHub({
  allCourses,
  initialGoal = '',
  onBackToPortal,
  onSelectCourse,
}: AiLearningNavigatorHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [selectedMode, setSelectedMode] = useState<string>(CAREER_MODES[0].id);
  const [goal, setGoal] = useState(initialGoal);
  const [currentLevel, setCurrentLevel] = useState(
    isEn ? 'Beginner / Working professional' : 'Mới bắt đầu / Đã đi làm'
  );
  const [budgetVnd, setBudgetVnd] = useState('15000000');
  const [timeAvailable, setTimeAvailable] = useState('6–8 giờ/tuần trong 3–6 tháng');
  const [location, setLocation] = useState('TP.HCM');
  const [targetCareer, setTargetCareer] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [plan, setPlan] = useState<LearningNavigatorPlan | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!consentGiven) {
      setErrorMsg(
        isEn
          ? 'Please tick the consent box before sending your learning goal to the server-side AI advisor.'
          : 'Vui lòng đánh dấu xác nhận đồng ý gửi thông tin mục tiêu học tập tới trợ lý AI phía máy chủ.'
      );
      return;
    }
    if (goal.trim().length < 5) {
      setErrorMsg(
        isEn
          ? 'Please describe your learning goal in at least 5 characters.'
          : 'Vui lòng mô tả mục tiêu học tập ít nhất 5 ký tự.'
      );
      return;
    }
    setLoading(true);
    try {
      const catalogSummary = allCourses.slice(0, 40).map((c) => ({
        id: c.id,
        title: c.title,
        institution: c.institution?.shortName || c.campusName,
        tuitionVnd: c.tuitionVnd,
        city: c.city,
        isOnline: Boolean(c.isOnline),
        verified: Boolean(c.dataSource === 'firestore' && c.approvalStatus === 'approved'),
      }));
      const res = await fetch('/api/ai/learning-navigator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale: lang,
          consentGiven: true,
          mode: CAREER_MODES.find((m) => m.id === selectedMode)?.label || selectedMode,
          goal: goal.trim(),
          currentLevel,
          budgetVnd: Number(budgetVnd) || 0,
          timeAvailable,
          location,
          targetCareer: targetCareer.trim(),
          catalogSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fallbackPlan) {
          setErrorMsg(
            isEn
              ? `${data.error || 'AI is temporarily unavailable.'} Showing a rule-based outline (without AI).`
              : `${data.error || 'AI tạm gián đoạn.'} Đang hiển thị kế hoạch khung theo quy tắc (không dùng AI).`
          );
          setPlan(data.fallbackPlan as LearningNavigatorPlan);
        } else {
          setErrorMsg(
            data.error ||
              (isEn ? 'Unable to generate a learning roadmap right now.' : 'Không thể tạo lộ trình lúc này. Vui lòng thử lại sau.')
          );
          setPlan(null);
        }
      } else {
        setPlan(data as LearningNavigatorPlan);
      }
    } catch {
      setErrorMsg(
        isEn
          ? 'Could not reach the server-side AI service. Please try again.'
          : 'Không kết nối được dịch vụ AI phía máy chủ. Vui lòng thử lại.'
      );
      setPlan(null);
    } finally {
      setLoading(false);
    }
  };

  const suggestedCourses = plan
    ? plan.suggestedCourseIds
        .map((id) => allCourses.find((c) => c.id === id))
        .filter((c): c is CourseWithDistance => Boolean(c))
    : [];

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <button
        type="button"
        onClick={onBackToPortal}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Quay lại trang chủ
      </button>

      <header className="pb-5 border-b border-[#E2E8F0]">
        <p className="text-xs font-semibold text-[#DC2626]">
          AI Learning Navigator · Lộ trình 7 bước · Phân biệt rõ nguồn dữ liệu
        </p>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#0F172A] mt-1 text-balance">
          Trợ lý Lập Lộ trình Học tập &amp; Nghề nghiệp
        </h1>
        <p className="text-sm text-[#475569] mt-2 max-w-3xl leading-relaxed">
          Nhập mục tiêu, trình độ, ngân sách, quỹ thời gian và địa phương để nhận lộ trình 7 bước: Mục tiêu → Khóa học → Kỹ năng → Chứng chỉ → Thực hành → Việc làm → Nâng cao trình độ.
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3.5 h-fit"
        >
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0F172A]">Chế độ tư vấn (10 mục tiêu)</div>
            <div className="flex flex-wrap gap-1.5">
              {CAREER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                    selectedMode === m.id
                      ? 'bg-[#0B3B8C] border-[#0B3B8C] text-white'
                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155] hover:border-[#0B3B8C]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-semibold text-[#0F172A]">
            Mục tiêu học tập / nghề nghiệp
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={3}
              placeholder="Ví dụ: Muốn chuyển từ nhân viên hành chính sang phân tích dữ liệu hoặc học nghề điện lạnh để tự kinh doanh..."
              className="mt-1 w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-sm font-normal focus:outline-none focus:border-[#0B3B8C]"
              required
            />
          </label>

          <label className="block text-xs font-semibold text-[#0F172A]">
            Trình độ hiện tại
            <input
              type="text"
              value={currentLevel}
              onChange={(e) => setCurrentLevel(e.target.value)}
              className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-normal"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#0F172A]">
              Ngân sách (VNĐ)
              <input
                type="number"
                min={0}
                step={500000}
                value={budgetVnd}
                onChange={(e) => setBudgetVnd(e.target.value)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-normal tabular-nums"
              />
            </label>
            <label className="block text-xs font-semibold text-[#0F172A]">
              Khu vực
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-normal"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#0F172A]">
            Thời gian có thể học
            <input
              type="text"
              value={timeAvailable}
              onChange={(e) => setTimeAvailable(e.target.value)}
              className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-normal"
            />
          </label>

          <label className="block text-xs font-semibold text-[#0F172A]">
            Nghề nghiệp mong muốn (tùy chọn)
            <input
              type="text"
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              placeholder="Ví dụ: Data Analyst, Barista, Kỹ sư CNC..."
              className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-normal"
            />
          </label>

          <label className="flex items-start gap-2 text-xs text-[#475569] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-0.5 rounded border-[#CBD5E1]"
            />
            <span>
              Tôi đồng ý gửi thông tin mục tiêu trên (không kèm CCCD/SĐT/dữ liệu nhạy cảm) tới trợ lý AI phía máy chủ để xây dựng lộ trình gợi ý.
            </span>
          </label>

          {errorMsg && (
            <div className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] disabled:opacity-60 text-white rounded-lg cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Đang phân tích lộ trình…' : 'Xây dựng lộ trình 7 bước'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {!plan ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-2.5">
              <Compass className="w-7 h-7 text-[#0B3B8C] mx-auto" />
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                Lộ trình cá nhân hóa sẽ hiển thị tại đây
              </h2>
              <p className="text-xs text-[#64748B] max-w-md mx-auto leading-relaxed">
                Mỗi bước trong lộ trình sẽ gắn nhãn nguồn rõ ràng: <strong>Đã xác minh</strong>, <strong>Tham khảo</strong> hoặc <strong>Chưa cập nhật</strong> — không tự tạo cam kết việc làm hay thu nhập giả lập.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#0B3B8C]">Tóm tắt lộ trình</div>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                      plan.mode === 'rule_based_fallback'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    {plan.mode === 'rule_based_fallback' ? 'Khung theo quy tắc (không dùng AI)' : 'AI Gemini phía máy chủ'}
                  </span>
                </div>
                <p className="text-sm text-[#0F172A] leading-relaxed">{plan.summary}</p>
                {plan.estimatedCostNote && (
                  <p className="text-xs font-medium text-[#0B3B8C]">{plan.estimatedCostNote}</p>
                )}
                <p className="text-xs text-[#64748B] flex items-start gap-1.5 pt-1 border-t border-[#F1F5F9]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0 mt-0.5" />
                  <span>{plan.dataBasisNote}</span>
                </p>
              </div>

              <ol className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] bg-white rounded-xl overflow-hidden">
                {plan.steps.map((step) => {
                  const badge = VERIFICATION_BADGE[step.verificationStatus] || VERIFICATION_BADGE.reference;
                  return (
                    <li key={`${step.order}-${step.stage}`} className="p-4 sm:p-5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#DC2626] tabular-nums">
                          Bước {step.order} · {step.stageLabel} · {step.estimatedDuration}
                        </div>
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${badge.className}`}>
                          {badge.label}
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-bold text-[#0F172A]">{step.title}</h3>
                      <p className="text-xs text-[#475569] leading-relaxed">{step.detail}</p>
                    </li>
                  );
                })}
              </ol>

              {suggestedCourses.length > 0 && (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                  <h3 className="font-serif text-base font-bold text-[#0F172A]">
                    Khóa học liên quan trong danh mục hiện tại
                  </h3>
                  <div className="divide-y divide-[#F1F5F9]">
                    {suggestedCourses.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F172A] truncate">{c.title}</div>
                          <div className="text-xs text-[#64748B]">
                            {c.institution?.shortName || c.campusName} · {c.dataSource === 'firestore' && c.approvalStatus === 'approved' ? 'Đã xác minh' : 'Tham khảo'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectCourse(c)}
                          className="text-xs font-semibold text-[#0B3B8C] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Xem khóa →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
