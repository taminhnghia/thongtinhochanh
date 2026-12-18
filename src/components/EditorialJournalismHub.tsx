import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileSearch,
  Newspaper,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ADMISSION_SCORE_BENCHMARKS,
  AdmissionScoreRecord,
  auditAdmissionsClaim,
  FACT_CHECK_BULLETINS,
} from '../data/editorialToolsData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AdmissionNews,
  FlashSeatDeal,
  Institution,
} from '../types/education';
import { matchCoursesDynamically } from '../utils/careerSyncEngine';
import type { AudioBulletinTrack } from './AudioNewsPlayerBar';
import type { CourseWithDistance } from './CourseBoard';
import { InstitutionLogo } from './InstitutionLogo';

type EditorialSubTab = 'scores' | 'fact-check' | 'digest';

function formatTuitionCompact(vnd: number): string {
  if (!vnd) return 'Miễn phí';
  return `${(vnd / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr`;
}

interface EditorialJournalismHubProps {
  institutions: Institution[];
  allCourses: CourseWithDistance[];
  newsItems: AdmissionNews[];
  flashDeals: FlashSeatDeal[];
  onSelectCourse: (course: CourseWithDistance) => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
  onSelectNews: (news: AdmissionNews) => void;
  onPlayAudio: (tracks: AudioBulletinTrack[], startIndex?: number) => void;
}

const DIGEST_TOPICS = [
  {
    id: 'ai-data',
    labelVi: 'AI, Dữ liệu & Lập trình',
    labelEn: 'AI, Data & Software',
    keywords: ['ai', 'python', 'data', 'power bi', 'lập trình', 'cntt', 'bán dẫn'],
    categoryIds: ['cntt-do-hoa'],
  },
  {
    id: 'business-mkt',
    labelVi: 'Kinh doanh & Marketing Số',
    labelEn: 'Business & Digital Marketing',
    keywords: ['marketing', 'kinh doanh', 'mba', 'quản trị', 'logistics', 'bán hàng'],
    categoryIds: ['kinh-doanh'],
  },
  {
    id: 'ielts-lang',
    labelVi: 'IELTS, VSTEP & Ngoại ngữ',
    labelEn: 'IELTS, VSTEP & Languages',
    keywords: ['ielts', 'vstep', 'toeic', 'tiếng anh', 'tesol', 'nhật', 'hàn', 'trung'],
    categoryIds: ['tieng-anh', 'ngoai-ngu-khac'],
  },
  {
    id: 'finance-acc',
    labelVi: 'Tài chính, Thuế & Kế toán',
    labelEn: 'Finance, Tax & Accounting',
    keywords: ['kế toán', 'tài chính', 'thuế', 'ifrs', 'fintech', 'kiểm toán'],
    categoryIds: ['tai-chinh'],
  },
  {
    id: 'uni-admissions',
    labelVi: 'Tuyển sinh ĐH & ĐGNL 2026–2027',
    labelEn: 'University Admissions 2026–2027',
    keywords: ['tuyển sinh', 'đgnl', 'điểm chuẩn', 'đại học', 'học bổng', 'quy chế'],
    categoryIds: ['ky-nang', 'kinh-doanh', 'cntt-do-hoa'],
  },
  {
    id: 'health-hospitality',
    labelVi: 'Y Dược, Du lịch & Ẩm thực',
    labelEn: 'Healthcare & Hospitality',
    keywords: ['y dược', 'bệnh viện', 'ẩm thực', 'bếp', 'khách sạn', 'du lịch'],
    categoryIds: ['the-thao-y-hoc', 'du-lich-nhks'],
  },
];

