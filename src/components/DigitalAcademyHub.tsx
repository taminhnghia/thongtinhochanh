import { Cpu } from 'lucide-react';
import { useMemo, useState } from 'react';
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

const DIGITAL_TRACKS = [
  {
    id: 'ai-gen',
    name: 'AI ứng dụng & Tự động hóa công việc',
    group: 'AI & Dữ liệu',
    duration: '1–3 tháng',
    summary: 'Ứng dụng AI tạo sinh, prompt engineering, xây dựng quy trình tự động hóa văn phòng và vận hành.',
    keywords: 'ai',
  },
  {
    id: 'data-bi',
    name: 'Data Analytics, SQL, Excel & Power BI',
    group: 'AI & Dữ liệu',
    duration: '2–5 tháng',
    summary: 'Phân tích dữ liệu kinh doanh, làm sạch dữ liệu, trực quan hóa dashboard và báo cáo quản trị.',
    keywords: 'data',
  },
  {
    id: 'dev-web',
    name: 'Lập trình Web, Mobile & Phần mềm',
    group: 'Kỹ thuật phần mềm',
    duration: '4–9 tháng',
    summary: 'Frontend, Backend, TypeScript, kiểm thử phần mềm (QA/QC) và triển khai ứng dụng thực tế.',
    keywords: 'lập trình',
  },
  {
    id: 'ui-design',
    name: 'Thiết kế UI/UX & Đồ họa số',
    group: 'Thiết kế & Nội dung',
    duration: '2–6 tháng',
    summary: 'Thiết kế giao diện Figma, nghiên cứu người dùng, đồ họa thương hiệu và sản xuất nội dung số.',
    keywords: 'thiết kế',
  },
  {
    id: 'ecommerce',
    name: 'E-commerce, Digital Marketing & SEO',
    group: 'Tăng trưởng số',
    duration: '2–4 tháng',
    summary: 'Vận hành sàn thương mại điện tử, quảng cáo hiệu suất, SEO và đo lường chuyển đổi.',
    keywords: 'marketing',
  },
  {
    id: 'erp-crm',
    name: 'Triển khai ERP / CRM & An toàn thông tin cơ bản',
    group: 'Hệ thống doanh nghiệp',
    duration: '2–5 tháng',
    summary: 'Quản trị hệ thống nội bộ, số hóa quy trình bán hàng/kho vận và nhận thức bảo mật dữ liệu.',
    keywords: 'erp',
  },
];

const GROUPS = ['all', 'AI & Dữ liệu', 'Kỹ thuật phần mềm', 'Thiết kế & Nội dung', 'Tăng trưởng số', 'Hệ thống doanh nghiệp'] as const;

export default function DigitalAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: DigitalAcademyHubProps) {
  const [groupFilter, setGroupFilter] = useState<(typeof GROUPS)[number]>('all');
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DIGITAL_TRACKS.filter((t) => {
      const gOk = groupFilter === 'all' || t.group === groupFilter;
      const qOk = !q || `${t.name} ${t.summary} ${t.group}`.toLowerCase().includes(q);
      return gOk && qOk;
    });
  }, [groupFilter, query]);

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
      sectorCode="HH07 · DIGITAL HUB"
      title="Học viện Công nghệ & Kỹ năng Số"
      subtitle="AI ứng dụng, Data Analytics, lập trình, thiết kế UI/UX, E-commerce, ERP/CRM và tự động hóa quy trình."
      trustNotice="Các chương trình tham khảo không cam kết mức lương hay đảm bảo việc làm tuyệt đối. Người học nên kiểm tra dự án thực hành, giảng viên hướng dẫn và nguồn chính thức trước khi ghi danh."
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder="Tìm kỹ năng số: AI, Python, SQL, UI/UX, SEO, ERP..."
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() => onOpenAiNavigator('Chọn lộ trình chuyển đổi nghề sang công nghệ, AI hoặc phân tích dữ liệu')}
      aiTriggerLabel="Tư vấn lộ trình công nghệ"
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge="HH07 · 6 nhánh số"
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#334155] flex items-start gap-2">
        <Cpu className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
        <span>
          Ưu tiên chọn khóa học có đầu ra portfolio/dự án thực tế, lịch hỗ trợ mentor rõ ràng và hình thức học phù hợp (trực tuyến hoặc kết hợp).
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
            {g === 'all' ? 'Tất cả nhánh' : g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article key={track.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3B8C]">
                {track.group} · {track.duration}
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary}</p>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onFilterPortalKeyword(track.keywords)}
                className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                Tìm khóa liên quan →
              </button>
              <button
                type="button"
                onClick={() => onOpenAiNavigator(`Học ${track.name} từ cơ bản`)}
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
