import { Building2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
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

interface CorporateTrack {
  id: string;
  name: { vi: string; en: string };
  scope: { vi: string; en: string };
  summary: { vi: string; en: string };
}

const CORPORATE_TRACKS: CorporateTrack[] = [
  {
    id: 'onboarding',
    name: {
      vi: 'Tiếp nhận nhân sự mới và văn hóa doanh nghiệp',
      en: 'Employee Onboarding & Company Culture',
    },
    scope: { vi: 'Quy mô 10–500 nhân sự', en: 'Teams of 10–500 staff' },
    summary: {
      vi: 'Chuẩn hóa quy trình tiếp nhận và hướng dẫn nhân viên mới, nội quy, kỹ năng phối hợp và bảo mật thông tin.',
      en: 'Standardize new-hire onboarding, policies, cross-team collaboration, and information security awareness.',
    },
  },
  {
    id: 'leadership',
    name: {
      vi: 'Quản lý cấp trung và lãnh đạo',
      en: 'Middle Management & Leadership',
    },
    scope: { vi: 'Hội thảo và kèm cặp thực hành', en: 'Workshops & Coaching' },
    summary: {
      vi: 'Giao việc, phản hồi hiệu suất, OKR/KPI, giải quyết xung đột và quản trị thay đổi.',
      en: 'Delegation, performance feedback, OKR/KPI alignment, conflict resolution, and change management.',
    },
  },
  {
    id: 'ai-workforce',
    name: {
      vi: 'Nâng chuẩn AI và năng suất số toàn công ty',
      en: 'Company-Wide AI & Digital Productivity',
    },
    scope: { vi: 'Nội bộ hoặc trực tuyến', en: 'In-house / Online' },
    summary: {
      vi: 'Đào tạo AI an toàn cho các phòng ban hành chính, nhân sự, kinh doanh, kế toán và vận hành.',
      en: 'Safe, practical AI enablement for admin, HR, sales, accounting, and operations departments.',
    },
  },
  {
    id: 'sales-cs',
    name: {
      vi: 'Bán hàng doanh nghiệp, chăm sóc khách hàng và đàm phán',
      en: 'B2B Sales, Customer Care & Negotiation',
    },
    scope: { vi: 'Thực tế theo ngành', en: 'Industry-specific delivery' },
    summary: {
      vi: 'Xây dựng kịch bản tư vấn, xử lý từ chối, chăm sóc khách hàng và giữ chân hợp đồng.',
      en: 'Build consultation scripts, handle objections, elevate service care, and improve contract retention.',
    },
  },
  {
    id: 'compliance',
    name: {
      vi: 'An toàn lao động, ISO, QA/QC và tuân thủ',
      en: 'Workplace Safety, ISO, QA/QC & Compliance',
    },
    scope: { vi: 'Sản xuất và dịch vụ', en: 'Manufacturing & Services' },
    summary: {
      vi: 'Bồi dưỡng tuân thủ nội bộ, 5S/Kaizen, kiểm soát chất lượng và chuẩn bị đánh giá đối tác.',
      en: 'Internal compliance training, 5S/Kaizen, quality control, and readiness for partner audits.',
    },
  },
  {
    id: 'custom-rfq',
    name: {
      vi: 'Thiết kế khung năng lực và đặt lớp theo yêu cầu',
      en: 'Competency Frameworks & Custom Classes',
    },
    scope: { vi: 'Tư vấn đa đơn vị', en: 'Multi-provider proposals' },
    summary: {
      vi: 'Gửi nhu cầu qua sàn yêu cầu báo giá để nhận đề xuất chương trình và dự toán minh bạch từ nhiều đơn vị đào tạo.',
      en: 'Submit your brief on the quote marketplace to receive transparent proposals and budgets from multiple providers.',
    },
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
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CORPORATE_TRACKS.filter(
      (t) =>
        !q ||
        `${t.name.vi} ${t.name.en} ${t.summary[lang]} ${t.scope[lang]}`.toLowerCase().includes(q)
    );
  }, [query, lang]);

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
      sectorCode={isEn ? 'HH15–HH16 · CORPORATE HUB' : 'HH15–HH16 · ĐÀO TẠO DOANH NGHIỆP'}
      title={isEn ? 'Corporate Training & Workshops' : 'Đào tạo Doanh nghiệp và Hội thảo'}
      subtitle={
        isEn
          ? 'In-house program design, employee onboarding, middle management, AI productivity, QA/QC, and specialized workshops.'
          : 'Thiết kế chương trình nội bộ, tiếp nhận nhân sự mới, quản lý cấp trung, AI năng suất số, QA/QC và hội thảo chuyên đề.'
      }
      trustNotice={
        isEn
          ? 'Corporate billing and online payments are currently locked (corporateBillingEnabled: false). During the pilot phase, all quotes and training engagements are coordinated transparently and directly with partners.'
          : 'Thanh toán và thu phí doanh nghiệp hiện đang khóa (corporateBillingEnabled: false). Mọi báo giá và triển khai đào tạo doanh nghiệp ở giai đoạn thử nghiệm được trao đổi minh bạch trực tiếp với đối tác.'
      }
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={
        isEn
          ? 'Search programs: leadership, onboarding, AI, ISO...'
          : 'Tìm chương trình: lãnh đạo, nhân sự mới, AI doanh nghiệp, ISO...'
      }
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() =>
        onOpenAiNavigator(
          isEn
            ? 'Design an internal team capability roadmap for the next 3–6 months'
            : 'Lập khung đào tạo nội bộ nâng cao năng lực đội ngũ trong 3–6 tháng'
        )
      }
      aiTriggerLabel={isEn ? 'Suggest AI training framework' : 'Đề xuất khung đào tạo AI'}
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge={isEn ? 'HH15 · HH16 · B2B' : 'HH15 · HH16 · Doanh nghiệp'}
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2 text-xs text-[#334155]">
          <Building2 className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
          <span>
            {isEn
              ? 'Need quotes from multiple providers for your team? Post your brief on the quote marketplace (contact details are separated and protected).'
              : 'Cần báo giá từ nhiều đơn vị đào tạo cho đội ngũ? Đăng nhu cầu trên sàn yêu cầu báo giá (thông tin liên hệ được tách riêng và bảo mật).'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRequests}
            className="px-3 py-1.5 text-xs font-semibold bg-[#0B3B8C] text-white rounded-lg hover:bg-[#092C6B] cursor-pointer"
          >
            {isEn ? 'Post B2B brief' : 'Đăng nhu cầu doanh nghiệp'}
          </button>
          <button
            type="button"
            onClick={onOpenPartnerPortal}
            className="px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] text-[#334155] bg-white rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
          >
            {isEn ? 'Partner Portal' : 'Cổng đối tác'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article key={track.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3B8C]">{track.scope[lang]}</div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name[lang]}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary[lang]}</p>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => onFilterPortalKeyword('doanh nghiệp')}
                className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                {isEn ? 'View matching courses →' : 'Xem khóa phù hợp →'}
              </button>
              <button
                type="button"
                onClick={onOpenRequests}
                className="font-medium text-[#475569] hover:text-[#DC2626] cursor-pointer"
              >
                {isEn ? 'Request quote' : 'Nhận báo giá'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </DynamicAcademyShell>
  );
}
