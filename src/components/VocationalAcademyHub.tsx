import { ArrowLeft, Compass, Hammer, Search, Sparkles, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { VOCATIONAL_TRACKS } from '../data/v6EcosystemData';
import { formatVnd } from '../utils/distance';

interface VocationalAcademyHubProps {
  onBackToPortal: () => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
  onFilterPortalKeyword: (keyword: string) => void;
}

export default function VocationalAcademyHub({
  onBackToPortal,
  onOpenAiNavigator,
  onFilterPortalKeyword,
}: VocationalAcademyHubProps) {
  const [query, setQuery] = useState('');
  const [budgetCap, setBudgetCap] = useState<number>(35000000);
  const [selectedTradeId, setSelectedTradeId] = useState<string>(VOCATIONAL_TRACKS[0].id);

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
            HH04 · Học viện Đào tạo Nghề · 12 nhóm nghề thực hành · Tham khảo biên tập
          </p>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#0F172A] mt-1 text-balance">
            Học viện Nghề Thực hành
          </h1>
          <p className="text-sm text-[#475569] mt-2 max-w-2xl leading-relaxed">
            Hồ sơ chi tiết kỹ năng đầu ra, thời lượng thực hành tại xưởng, thiết bị, học phí tham khảo, chứng chỉ và yêu cầu đầu vào cho 12 nhóm nghề trọng điểm.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAiNavigator(`Tư vấn chọn nghề phù hợp với ngân sách dưới ${Math.round(budgetCap / 1_000_000)} triệu`)}
          className="px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          AI Career Navigator chọn nghề
        </button>
      </header>

      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nghề: điện lạnh, CNC, ô tô, barista, spa..."
            aria-label="Tìm kiếm nghề đào tạo"
            className="w-full h-10 pl-9 pr-3 border border-[#CBD5E1] rounded-lg text-sm bg-white focus:outline-none focus:border-[#0B3B8C]"
          />
        </div>
        <div className="flex items-center gap-2.5 text-xs text-[#334155]">
          <label htmlFor="voc-budget" className="whitespace-nowrap">Ngân sách tối đa:</label>
          <select
            id="voc-budget"
            value={budgetCap}
            onChange={(e) => setBudgetCap(Number(e.target.value))}
            className="h-10 px-3 border border-[#CBD5E1] rounded-lg text-xs font-semibold bg-white cursor-pointer"
          >
            <option value={8000000}>Dưới 8 triệu</option>
            <option value={15000000}>Dưới 15 triệu</option>
            <option value={25000000}>Dưới 25 triệu</option>
            <option value={35000000}>Mọi mức ngân sách</option>
          </select>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredTrades.length === 0 ? (
            <div className="sm:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#64748B]">
              Không có nhóm nghề khớp bộ lọc ngân sách/từ khóa hiện tại.
            </div>
          ) : (
            filteredTrades.map((trade) => {
              const active = trade.id === activeTrade.id;
              return (
                <button
                  key={trade.id}
                  type="button"
                  onClick={() => setSelectedTradeId(trade.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                    active
                      ? 'border-[#0B3B8C] bg-[#EEF4FF]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                  }`}
                >
                  <div>
                    <div className="text-[11px] text-[#64748B]">{trade.group} · {trade.durationText}</div>
                    <h2 className="font-serif text-base font-bold text-[#0F172A] mt-0.5">{trade.name}</h2>
                  </div>
                  <div className="text-xs text-[#475569] tabular-nums">
                    Học phí tk: <strong className="text-[#0F172A] font-mono">{formatVnd(trade.tuitionRefMinVnd)} – {formatVnd(trade.tuitionRefMaxVnd)}</strong>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4 h-fit lg:sticky lg:top-20">
          <div className="border-b border-[#E2E8F0] pb-3">
            <div className="text-xs text-[#64748B]">Hồ sơ chi tiết · Tham khảo biên tập</div>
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
            <div><strong className="text-[#0F172A]">Học phí tham khảo:</strong> <span className="font-mono text-[#DC2626] font-semibold tabular-nums">{formatVnd(activeTrade.tuitionRefMinVnd)} – {formatVnd(activeTrade.tuitionRefMaxVnd)}</span></div>
            <div><strong className="text-[#0F172A]">Chứng chỉ:</strong> <span className="text-[#475569]">{activeTrade.certificateType}</span></div>
            <div><strong className="text-[#0F172A]">Cơ hội nghề nghiệp:</strong> <span className="text-[#475569]">{activeTrade.careerOutlook}</span></div>
            <div><strong className="text-[#0F172A]">Yêu cầu đầu vào:</strong> <span className="text-[#475569]">{activeTrade.entryRequirements}</span></div>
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
              onClick={() => onOpenAiNavigator(`Học nghề ${activeTrade.name} để đi làm trong ${activeTrade.durationText}`)}
              className="py-2 px-3 text-xs font-semibold border border-[#0B3B8C] text-[#0B3B8C] hover:bg-[#EEF4FF] rounded-lg cursor-pointer inline-flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              Lộ trình AI
            </button>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Số liệu học phí và thời lượng là biên độ tham khảo biên tập — kiểm tra lại chương trình thực tế và cam kết của từng cơ sở trước khi đăng ký.
          </p>
        </aside>
      </div>
    </section>
  );
}