const SAMPLE_CLAIMS = [
  {
    labelVi: 'Quảng cáo rủi ro cao',
    labelEn: 'High-risk ad sample',
    text: 'Cam kết bao đậu IELTS 7.0 sau 2 tuần không cần thi lại, chuyển khoản cá nhân cọc ngay trong 10 phút để giữ suất, ra trường cam kết lương 40 triệu/tháng.',
  },
  {
    labelVi: 'Lời mời cần kiểm chứng',
    labelEn: 'Needs verification sample',
    text: 'Khóa học lập trình AI siêu tốc 6 tuần cho người mới, cam kết việc làm 100% lương 35 triệu. Học phí ưu đãi khi đóng trọn gói hôm nay.',
  },
  {
    labelVi: 'Thông báo minh bạch',
    labelEn: 'Transparent notice sample',
    text: 'Trường Đại học Kinh tế TP.HCM (UEH) mở lớp bồi dưỡng Kế toán trưởng theo Thông tư 199/2011/TT-BTC, học tối 2-4-6 trong 3 tháng, thi sát hạch cuối khóa và cấp chứng chỉ hợp lệ toàn quốc.',
  },
];

function ScoreSparkline({ scores }: { scores: { year: number; score: number }[] }) {
  const width = 128;
  const height = 36;
  const padX = 6;
  const padY = 6;
  const vals = scores.map((s) => s.score);
  const minVal = Math.min(...vals) - 0.4;
  const maxVal = Math.max(...vals) + 0.4;
  const span = Math.max(0.5, maxVal - minVal);

  const pts = scores.map((s, idx) => {
    const x = padX + (idx / Math.max(1, scores.length - 1)) * (width - padX * 2);
    const y = height - padY - ((s.score - minVal) / span) * (height - padY * 2);
    return { x, y, ...s };
  });

  const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const delta = scores[scores.length - 1].score - scores[0].score;
  const strokeColor = delta >= 0.4 ? '#DC2626' : delta <= -0.2 ? '#15803D' : '#0B3B8C';

  return (
    <div className="flex items-center gap-2">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible shrink-0"
        aria-label="Biểu đồ xu hướng điểm chuẩn 5 năm"
      >
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {pts.map((p, idx) => (
          <circle
            key={p.year}
            cx={p.x}
            cy={p.y}
            r={idx === pts.length - 1 ? 3.2 : 2}
            fill={idx === pts.length - 1 ? strokeColor : '#FFFFFF'}
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        ))}
      </svg>
      <span
        className={`text-[11px] font-semibold tabular-nums whitespace-nowrap ${
          delta >= 0.4
            ? 'text-[#DC2626]'
            : delta <= -0.2
            ? 'text-[#15803D]'
            : 'text-[#0B3B8C]'
        }`}
      >
        {delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} đ
      </span>
    </div>
  );
}

