import {
  ArrowRight,
  Award,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  Compass,
  GraduationCap,
  Languages,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ENGLISH_CONVERSION_TABLE,
  HOLLAND_PROFILES,
  HOLLAND_QUESTIONS,
  HollandCode,
} from '../data/editorialToolsData';
import { useLanguage } from '../i18n/LanguageContext';
import { matchCoursesDynamically } from '../utils/careerSyncEngine';
import type { CourseWithDistance } from './CourseBoard';

type SuiteSubTab = 'holland' | 'calculators';

interface ReaderUtilitySuiteHubProps {
  allCourses: CourseWithDistance[];
  onSelectCourse: (course: CourseWithDistance) => void;
  onOpenCareerRoadmap: (roadmapId: string) => void;
}

const HOLLAND_ORDER: HollandCode[] = ['R', 'I', 'A', 'S', 'E', 'C'];

interface GpaSubjectRow {
  id: string;
  name: string;
  credits: number;
  score10: number;
}

const INITIAL_GPA_ROWS: GpaSubjectRow[] = [
  { id: 's1', name: 'Toán cao cấp / Thống kê ứng dụng', credits: 3, score10: 8.4 },
  { id: 's2', name: 'Tiếng Anh học thuật (B2)', credits: 4, score10: 8.8 },
  { id: 's3', name: 'Nguyên lý Kinh tế / Dữ liệu', credits: 3, score10: 7.9 },
  { id: 's4', name: 'Chuyên đề Nghiệp vụ thực hành', credits: 4, score10: 8.6 },
];

function score10To4(score10: number): number {
  if (score10 >= 8.5) return 4.0;
  if (score10 >= 8.0) return 3.5;
  if (score10 >= 7.0) return 3.0;
  if (score10 >= 6.5) return 2.5;
  if (score10 >= 5.5) return 2.0;
  if (score10 >= 5.0) return 1.5;
  if (score10 >= 4.0) return 1.0;
  return 0.0;
}

