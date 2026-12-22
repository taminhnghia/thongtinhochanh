import { CheckCircle2, Circle } from 'lucide-react';
import type { MarketplaceStageId } from '../types/v7Types';

const STAGES: Array<{ id: MarketplaceStageId; label: string }> = [
  { id: 'discover', label: 'Khám phá' },
  { id: 'compare', label: 'So sánh' },
  { id: 'consult', label: 'Tư vấn' },
  { id: 'enroll', label: 'Đăng ký' },
  { id: 'center_confirmed', label: 'Trung tâm xác nhận' },
  { id: 'learning', label: 'Học tập' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'reviewed', label: 'Đánh giá xác minh' },
];

export function canSubmitVerifiedReview(currentStage: MarketplaceStageId): boolean {
  return currentStage === 'learning' || currentStage === 'completed' || currentStage === 'reviewed';
}

interface MarketplaceFlowTrackerProps {
  currentStage: MarketplaceStageId;
}

export default function MarketplaceFlowTracker({ currentStage }: MarketplaceFlowTrackerProps) {
  const activeIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.id === currentStage)
  );
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0F172A]">Quy trình Marketplace 360</span>
        <span className="text-[#64748B]">
          Đánh giá đã xác minh: {canSubmitVerifiedReview(currentStage) ? 'Đủ điều kiện' : 'Cần bằng chứng tham gia khóa học'}
        </span>
      </div>
      <ol className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {STAGES.map((st, idx) => {
          const done = idx < activeIdx;
          const current = idx === activeIdx;
          return (
            <li
              key={st.id}
              className={`shrink-0 inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md border ${
                current
                  ? 'border-[#0B3B8C] bg-[#EEF4FF] text-[#0B3B8C] font-semibold'
                  : done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-[#E2E8F0] text-[#64748B]'
              }`}
            >
              {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
              <span>{st.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
