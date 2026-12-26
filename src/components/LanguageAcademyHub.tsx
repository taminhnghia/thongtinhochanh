import { Globe2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { CourseWithDistance } from './CourseBoard';
import DynamicAcademyShell from './DynamicAcademyShell';

interface LanguageAcademyHubProps {
  allCourses?: CourseWithDistance[];
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onFilterPortalKeyword: (keyword: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
}

type GoalKey = 'all' | 'communication' | 'certificate' | 'career' | 'specialized';

interface LanguageTrack {
  id: string;
  goalKey: Exclude<GoalKey, 'all'>;
  name: { vi: string; en: string };
  duration: { vi: string; en: string };
  certRef: { vi: string; en: string };
  summary: { vi: string; en: string };
  keywords: string;
}

const LANGUAGE_TRACKS: LanguageTrack[] = [
  {
    id: 'en-comm',
    goalKey: 'communication',
    name: {
      vi: 'Tiếng Anh giao tiếp và công sở',
      en: 'Everyday & Workplace English',
    },
    duration: { vi: '2–6 tháng', en: '2–6 months' },
    certRef: {
      vi: 'Chứng nhận hoàn thành / TOEIC / IELTS (tham khảo)',
      en: 'Completion certificate / TOEIC / IELTS (reference)',
    },
    summary: {
      vi: 'Phát triển nghe – nói phản xạ, thuyết trình và thư điện tử chuyên nghiệp cho sinh viên và người đi làm.',
      en: 'Build listening and speaking fluency, presentations, and professional emails for students and working adults.',
    },
    keywords: 'tiếng anh giao tiếp',
  },
  {
    id: 'en-ielts',
    goalKey: 'certificate',
    name: {
      vi: 'Luyện thi IELTS / TOEIC / VSTEP',
      en: 'IELTS / TOEIC / VSTEP Exam Preparation',
    },
    duration: { vi: '3–6 tháng', en: '3–6 months' },
    certRef: {
      vi: 'Luyện thi chứng chỉ khảo thí quốc tế / VSTEP',
      en: 'Preparation for international testing certificates / VSTEP',
    },
    summary: {
      vi: 'Lộ trình theo mức điểm đầu vào – đầu ra, luyện đề định kỳ và chiến thuật làm bài.',
      en: 'Structured pathways by entry and target scores, regular mock tests, and exam strategies.',
    },
    keywords: 'ielts',
  },
  {
    id: 'zh-hsk',
    goalKey: 'certificate',
    name: {
      vi: 'Tiếng Trung giao tiếp và HSK',
      en: 'Conversational Chinese & HSK',
    },
    duration: { vi: '3–8 tháng', en: '3–8 months' },
    certRef: {
      vi: 'Luyện thi HSK 1–6 (đơn vị khảo thí cấp)',
      en: 'HSK 1–6 preparation (issued by authorized testing bodies)',
    },
    summary: {
      vi: 'Phục vụ thương mại, xuất nhập khẩu và làm việc với đối tác nói tiếng Trung.',
      en: 'Supports trade, import-export operations, and collaboration with Chinese-speaking partners.',
    },
    keywords: 'tiếng trung',
  },
  {
    id: 'ja-jlpt',
    goalKey: 'career',
    name: {
      vi: 'Tiếng Nhật giao tiếp và JLPT',
      en: 'Conversational Japanese & JLPT',
    },
    duration: { vi: '4–12 tháng', en: '4–12 months' },
    certRef: { vi: 'Luyện thi JLPT N5–N2', en: 'JLPT N5–N2 preparation' },
    summary: {
      vi: 'Tập trung nền tảng ngữ pháp, Kanji, giao tiếp công xưởng/công nghệ và văn hóa doanh nghiệp Nhật.',
      en: 'Focuses on grammar foundations, Kanji, factory/engineering communication, and Japanese workplace culture.',
    },
    keywords: 'tiếng nhật',
  },
  {
    id: 'ko-topik',
    goalKey: 'career',
    name: {
      vi: 'Tiếng Hàn giao tiếp và TOPIK',
      en: 'Conversational Korean & TOPIK',
    },
    duration: { vi: '3–9 tháng', en: '3–9 months' },
    certRef: { vi: 'Luyện thi TOPIK I–II', en: 'TOPIK I–II preparation' },
    summary: {
      vi: 'Đáp ứng nhu cầu du học, việc làm doanh nghiệp Hàn Quốc và biên phiên dịch cơ bản.',
      en: 'Supports study abroad, roles at Korean enterprises, and foundational translation or interpretation.',
    },
    keywords: 'tiếng hàn',
  },
  {
    id: 'specialized',
    goalKey: 'specialized',
    name: {
      vi: 'Ngoại ngữ chuyên ngành (Kỹ thuật, Y tế, Du lịch)',
      en: 'Languages for Specific Purposes (Engineering, Healthcare, Hospitality)',
    },
    duration: { vi: '2–4 tháng', en: '2–4 months' },
    certRef: { vi: 'Chứng nhận chuyên đề', en: 'Topic completion certificate' },
    summary: {
      vi: 'Từ vựng và tình huống thực tế theo ngành nghề cụ thể.',
      en: 'Industry-specific vocabulary and real-world workplace scenarios.',
    },
    keywords: 'ngoại ngữ',
  },
];

const GOALS: GoalKey[] = ['all', 'communication', 'certificate', 'career', 'specialized'];

export default function LanguageAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: LanguageAcademyHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [goalFilter, setGoalFilter] = useState<GoalKey>('all');
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const goalLabel = (g: GoalKey) => {
    const map: Record<GoalKey, { vi: string; en: string }> = {
      all: { vi: 'Tất cả mục tiêu', en: 'All goals' },
      communication: { vi: 'Giao tiếp', en: 'Communication' },
      certificate: { vi: 'Chứng chỉ', en: 'Certificates' },
      career: { vi: 'Nghề nghiệp', en: 'Career' },
      specialized: { vi: 'Chuyên ngành', en: 'Specialized' },
    };
    return map[g][lang];
  };

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGE_TRACKS.filter((t) => {
      const gOk = goalFilter === 'all' || t.goalKey === goalFilter;
      const hay = `${t.name.vi} ${t.name.en} ${t.summary[lang]} ${t.certRef[lang]}`.toLowerCase();
      return gOk && (!q || hay.includes(q));
    });
  }, [goalFilter, query, lang]);

  const matchedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((c) => {
      const cityOk =
        cityFilter === 'all' ? true : cityFilter === 'online' ? c.isOnline : c.city === cityFilter;
      if (!cityOk) return false;
      const hay = `${c.title} ${c.summary} ${c.subcategory} ${c.categoryId}`.toLowerCase();
      if (q) return hay.includes(q);
      return (
        hay.includes('tiếng anh') ||
        hay.includes('ielts') ||
        hay.includes('toeic') ||
        hay.includes('tiếng nhật') ||
        hay.includes('tiếng hàn') ||
        hay.includes('tiếng trung') ||
        hay.includes('ngoại ngữ') ||
        hay.includes('ngôn ngữ')
      );
    });
  }, [allCourses, cityFilter, query]);

  return (
    <DynamicAcademyShell
      sectorCode={isEn ? 'HH08 · LANGUAGE HUB' : 'HH08 · NGOẠI NGỮ VÀ KHẢO THÍ'}
      title={isEn ? 'Language & Testing Center' : 'Trung tâm Ngoại ngữ và Khảo thí'}
      subtitle={
        isEn
          ? 'English, Chinese, Japanese, and Korean — practical communication, international exam preparation, and industry-specific languages.'
          : 'Tiếng Anh, Trung, Nhật, Hàn — giao tiếp thực tế, luyện thi chứng chỉ quốc tế và ngoại ngữ chuyên ngành.'
      }
      trustNotice={
        isEn
          ? 'Hoc Hanh Asia clearly distinguishes exam preparation courses offered by training centers from official examinations administered by authorized testing organizations. Tuition and schedules are marked verified only with an official source.'
          : 'Học Hành Asia phân biệt rõ khóa luyện thi do trung tâm đào tạo cung cấp và kỳ thi cấp chứng chỉ do tổ chức khảo thí có thẩm quyền thực hiện. Mọi mức học phí và lịch khai giảng chỉ hiển thị đã xác minh khi có nguồn chính thức.'
      }
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={
        isEn
          ? 'Search languages: IELTS, TOEIC, HSK, JLPT, TOPIK, speaking...'
          : 'Tìm ngôn ngữ: IELTS, TOEIC, HSK, JLPT, TOPIK, giao tiếp...'
      }
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() =>
        onOpenAiNavigator(
          isEn
            ? 'Build a 6-month language learning and exam preparation plan'
            : 'Xây dựng lộ trình học ngoại ngữ và luyện thi chứng chỉ trong 6 tháng'
        )
      }
      aiTriggerLabel={isEn ? 'Language pathway advice' : 'Tư vấn lộ trình ngoại ngữ'}
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge={isEn ? 'HH08 · 6 tracks' : 'HH08 · 6 nhóm lộ trình'}
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#334155] flex items-start gap-2">
        <Globe2 className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
        <span>
          {isEn
            ? 'Review placement level, class size, clear outcome guarantee conditions, and separate official exam fees before enrolling.'
            : 'Kiểm tra kỹ trình độ đầu vào, sĩ số lớp, điều kiện cam kết đầu ra rõ ràng và tách biệt lệ phí thi chính thức trước khi đăng ký.'}
        </span>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto no-scrollbar w-fit max-w-full">
        {GOALS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGoalFilter(g)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              goalFilter === g ? 'bg-white text-[#0B3B8C] font-semibold shadow-2xs' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {goalLabel(g)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article key={track.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3B8C]">
                {goalLabel(track.goalKey)} · {track.duration[lang]}
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name[lang]}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary[lang]}</p>
              <div className="text-[11px] text-[#64748B]">
                <strong>{isEn ? 'Reference certificate:' : 'Chứng chỉ tham khảo:'}</strong>{' '}
                {track.certRef[lang]}
              </div>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onFilterPortalKeyword(track.keywords)}
                className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                {isEn ? 'Find related classes →' : 'Tìm lớp liên quan →'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenAiNavigator(
                    isEn ? `Learning pathway for ${track.name.en}` : `Lộ trình ${track.name.vi}`
                  )
                }
                className="font-medium text-[#475569] hover:text-[#DC2626] cursor-pointer"
              >
                {isEn ? 'AI Pathway' : 'Lộ trình AI'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </DynamicAcademyShell>
  );
}
