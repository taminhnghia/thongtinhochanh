import {
  AlertCircle,
  Award,
  CheckCircle2,
  Loader2,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { CourseWithDistance } from './CourseBoard';

interface InterviewQuestion {
  id: string;
  topic: string;
  question: string;
  hint: string;
}

interface InterviewEvaluation {
  overallScore: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  perQuestion: Array<{
    questionIndex: number;
    score: number;
    feedback: string;
    betterAnswerTip: string;
  }>;
}

interface AiMockInterviewHubProps {
  courses: CourseWithDistance[];
  onSelectCourse: (course: CourseWithDistance) => void;
}

const LEVELS = ['Mới vào nghề / Sinh viên', 'Trung cấp / Chuyển nghề', 'Quản lý / Senior'];

export default function AiMockInterviewHub({
  courses,
  onSelectCourse,
}: AiMockInterviewHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id || ''
  );
  const [customRole, setCustomRole] = useState('');
  const [level, setLevel] = useState(LEVELS[1]);

  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [sessionTitle, setSessionTitle] = useState('');
  const [briefing, setBriefing] = useState('');
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [evaluation, setEvaluation] = useState<InterviewEvaluation | null>(null);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId]
  );

  const effectiveRole =
    customRole.trim() ||
    selectedCourse?.title ||
    (isEn ? 'Data Analyst' : 'Chuyên viên Phân tích Dữ liệu');
  const effectiveCert =
    selectedCourse?.certificateName ||
    (isEn ? 'Industry Professional Certificate' : 'Chứng chỉ chuyên môn ngành');

  const handleGenerateQuestions = async () => {
    setGenerating(true);
    setErrorMsg('');
    setEvaluation(null);
    setShowHint(false);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);
    try {
      const resp = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          locale: lang,
          action: 'generate',
          roleOrCourse: effectiveRole,
          certificateName: effectiveCert,
          level,
        }),
      });
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          isEn
            ? 'The backend API (/api/ai/mock-interview) is not responding on this host.'
            : 'Máy chủ triển khai chưa phục vụ API backend (/api/ai/mock-interview).'
        );
      }
      const payload = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          payload.error ||
            (isEn ? 'Unable to generate interview questions right now.' : 'Không thể tạo bộ câu hỏi phỏng vấn lúc này.')
        );
      }

      const qs: InterviewQuestion[] = Array.isArray(payload.questions)
        ? payload.questions
        : [];
      if (qs.length === 0) {
        throw new Error(
          isEn ? 'No questions were returned by the AI server.' : 'Không nhận được câu hỏi nào từ máy chủ AI.'
        );
      }

      setSessionTitle(payload.interviewTitle || effectiveRole);
      setBriefing(payload.briefing || '');
      setQuestions(qs);
      setAnswers(qs.map(() => ''));
      setActiveIndex(0);
    } catch (err) {
      setErrorMsg(
        err instanceof DOMException && err.name === 'AbortError'
          ? isEn ? 'Request timed out. Please try again.' : 'Yêu cầu quá thời gian chờ. Vui lòng thử lại.'
          : err instanceof Error
          ? err.message
          : isEn ? 'Failed to reach the AI mock interview service.' : 'Lỗi kết nối dịch vụ AI phỏng vấn thử.'
      );
    } finally {
      window.clearTimeout(timer);
      setGenerating(false);
    }
  };

  const handleEvaluateAnswers = async () => {
    const answered = answers.filter((a) => a.trim().length >= 5).length;
    if (answered === 0) {
      setErrorMsg(
        isEn
          ? 'Please enter an answer for at least 1 question before submitting.'
          : 'Vui lòng nhập câu trả lời cho ít nhất 1 câu hỏi trước khi nộp bài.'
      );
      return;
    }

    setEvaluating(true);
    setErrorMsg('');

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);
    try {
      const resp = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          locale: lang,
          action: 'evaluate',
          roleOrCourse: effectiveRole,
          certificateName: effectiveCert,
          level,
          qaPairs: questions.map((q, idx) => ({
            question: q.question,
            answer: answers[idx] || '',
          })),
        }),
      });
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          isEn
            ? 'The backend API (/api/ai/mock-interview) is not responding on this host.'
            : 'Máy chủ triển khai chưa phục vụ API backend (/api/ai/mock-interview).'
        );
      }
      const payload = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          payload.error ||
            (isEn ? 'Unable to score the interview right now.' : 'Không thể chấm điểm bài phỏng vấn lúc này.')
        );
      }
      setEvaluation(payload as InterviewEvaluation);
    } catch (err) {
      setErrorMsg(
        err instanceof DOMException && err.name === 'AbortError'
          ? isEn ? 'Scoring request timed out. Please try again.' : 'Yêu cầu chấm điểm quá thời gian chờ. Vui lòng thử lại.'
          : err instanceof Error
          ? err.message
          : isEn ? 'Failed to reach the AI scoring service.' : 'Lỗi kết nối dịch vụ AI khi chấm điểm.'
      );
    } finally {
      window.clearTimeout(timer);
      setEvaluating(false);
    }
  };

  const answeredCount = answers.filter((a) => a.trim().length >= 5).length;
  const activeQuestion = questions[activeIndex];

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
              AI Mock Interview Studio · Luyện phỏng vấn 5 câu thực chiến theo chứng chỉ
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Phòng Phỏng vấn Thử bằng AI &amp; Chấm điểm Phản hồi Tức thì
            </h3>
          </div>
          {selectedCourse && (
            <button
              type="button"
              onClick={() => onSelectCourse(selectedCourse)}
              className="self-start md:self-auto text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
            >
              Xem khóa học: {selectedCourse.code} →
            </button>
          )}
        </div>

        {/* Setup Toolbar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#E2E8F0] bg-white grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
              Chọn khóa học / chứng chỉ mục tiêu
            </label>
            <select
              value={selectedCourse?.id || ''}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full h-10 px-3 text-xs sm:text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.institution?.shortName || c.city}] {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
              Hoặc nhập vị trí tuyển dụng cụ thể
            </label>
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="VD: Junior Business Analyst..."
              className="w-full h-10 px-3 text-xs sm:text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">
              Cấp bậc phỏng vấn
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full h-10 px-2.5 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
            >
              {LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateQuestions}
              className="w-full h-10 px-3 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#082B66] disabled:opacity-60 rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              {generating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang tạo đề...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  {questions.length > 0 ? 'Tạo bộ mới' : 'Bắt đầu 5 câu'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 bg-[#FAFBFD] space-y-4">
          {errorMsg && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-start gap-2 text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {questions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Mic className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <h4 className="font-serif text-base font-bold text-[#0F172A]">
                Chọn khóa học hoặc vị trí và bấm &ldquo;Bắt đầu 5 câu&rdquo;
              </h4>
              <p className="text-xs text-[#64748B] max-w-lg mx-auto leading-relaxed">
                AI sẽ đóng vai Hội đồng Tuyển dụng ra 5 câu hỏi sát thực tế Việt Nam cho chứng chỉ{' '}
                <strong>{effectiveCert}</strong>, chấm điểm thang 100 và gợi ý cách diễn đạt ghi điểm ngay sau khi bạn nộp bài.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Session Intro + Question Stepper */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <div className="text-sm font-bold text-[#0F172A]">{sessionTitle}</div>
                  {briefing && (
                    <p className="text-xs text-[#475569] mt-0.5">{briefing}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {questions.map((q, idx) => {
                    const isFilled = (answers[idx] || '').trim().length >= 5;
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={q.id || idx}
                        type="button"
                        onClick={() => {
                          setActiveIndex(idx);
                          setShowHint(false);
                        }}
                        className={`w-8 h-8 text-xs font-mono font-bold rounded-md border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                            : isFilled
                            ? 'bg-[#EFF6FF] text-[#0B3B8C] border-[#BFDBFE]'
                            : 'bg-white text-[#64748B] border-[#CBD5E1]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Question Workspace */}
              {activeQuestion && !evaluation && (
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#DC2626]">
                      CÂU {activeIndex + 1}/{questions.length} · {activeQuestion.topic}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHint((prev) => !prev)}
                      className="text-xs font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
                    >
                      {showHint ? 'Ẩn gợi ý tiêu chí' : 'Xem gợi ý tiêu chí chấm điểm'}
                    </button>
                  </div>

                  <p className="font-serif text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                    {activeQuestion.question}
                  </p>

                  {showHint && (
                    <div className="p-3 bg-[#EFF6FF] border border-[#BFDBFE] rounded-md text-xs text-[#1E3A8A]">
                      <strong>Tiêu chí nhà tuyển dụng tìm kiếm:</strong> {activeQuestion.hint}
                    </div>
                  )}

                  <textarea
                    rows={5}
                    value={answers[activeIndex] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAnswers((prev) => {
                        const next = [...prev];
                        next[activeIndex] = val;
                        return next;
                      });
                    }}
                    placeholder="Nhập câu trả lời của bạn (nêu rõ ví dụ thực tế, số liệu hoặc cách xử lý theo mô hình STAR)..."
                    className="w-full p-3 text-sm leading-relaxed border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activeIndex === 0}
                        onClick={() => {
                          setActiveIndex((i) => Math.max(0, i - 1));
                          setShowHint(false);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#334155] border border-[#CBD5E1] rounded-md disabled:opacity-40 cursor-pointer"
                      >
                        ← Câu trước
                      </button>
                      <button
                        type="button"
                        disabled={activeIndex >= questions.length - 1}
                        onClick={() => {
                          setActiveIndex((i) => Math.min(questions.length - 1, i + 1));
                          setShowHint(false);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-[#334155] border border-[#CBD5E1] rounded-md disabled:opacity-40 cursor-pointer"
                      >
                        Câu tiếp theo →
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={evaluating || answeredCount === 0}
                      onClick={handleEvaluateAnswers}
                      className="min-h-[38px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      {evaluating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Hội đồng AI đang chấm điểm...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Nộp bài chấm điểm ({answeredCount}/{questions.length} câu)
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Evaluation Result Report */}
              {evaluation && (
                <div className="space-y-4">
                  <div className="p-4 sm:p-5 bg-white border border-[#E2E8F0] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B3B8C] inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        Kết quả Hội đồng Phỏng vấn AI
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {evaluation.verdict}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                        <div>
                          <div className="font-bold text-[#166534] mb-1">Điểm mạnh nổi bật</div>
                          <ul className="space-y-1 text-[#334155]">
                            {evaluation.strengths.map((s, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-bold text-[#DC2626] mb-1">Cần mài sắc thêm</div>
                          <ul className="space-y-1 text-[#334155]">
                            {evaluation.improvements.map((imp, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="font-mono font-bold text-[#DC2626]">•</span>
                                <span>{imp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-2 border-t sm:border-t-0 sm:border-l border-[#E2E8F0] pt-3 sm:pt-0 sm:pl-5">
                      <div className="font-mono text-3xl font-bold text-[#0B3B8C] tabular-nums">
                        {evaluation.overallScore}
                        <span className="text-sm font-normal text-[#64748B]">/100</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEvaluation(null)}
                        className="text-xs font-semibold text-[#475569] hover:text-[#0B3B8C] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Sửa câu trả lời &amp; chấm lại
                      </button>
                    </div>
                  </div>

                  {/* Per-question detailed critique */}
                  <div className="space-y-2.5">
                    {evaluation.perQuestion.map((item, idx) => {
                      const qText =
                        questions[item.questionIndex]?.question ||
                        questions[idx]?.question ||
                        `Câu hỏi ${idx + 1}`;
                      return (
                        <div
                          key={idx}
                          className="p-3.5 bg-white border border-[#E2E8F0] rounded-lg space-y-1.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <span className="font-semibold text-[#0F172A]">
                              Câu {idx + 1}: {qText}
                            </span>
                            <span className="font-mono font-bold text-[#0B3B8C] shrink-0 tabular-nums">
                              {item.score}/20 đ
                            </span>
                          </div>
                          <p className="text-[#475569]">{item.feedback}</p>
                          <div className="text-[#0B3B8C] bg-[#EFF6FF] px-2.5 py-1.5 rounded">
                            <strong>Gợi ý cách trả lời ghi điểm:</strong> {item.betterAnswerTip}
                          </div>
                        </div>
                      );
                    })}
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
