import { ArrowLeft, Scale, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PROFESSIONAL_TRACKS } from '../data/v6EcosystemData';
import { ProfessionalLegalTier } from '../types/education';

interface ProfessionalAcademyHubProps {
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onFilterPortalKeyword: (keyword: string) => void;
}

const TIER_TABS: Array<{ id: ProfessionalLegalTier | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả (12)' },
  { id: 'ky-nang', label: 'Đào tạo kỹ năng' },
  { id: 'chung-nhan-hoan-thanh', label: 'Chứng nhận hoàn thành' },
  { id: 'chung-chi-chuyen-mon', label: 'Chứng chỉ chuyên môn' },
  { id: 'chung-chi-hanh-nghe', label: 'Chứng chỉ hành nghề' },
];

export default function ProfessionalAcademyHub({
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
}: ProfessionalAcademyHubProps) {
  const [tierFilter, setTierFilter] = useState<ProfessionalLegalTier | 'all'>('all');

  const tracks = useMemo(
    () =>
      tierFilter === 'all'
        ? PROFESSIONAL_TRACKS
        : PROFESSIONAL_TRACKS.filter((t) => t.legalTier === tierFilter),
    [tierFilter]
  );

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <button
        type="button"
        onClick={onBackToPortal}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Quay lại trang chủ
      </button>

      <header className="pb-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#DC2626]">
            HH05 · Học viện Nghiệp vụ Chuyên môn · Phân biệt rõ 4 bậc pháp lý
          </p>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#0F172A] mt-1 text-balance">
            Học viện Nghiệp vụ &amp; Quản trị
          </h1>
          <p className="text-sm text-[#475569] mt-2 max-w-3xl leading-relaxed">
            Kế toán, thuế, nhân sự, xuất nhập khẩu, chuỗi cung ứng, đấu thầu, QLDA, QA/QC, sư phạm, bất động sản, bán hàng, tài chính và ERP/CRM.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAiNavigator('Nâng cao nghiệp vụ chuyên môn để thăng tiến trong 6 tháng')}
          className="px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          Tư vấn lộ trình nghiệp vụ
        </button>
      </header>

      <div className="mt-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#334155] flex items-start gap-2">
        <Scale className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
        <span>
          Phân biệt bắt buộc: <strong>Đào tạo kỹ năng</strong> (ứng dụng thực hành) · <strong>Chứng nhận hoàn thành</strong> (do đơn vị đào tạo cấp) · <strong>Chứng chỉ chuyên môn</strong> (khung nghề/quốc tế) · <strong>Chứng chỉ hành nghề</strong> (phải do cơ quan/tổ chức đủ thẩm quyền sát hạch và cấp theo luật định).
        </span>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg mt-5 overflow-x-auto no-scrollbar w-fit max-w-full">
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

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
    </section>
  );
}
