import { Calculator, Compass, Hammer, Scale, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { VOCATIONAL_TRACKS } from '../data/v6EcosystemData';
import type { CourseWithDistance } from './CourseBoard';
import DynamicAcademyShell from './DynamicAcademyShell';
import { formatVnd } from '../utils/distance';

interface VocationalAcademyHubProps {
  allCourses?: CourseWithDistance[];
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onFilterPortalKeyword: (keyword: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
}

export default function VocationalAcademyHub({
  allCourses = [],
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: VocationalAcademyHubProps) {
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [budgetCap, setBudgetCap] = useState<number>(35000000);
  const [selectedTradeId, setSelectedTradeId] = useState<string>(VOCATIONAL_TRACKS[0].id);
  const [compareTradeIds, setCompareTradeIds] = useState<string[]>([]);
  const [toolsFeeEst, setToolsFeeEst] = useState<number>(2000000);
  const [examFeeEst, setExamFeeEst] = useState<number>(500000);

  const filteredTrades = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCATIONAL_TRACKS.filter((t) => {
      const matchBudget = t.tuitionRefMinVnd <= budgetCap;
      const matchQuery =
        !q ||
        `${t.name} ${t.group} ${t.outcomeSkills.join(' ')} ${t.careerOutlook}`
          .toLowerCase()
          .includes(q);
      return matchBudget && matchQuery;
    });
  }, [query, budgetCap]);

  const activeTrade =
    filteredTrades.find((t) => t.id === selectedTradeId) ||
    VOCATIONAL_TRACKS.find((t) => t.id === selectedTradeId) ||
    VOCATIONAL_TRACKS[0];

  const matchedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((c) => {
      const cityMatch =
        cityFilter === 'all'
          ? true
          : cityFilter === 'online'
          ? c.isOnline
          : c.city === cityFilter;
      if (!cityMatch) return false;
      const hay = `${c.title} ${c.summary} ${c.subcategory}`.toLowerCase();
      if (q) return hay.includes(q);
      return (
        hay.includes('nghề') ||
        hay.includes('điện lạnh') ||
        hay.includes('cơ khí') ||
        hay.includes('pha chế') ||
        hay.includes('đầu bếp') ||
        hay.includes('spa') ||
        hay.includes('cnc') ||
        hay.includes('ô tô')
      );
    });
  }, [allCourses, cityFilter, query]);

  const toggleCompareTrade = (id: string) => {
    setCompareTradeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length >= 3 ? prev : [...prev, id]
    );
  };

  const comparedTrades = VOCATIONAL_TRACKS.filter((t) => compareTradeIds.includes(t.id));
  const estTotalMin = activeTrade.tuitionRefMinVnd + Math.max(0, toolsFeeEst) + Math.max(0, examFeeEst);
  const estTotalMax = activeTrade.tuitionRefMaxVnd + Math.max(0, toolsFeeEst) + Math.max(0, examFeeEst);

  return (
    <DynamicAcademyShell
      sectorCode="HH04 · VOCATIONAL PRO"
      title="Học viện Nghề Thực hành"
      subtitle="Hồ sơ kỹ năng đầu ra, thời lượng xưởng, thiết bị thực hành, dự toán ngân sách và so sánh nghề thực tế. Không cam kết mức lương hay tỷ lệ việc làm thiếu nguồn."
      trustNotice="Biên độ học phí và mô tả thiết bị là dữ liệu tham khảo biên tập (chưa xác nhận cho từng cơ sở cụ thể). Kiểm tra trực tiếp hợp đồng đào tạo, học cụ và chứng chỉ đầu ra trước khi đăng ký."
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder="Tìm nghề: điện lạnh, CNC, ô tô, barista, spa..."
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      onAiTrigger={() =>
        onOpenAiNavigator(
          `Tư vấn chọn nghề phù hợp với ngân sách dưới ${Math.round(budgetCap / 1_000_000)} triệu`
        )
      }
      aiTriggerLabel="AI Career Navigator chọn nghề"
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge="12 nhóm nghề"
    >
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#334155]">
        <label htmlFor="voc-budget" className="font-medium">
          Ngân sách tối đa:
        </label>
        <select
          id="voc-budget"
          value={budgetCap}
          onChange={(e) => setBudgetCap(Number(e.target.value))}
          className="h-9 px-3 border border-[#CBD5E1] rounded-lg text-xs font-semibold bg-white cursor-pointer"
        >
          <option value={8000000}>Dưới 8 triệu</option>
          <option value={15000000}>Dưới 15 triệu</option>
          <option value={25000000}>Dưới 25 triệu</option>
          <option value={35000000}>Mọi mức ngân sách</option>
        </select>
        {compareTradeIds.length > 0 && (
          <span className="text-[#0B3B8C] font-medium">
            Đang chọn so sánh {compareTradeIds.length}/3 nghề
          </span>
        )}
      </div>

      {/* Trade Comparison Matrix */}
      {comparedTrades.length >= 2 && (
        <section className="bg-white border border-[#0B3B8C]/30 rounded-xl p-5 overflow-x-auto">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-serif text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#0B3B8C]" />
              So sánh nghề đang chọn ({comparedTrades.length})
            </h2>
            <button
              type="button"
              onClick={() => setCompareTradeIds([])}
              className="text-xs text-[#DC2626] hover:underline cursor-pointer"
            >
              Xóa so sánh
            </button>
          </div>
          <table className="w-full text-xs text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#475569]">
                <th className="py-2 pr-3 font-semibold w-36">Tiêu chí</th>
                {comparedTrades.map((t) => (
                  <th key={t.id} className="py-2 px-3 font-bold text-[#0F172A]">
                    {t.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              <tr>
                <td className="py-2 pr-3 font-medium text-[#64748B]">Thời lượng</td>
                {comparedTrades.map((t) => (
                  <td key={t.id} className="py-2 px-3">{t.durationText} ({t.practiceDuration})</td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 font-medium text-[#64748B]">Học phí tham khảo</td>
                {comparedTrades.map((t) => (
                  <td key={t.id} className="py-2 px-3 font-mono text-[#DC2626] font-semibold">
                    {formatVnd(t.tuitionRefMinVnd)} – {formatVnd(t.tuitionRefMaxVnd)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 font-medium text-[#64748B]">Chứng chỉ</td>
                {comparedTrades.map((t) => (
                  <td key={t.id} className="py-2 px-3">{t.certificateType}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-3 font-medium text-[#64748B]">Yêu cầu đầu vào</td>
                {comparedTrades.map((t) => (
                  <td key={t.id} className="py-2 px-3">{t.entryRequirements}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredTrades.length === 0 ? (
            <div className="sm:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#64748B]">
              Không có nhóm nghề khớp bộ lọc ngân sách/từ khóa hiện tại.
            </div>
          ) : (
            filteredTrades.map((trade) => {
              const active = trade.id === activeTrade.id;
              const isCompared = compareTradeIds.includes(trade.id);
              return (
                <div
                  key={trade.id}
                  className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 ${
                    active
                      ? 'border-[#0B3B8C] bg-[#EEF4FF]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTradeId(trade.id)}
                    className="text-left cursor-pointer"
                  >
                    <div className="text-[11px] text-[#64748B]">
                      {trade.group} · {trade.durationText}
                    </div>
                    <h2 className="font-serif text-base font-bold text-[#0F172A] mt-0.5">
                      {trade.name}
                    </h2>
                  </button>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]/60">
                    <div className="text-[11px] text-[#475569] tabular-nums">
                      <strong className="text-[#0F172A] font-mono">
                        {formatVnd(trade.tuitionRefMinVnd)} – {formatVnd(trade.tuitionRefMaxVnd)}
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompareTrade(trade.id)}
                      className={`text-[11px] font-medium px-2 py-1 rounded border cursor-pointer ${
                        isCompared
                          ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                          : 'border-[#CBD5E1] text-[#334155] hover:bg-white'
                      }`}
                    >
                      {isCompared ? 'Đang so sánh' : 'So sánh'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4 h-fit lg:sticky lg:top-20">
          <div className="border-b border-[#E2E8F0] pb-3">
            <div className="text-xs text-[#64748B]">Hồ sơ chi tiết nghề · Tham khảo biên tập</div>
            <h2 className="font-serif text-2xl font-bold text-[#0F172A] mt-0.5">{activeTrade.name}</h2>
            <p className="text-xs font-medium text-[#0B3B8C] mt-1 tabular-nums">
              Thời lượng: {activeTrade.durationText} · {activeTrade.practiceDuration}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
              <Hammer className="w-3.5 h-3.5 text-[#0B3B8C]" /> Kỹ năng đầu ra cốt lõi
            </h3>
            <ul className="mt-1.5 space-y-1 text-xs text-[#334155]">
              {activeTrade.outcomeSkills.map((sk) => (
                <li key={sk}>· {sk}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-2.5 text-xs border-y border-[#F1F5F9] py-3">
            <div><strong className="text-[#0F172A]">Thiết bị xưởng:</strong> <span className="text-[#475569]">{activeTrade.equipment}</span></div>
            <div><strong className="text-[#0F172A]">Chứng chỉ:</strong> <span className="text-[#475569]">{activeTrade.certificateType}</span></div>
            <div><strong className="text-[#0F172A]">Vị trí / Hướng nghề:</strong> <span className="text-[#475569]">{activeTrade.careerOutlook}</span></div>
            <div><strong className="text-[#0F172A]">Yêu cầu đầu vào:</strong> <span className="text-[#475569]">{activeTrade.entryRequirements}</span></div>
          </div>

          {/* Tuition Budget Calculator */}
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-[#0B3B8C]" />
              Tính ngân sách học nghề dự kiến
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <label className="block text-[#475569]">
                Học cụ / đồ nghề (VNĐ)
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={toolsFeeEst}
                  onChange={(e) => setToolsFeeEst(Number(e.target.value) || 0)}
                  className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white font-mono text-xs"
                />
              </label>
              <label className="block text-[#475569]">
                Lệ phí thi / chứng chỉ
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={examFeeEst}
                  onChange={(e) => setExamFeeEst(Number(e.target.value) || 0)}
                  className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white font-mono text-xs"
                />
              </label>
            </div>
            <div className="text-xs font-mono font-bold text-[#DC2626] tabular-nums">
              Tổng dự toán: {formatVnd(estTotalMin)} – {formatVnd(estTotalMax)}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onFilterPortalKeyword(activeTrade.name.split(',')[0])}
              className="flex-1 min-w-[140px] py-2 px-3 text-xs font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              Tìm khóa mở tuyển
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAiNavigator(
                  `Học nghề ${activeTrade.name} để đi làm trong ${activeTrade.durationText}`
                )
              }
              className="py-2 px-3 text-xs font-semibold border border-[#0B3B8C] text-[#0B3B8C] hover:bg-[#EEF4FF] rounded-lg cursor-pointer inline-flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              Lộ trình AI
            </button>
          </div>
        </aside>
      </div>
    </DynamicAcademyShell>
  );
}
