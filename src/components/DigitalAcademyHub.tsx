import { Cpu } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { CourseWithDistance } from './CourseBoard';
import DynamicAcademyShell from './DynamicAcademyShell';

interface DigitalAcademyHubProps {
  allCourses?: CourseWithDistance[];
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onFilterPortalKeyword: (keyword: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
}

type GroupKey = 'all' | 'ai-data' | 'software' | 'design' | 'growth' | 'enterprise';

interface DigitalTrack {
  id: string;
  groupKey: Exclude<GroupKey, 'all'>;
  name: { vi: string; en: string };
  duration: { vi: string; en: string };
  summary: { vi: string; en: string };
  keywords: string;
}

const DIGITAL_TRACKS: DigitalTrack[] = [
  {
    id: 'ai-gen',
    groupKey: 'ai-data',
    name: {
      vi: 'AI ứng dụng và tự động hóa công việc',
      en: 'Applied AI & Workplace Automation',
    },
    duration: { vi: '1–3 tháng', en: '1–3 months' },
    summary: {
      vi: 'Ứng dụng AI tạo sinh, thiết kế câu lệnh và xây dựng quy trình tự động hóa văn phòng và vận hành.',
      en: 'Apply generative AI, prompt design, and automated workflows for office and operations teams.',
    },
    keywords: 'ai',
  },
  {
    id: 'data-bi',
    groupKey: 'ai-data',
    name: {
      vi: 'Phân tích dữ liệu, SQL, Excel và Power BI',
      en: 'Data Analytics, SQL, Excel & Power BI',
    },
    duration: { vi: '2–5 tháng', en: '2–5 months' },
    summary: {
      vi: 'Phân tích dữ liệu kinh doanh, làm sạch dữ liệu, trực quan hóa bảng điều khiển và báo cáo quản trị.',
      en: 'Business data analysis, data cleaning, visual dashboards, and management reporting.',
    },
    keywords: 'data',
  },
  {
    id: 'dev-web',
    groupKey: 'software',
    name: {
      vi: 'Lập trình Web, Di động và Phần mềm',
      en: 'Web, Mobile & Software Development',
    },
    duration: { vi: '4–9 tháng', en: '4–9 months' },
    summary: {
      vi: 'Giao diện người dùng, máy chủ, TypeScript, kiểm thử phần mềm (QA/QC) và triển khai ứng dụng thực tế.',
      en: 'Frontend, backend, TypeScript, software testing (QA/QC), and production application deployment.',
    },
    keywords: 'lập trình',
  },
  {
    id: 'ui-design',
    groupKey: 'design',
    name: {
      vi: 'Thiết kế UI/UX và Đồ họa số',
      en: 'UI/UX Design & Digital Graphics',
    },
    duration: { vi: '2–6 tháng', en: '2–6 months' },
    summary: {
      vi: 'Thiết kế giao diện Figma, nghiên cứu người dùng, đồ họa thương hiệu và sản xuất nội dung số.',
      en: 'Interface design in Figma, user research, brand graphics, and digital content production.',
    },
    keywords: 'thiết kế',
  },
  {
    id: 'ecommerce',
    groupKey: 'growth',
    name: {
      vi: 'Thương mại điện tử, Tiếp thị số và SEO',
      en: 'E-Commerce, Digital Marketing & SEO',
    },
    duration: { vi: '2–4 tháng', en: '2–4 months' },
    summary: {
      vi: 'Vận hành sàn thương mại điện tử, quảng cáo hiệu suất, SEO và đo lường chuyển đổi.',
      en: 'Marketplace operations, performance advertising, SEO, and conversion measurement.',
    },
    keywords: 'marketing',
  },
  {
    id: 'erp-crm',
    groupKey: 'enterprise',
    name: {
      vi: 'Triển khai ERP / CRM và An toàn thông tin cơ bản',
      en: 'ERP / CRM Implementation & Security Basics',
    },
    duration: { vi: '2–5 tháng', en: '2–5 months' },
    summary: {
      vi: 'Quản trị hệ thống nội bộ, số hóa quy trình bán hàng/kho vận và nhận thức bảo mật dữ liệu.',
      en: 'Internal system administration, digitizing sales and warehouse workflows, and data security awareness.',
    },
    keywords: 'erp',
  },
];

const GROUPS: GroupKey[] = ['all', 'ai-data', 'software', 'design', 'growth', 'enterprise'];

export default function DigitalAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: DigitalAcademyHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [groupFilter, setGroupFilter] = useState<GroupKey>('all');
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const groupLabel = (g: GroupKey) => {
    const map: Record<GroupKey, { vi: string; en: string }> = {
      all: { vi: 'Tất cả nhánh', en: 'All tracks' },
      'ai-data': { vi: 'AI và dữ liệu', en: 'AI & Data' },
      software: { vi: 'Kỹ thuật phần mềm', en: 'Software Engineering' },
      design: { vi: 'Thiết kế và nội dung', en: 'Design & Content' },
      growth: { vi: 'Tăng trưởng số', en: 'Digital Growth' },
      enterprise: { vi: 'Hệ thống doanh nghiệp', en: 'Enterprise Systems' },
    };
    return map[g][lang];
  };

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DIGITAL_TRACKS.filter((t) => {
      const gOk = groupFilter === 'all' || t.groupKey === groupFilter;
      const hay = `${t.name.vi} ${t.name.en} ${t.summary[lang]} ${groupLabel(t.groupKey)}`.toLowerCase();
      return gOk && (!q || hay.includes(q));
    });
  }, [groupFilter, query, lang]);

  const matchedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((c) => {
      const cityOk =
        cityFilter === 'all' ? true : cityFilter === 'online' ? c.isOnline : c.city === cityFilter;
      if (!cityOk) return false;
      const hay = `${c.title} ${c.summary} ${c.subcategory} ${c.categoryId}`.toLowerCase();
      if (q) return hay.includes(q);
      return (
        hay.includes('ai') ||
        hay.includes('python') ||
        hay.includes('data') ||
        hay.includes('lập trình') ||
        hay.includes('công nghệ') ||
        hay.includes('thiết kế') ||
        hay.includes('marketing') ||
        hay.includes('phân tích dữ liệu')
      );
    });
  }, [allCourses, cityFilter, query]);

  return (
    <DynamicAcademyShell
      sectorCode={isEn ? 'HH07 · DIGITAL HUB' : 'HH07 · CÔNG NGHỆ VÀ KỸ NĂNG SỐ'}
      title={isEn ? 'Technology & Digital Skills Academy' : 'Học viện Công nghệ và Kỹ năng Số'}
      subtitle={
        isEn
          ? 'Applied AI, Data Analytics, software development, UI/UX design, e-commerce, ERP/CRM, and workflow automation.'
          : 'AI ứng dụng, phân tích dữ liệu, lập trình, thiết kế UI/UX, thương mại điện tử, ERP/CRM và tự động hóa quy trình.'
      }
      trustNotice={
        isEn
          ? 'Reference programs do not guarantee salaries or employment outcomes. Learners should inspect hands-on projects, instructor profiles, and official sources before enrolling.'
          : 'Các chương trình tham khảo không cam kết mức lương hay đảm bảo việc làm tuyệt đối. Người học nên kiểm tra dự án thực hành, giảng viên hướng dẫn và nguồn chính thức trước khi ghi danh.'
      }
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={
        isEn
          ? 'Search digital skills: AI, Python, SQL, UI/UX, SEO, ERP...'
          : 'Tìm kỹ năng số: AI, Python, SQL, UI/UX, SEO, ERP...'
      }
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() =>
        onOpenAiNavigator(
          isEn
            ? 'Choose a career transition pathway into technology, AI, or data analytics'
            : 'Chọn lộ trình chuyển đổi nghề sang công nghệ, AI hoặc phân tích dữ liệu'
        )
      }
      aiTriggerLabel={isEn ? 'Technology pathway advice' : 'Tư vấn lộ trình công nghệ'}
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge={isEn ? 'HH07 · 6 digital tracks' : 'HH07 · 6 nhánh số'}
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#334155] flex items-start gap-2">
        <Cpu className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
        <span>
          {isEn
            ? 'Prioritize courses with tangible project portfolios, clear mentor office hours, and a delivery mode (online or hybrid) that fits your schedule.'
            : 'Ưu tiên chọn khóa học có hồ sơ năng lực/dự án thực tế, lịch hỗ trợ người hướng dẫn rõ ràng và hình thức học phù hợp (trực tuyến hoặc kết hợp).'}
        </span>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto no-scrollbar w-fit max-w-full">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroupFilter(g)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              groupFilter === g ? 'bg-white text-[#0B3B8C] font-semibold shadow-2xs' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {groupLabel(g)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article key={track.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3B8C]">
                {groupLabel(track.groupKey)} · {track.duration[lang]}
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name[lang]}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary[lang]}</p>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onFilterPortalKeyword(track.keywords)}
                className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                {isEn ? 'Find related courses →' : 'Tìm khóa liên quan →'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenAiNavigator(
                    isEn ? `Learn ${track.name.en} from scratch` : `Học ${track.name.vi} từ cơ bản`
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
