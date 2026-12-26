import { Globe2 } from 'lucide-react';
import { useMemo, useState } from 'react';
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

const LANGUAGE_TRACKS = [
  {
    id: 'en-comm',
    name: 'Tiếng Anh giao tiếp & công sở',
    goal: 'Giao tiếp',
    duration: '2–6 tháng',
    certRef: 'Chứng nhận hoàn thành / TOEIC / IELTS (tham khảo)',
    summary: 'Phát triển nghe – nói phản xạ, thuyết trình, email chuyên nghiệp cho sinh viên và người đi làm.',
    keywords: 'tiếng anh giao tiếp',
  },
  {
    id: 'en-ielts',
    name: 'Luyện thi IELTS / TOEIC / VSTEP',
    goal: 'Chứng chỉ',
    duration: '3–6 tháng',
    certRef: 'Luyện thi chứng chỉ khảo thí quốc tế / VSTEP',
    summary: 'Lộ trình theo band điểm đầu vào – đầu ra, luyện đề định kỳ và chiến thuật làm bài.',
    keywords: 'ielts',
  },
  {
    id: 'zh-hsk',
    name: 'Tiếng Trung giao tiếp & HSK',
    goal: 'Chứng chỉ',
    duration: '3–8 tháng',
    certRef: 'Luyện thi HSK 1–6 (đơn vị khảo thí cấp)',
    summary: 'Phục vụ thương mại, xuất nhập khẩu, làm việc với đối tác Trung Quốc/Đài Loan.',
    keywords: 'tiếng trung',
  },
  {
    id: 'ja-jlpt',
    name: 'Tiếng Nhật giao tiếp & JLPT',
    goal: 'Nghề nghiệp',
    duration: '4–12 tháng',
    certRef: 'Luyện thi JLPT N5–N2',
    summary: 'Tập trung nền tảng ngữ pháp, Kanji, giao tiếp công xưởng/IT và văn hóa doanh nghiệp Nhật.',
    keywords: 'tiếng nhật',
  },
  {
    id: 'ko-topik',
    name: 'Tiếng Hàn giao tiếp & TOPIK',
    goal: 'Nghề nghiệp',
    duration: '3–9 tháng',
    certRef: 'Luyện thi TOPIK I–II',
    summary: 'Đáp ứng nhu cầu du học, việc làm doanh nghiệp Hàn Quốc và biên phiên dịch cơ bản.',
    keywords: 'tiếng hàn',
  },
  {
    id: 'specialized',
    name: 'Ngoại ngữ chuyên ngành (Kỹ thuật, Y tế, Du lịch)',
    goal: 'Chuyên ngành',
    duration: '2–4 tháng',
    certRef: 'Chứng nhận chuyên đề',
    summary: 'Từ vựng và tình huống thực tế theo ngành nghề cụ thể.',
    keywords: 'ngoại ngữ',
  },
];

const GOALS = ['all', 'Giao tiếp', 'Chứng chỉ', 'Nghề nghiệp', 'Chuyên ngành'] as const;

export default function LanguageAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: LanguageAcademyHubProps) {
  const [goalFilter, setGoalFilter] = useState<(typeof GOALS)[number]>('all');
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGE_TRACKS.filter((t) => {
      const gOk = goalFilter === 'all' || t.goal === goalFilter;
      const qOk = !q || `${t.name} ${t.summary} ${t.certRef}`.toLowerCase().includes(q);
      return gOk && qOk;
    });
  }, [goalFilter, query]);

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
      sectorCode="HH08 · LANGUAGE HUB"
      title="Trung tâm Ngoại ngữ & Khảo thí"
      subtitle="Tiếng Anh, Trung, Nhật, Hàn — giao tiếp thực chiến, luyện thi chứng chỉ quốc tế và ngoại ngữ chuyên ngành."
      trustNotice="Học Hành Asia phân biệt rõ khóa luyện thi do trung tâm đào tạo cung cấp và kỳ thi cấp chứng chỉ do tổ chức khảo thí có thẩm quyền thực hiện. Mọi mức học phí/lịch khai giảng chỉ hiển thị đã xác minh khi có nguồn chính thức."
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder="Tìm ngôn ngữ: IELTS, TOEIC, HSK, JLPT, TOPIK, giao tiếp..."
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() => onOpenAiNavigator('Xây dựng lộ trình học ngoại ngữ và luyện thi chứng chỉ trong 6 tháng')}
      aiTriggerLabel="Tư vấn lộ trình ngoại ngữ"
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge="HH08 · 6 nhóm lộ trình"
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#334155] flex items-start gap-2">
        <Globe2 className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
        <span>
          Kiểm tra kỹ trình độ đầu vào, sĩ số lớp, cam kết đầu ra có điều kiện rõ ràng và tách biệt lệ phí thi chính thức trước khi đăng ký.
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
            {g === 'all' ? 'Tất cả mục tiêu' : g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article key={track.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3B8C]">
                {track.goal} · {track.duration}
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary}</p>
              <div className="text-[11px] text-[#64748B]">
                <strong>Chứng chỉ tham khảo:</strong> {track.certRef}
              </div>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onFilterPortalKeyword(track.keywords)}
                className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                Tìm lớp liên quan →
              </button>
              <button
                type="button"
                onClick={() => onOpenAiNavigator(`Lộ trình ${track.name}`)}
                className="font-medium text-[#475569] hover:text-[#DC2626] cursor-pointer"
              >
                Lộ trình AI
              </button>
            </div>
          </article>
        ))}
      </div>
    </DynamicAcademyShell>
  );
}
