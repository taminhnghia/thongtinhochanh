import { Scale } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PROFESSIONAL_TRACKS } from '../data/v6EcosystemData';
import type { ProfessionalLegalTier } from '../types/education';
import type { CourseWithDistance } from './CourseBoard';
import DynamicAcademyShell from './DynamicAcademyShell';

interface ProfessionalAcademyHubProps {
  allCourses?: CourseWithDistance[];
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onFilterPortalKeyword: (keyword: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
}

const TIER_TABS: Array<{ id: ProfessionalLegalTier | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả (12)' },
  { id: 'ky-nang', label: 'Đào tạo kỹ năng' },
  { id: 'chung-nhan-hoan-thanh', label: 'Chứng nhận hoàn thành' },
  { id: 'chung-chi-chuyen-mon', label: 'Chứng chỉ chuyên môn' },
  { id: 'chung-chi-hanh-nghe', label: 'Chứng chỉ hành nghề' },
];

export default function ProfessionalAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: ProfessionalAcademyHubProps) {
  const [tierFilter, setTierFilter] = useState<ProfessionalLegalTier | 'all'>('all');
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const tracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROFESSIONAL_TRACKS.filter((t) => {
      const tierOk = tierFilter === 'all' || t.legalTier === tierFilter;
      const qOk =
        !q ||
        `${t.name} ${t.summary} ${t.skills.join(' ')} ${t.targetAudience}`.toLowerCase().includes(q);
      return tierOk && qOk;
    });
  }, [tierFilter, query]);

  const matchedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((c) => {
      const cityOk =
        cityFilter === 'all'
          ? true
          : cityFilter === 'online'
          ? c.isOnline
          : c.city === cityFilter;
      if (!cityOk) return false;
      const hay = `${c.title} ${c.summary} ${c.subcategory}`.toLowerCase();
      if (q) return hay.includes(q);
      return (
        hay.includes('kế toán') ||
        hay.includes('nhân sự') ||
        hay.includes('xuất nhập khẩu') ||
        hay.includes('logistics') ||
        hay.includes('dự án') ||
        hay.includes('sư phạm') ||
        hay.includes('đấu thầu') ||
        hay.includes('erp')
      );
    });
  }, [allCourses, cityFilter, query]);

  return (
    <DynamicAcademyShell
      sectorCode="HH05 · PROFESSIONAL PRO"
      title="Học viện Nghiệp vụ & Quản trị"
      subtitle="Kế toán, thuế, nhân sự, xuất nhập khẩu, chuỗi cung ứng, đấu thầu, QLDA, QA/QC, sư phạm, bất động sản, bán hàng, tài chính và ERP/CRM."
      trustNotice="Phân biệt bắt buộc: Đào tạo kỹ năng ≠ Chứng nhận hoàn thành (do đơn vị đào tạo cấp) ≠ Chứng chỉ chuyên môn ≠ Chứng chỉ hành nghề (do cơ quan/tổ chức đủ thẩm quyền sát hạch theo luật định)."
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder="Tìm nghiệp vụ: kế toán, nhân sự, logistics, đấu thầu, sư phạm..."
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() => onOpenAiNavigator('Nâng cao nghiệp vụ chuyên môn để thăng tiến trong 6 tháng')}
      aiTriggerLabel="Tư vấn lộ trình nghiệp vụ"
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge="4 bậc pháp lý"
    >
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#334155] flex items-start gap-2">
        <Scale className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
        <span>
          Mọi thông tin pháp lý và biên độ học phí mang tính hướng dẫn tra cứu — luôn đối chiếu điều kiện sát hạch mới nhất của bộ/ngành chuyên quản trước khi đăng ký lớp ôn thi chứng chỉ hành nghề.
        </span>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto no-scrollbar w-fit max-w-full">
        {TIER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTierFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
              tierFilter === tab.id
                ? 'bg-white text-[#0B3B8C] font-semibold shadow-2xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => (
          <article
            key={track.id}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3.5"
          >
            <div className="space-y-2">
              <div className="text-xs text-[#0B3B8C] font-semibold">
                {track.legalTierLabel} · {track.durationText}
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{track.name}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{track.summary}</p>
              <div className="text-xs text-[#334155]">
                <strong>Kỹ năng:</strong> {track.skills.join(' · ')}
              </div>
              <div className="text-xs text-[#64748B]">
                <strong>Đối tượng:</strong> {track.targetAudience}
              </div>
              <div className="text-xs font-mono font-semibold text-[#DC2626] tabular-nums">
                {track.tuitionRefRange}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#F1F5F9]">
              <p className="text-[11px] text-[#64748B] leading-relaxed">{track.regulatoryNote}</p>
              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onFilterPortalKeyword(track.name.split('&')[0].trim())}
                  className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
                >
                  Tìm khóa liên quan →
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAiNavigator(`Học nghiệp vụ ${track.name}`)}
                  className="font-medium text-[#475569] hover:text-[#DC2626] cursor-pointer"
                >
                  Lộ trình AI
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </DynamicAcademyShell>
  );
}
