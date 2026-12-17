import { ArrowUpRight, BookOpen, CheckSquare, Square, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KNOWLEDGE_GUIDES } from '../data/careerMarketData';
import { KnowledgeGuide } from '../types/education';

interface KnowledgeSkillHubProps {
  onFilterByCategory: (categoryId: string) => void;
}

export default function KnowledgeSkillHub({
  onFilterByCategory,
}: KnowledgeSkillHubProps) {
  const [selectedTrack, setSelectedTrack] = useState<string>('Tất cả');
  const [activeGuide, setActiveGuide] = useState<KnowledgeGuide | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const tracks = useMemo(() => {
    return ['Tất cả', ...Array.from(new Set(KNOWLEDGE_GUIDES.map((g) => g.track)))];
  }, []);

  const visibleGuides = useMemo(() => {
    if (selectedTrack === 'Tất cả') return KNOWLEDGE_GUIDES;
    return KNOWLEDGE_GUIDES.filter((g) => g.track === selectedTrack);
  }, [selectedTrack]);

  const toggleChecklist = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section
      id="knowledge"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 border-t border-[#E2E8F0]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b-2 border-[#0B3B8C]">
        <div>
          <p className="text-xs font-semibold text-[#0B3B8C] mb-1 inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            Kho Kiến thức &amp; Thư viện Kỹ năng Nghề nghiệp
          </p>
          <h2 className="font-serif text-xl sm:text-3xl font-bold text-[#0F172A]">
            Cẩm nang kỹ năng thực chiến, khung năng lực &amp; hướng dẫn chọn chứng chỉ
          </h2>
        </div>

        <div className="w-full lg:w-auto overflow-x-auto">
          <div className="inline-flex sm:flex sm:flex-wrap items-center gap-1.5">
            {tracks.map((tr) => {
              const active = selectedTrack === tr;
              return (
                <button
                  key={tr}
                  type="button"
                  onClick={() => setSelectedTrack(tr)}
                  className={`min-h-[34px] px-3 py-1 text-xs rounded border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white font-semibold'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0B3B8C]'
                  }`}
                >
                  {tr}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editorial 3-Column Knowledge Cards */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {visibleGuides.map((guide) => (
          <article
            key={guide.id}
            className="bg-white border border-[#E2E8F0] p-4 sm:p-5 flex flex-col justify-between hover:border-[#0B3B8C] transition-colors"
          >
            <div>
              <p className="text-xs text-[#64748B] flex items-center justify-between gap-2">
                <span className="font-semibold text-[#0B3B8C]">{guide.track}</span>
                <span className="tabular-nums">
                  {guide.level} · {guide.readTime}
                </span>
              </p>

              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] mt-2 leading-snug">
                <button
                  type="button"
                  onClick={() => setActiveGuide(guide)}
                  className="text-left hover:text-[#0B3B8C] transition-colors cursor-pointer"
                >
                  {guide.title}
                </button>
              </h3>

              <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed line-clamp-3">
                {guide.summary}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#64748B] truncate">
                {guide.keySkills.slice(0, 3).join(' · ')}
              </span>
              <button
                type="button"
                onClick={() => setActiveGuide(guide)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:text-[#0B3B8C] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đọc cẩm nang <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* In-Page Knowledge Guide Reader Bottom-Sheet / Modal */}
      {activeGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeGuide.title}
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
          onClick={() => setActiveGuide(null)}
        >
          <div
            className="bg-white border border-[#E2E8F0] w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden pt-2.5 flex justify-center">
              <div className="w-10 h-1 bg-[#CBD5E1] rounded-full" />
            </div>
            <div className="sticky top-0 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#0B3B8C] truncate">
                Kho Kiến thức · {activeGuide.track} ({activeGuide.level})
              </span>
              <button
                type="button"
                onClick={() => setActiveGuide(null)}
                aria-label="Đóng cẩm nang"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] hover:bg-[#EEF2F7] rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <article className="p-5 sm:p-7 space-y-5">
              <div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
                  {activeGuide.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-1.5">
                  Kỹ năng trọng tâm: {activeGuide.keySkills.join(' · ')}
                </p>
              </div>

              <div className="space-y-4">
                {activeGuide.sections.map((sec, idx) => (
                  <div key={idx}>
                    <h4 className="font-serif text-base font-bold text-[#0B3B8C]">
                      {sec.heading}
                    </h4>
                    <p className="text-sm text-[#334155] mt-1 leading-relaxed">
                      {sec.content}
                    </p>
                  </div>
                ))}
              </div>

              {/* Interactive Action Checklist */}
              <div className="p-4 bg-[#F7F9FC] border border-[#E2E8F0]">
                <h4 className="font-serif text-sm font-bold text-[#0F172A] mb-2.5">
                  Danh mục tự kiểm tra áp dụng thực tế (nhấn để đánh dấu)
                </h4>
                <ul className="space-y-2">
                  {activeGuide.checklist.map((item, idx) => {
                    const key = `${activeGuide.id}-${idx}`;
                    const done = Boolean(checkedSteps[key]);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => toggleChecklist(key)}
                          className="w-full text-left flex items-start gap-2.5 text-xs sm:text-sm cursor-pointer"
                        >
                          {done ? (
                            <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                          )}
                          <span
                            className={
                              done ? 'line-through text-[#64748B]' : 'text-[#0F172A]'
                            }
                          >
                            {item}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#64748B]">
                  Muốn thực hành cùng giảng viên chuyên ngành?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onFilterByCategory(activeGuide.relatedCategoryId);
                    setActiveGuide(null);
                  }}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded cursor-pointer"
                >
                  Xem các khóa học liên quan &rarr;
                </button>
              </div>
            </article>
          </div>
        </div>
      )}
    </section>
  );
}