function HollandHexRadar({ scores }: { scores: Record<HollandCode, number> }) {
  const cx = 130;
  const cy = 122;
  const maxR = 82;

  const getPoint = (idx: number, ratio: number) => {
    const angle = (-90 + idx * 60) * (Math.PI / 180);
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = HOLLAND_ORDER.map((code, idx) =>
    getPoint(idx, Math.max(0.12, (scores[code] || 0) / 100))
  );
  const polygonStr = dataPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox="0 0 260 244"
      className="w-full max-w-[260px] mx-auto"
      aria-label="Biểu đồ Radar 6 nhóm tính cách nghề nghiệp Holland RIASEC"
    >
      {rings.map((r) => {
        const ringPts = HOLLAND_ORDER.map((_, idx) => getPoint(idx, r))
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' ');
        return (
          <polygon
            key={r}
            points={ringPts}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={r === 1 ? '1.3' : '0.8'}
          />
        );
      })}

      {HOLLAND_ORDER.map((code, idx) => {
        const edge = getPoint(idx, 1);
        const labelPos = getPoint(idx, 1.19);
        return (
          <g key={code}>
            <line
              x1={cx}
              y1={cy}
              x2={edge.x}
              y2={edge.y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <text
              x={labelPos.x}
              y={labelPos.y + 4}
              textAnchor="middle"
              className="fill-[#0F172A] text-[12px] font-bold"
            >
              {code} ({scores[code]}%)
            </text>
          </g>
        );
      })}

      <polygon
        points={polygonStr}
        fill="rgba(11, 59, 140, 0.18)"
        stroke="#0B3B8C"
        strokeWidth="2.2"
      />
      {dataPoints.map((pt, idx) => (
        <circle
          key={HOLLAND_ORDER[idx]}
          cx={pt.x}
          cy={pt.y}
          r="3.8"
          fill="#DC2626"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export default function ReaderUtilitySuiteHub({
  allCourses,
  onSelectCourse,
  onOpenCareerRoadmap,
}: ReaderUtilitySuiteHubProps) {
  const { lang } = useLanguage();
  const [subTab, setSubTab] = useState<SuiteSubTab>('holland');

  // Holland RIASEC 12-question answers (1-5)
  const [answers, setAnswers] = useState<Record<string, number>>({
    'hq-r1': 3,
    'hq-r2': 2,
    'hq-i1': 5,
    'hq-i2': 5,
    'hq-a1': 3,
    'hq-a2': 4,
    'hq-s1': 3,
    'hq-s2': 4,
    'hq-e1': 4,
    'hq-e2': 4,
    'hq-c1': 4,
    'hq-c2': 4,
  });

  // Calculator 1: IELTS slider
  const [ieltsBand, setIeltsBand] = useState<number>(6.5);

  // Calculator 2: GPA 10 <-> 4
  const [gpaRows, setGpaRows] = useState<GpaSubjectRow[]>(INITIAL_GPA_ROWS);

  // Calculator 3: Budget & Installment
  const [tuitionM, setTuitionM] = useState<number>(18);
  const [scholarshipPct, setScholarshipPct] = useState<number>(15);
  const [livingMonthlyM, setLivingMonthlyM] = useState<number>(2.5);
  const [studyMonths, setStudyMonths] = useState<number>(4);
  const [installmentMonths, setInstallmentMonths] = useState<number>(6);
  const [interestApr, setInterestApr] = useState<number>(0);

  const answeredCount = Object.keys(answers).length;

  const hollandResults = useMemo(() => {
    const sums: Record<HollandCode, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    HOLLAND_QUESTIONS.forEach((q) => {
      const val = answers[q.id] ?? 3;
      sums[q.code] += val;
    });
    // Each code has 2 questions (max 10)
    const pcts: Record<HollandCode, number> = {
      R: Math.round((sums.R / 10) * 100),
      I: Math.round((sums.I / 10) * 100),
      A: Math.round((sums.A / 10) * 100),
      S: Math.round((sums.S / 10) * 100),
      E: Math.round((sums.E / 10) * 100),
      C: Math.round((sums.C / 10) * 100),
    };
    const ranked = [...HOLLAND_ORDER].sort((a, b) => pcts[b] - pcts[a]);
    const primaryCode = ranked[0];
    const topThree = ranked.slice(0, 3);
    const primaryProfile = HOLLAND_PROFILES[primaryCode];

    const matchedCourses = matchCoursesDynamically(allCourses, {
      keywords: primaryProfile.matchKeywords,
      categoryIds: primaryProfile.recommendedCategoryIds,
      limit: 4,
    });

    return { pcts, ranked, primaryCode, topThree, primaryProfile, matchedCourses };
  }, [answers, allCourses]);

  const handleQuickDemoFill = (preset: 'data-ai' | 'biz-lead' | 'creative' | 'finance') => {
    const presets: Record<typeof preset, Record<string, number>> = {
      'data-ai': {
        'hq-r1': 3, 'hq-r2': 3, 'hq-i1': 5, 'hq-i2': 5, 'hq-a1': 3, 'hq-a2': 3,
        'hq-s1': 3, 'hq-s2': 3, 'hq-e1': 4, 'hq-e2': 4, 'hq-c1': 4, 'hq-c2': 4,
      },
      'biz-lead': {
        'hq-r1': 2, 'hq-r2': 2, 'hq-i1': 3, 'hq-i2': 4, 'hq-a1': 4, 'hq-a2': 4,
        'hq-s1': 4, 'hq-s2': 5, 'hq-e1': 5, 'hq-e2': 5, 'hq-c1': 3, 'hq-c2': 3,
      },
      creative: {
        'hq-r1': 3, 'hq-r2': 2, 'hq-i1': 3, 'hq-i2': 3, 'hq-a1': 5, 'hq-a2': 5,
        'hq-s1': 4, 'hq-s2': 4, 'hq-e1': 4, 'hq-e2': 3, 'hq-c1': 2, 'hq-c2': 2,
      },
      finance: {
        'hq-r1': 2, 'hq-r2': 2, 'hq-i1': 4, 'hq-i2': 4, 'hq-a1': 2, 'hq-a2': 2,
        'hq-s1': 3, 'hq-s2': 3, 'hq-e1': 4, 'hq-e2': 4, 'hq-c1': 5, 'hq-c2': 5,
      },
    };
    setAnswers(presets[preset]);
  };

  // English Conversion lookup
  const activeEnglishRow = useMemo(() => {
    let best = ENGLISH_CONVERSION_TABLE[0];
    for (const row of ENGLISH_CONVERSION_TABLE) {
      if (ieltsBand >= row.ielts) best = row;
    }
    return best;
  }, [ieltsBand]);

  // GPA Computation
  const gpaStats = useMemo(() => {
    const totalCredits = gpaRows.reduce((s, r) => s + Math.max(0, r.credits), 0);
    if (totalCredits === 0) {
      return { gpa10: 0, gpa4: 0, rankVi: 'Chưa có tín chỉ', scholarshipVi: 'Nhập tín chỉ' };
    }
    const weighted10 =
      gpaRows.reduce((s, r) => s + Math.min(10, Math.max(0, r.score10)) * Math.max(0, r.credits), 0) /
      totalCredits;
    const weighted4 =
      gpaRows.reduce((s, r) => s + score10To4(r.score10) * Math.max(0, r.credits), 0) /
      totalCredits;

    const rankVi =
      weighted4 >= 3.6
        ? 'Xuất sắc'
        : weighted4 >= 3.2
        ? 'Giỏi'
        : weighted4 >= 2.5
        ? 'Khá'
        : weighted4 >= 2.0
        ? 'Trung bình'
        : 'Cần cải thiện';

    const scholarshipVi =
      weighted4 >= 3.6
        ? 'Đủ chuẩn Học bổng Khuyến khích Loại Xuất sắc & Học bổng Du học 50–100%'
        : weighted4 >= 3.2
        ? 'Đủ chuẩn Học bổng Loại Giỏi & Tuyển thẳng Thạc sĩ / Thực tập Big4'
        : weighted4 >= 2.5
        ? 'Đạt chuẩn tốt nghiệp Khá — nên kết hợp chứng chỉ IELTS 6.5+ hoặc Power BI để tăng cạnh tranh'
        : 'Cần cải thiện học phần chuyên ngành để đạt chuẩn xét học bổng';

    return {
      gpa10: Number(weighted10.toFixed(2)),
      gpa4: Number(weighted4.toFixed(2)),
      rankVi,
      scholarshipVi,
    };
  }, [gpaRows]);

  // Budget & Installment Computation
  const budgetStats = useMemo(() => {
    const netTuitionM = Math.max(0, tuitionM * (1 - scholarshipPct / 100));
    const totalLivingM = Math.max(0, livingMonthlyM * studyMonths);
    const totalProgramM = netTuitionM + totalLivingM;
    const monthlyInterest = interestApr / 100 / 12;
    const monthlyTuitionPayM =
      installmentMonths <= 0
        ? netTuitionM
        : monthlyInterest === 0
        ? netTuitionM / installmentMonths
        : (netTuitionM * monthlyInterest * Math.pow(1 + monthlyInterest, installmentMonths)) /
          (Math.pow(1 + monthlyInterest, installmentMonths) - 1);

    const totalInterestM = Math.max(0, monthlyTuitionPayM * installmentMonths - netTuitionM);

    return {
      netTuitionM,
      totalLivingM,
      totalProgramM,
      monthlyTuitionPayM,
      totalInterestM,
    };
  }, [tuitionM, scholarshipPct, livingMonthlyM, studyMonths, installmentMonths, interestApr]);

  return (
    <section
      id="reader-utility-suite"
      className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#E5E7EB] bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B3B8C]">
            {lang === 'en'
              ? 'HOLLAND RIASEC · AI-RESILIENCE INDEX · 3-IN-1 CALCULATORS'
              : 'TRẮC NGHIỆM HOLLAND · CHỈ SỐ KHÁNG AI · BỘ QUY ĐỔI NHANH'}
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-0.5">
            {lang === 'en'
              ? 'Career Compass (Holland + AI Index) & Study Calculators'
              : 'Hướng nghiệp Holland – Kháng AI 2030 & Bộ Tiện ích Học thuật'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] mt-1 max-w-3xl">
            {lang === 'en'
              ? 'Discover your Holland RIASEC profile, measure 2026–2030 AI resilience, and convert IELTS/TOEIC/VSTEP, Vietnam GPA, or course installments in seconds.'
              : 'Đo 6 nhóm tính cách nghề nghiệp Holland (RIASEC), đánh giá mức độ an toàn trước làn sóng AI 2026–2030 và quy đổi điểm IELTS/VSTEP, GPA, trả góp học phí tức thì.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Phân mục trắc nghiệm và máy tính học thuật"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-xl shrink-0"
        >
          {[
            {
              id: 'holland' as const,
              icon: Compass,
              label: lang === 'en' ? 'Holland & AI-Resilience' : 'Trắc nghiệm Holland & AI',
            },
            {
              id: 'calculators' as const,
              icon: Calculator,
              label: lang === 'en' ? '3-in-1 Calculators' : 'Quy đổi IELTS · GPA · Học phí',
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B3B8C] text-white'
                    : 'text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: HOLLAND RIASEC + AI-RESILIENCE INDEX */}
      {subTab === 'holland' && (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: 12-Question Assessment */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB]">
              <div className="text-xs font-semibold text-[#334155] tabular-nums">
                {lang === 'en'
                  ? `12 Questions · Rated ${answeredCount}/12 (1 = Low, 5 = High)`
                  : `12 câu hỏi nhanh · Đã chấm ${answeredCount}/12 (1 = Ít đúng → 5 = Rất đúng)`}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#64748B]">Mẫu nhanh:</span>
                {[
                  { id: 'data-ai' as const, label: 'AI / Dữ liệu' },
                  { id: 'biz-lead' as const, label: 'Kinh doanh' },
                  { id: 'creative' as const, label: 'UI/UX' },
                  { id: 'finance' as const, label: 'Tài chính' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleQuickDemoFill(p.id)}
                    className="px-2 py-0.5 text-[11px] font-semibold text-[#0B3B8C] bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#CBD5E1] rounded cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const reset: Record<string, number> = {};
                    HOLLAND_QUESTIONS.forEach((q) => {
                      reset[q.id] = 3;
                    });
                    setAnswers(reset);
                  }}
                  title="Đặt lại về mức trung bình"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#F1F5F9] max-h-[540px] overflow-y-auto pr-1">
              {HOLLAND_QUESTIONS.map((q, index) => {
                const currentVal = answers[q.id] ?? 3;
                return (
                  <div
                    key={q.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="text-xs text-[#1E293B] leading-relaxed">
                      <span className="font-mono font-bold text-[#0B3B8C] mr-1.5 tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span className="font-bold text-[#DC2626] mr-1.5">[{q.code}]</span>
                      {lang === 'en' ? q.textEn : q.textVi}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1, 2, 3, 4, 5].map((score) => {
                        const active = currentVal === score;
                        return (
                          <button
                            key={score}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: score }))
                            }
                            aria-label={`Chấm ${score} điểm cho câu ${index + 1}`}
                            className={`w-7 h-7 rounded-md text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0B3B8C] text-white'
                                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                            }`}
                          >
                            {score}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Radar Chart + AI-Resilience + Matched Live Courses */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    {lang === 'en' ? 'Your Holland Code' : 'Mã Holland nổi trội'}
                  </div>
                  <div className="font-serif text-xl font-bold text-[#0B3B8C] tracking-wider">
                    {hollandResults.topThree.join(' – ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    {lang === 'en' ? 'AI-Resilience 2030' : 'Chỉ số Kháng AI'}
                  </div>
                  <div className="font-mono text-xl font-bold text-[#15803D] tabular-nums">
                    {hollandResults.primaryProfile.aiResilienceScore}/100
                  </div>
                </div>
              </div>

              <div className="my-2">
                <HollandHexRadar scores={hollandResults.pcts} />
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                <h3 className="font-serif text-base font-bold text-[#0F172A]">
                  {lang === 'en'
                    ? hollandResults.primaryProfile.nameEn
                    : hollandResults.primaryProfile.nameVi}
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {hollandResults.primaryProfile.taglineVi}
                </p>

                {/* AI Resilience Bar */}
                <div className="p-3 rounded-lg bg-white border border-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
                      <BrainCircuit className="w-3.5 h-3.5 text-[#0B3B8C]" />
                      Dự báo Kháng AI giai đoạn 2026–2030
                    </span>
                    <span className="font-mono font-bold text-[#15803D] tabular-nums">
                      {hollandResults.primaryProfile.aiResilienceScore}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#15803D] rounded-full transition-all duration-300"
                      style={{
                        width: `${hollandResults.primaryProfile.aiResilienceScore}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11.5px] text-[#334155] leading-relaxed">
                    {hollandResults.primaryProfile.aiOutlookVi}
                  </p>
                  <p className="text-[11.5px] text-[#0B3B8C] leading-relaxed">
                    <strong>Chiến lược nâng cấp:</strong> {hollandResults.primaryProfile.aiAdviceVi}
                  </p>
                </div>

                <div className="text-xs text-[#334155]">
                  <strong>Nghề nghiệp trọng tâm:</strong>{' '}
                  {hollandResults.primaryProfile.topCareers.join(' · ')}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenCareerRoadmap(hollandResults.primaryProfile.recommendedRoadmapId)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {lang === 'en'
                    ? 'Open Matching Career & Salary Roadmap'
                    : 'Mở Lộ trình Chuyển ngành & Khung lương tương ứng'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Matched Live Courses */}
            <div className="p-4 rounded-xl border border-[#E5E7EB] bg-white space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
                {lang === 'en'
                  ? 'Live Enrolling Courses Matched to Your Profile'
                  : 'Khóa học đang tuyển sinh khớp mã Holland của bạn'}
              </div>
              <div className="divide-y divide-[#F1F5F9]">
                {hollandResults.matchedCourses.map((course) => (
                  <div
                    key={course.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="text-xs font-bold text-[#0F172A] hover:text-[#0B3B8C] text-left cursor-pointer"
                      >
                        {course.title}
                      </button>
                      <div className="text-[11px] text-[#64748B]">
                        {course.institution?.shortName || course.campusName} · {course.duration}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#DC2626] whitespace-nowrap shrink-0 tabular-nums">
                      {course.tuitionVnd
                        ? `${(course.tuitionVnd / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr`
                        : 'Miễn phí'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: 3-IN-1 EDUCATION QUICK CALCULATORS */}
      {subTab === 'calculators' && (
        <div className="p-5 space-y-6">
          {/* Calculator 1: IELTS <-> TOEIC <-> VSTEP <-> CEFR */}
          <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-[#0B3B8C]" />
                <h3 className="font-serif text-base font-bold text-[#0F172A]">
                  1. Quy đổi IELTS ↔ TOEIC ↔ VSTEP ↔ CEFR & Ưu thế Tuyển sinh
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#475569]">IELTS Band:</span>
                <input
                  type="range"
                  min={4.0}
                  max={8.5}
                  step={0.5}
                  value={ieltsBand}
                  onChange={(e) => setIeltsBand(parseFloat(e.target.value))}
                  className="w-32 accent-[#0B3B8C]"
                />
                <span className="font-mono text-base font-bold text-[#DC2626] w-10 text-right tabular-nums">
                  {ieltsBand.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                <div className="text-[11px] font-semibold text-[#64748B]">Khung châu Âu CEFR</div>
                <div className="font-mono text-xl font-bold text-[#0B3B8C] mt-0.5">
                  {activeEnglishRow.cefr}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                <div className="text-[11px] font-semibold text-[#64748B]">TOEIC L&amp;R tương đương</div>
                <div className="font-mono text-xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
                  {activeEnglishRow.toeicLR}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                <div className="text-[11px] font-semibold text-[#64748B]">VSTEP 6 bậc VN</div>
                <div className="text-sm font-bold text-[#15803D] mt-1">
                  {activeEnglishRow.vstep}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]">
                <div className="text-[11px] font-semibold text-[#1E40AF]">Giá trị thực tế</div>
                <div className="text-[11.5px] text-[#1E3A8A] leading-snug mt-0.5">
                  {activeEnglishRow.vnAdmissionNote}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto bg-white border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-left text-xs border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-[#F1F5F9] text-[11px] font-bold uppercase text-[#475569]">
                    <th className="py-2 px-3">CEFR</th>
                    <th className="py-2 px-3">IELTS</th>
                    <th className="py-2 px-3">TOEIC L&amp;R</th>
                    <th className="py-2 px-3">VSTEP (Bộ GD&amp;ĐT)</th>
                    <th className="py-2 px-3">Ứng dụng Tuyển sinh &amp; Lương</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {ENGLISH_CONVERSION_TABLE.map((row) => {
                    const isCurrent = row.ielts === activeEnglishRow.ielts;
                    return (
                      <tr
                        key={`${row.cefr}-${row.ielts}`}
                        className={isCurrent ? 'bg-[#EFF6FF] font-semibold' : ''}
                      >
                        <td className="py-2 px-3 font-mono font-bold text-[#0B3B8C]">{row.cefr}</td>
                        <td className="py-2 px-3 font-mono tabular-nums">{row.ielts.toFixed(1)}+</td>
                        <td className="py-2 px-3 font-mono tabular-nums">{row.toeicLR}</td>
                        <td className="py-2 px-3">{row.vstep}</td>
                        <td className="py-2 px-3 text-[#475569]">{row.vnAdmissionNote}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Calculators 2 & 3 Side-by-Side */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Calculator 2: GPA 10.0 <-> 4.0 & Scholarship */}
            <div className="lg:col-span-6 p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#0B3B8C]" />
                  <h3 className="font-serif text-base font-bold text-[#0F172A]">
                    2. Tính GPA Thang 10 ↔ 4.0 & Xét Học bổng
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setGpaRows((prev) => [
                      ...prev,
                      {
                        id: `s-${Date.now()}`,
                        name: `Học phần ${prev.length + 1}`,
                        credits: 3,
                        score10: 8.0,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold text-[#0F172A] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm môn
                </button>
              </div>

              <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                {gpaRows.map((row) => (
                  <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setGpaRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r))
                        )
                      }
                      className="col-span-6 h-8 px-2.5 text-xs border border-[#CBD5E1] rounded-md"
                    />
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={row.credits}
                      onChange={(e) =>
                        setGpaRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id
                              ? { ...r, credits: Math.max(1, parseInt(e.target.value || '1', 10)) }
                              : r
                          )
                        )
                      }
                      title="Số tín chỉ"
                      className="col-span-2 h-8 px-2 text-xs text-center font-mono border border-[#CBD5E1] rounded-md tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.1}
                      value={row.score10}
                      onChange={(e) =>
                        setGpaRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id
                              ? {
                                  ...r,
                                  score10: Math.min(10, Math.max(0, parseFloat(e.target.value || '0'))),
                                }
                              : r
                          )
                        )
                      }
                      title="Điểm thang 10"
                      className="col-span-3 h-8 px-2 text-xs text-center font-mono font-bold text-[#0B3B8C] border border-[#CBD5E1] rounded-md tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setGpaRows((prev) =>
                          prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev
                        )
                      }
                      aria-label="Xóa môn học"
                      className="col-span-1 flex justify-center text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[#F1F5F9]">
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[10.5px] text-[#64748B]">GPA Thang 10</div>
                  <div className="font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                    {gpaStats.gpa10.toFixed(2)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]">
                  <div className="text-[10.5px] text-[#1E40AF]">GPA Thang 4.0</div>
                  <div className="font-mono text-lg font-bold text-[#0B3B8C] tabular-nums">
                    {gpaStats.gpa4.toFixed(2)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0]">
                  <div className="text-[10.5px] text-[#166534]">Xếp loại</div>
                  <div className="text-sm font-bold text-[#15803D] mt-0.5">{gpaStats.rankVi}</div>
                </div>
              </div>

              <div className="flex items-start gap-2 text-xs text-[#334155] bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
                <Award className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
                <span>{gpaStats.scholarshipVi}</span>
              </div>
            </div>

            {/* Calculator 3: Budget & Monthly Installment */}
            <div className="lg:col-span-6 p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-3">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#DC2626]" />
                <h3 className="font-serif text-base font-bold text-[#0F172A]">
                  3. Dự toán Ngân sách Học tập & Trả góp Hàng tháng
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-[#475569] block">Học phí gốc (tr)</span>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={tuitionM}
                    onChange={(e) => setTuitionM(Math.max(0, parseFloat(e.target.value || '0')))}
                    className="w-full h-9 px-2.5 font-mono font-bold border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#475569] block">Học bổng / Giảm (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scholarshipPct}
                    onChange={(e) =>
                      setScholarshipPct(Math.min(100, Math.max(0, parseFloat(e.target.value || '0'))))
                    }
                    className="w-full h-9 px-2.5 font-mono font-bold text-[#15803D] border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#475569] block">Tài liệu / Đi lại (tr/th)</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={livingMonthlyM}
                    onChange={(e) =>
                      setLivingMonthlyM(Math.max(0, parseFloat(e.target.value || '0')))
                    }
                    className="w-full h-9 px-2.5 font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#475569] block">Thời gian học (tháng)</span>
                  <input
                    type="number"
                    min={1}
                    max={48}
                    value={studyMonths}
                    onChange={(e) =>
                      setStudyMonths(Math.max(1, parseInt(e.target.value || '1', 10)))
                    }
                    className="w-full h-9 px-2.5 font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#475569] block">Kỳ hạn trả góp</span>
                  <select
                    value={installmentMonths}
                    onChange={(e) => setInstallmentMonths(parseInt(e.target.value, 10))}
                    className="w-full h-9 px-2 font-semibold border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    <option value={3}>3 tháng</option>
                    <option value={6}>6 tháng</option>
                    <option value={12}>12 tháng</option>
                    <option value={24}>24 tháng</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#475569] block">Lãi suất (%/năm)</span>
                  <select
                    value={interestApr}
                    onChange={(e) => setInterestApr(parseFloat(e.target.value))}
                    className="w-full h-9 px-2 font-semibold border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    <option value={0}>0% (Thẻ tín dụng đối tác)</option>
                    <option value={8}>8%/năm (Vay ưu đãi SV)</option>
                    <option value={14}>14%/năm (Tín chấp thường)</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[#F1F5F9]">
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[10.5px] text-[#64748B]">Học phí thực đóng</div>
                  <div className="font-mono text-base font-bold text-[#0F172A] tabular-nums">
                    {budgetStats.netTuitionM.toFixed(1)} tr
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA]">
                  <div className="text-[10.5px] text-[#991B1B]">Góp học phí / tháng</div>
                  <div className="font-mono text-base font-bold text-[#DC2626] tabular-nums">
                    {budgetStats.monthlyTuitionPayM.toFixed(2)} tr
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]">
                  <div className="text-[10.5px] text-[#1E40AF]">Tổng trọn khóa</div>
                  <div className="font-mono text-base font-bold text-[#0B3B8C] tabular-nums">
                    {budgetStats.totalProgramM.toFixed(1)} tr
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 text-xs text-[#334155] bg-[#F0FDF4] p-2.5 rounded-lg border border-[#BBF7D0]">
                <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                <span>
                  {interestApr === 0
                    ? `Trả góp 0% giúp bạn chia nhẹ còn ${budgetStats.monthlyTuitionPayM.toFixed(2)} triệu/tháng trong ${installmentMonths} tháng, không phát sinh tiền lãi.`
                    : `Tổng tiền lãi ước tính là ${budgetStats.totalInterestM.toFixed(2)} triệu. Ưu tiên dùng thẻ trả góp 0% hoặc gói xin Doanh nghiệp tài trợ để tiết kiệm tối đa.`}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
