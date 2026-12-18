import { ArrowRight, BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_GROUPS } from '../data/educationData';
import { formatDistanceKm, formatVnd } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface TuitionBenchmarkHubProps {
  courses: CourseWithDistance[];
  onSelectCourse: (course: CourseWithDistance) => void;
  onJumpToGroupBuy: () => void;
}

interface CategoryBenchmark {
  categoryId: string;
  categoryName: string;
  count: number;
  minVnd: number;
  maxVnd: number;
  avgVnd: number;
  medianVnd: number;
  courses: CourseWithDistance[];
}

export default function TuitionBenchmarkHub({
  courses,
  onSelectCourse,
  onJumpToGroupBuy,
}: TuitionBenchmarkHubProps) {
  const benchmarks = useMemo<CategoryBenchmark[]>(() => {
    const grouped = new Map<string, CourseWithDistance[]>();
    courses.forEach((c) => {
      const list = grouped.get(c.categoryId) || [];
      list.push(c);
      grouped.set(c.categoryId, list);
    });

    const result: CategoryBenchmark[] = [];
    CATEGORY_GROUPS.forEach((cat) => {
      const list = grouped.get(cat.id) || [];
      if (list.length === 0) return;
      const sortedPrices = list.map((c) => c.tuitionVnd).sort((a, b) => a - b);
      const minVnd = sortedPrices[0];
      const maxVnd = sortedPrices[sortedPrices.length - 1];
      const avgVnd = Math.round(
        sortedPrices.reduce((sum, p) => sum + p, 0) / sortedPrices.length
      );
      const mid = Math.floor(sortedPrices.length / 2);
      const medianVnd =
        sortedPrices.length % 2 === 0
          ? Math.round((sortedPrices[mid - 1] + sortedPrices[mid]) / 2)
          : sortedPrices[mid];

      result.push({
        categoryId: cat.id,
        categoryName: cat.name,
        count: list.length,
        minVnd,
        maxVnd,
        avgVnd,
        medianVnd,
        courses: [...list].sort((a, b) => a.tuitionVnd - b.tuitionVnd),
      });
    });

    return result.sort((a, b) => b.count - a.count);
  }, [courses]);

  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    benchmarks[0]?.categoryId || 'cntt-do-hoa'
  );

  const activeBenchmark =
    benchmarks.find((b) => b.categoryId === activeCategoryId) || benchmarks[0];

  if (!activeBenchmark) return null;

  const span = Math.max(1, activeBenchmark.maxVnd - activeBenchmark.minVnd);

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B3B8C]">
              Tuition Benchmark · Dữ liệu thật từ {courses.length} khóa đang tuyển sinh
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Bản đồ Học phí &amp; Thước đo Giá Thị trường theo Nhóm ngành
            </h3>
          </div>
          <button
            type="button"
            onClick={onJumpToGroupBuy}
            className="self-start md:self-auto px-3.5 py-2 text-xs font-semibold text-[#DC2626] bg-white hover:bg-[#FEF2F2] border border-[#FECACA] rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            Giảm thêm 10–20% qua Mua chung
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Category Selector Strip */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#E2E8F0] bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {benchmarks.map((b) => {
            const active = b.categoryId === activeBenchmark.categoryId;
            return (
              <button
                key={b.categoryId}
                type="button"
                onClick={() => setActiveCategoryId(b.categoryId)}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B3B8C] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {b.categoryName} ({b.count})
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* 4 Market Summary Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
              <div className="text-[11px] font-semibold text-[#64748B]">
                Mức thấp nhất nhóm ngành
              </div>
              <div className="font-mono text-lg font-bold text-[#0B3B8C] mt-1">
                {formatVnd(activeBenchmark.minVnd)}
              </div>
            </div>
            <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
              <div className="text-[11px] font-semibold text-[#64748B]">
                Trung vị thị trường (Median)
              </div>
              <div className="font-mono text-lg font-bold text-[#0F172A] mt-1">
                {formatVnd(activeBenchmark.medianVnd)}
              </div>
            </div>
            <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
              <div className="text-[11px] font-semibold text-[#64748B]">
                Trung bình toàn ngành
              </div>
              <div className="font-mono text-lg font-bold text-[#0F172A] mt-1">
                {formatVnd(activeBenchmark.avgVnd)}
              </div>
            </div>
            <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
              <div className="text-[11px] font-semibold text-[#64748B]">
                Mức cao cấp / chuyên sâu
              </div>
              <div className="font-mono text-lg font-bold text-[#DC2626] mt-1">
                {formatVnd(activeBenchmark.maxVnd)}
              </div>
            </div>
          </div>

          {/* Course-by-Course Price Positioning Table */}
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th className="py-2.5 px-4">Khóa học &amp; Đơn vị đào tạo</th>
                  <th className="py-2.5 px-3 text-right">Học phí thực</th>
                  <th className="py-2.5 px-4 w-56">Vị thế so với Trung bình ngành</th>
                  <th className="py-2.5 px-3">Nhận định giá</th>
                  <th className="py-2.5 px-4 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs sm:text-sm">
                {activeBenchmark.courses.map((course) => {
                  const diffPct = Math.round(
                    ((course.tuitionVnd - activeBenchmark.avgVnd) /
                      Math.max(1, activeBenchmark.avgVnd)) *
                      100
                  );
                  const posPct = Math.max(
                    4,
                    Math.min(
                      96,
                      Math.round(((course.tuitionVnd - activeBenchmark.minVnd) / span) * 100)
                    )
                  );
                  const avgMarkerPct = Math.max(
                    6,
                    Math.min(
                      94,
                      Math.round(
                        ((activeBenchmark.avgVnd - activeBenchmark.minVnd) / span) * 100
                      )
                    )
                  );

                  const isValue = diffPct <= -10;
                  const isPremium = diffPct >= 15;

                  return (
                    <tr
                      key={course.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0F172A] leading-snug">
                          {course.title}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          {course.institution?.shortName || course.campusName} ·{' '}
                          {course.duration} · {formatDistanceKm(course.distanceKm, course.isOnline)}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatVnd(course.tuitionVnd)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="relative h-2 bg-[#E2E8F0] rounded-full">
                          <div
                            title={`Trung bình ngành: ${formatVnd(activeBenchmark.avgVnd)}`}
                            className="absolute top-[-3px] bottom-[-3px] w-0.5 bg-[#0F172A]"
                            style={{ left: `${avgMarkerPct}%` }}
                          />
                          <div
                            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-white shadow ${
                              isValue
                                ? 'bg-[#0B3B8C]'
                                : isPremium
                                ? 'bg-[#DC2626]'
                                : 'bg-[#475569]'
                            }`}
                            style={{ left: `${posPct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-[#64748B] mt-1 font-mono tabular-nums">
                          <span>Thấp</span>
                          <span>TB ngành</span>
                          <span>Cao</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs">
                        {isValue ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0B3B8C]">
                            <TrendingDown className="w-3.5 h-3.5" />
                            Rẻ hơn TB {Math.abs(diffPct)}%
                          </span>
                        ) : isPremium ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626]">
                            <TrendingUp className="w-3.5 h-3.5" />
                            Chuyên sâu (+{diffPct}%)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-[#334155]">
                            <BarChart3 className="w-3.5 h-3.5 text-[#64748B]" />
                            Đúng chuẩn thị trường
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer whitespace-nowrap"
                        >
                          Xem lớp
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
