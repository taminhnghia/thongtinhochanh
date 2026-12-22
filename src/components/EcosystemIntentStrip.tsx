import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import {
  EDUCATION_ECOSYSTEM_CATEGORIES,
  HOMEPAGE_LEARNER_INTENTS,
  V6_BRAND_META,
} from '../data/v6EcosystemData';
import { useLanguage } from '../i18n/LanguageContext';
import { AppView, EducationCategoryRecord, EducationLevel } from '../types/education';

interface EcosystemIntentStripProps {
  customCategories?: EducationCategoryRecord[];
  onNavigateView: (view: AppView) => void;
  onApplyPortalFilter: (opts: {
    educationLevel?: EducationLevel;
    searchKeyword?: string;
  }) => void;
}

const GROUP_LABELS: Record<EducationCategoryRecord['group'], string> = {
  academic: 'Học thuật & Phổ thông',
  practical: 'Thực hành & Nghề',
  career: 'Nghiệp vụ & Chứng chỉ',
  lifelong: 'Kỹ năng & Đời sống',
  global: 'Quốc tế & Doanh nghiệp',
};

export default function EcosystemIntentStrip({
  customCategories,
  onNavigateView,
  onApplyPortalFilter,
}: EcosystemIntentStripProps) {
  const { lang } = useLanguage();
  const [showAll16, setShowAll16] = useState(false);

  const categories =
    customCategories && customCategories.length > 0
      ? customCategories.filter((c) => c.isActive)
      : EDUCATION_ECOSYSTEM_CATEGORIES;

  const handleIntentClick = (
    targetView: AppView,
    educationLevel?: EducationLevel,
    searchKeyword?: string
  ) => {
    if (targetView === 'portal') {
      onApplyPortalFilter({ educationLevel, searchKeyword });
      return;
    }
    onNavigateView(targetView);
  };

  return (
    <section
      aria-label="Hệ sinh thái học tập theo nhu cầu"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-3"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
          <div>
            <p className="text-[11px] font-semibold text-[#DC2626]">
              {V6_BRAND_META.brandName} · {lang === 'en' ? V6_BRAND_META.taglineEn : V6_BRAND_META.tagline}
            </p>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              {lang === 'en' ? 'What would you like to learn today?' : 'Bạn muốn bắt đầu từ nhu cầu nào?'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowAll16((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            {showAll16
              ? lang === 'en'
                ? 'Hide 16 sectors'
                : 'Thu gọn 16 nhóm ngành'
              : lang === 'en'
              ? `Browse all ${categories.length} sectors`
              : `Xem đủ ${categories.length} nhóm ngành`}
            {showAll16 ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {HOMEPAGE_LEARNER_INTENTS.map((intent) => (
            <button
              key={intent.id}
              type="button"
              onClick={() =>
                handleIntentClick(intent.targetView, intent.educationLevel, intent.searchKeyword)
              }
              className="group text-left px-3 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#0B3B8C] hover:bg-[#F8FAFF] transition-colors cursor-pointer flex flex-col justify-between min-h-[64px]"
            >
              <span className="text-xs font-semibold text-[#0F172A] group-hover:text-[#0B3B8C] leading-snug flex items-start justify-between gap-1">
                <span>{lang === 'en' ? intent.labelEn : intent.label}</span>
                <ArrowRight className="w-3 h-3 shrink-0 mt-0.5 text-[#94A3B8] group-hover:text-[#0B3B8C]" />
              </span>
              <span className="text-[11px] text-[#64748B] mt-1 leading-tight">
                {intent.sublabel}
              </span>
            </button>
          ))}
        </div>

        {showAll16 && (
          <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  handleIntentClick(cat.routeTarget, cat.defaultEducationLevel, cat.searchKeyword)
                }
                className="text-left pb-3 border-b border-[#F1F5F9] hover:border-[#0B3B8C] transition-colors cursor-pointer group"
              >
                <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                  {cat.id} · {GROUP_LABELS[cat.group]}
                </div>
                <div className="font-serif text-sm font-bold text-[#0F172A] group-hover:text-[#0B3B8C] mt-0.5">
                  {lang === 'en' ? cat.nameEn : cat.name}
                </div>
                <div className="text-[11px] text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                  {cat.subcategories.slice(0, 4).join(' · ')}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
