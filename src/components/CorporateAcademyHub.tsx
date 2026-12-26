import { Building2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CourseWithDistance } from './CourseBoard';
import DynamicAcademyShell from './DynamicAcademyShell';

interface CorporateAcademyHubProps {
  allCourses?: CourseWithDistance[];
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onOpenRequests: () => void;
  onOpenPartnerPortal: () => void;
  onFilterPortalKeyword: (keyword: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
}

const CORPORATE_TRACKS = [
  {
    id: 'onboarding',
    name: 'Onboarding & Văn hóa doanh nghiệp',
    scope: 'Quy mô 10–500 nhân sự',
    summary: 'Chuẩn hóa quy trình hội nhập nhân viên mới, nội quy, kỹ năng phối hợp và bảo mật thông tin.',
  },
  {
    id: 'leadership',
    name: 'Quản lý cấp trung & Lãnh đạo',
    scope: 'Workshop / Coaching',
    summary: 'Giao việc, phản hồi hiệu suất, OKR/KPI, giải quyết xung đột và quản trị thay đổi.',
  },
  {
    id: 'ai-workforce',
    name: 'Nâng chuẩn AI & Năng suất số toàn công ty',
    scope: 'In-house / Online',
    summary: 'Đào tạo AI an toàn cho các phòng ban hành chính, nhân sự, kinh doanh, kế toán và vận hành.',
  },
  {
    id: 'sales-cs',
    name: 'Bán hàng B2B, CSKH & Đàm phán',
    scope: 'Thực chiến theo ngành',
    summary: 'Xây dựng kịch bản tư vấn, xử lý từ chối, chăm sóc khách hàng và giữ chân hợp đồng.',
  },
  {
    id: 'compliance',
    name: 'An toàn lao động, ISO, QA/QC & Tuân thủ',
    scope: 'Sản xuất & Dịch vụ',
    summary: 'Bồi dưỡng tuân thủ nội bộ, 5S/Kaizen, kiểm soát chất lượng và chuẩn bị đánh giá đối tác.',
  },
  {
    id: 'custom-rfq',
    name: 'Thiết kế khung năng lực & Đặt lớp theo yêu cầu',
    scope: 'Tư vấn đa đơn vị',
    summary: 'Gửi nhu cầu qua Sàn RFQ để nhận đề xuất chương trình và dự toán minh bạch từ nhiều đơn vị đào tạo.',
  },
];

export default function CorporateAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onOpenRequests,
  onOpenPartnerPortal,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: CorporateAcademyHubProps) {
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CORPORATE_TRACKS.filter(
      (t) => !q || `${t.name} ${t.summary} ${t.scope}`.toLowerCase().includes(q)
    );
  }, [query]);

  const matchedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((c) => {
      const cityOk =
        cityFilter === 'all' ? true : cityFilter === 'online' ? c.isOnline : c.city === cityFilter;
      if (!cityOk) return false;
      const hay = `${c.title} ${c.summary} ${c.subcategory} ${c.categoryId}`.toLowerCase();
      if (q) return hay.includes(q);
      return (
        hay.includes('doanh nghiệp') ||
        hay.includes('quản lý') ||
        hay.includes('lãnh đạo') ||
        hay.includes('nhân sự') ||
        hay.includes('workshop') ||
        hay.includes('iso') ||
        hay.includes('b2b')
      );
    });
  }, [allCourses, cityFilter, query]);

  return (
    <DynamicAcademyShell
      sectorCode="HH15–HH16 · CORPORATE HUB"
      title="Đào tạo Doanh nghiệp & Workshop"
      subtitle="Thiết kế chương trình in-house, onboarding, quản lý cấp trung, AI năng suất số, QA/QC và hội thảo chuyên đề."
      trustNotice="Thanh toán và thu phí doanh nghiệp hiện đang KHÓA (corporateBillingEnabled: false). Mọi báo giá & triển khai đào tạo doanh nghiệp ở giai đoạn pilot thực hiện trao đổi minh bạch trực tiếp với đối tác."
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder="Tìm chương trình: lãnh đạo, onboarding, AI doanh nghiệp, ISO..."
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() => onOpenAiNavigator('Lập khung đào tạo nội bộ nâng cao năng lực đội ngũ trong 3–6 tháng')}
      aiTriggerLabel="Đề xuất khung đào tạo AI"
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge="HH15 · HH16 · B2B"
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2 text-xs text-[#334155]">
          <Building2 className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
          <span>
            Cần báo giá từ nhiều đơn vị đào tạo cho đội ngũ? Đăng nhu cầu trên Sàn RFQ (thông tin liên hệ được tách riêng &amp; bảo mật).
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRequests}
            className="px-3 py-1.5 text-xs font-semibold bg-[#0B3B8C] text-white rounded-lg hover:bg-[#092C6B] cursor-pointer"
          >
            Đăng nhu cầu B2B
          </button>
          <button
            type="button"
            onClick={onOpenPartnerPortal}
            className="px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] text-[#334155] bg-white rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
          >
            Cổng Đối tác
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article key={track.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3B8C]">{track.scope}</div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary}</p>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onFilterPortalKeyword('doanh nghiệp')}
                className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                Xem khóa phù hợp →
              </button>
              <button
                type="button"
                onClick={onOpenRequests}
                className="font-medium text-[#475569] hover:text-[#DC2626] cursor-pointer"
              >
                Nhận báo giá
              </button>
            </div>
          </article>
        ))}
      </div>
    </DynamicAcademyShell>
  );
}
