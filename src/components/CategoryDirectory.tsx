import { ArrowUpRight } from 'lucide-react';
import { CategoryGroup, CourseProgram } from '../types/education';

interface CategoryDirectoryProps {
  categories: CategoryGroup[];
  courses: CourseProgram[];
  selectedCategoryId: string;
  selectedSubcategory: string;
  onSelectCategory: (categoryId: string, subcategory?: string) => void;
}

export default function CategoryDirectory({
  categories,
  courses,
  selectedCategoryId,
  selectedSubcategory,
  onSelectCategory,
}: CategoryDirectoryProps) {
  return (
    <section
      id="categories"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 border-t border-[#E2E8F0]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b-2 border-[#0B3B8C]">
        <div>
          <p className="text-xs font-semibold text-[#DC2626] mb-1">
            Mục lục 12 nhóm ngành đào tạo
          </p>
          <h2 className="font-serif text-xl sm:text-3xl font-bold text-[#0F172A]">
            Bạn cần tìm khóa học nào?
          </h2>
        </div>

        {(selectedCategoryId !== 'all' || selectedSubcategory) && (
          <button
            type="button"
            onClick={() => onSelectCategory('all', '')}
            className="text-xs font-semibold text-[#DC2626] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xem lại tất cả 12 nhóm ngành
          </button>
        )}
      </div>

      {/* 3-Column Broadsheet Taxonomy Grid inspired by reference mockup #2 */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
        {categories.map((cat, idx) => {
          const catCourseCount = courses.filter((c) => c.categoryId === cat.id).length;
          const isCatActive = selectedCategoryId === cat.id && !selectedSubcategory;

          return (
            <div
              key={cat.id}
              className="pb-5 border-b border-[#E4E1DA] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.id, '')}
                    className={`group text-left font-serif text-lg font-bold transition-colors cursor-pointer flex items-baseline gap-2 ${
                      isCatActive
                        ? 'text-[#C8232C]'
                        : 'text-[#18181B] hover:text-[#C8232C]'
                    }`}
                  >
                    <span className="font-mono text-xs font-normal text-[#78716C] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{cat.name}</span>
                  </button>
                  <span className="text-xs text-[#78716C] tabular-nums shrink-0">
                    {catCourseCount} khóa
                  </span>
                </div>

                <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                  {cat.description}
                </p>

                <ul className="mt-3 space-y-1.5">
                  {cat.subcategories.map((sub) => {
                    const isSubActive =
                      selectedCategoryId === cat.id && selectedSubcategory === sub;
                    return (
                      <li key={sub}>
                        <button
                          type="button"
                          onClick={() => onSelectCategory(cat.id, sub)}
                          className={`group w-full text-left text-sm flex items-center justify-between py-0.5 transition-colors cursor-pointer ${
                            isSubActive
                              ? 'text-[#C8232C] font-semibold'
                              : 'text-[#44403C] hover:text-[#C8232C]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="text-[10px] text-[#C8232C]"
                            >
                              ▪
                            </span>
                            <span>{sub}</span>
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