export default function EditorialJournalismHub({
  institutions,
  allCourses,
  newsItems,
  flashDeals,
  onSelectCourse,
  onOpenSchoolSubpage,
  onSelectNews,
  onPlayAudio,
}: EditorialJournalismHubProps) {
  const { lang } = useLanguage();
  const [subTab, setSubTab] = useState<EditorialSubTab>('scores');

  // Sub-tab 1: Admission Score Simulator state
  const [scoreCity, setScoreCity] = useState<string>('Tất cả');
  const [scoreQuery, setScoreQuery] = useState<string>('');
  const [userThptScore, setUserThptScore] = useState<number>(27.2);
  const [userIeltsBand, setUserIeltsBand] = useState<number>(6.5);
  const [userDgnlScore, setUserDgnlScore] = useState<number>(950);

  // Sub-tab 2: Fact-Check Auditor state
  const [claimText, setClaimText] = useState<string>(SAMPLE_CLAIMS[0].text);

  // Sub-tab 3: Weekly Digest state
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([
    'ai-data',
    'ielts-lang',
    'uni-admissions',
  ]);
  const [copiedDigest, setCopiedDigest] = useState(false);

  const institutionMap = useMemo(() => {
    const map = new Map<string, Institution>();
    institutions.forEach((inst) => map.set(inst.id, inst));
    return map;
  }, [institutions]);

  const filteredBenchmarks = useMemo(() => {
    const q = scoreQuery.trim().toLowerCase();
    return ADMISSION_SCORE_BENCHMARKS.filter((row) => {
      if (scoreCity !== 'Tất cả' && row.city !== scoreCity) return false;
      if (!q) return true;
      return (
        row.institutionShort.toLowerCase().includes(q) ||
        row.majorName.toLowerCase().includes(q) ||
        row.majorCode.toLowerCase().includes(q) ||
        row.examBlocks.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [scoreCity, scoreQuery]);

  const evaluateChance = (row: AdmissionScoreRecord) => {
    const latest2026 = row.scoresByYear[row.scoresByYear.length - 1].score;
    const ieltsBoost =
      userIeltsBand >= row.ieltsMinBandForBonus
        ? userIeltsBand >= 7.0
          ? 0.9
          : userIeltsBand >= 6.5
          ? 0.65
          : 0.4
        : 0;
    const effectiveThpt = Math.min(30, Number((userThptScore + ieltsBoost).toFixed(2)));
    const diffThpt = effectiveThpt - latest2026;
    const passDgnl = row.dgnlCutoff ? userDgnlScore >= row.dgnlCutoff : false;

    if (diffThpt >= 0.4 || (passDgnl && diffThpt >= -0.3)) {
      return {
        labelVi: 'An toàn cao',
        labelEn: 'High safety',
        tone: 'text-[#15803D]',
        effectiveThpt,
        ieltsBoost,
        passDgnl,
      };
    }
    if (diffThpt >= -0.45 || (row.dgnlCutoff && userDgnlScore >= row.dgnlCutoff - 35)) {
      return {
        labelVi: 'Cạnh tranh sát',
        labelEn: 'Competitive',
        tone: 'text-[#B45309]',
        effectiveThpt,
        ieltsBoost,
        passDgnl,
      };
    }
    return {
      labelVi: 'Mạo hiểm / Cần dự phòng',
      labelEn: 'Stretch / Backup needed',
      tone: 'text-[#DC2626]',
      effectiveThpt,
      ieltsBoost,
      passDgnl,
    };
  };

  const auditResult = useMemo(() => {
    if (!claimText.trim()) return null;
    return auditAdmissionsClaim(claimText);
  }, [claimText]);

  const toggleDigestTopic = (id: string) => {
    setSelectedTopicIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const digestData = useMemo(() => {
    const activeTopics = DIGEST_TOPICS.filter((tp) => selectedTopicIds.includes(tp.id));
    const keywords = activeTopics.flatMap((tp) => tp.keywords);
    const categoryIds = Array.from(new Set(activeTopics.flatMap((tp) => tp.categoryIds)));

    const matchedNews = newsItems
      .filter((n) => {
        const hay = `${n.title} ${n.summary} ${n.category}`.toLowerCase();
        return keywords.some((k) => hay.includes(k));
      })
      .slice(0, 4);

    const finalNews = matchedNews.length > 0 ? matchedNews : newsItems.slice(0, 3);

    const matchedCourses = matchCoursesDynamically(allCourses, {
      keywords,
      categoryIds,
      limit: 4,
    });

    const matchedDeals = flashDeals
      .filter((d) => {
        const hay = `${d.courseTitle} ${d.institutionName} ${d.scholarshipSponsor} ${d.categoryLabel}`.toLowerCase();
        return keywords.some((k) => hay.includes(k));
      })
      .slice(0, 3);

    const finalDeals = matchedDeals.length > 0 ? matchedDeals : flashDeals.slice(0, 2);

    return {
      activeTopics,
      news: finalNews,
      courses: matchedCourses,
      deals: finalDeals,
    };
  }, [selectedTopicIds, newsItems, allCourses, flashDeals]);

  const handleListenScoresBrief = () => {
    const summaryText = filteredBenchmarks
      .slice(0, 5)
      .map((row) => {
        const s26 = row.scoresByYear[row.scoresByYear.length - 1].score;
        const evalRes = evaluateChance(row);
        return `${row.institutionShort}, ngành ${row.majorName}, điểm chuẩn 2026 là ${s26} điểm, tỷ lệ chọi ${row.competitionRatio}. Với hồ sơ giả lập của bạn, mức độ trúng tuyển là ${evalRes.labelVi}.`;
      })
      .join(' ');
    onPlayAudio(
      [
        {
          id: 'audio-scores-2027',
          title:
            lang === 'en'
              ? '5-Year Admission Scores & 2027 Forecast Brief'
              : 'Điểm tin Dữ liệu Điểm chuẩn 5 năm & Dự báo 2027',
          category: 'Báo chí Dữ liệu',
          text:
            summaryText ||
            'Hệ thống đang hiển thị dữ liệu điểm chuẩn 5 năm của 12 chương trình đại học hàng đầu Việt Nam.',
        },
      ],
      0
    );
  };

  const handleListenDigest = () => {
    const tracks: AudioBulletinTrack[] = [
      ...digestData.news.map((n) => ({
        id: `digest-news-${n.id}`,
        title: n.title,
        category: n.category,
        text: `${n.summary} ${n.body[0] || ''}`,
      })),
      {
        id: 'digest-courses-summary',
        title:
          lang === 'en'
            ? `Top ${digestData.courses.length} Matching Courses Opening Soon`
            : `Gợi ý ${digestData.courses.length} khóa học khai giảng gần bạn nhất`,
        category: 'Số báo Cá nhân hóa',
        text: digestData.courses
          .map(
            (c) =>
              `${c.title} tại ${c.institution?.shortName || c.campusName}, học phí ${formatTuitionCompact(c.tuitionVnd)}, khai giảng ${c.startDate}.`
          )
          .join(' '),
      },
    ];
    onPlayAudio(tracks, 0);
  };

  const handleCopyDigest = async () => {
    const lines = [
      '=== SỐ BÁO GIÁO DỤC CÁ NHÂN HÓA — THÔNGTINHỌCHÀNH ===',
      `Chủ đề theo dõi: ${digestData.activeTopics.map((tp) => tp.labelVi).join(', ')}`,
      '',
      '1. TIN TUYỂN SINH NỔI BẬT:',
      ...digestData.news.map((n, i) => `  ${i + 1}. [${n.category}] ${n.title} — ${n.summary}`),
      '',
      '2. KHÓA HỌC KHAI GIẢNG PHÙ HỢP:',
      ...digestData.courses.map(
        (c, i) =>
          `  ${i + 1}. ${c.title} (${c.institution?.shortName || c.campusName}) — ${formatTuitionCompact(c.tuitionVnd)} · Khai giảng: ${c.startDate}`
      ),
      '',
      '3. HỌC BỔNG FLASH-SEAT ĐANG MỞ:',
      ...digestData.deals.map(
        (d, i) =>
          `  ${i + 1}. ${d.courseTitle} (${d.institutionName}) — Giảm ${d.discountPercent}% (${d.scholarshipSponsor})`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedDigest(true);
      window.setTimeout(() => setCopiedDigest(false), 2600);
    } catch {
      setCopiedDigest(false);
    }
  };

  return (
    <section
      id="editorial-journalism-hub"
      className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Masthead Header */}
      <div className="px-5 py-4 border-b border-[#E5E7EB] bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#DC2626]">
            {lang === 'en'
              ? 'DATA JOURNALISM · VERIFIED FACT-CHECK · PERSONAL EDITION'
              : 'BÁO CHÍ DỮ LIỆU · KIỂM CHỨNG TUYỂN SINH · SỐ BÁO CÁ NHÂN'}
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-0.5">
            {lang === 'en'
              ? 'Admissions Data Desk & Fact-Check Center'
              : 'Trung tâm Dữ liệu Điểm chuẩn, Kiểm chứng & Số báo Tuần'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] mt-1 max-w-3xl">
            {lang === 'en'
              ? 'Compare 5-year university score trends, audit suspicious course advertisements against MoET regulations, and generate your printable weekly education digest.'
              : 'Tra cứu chuỗi điểm chuẩn 5 năm (2022–2026), rà soát pháp lý lời quảng cáo khóa học và tạo bản tin giáo dục cá nhân hóa có thể nghe Audio hoặc in PDF.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Phân mục báo chí dữ liệu"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-xl shrink-0"
        >
          {[
            {
              id: 'scores' as const,
              icon: BarChart3,
              label: lang === 'en' ? '5-Year Scores' : 'Điểm chuẩn 5 năm',
            },
            {
              id: 'fact-check' as const,
              icon: ShieldCheck,
              label: lang === 'en' ? 'Fact-Check Desk' : 'Kiểm chứng Tin giả',
            },
            {
              id: 'digest' as const,
              icon: Newspaper,
              label: lang === 'en' ? 'My Weekly Digest' : 'Số báo Cá nhân',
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

      {/* SUB-TAB 1: 5-YEAR ADMISSION SCORES & PERSONAL SIMULATOR */}
      {subTab === 'scores' && (
        <div className="p-5 space-y-5">
          {/* Interactive Score Simulator Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {lang === 'en' ? 'Your THPT Score (30-pt)' : 'Điểm THPT giả lập (Thang 30)'}
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  type="range"
                  min={20}
                  max={30}
                  step={0.1}
                  value={userThptScore}
                  onChange={(e) => setUserThptScore(parseFloat(e.target.value))}
                  className="flex-1 accent-[#0B3B8C]"
                />
                <span className="w-14 text-right font-mono font-bold text-sm text-[#0B3B8C] tabular-nums">
                  {userThptScore.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {lang === 'en' ? 'IELTS Band (Bonus / Convert)' : 'Chứng chỉ IELTS (Quy đổi)'}
              </label>
              <select
                value={userIeltsBand}
                onChange={(e) => setUserIeltsBand(parseFloat(e.target.value))}
                className="mt-1.5 w-full h-9 px-2.5 text-xs font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
              >
                <option value={0}>Chưa có chứng chỉ IELTS</option>
                <option value={5.5}>IELTS 5.5 (Xét tuyển kết hợp)</option>
                <option value={6.0}>IELTS 6.0 (Quy đổi 9.5–10đ Anh)</option>
                <option value={6.5}>IELTS 6.5 (Quy đổi 10đ + Cộng ưu tiên)</option>
                <option value={7.0}>IELTS 7.0+ (Lợi thế cao nhất)</option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {lang === 'en' ? 'ĐGNL Score (1200-pt)' : 'Điểm ĐGNL ĐHQG (Thang 1200)'}
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  type="range"
                  min={650}
                  max={1150}
                  step={10}
                  value={userDgnlScore}
                  onChange={(e) => setUserDgnlScore(parseInt(e.target.value, 10))}
                  className="flex-1 accent-[#DC2626]"
                />
                <span className="w-14 text-right font-mono font-bold text-sm text-[#DC2626] tabular-nums">
                  {userDgnlScore}
                </span>
              </div>
            </div>

            <div className="lg:col-span-3 flex flex-col justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={scoreQuery}
                    onChange={(e) => setScoreQuery(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Filter school, major, block...' : 'Lọc trường, ngành, khối...'
                    }
                    className="w-full h-9 pl-8 pr-2.5 text-xs bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                  />
                </div>
                <select
                  value={scoreCity}
                  onChange={(e) => setScoreCity(e.target.value)}
                  className="h-9 px-2 text-xs font-medium bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                >
                  <option value="Tất cả">{lang === 'en' ? 'All cities' : 'Toàn quốc'}</option>
                  <option value="TP.HCM">TP.HCM</option>
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleListenScoresBrief}
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#93C5FD]" />
                {lang === 'en' ? 'Listen to 2027 Score Brief' : 'Nghe tóm tắt điểm chuẩn 2027'}
              </button>
            </div>
          </div>

          {/* Broadsheet Comparison Table */}
          <div className="overflow-x-auto border border-[#E5E7EB] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                  <th className="py-3 px-4">
                    {lang === 'en' ? 'University & Major' : 'Trường Đại học & Ngành đào tạo'}
                  </th>
                  <th className="py-3 px-3">
                    {lang === 'en' ? '5-Year Trend (2022–26)' : 'Xu hướng 5 năm (22–26)'}
                  </th>
                  <th className="py-3 px-3 text-right">2026</th>
                  <th className="py-3 px-3 text-right">ĐGNL</th>
                  <th className="py-3 px-3">
                    {lang === 'en' ? 'Competition & IELTS Rule' : 'Tỷ lệ chọi & Quy đổi IELTS'}
                  </th>
                  <th className="py-3 px-4 text-right">
                    {lang === 'en' ? '2027 Fit Forecast' : 'Dự báo Cơ hội 2027'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-xs">
                {filteredBenchmarks.map((row) => {
                  const inst = institutionMap.get(row.institutionId);
                  const latest2026 = row.scoresByYear[row.scoresByYear.length - 1].score;
                  const evalRes = evaluateChance(row);
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-[#F8FAFC]/80 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2.5">
                          <InstitutionLogo institution={inst} size="sm" />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenSchoolSubpage(row.institutionId)}
                              className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] text-left cursor-pointer"
                            >
                              {row.institutionShort}
                            </button>
                            <div className="font-bold text-[#0F172A] mt-0.5">
                              {row.majorName}
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                              Mã ngành {row.majorCode} · Khối {row.examBlocks.join(', ')} ·{' '}
                              {row.tuitionYearM === 0
                                ? 'Miễn học phí (NĐ 116)'
                                : `~${row.tuitionYearM} tr/năm`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <ScoreSparkline scores={row.scoresByYear} />
                        <div className="text-[10.5px] text-[#64748B] mt-1 tabular-nums">
                          2022: {row.scoresByYear[0].score} → 2026: {latest2026}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-sm text-[#0F172A] tabular-nums">
                        {latest2026.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#334155] tabular-nums">
                        {row.dgnlCutoff ? `${row.dgnlCutoff}` : '—'}
                      </td>
                      <td className="py-3.5 px-3 max-w-[270px]">
                        <div className="font-semibold text-[#0F172A] tabular-nums">
                          Tỷ lệ chọi {row.competitionRatio}
                        </div>
                        <p className="text-[11px] text-[#475569] leading-relaxed mt-0.5">
                          {row.ieltsBonusNote}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className={`font-bold text-xs ${evalRes.tone}`}>
                          {lang === 'en' ? evalRes.labelEn : evalRes.labelVi}
                        </div>
                        <div className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                          Điểm quy đổi: <strong>{evalRes.effectiveThpt.toFixed(2)}</strong>
                          {evalRes.ieltsBoost > 0 ? ` (+${evalRes.ieltsBoost.toFixed(2)} IELTS)` : ''}
                        </div>
                        <div className="text-[10.5px] text-[#64748B] mt-0.5">
                          {row.forecast2027}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ADMISSIONS FACT-CHECK DESK */}
      {subTab === 'fact-check' && (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live 7-Point Claim Auditor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-[#0B3B8C]" />
                <h3 className="font-serif text-base font-bold text-[#0F172A]">
                  {lang === 'en'
                    ? 'Live Admissions Claim Auditor'
                    : 'Công cụ Rà soát Quảng cáo Khóa học'}
                </h3>
              </div>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                {lang === 'en'
                  ? 'Paste any course advertisement, Zalo message, or salary guarantee below to inspect legal & credibility signals instantly.'
                  : 'Dán nội dung tin nhắn tuyển sinh, cam kết đầu ra hoặc bài quảng cáo khóa học vào ô bên dưới để đối chiếu dấu hiệu rủi ro theo quy định Bộ GD&ĐT / Bộ Tài chính.'}
              </p>

              <textarea
                rows={4}
                value={claimText}
                onChange={(e) => setClaimText(e.target.value)}
                placeholder="Dán nội dung lời mời học hoặc cam kết đầu ra cần kiểm chứng..."
                className="mt-3 w-full p-3 text-xs leading-relaxed text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
              />

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[#64748B]">
                  {lang === 'en' ? 'Quick test:' : 'Thử mẫu:'}
                </span>
                {SAMPLE_CLAIMS.map((sample) => (
                  <button
                    key={sample.labelVi}
                    type="button"
                    onClick={() => setClaimText(sample.text)}
                    className="px-2.5 py-1 text-[11px] font-semibold text-[#0B3B8C] bg-white border border-[#CBD5E1] hover:border-[#0B3B8C] rounded-md transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? sample.labelEn : sample.labelVi}
                  </button>
                ))}
              </div>
            </div>

            {auditResult && (
              <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-3">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      {lang === 'en' ? 'Credibility Index' : 'Chỉ số Minh bạch'}
                    </div>
                    <div
                      className={`font-serif text-lg font-bold mt-0.5 ${
                        auditResult.score >= 75
                          ? 'text-[#15803D]'
                          : auditResult.score >= 48
                          ? 'text-[#B45309]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {auditResult.level}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                      {auditResult.score}
                    </span>
                    <span className="text-xs text-[#64748B]">/100</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {auditResult.flags.map((flag) => (
                    <div
                      key={flag.label}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#F8FAFC] border border-[#F1F5F9]"
                    >
                      {flag.status === 'pass' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                      ) : flag.status === 'warn' ? (
                        <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-[#0F172A]">{flag.label}</div>
                        <p className="text-[11.5px] text-[#475569] leading-relaxed mt-0.5">
                          {flag.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] leading-relaxed">
                  <strong>Khuyến nghị Tòa soạn:</strong> {auditResult.recommendation}
                </div>
              </div>
            )}
          </div>

          {/* Curated Fact-Check Bulletins */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-[#0F172A]">
                {lang === 'en'
                  ? 'Recent Editorial Fact-Checks & Legal Advisories'
                  : 'Hồ sơ Kiểm chứng Tuyển sinh & Cảnh báo Pháp lý Mới nhất'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  onPlayAudio(
                    FACT_CHECK_BULLETINS.map((b) => ({
                      id: `fc-audio-${b.id}`,
                      title: b.title,
                      category: `Kiểm chứng · ${b.severity}`,
                      text: `${b.verdict} Căn cứ pháp lý: ${b.legalBasis} Khuyến nghị: ${b.safeAction}`,
                    })),
                    0
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#93C5FD]" />
                {lang === 'en' ? 'Listen to All Warnings' : 'Nghe toàn bộ cảnh báo'}
              </button>
            </div>

            <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-xl bg-white">
              {FACT_CHECK_BULLETINS.map((item) => (
                <article key={item.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                      <span
                        className={
                          item.severity === 'Cảnh báo cao'
                            ? 'text-[#DC2626]'
                            : item.severity === 'Lưu ý pháp lý'
                            ? 'text-[#B45309]'
                            : 'text-[#15803D]'
                        }
                      >
                        {item.severity}
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="text-[#64748B] tabular-nums">{item.date}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onPlayAudio(
                          [
                            {
                              id: `fc-single-${item.id}`,
                              title: item.title,
                              category: `Kiểm chứng · ${item.severity}`,
                              text: `${item.verdict} Căn cứ: ${item.legalBasis} Cách phòng tránh: ${item.safeAction}`,
                            },
                          ],
                          0
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {lang === 'en' ? 'Listen' : 'Nghe'}
                    </button>
                  </div>

                  <h4 className="font-serif text-base font-bold text-[#0F172A] leading-snug">
                    {item.title}
                  </h4>

                  <p className="text-xs italic text-[#475569] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#F1F5F9]">
                    Lời đồn / Quảng cáo: {item.claimQuoted}
                  </p>

                  <p className="text-xs text-[#1E293B] leading-relaxed">
                    <strong>Kết luận kiểm chứng:</strong> {item.verdict}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11.5px]">
                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155]">
                      <strong className="text-[#0F172A] block mb-0.5">Căn cứ pháp lý:</strong>
                      {item.legalBasis}
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#14532D]">
                      <strong className="block mb-0.5">Hành động an toàn:</strong>
                      {item.safeAction}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PERSONALIZED WEEKLY EDUCATION DIGEST */}
      {subTab === 'digest' && (
        <div className="p-5 space-y-5">
          {/* Topic Selector + Action Bar */}
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {lang === 'en'
                  ? 'Select topics for your personal weekly broadsheet:'
                  : 'Chọn 2–4 chuyên mục bạn quan tâm để xuất Số báo Giáo dục cá nhân:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {DIGEST_TOPICS.map((topic) => {
                  const selected = selectedTopicIds.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleDigestTopic(topic.id)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                          : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0B3B8C]'
                      }`}
                    >
                      {selected && <Sparkles className="w-3 h-3" />}
                      {lang === 'en' ? topic.labelEn : topic.labelVi}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleListenDigest}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Listen to Full Edition' : 'Nghe toàn bộ số báo'}
              </button>
              <button
                type="button"
                onClick={handleCopyDigest}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedDigest ? (
                  <>
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#15803D]" />
                    {lang === 'en' ? 'Copied' : 'Đã sao chép'}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {lang === 'en' ? 'Copy Summary' : 'Sao chép tóm tắt'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F1F5F9] text-[#0F172A] border border-[#CBD5E1] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Print / PDF' : 'In / Lưu PDF'}
              </button>
            </div>
          </div>

          {/* Broadsheet Edition Preview */}
          <div className="border border-[#CBD5E1] rounded-xl bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b-2 border-[#0F172A] flex flex-wrap items-baseline justify-between gap-2 bg-[#FFFDF9]">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#DC2626]">
                  SỐ BÁO GIÁO DỤC CÁ NHÂN HÓA · ẤN BẢN TUẦN NÀY
                </div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
                  ThôngTinHọcHành Weekly Briefing —{' '}
                  {digestData.activeTopics.map((tp) => tp.labelVi).join(' · ')}
                </h3>
              </div>
              <span className="text-xs font-medium text-[#64748B] tabular-nums">
                Cập nhật 2026–2027 · {digestData.news.length} tin · {digestData.courses.length}{' '}
                khóa học
              </span>
            </div>

            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Column 1: Matching News */}
              <div className="lg:col-span-6 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B3B8C] border-b border-[#E5E7EB] pb-1.5">
                  I. Điểm tin Tuyển sinh & Chính sách chọn lọc
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {digestData.news.map((news) => (
                    <div key={news.id} className="py-2.5 first:pt-0">
                      <div className="text-[11px] font-semibold text-[#DC2626]">
                        {news.category} · <span className="text-[#64748B]">{news.date}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectNews(news)}
                        className="font-serif text-sm font-bold text-[#0F172A] hover:text-[#0B3B8C] text-left mt-0.5 cursor-pointer"
                      >
                        {news.title}
                      </button>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed line-clamp-2">
                        {news.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 2: Nearest Matching Courses & Scholarships */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B3B8C] border-b border-[#E5E7EB] pb-1.5">
                    II. Khóa học sắp khai giảng khớp chủ đề của bạn
                  </div>
                  <div className="divide-y divide-[#F1F5F9] mt-2">
                    {digestData.courses.map((course) => (
                      <div
                        key={course.id}
                        className="py-2.5 first:pt-0 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="text-xs font-bold text-[#0F172A] hover:text-[#0B3B8C] text-left cursor-pointer"
                          >
                            {course.title}
                          </button>
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            {course.institution?.shortName || course.campusName} · Khai giảng {course.startDate}
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="text-xs font-bold text-[#DC2626]">
                            {formatTuitionCompact(course.tuitionVnd)}
                          </div>
                          <div className="text-[10.5px] text-[#64748B]">
                            {course.isOnline ? 'Trực tuyến' : `${course.distanceKm.toFixed(1)} km`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B91C1C]">
                    <TrendingUp className="w-3.5 h-3.5" />
                    III. Suất Học bổng Flash-Seat đáng chú ý trong tuần
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {digestData.deals.map((deal) => (
                      <div
                        key={deal.id}
                        className="text-xs text-[#7F1D1D] flex items-baseline justify-between gap-2"
                      >
                        <span className="font-semibold truncate">
                          {deal.courseTitle} ({deal.institutionName})
                        </span>
                        <span className="font-mono font-bold text-[#DC2626] shrink-0 tabular-nums">
                          -{deal.discountPercent}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
