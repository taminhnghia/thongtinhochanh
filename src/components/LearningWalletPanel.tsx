import { AlertTriangle, Plus, RefreshCw, Wallet } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  loadLearningWalletRepo,
  saveLearningWalletEntryRepo,
} from '../services/connectedMarketplaceService';
import type {
  DataSyncStatus,
  LearningWalletEntry,
  StorageMode,
  WalletEntryType,
} from '../types/v8Types';
import { formatVnd } from '../utils/distance';
import { getTodayVnIsoDate } from '../utils/vnDateTime';

interface LearningWalletPanelProps {
  userUid: string | null;
}

const ENTRY_TYPE_LABELS: Record<WalletEntryType, { label: string; sign: 1 | -1 | 0 }> = {
  tuition_planned: { label: 'Học phí dự kiến', sign: 1 },
  materials: { label: 'Chi phí tài liệu', sign: 1 },
  exam_fee: { label: 'Lệ phí thi / chứng chỉ', sign: 1 },
  travel: { label: 'Chi phí đi lại', sign: 1 },
  practice_fee: { label: 'Chi phí thực hành', sign: 1 },
  scholarship_offset: { label: 'Học bổng / Giảm trừ', sign: -1 },
  employer_support: { label: 'Doanh nghiệp hỗ trợ', sign: -1 },
  actual_spent: { label: 'Chi phí đã phát sinh', sign: 0 },
};

export default function LearningWalletPanel({ userUid }: LearningWalletPanelProps) {
  const [entries, setEntries] = useState<LearningWalletEntry[]>([]);
  const [mode, setMode] = useState<StorageMode>('sandbox');
  const [syncStatus, setSyncStatus] = useState<DataSyncStatus>('idle');
  const [title, setTitle] = useState('');
  const [entryType, setEntryType] = useState<WalletEntryType>('tuition_planned');
  const [amountVnd, setAmountVnd] = useState(5_000_000);
  const [dueDate, setDueDate] = useState(() => getTodayVnIsoDate());
  const [courseRef, setCourseRef] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setSyncStatus('loading');
    const res = await loadLearningWalletRepo(userUid);
    setEntries(res.data);
    setMode(res.mode);
    setSyncStatus(res.status);
  }, [userUid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totals = useMemo(() => {
    let grossPlanned = 0;
    let offsets = 0;
    let actualSpent = 0;
    for (const e of entries) {
      if (e.entryType === 'actual_spent' || e.paidStatus === 'recorded_paid') {
        actualSpent += e.amountVnd;
      }
      const sign = ENTRY_TYPE_LABELS[e.entryType].sign;
      if (sign === 1) grossPlanned += e.amountVnd;
      if (sign === -1) offsets += e.amountVnd;
    }
    return {
      grossPlanned,
      offsets,
      netBudget: Math.max(0, grossPlanned - offsets),
      actualSpent,
    };
  }, [entries]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSyncStatus('pending');
    const res = await saveLearningWalletEntryRepo(userUid, {
      title: title.trim().slice(0, 140),
      entryType,
      amountVnd: Math.max(0, Number(amountVnd) || 0),
      dueDate: dueDate || undefined,
      courseRef: courseRef.trim().slice(0, 80) || undefined,
      paidStatus: entryType === 'actual_spent' ? 'recorded_paid' : 'planned',
    });
    setMode(res.mode);
    setSyncStatus(res.status);
    if (res.ok && res.data) {
      setEntries((prev) => [res.data!, ...prev]);
      setTitle('');
      setCourseRef('');
      setNotice(res.message);
    } else {
      setNotice(res.message);
    }
  };

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
        <div>
          <h3 className="font-serif text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#0B3B8C]" />
            Learning Wallet — Lập kế hoạch ngân sách học tập
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Theo dõi học phí dự kiến, tài liệu, lệ phí thi, đi lại, thực hành, học bổng và hỗ trợ doanh nghiệp.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded border bg-amber-50 text-amber-900 border-amber-200">
            {mode === 'connected' ? 'Firestore · Kế hoạch cá nhân' : 'Sandbox cục bộ'}
          </span>
          <button type="button" onClick={() => void refresh()} className="text-xs inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CBD5E1] cursor-pointer">
            <RefreshCw className={`w-3 h-3 ${syncStatus === 'loading' ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2 text-xs bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Chỉ là công cụ lập kế hoạch (Sandbox):</strong> Không phải ví điện tử, không lưu giữ tiền, không kết nối cổng thanh toán thật.
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
          <div className="text-[#64748B]">Tổng chi dự kiến</div>
          <div className="font-mono text-base font-bold text-[#0F172A] mt-0.5">{formatVnd(totals.grossPlanned)}</div>
        </div>
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
          <div className="text-emerald-800">Học bổng / Hỗ trợ</div>
          <div className="font-mono text-base font-bold text-emerald-900 mt-0.5">- {formatVnd(totals.offsets)}</div>
        </div>
        <div className="p-3 rounded-lg bg-[#EEF4FF] border border-[#BFDBFE]">
          <div className="text-[#0B3B8C]">Ngân sách ròng cần chuẩn bị</div>
          <div className="font-mono text-base font-bold text-[#0B3B8C] mt-0.5">{formatVnd(totals.netBudget)}</div>
        </div>
        <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
          <div className="text-[#64748B]">Đã ghi nhận phát sinh</div>
          <div className="font-mono text-base font-bold text-[#0F172A] mt-0.5">{formatVnd(totals.actualSpent)}</div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs bg-[#F8FAFC] p-3.5 rounded-lg border border-[#E2E8F0]">
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Khoản mục (VD: Học phí B2)" className="h-9 px-2.5 border border-[#CBD5E1] rounded bg-white lg:col-span-2" />
        <select value={entryType} onChange={(e) => setEntryType(e.target.value as WalletEntryType)} className="h-9 px-2 border border-[#CBD5E1] rounded bg-white">
          {(Object.entries(ENTRY_TYPE_LABELS) as Array<[WalletEntryType, { label: string }]>).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <input type="number" min={0} step={100000} value={amountVnd} onChange={(e) => setAmountVnd(Number(e.target.value) || 0)} className="h-9 px-2.5 border border-[#CBD5E1] rounded bg-white font-mono" />
        <button type="submit" disabled={syncStatus === 'pending'} className="h-9 px-3 rounded bg-[#0B3B8C] text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Thêm khoản
        </button>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-8 px-2 border border-[#CBD5E1] rounded bg-white lg:col-span-2" />
        <input value={courseRef} onChange={(e) => setCourseRef(e.target.value)} placeholder="Khóa học tham chiếu (tùy chọn)" className="h-8 px-2 border border-[#CBD5E1] rounded bg-white lg:col-span-3" />
      </form>

      {notice && <p className="text-xs text-[#0B3B8C] bg-[#EEF4FF] border border-[#BFDBFE] rounded px-3 py-2">{notice}</p>}

      <div className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-lg">
        {entries.length === 0 ? (
          <p className="text-xs text-[#64748B] py-4 text-center">Chưa có khoản dự toán học tập nào.</p>
        ) : (
          entries.map((item) => (
            <div key={item.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <strong className="text-[#0F172A]">{item.title}</strong>
                <div className="text-[#64748B]">
                  {ENTRY_TYPE_LABELS[item.entryType].label}
                  {item.dueDate ? ` · Hạn ${item.dueDate}` : ''}
                  {item.courseRef ? ` · ${item.courseRef}` : ''}
                </div>
              </div>
              <span className="font-mono font-bold text-[#0F172A]">{formatVnd(item.amountVnd)}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
