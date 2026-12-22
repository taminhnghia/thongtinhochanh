import { AlertTriangle, Check, Plus, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  DEFAULT_MONETIZATION_FLAGS,
  EDUCATION_ECOSYSTEM_CATEGORIES,
} from '../data/v6EcosystemData';
import { EducationCategoryRecord } from '../types/education';

interface EcosystemGovernancePanelProps {
  customCategories: EducationCategoryRecord[];
  onAddCategory: (category: EducationCategoryRecord) => void;
  onToggleCategory: (id: string) => void;
}

export default function EcosystemGovernancePanel({
  customCategories,
  onAddCategory,
  onToggleCategory,
}: EcosystemGovernancePanelProps) {
  const [newCode, setNewCode] = useState('HH17');
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<EducationCategoryRecord['group']>('lifelong');
  const [newSubcats, setNewSubcats] = useState('');
  const [savedNote, setSavedNote] = useState('');

  const allCategories =
    customCategories.length > 0 ? customCategories : EDUCATION_ECOSYSTEM_CATEGORIES;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCode.trim()) return;
    const id = newCode.trim().toUpperCase();
    const record: EducationCategoryRecord = {
      id,
      slug: id.toLowerCase(),
      name: newName.trim(),
      nameEn: newName.trim(),
      group: newGroup,
      description: 'Nhóm ngành mở rộng từ Admin CMS.',
      subcategories: newSubcats
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dynamicAttributes: ['Hình thức học', 'Học phí', 'Địa phương'],
      filterKeys: ['format', 'tuition'],
      routeTarget: 'portal',
      trustTier: 'pending_review',
      isActive: true,
      sortOrder: allCategories.length + 1,
    };
    onAddCategory(record);
    setNewCode(`HH${String(allCategories.length + 2).padStart(2, '0')}`);
    setNewName('');
    setNewSubcats('');
    setSavedNote(`Đã bổ sung nhóm ngành ${id} vào cấu hình phiên hiện tại (chưa ghi production).`);
  };

  const flagEntries = Object.entries(DEFAULT_MONETIZATION_FLAGS).filter(
    ([k]) => k !== 'environment' && k !== 'livePaymentsEnabled'
  ) as Array<[string, { enabled: boolean; label: string; sandboxReady: boolean }]>;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E1DA] p-5 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E1DA] pb-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B]">
              Hệ sinh thái 16+ nhóm ngành đào tạo (HH01 – HH16)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Mở rộng nhóm ngành trực tiếp từ CMS mà không cần chỉnh sửa mã nguồn.
            </p>
          </div>
          <span className="text-xs font-mono text-[#0B3B8C] tabular-nums">
            {allCategories.filter((c) => c.isActive).length}/{allCategories.length} đang bật
          </span>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-[#FAF9F6] p-3.5 rounded-lg border border-[#E4E1DA]">
          <label className="md:col-span-2 text-xs font-medium text-[#44403C]">
            Mã ngành
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded text-xs font-mono bg-white"
              required
            />
          </label>
          <label className="md:col-span-4 text-xs font-medium text-[#44403C]">
            Tên nhóm ngành mới
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ví dụ: Nông nghiệp công nghệ cao"
              className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded text-xs bg-white"
              required
            />
          </label>
          <label className="md:col-span-3 text-xs font-medium text-[#44403C]">
            Phân nhánh (cách dấu phẩy)
            <input
              type="text"
              value={newSubcats}
              onChange={(e) => setNewSubcats(e.target.value)}
              placeholder="Thủy canh, IoT nông trại"
              className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded text-xs bg-white"
            />
          </label>
          <label className="md:col-span-2 text-xs font-medium text-[#44403C]">
            Cụm
            <select
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value as EducationCategoryRecord['group'])}
              className="mt-1 w-full h-9 px-2 border border-[#CBD5E1] rounded text-xs bg-white"
            >
              <option value="academic">Học thuật</option>
              <option value="practical">Thực hành</option>
              <option value="career">Nghiệp vụ</option>
              <option value="lifelong">Đời sống</option>
              <option value="global">Quốc tế</option>
            </select>
          </label>
          <button
            type="submit"
            className="md:col-span-1 h-9 px-3 bg-[#0B3B8C] hover:bg-[#092C6B] text-white text-xs font-semibold rounded inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm
          </button>
        </form>

        {savedNote && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-3 py-2 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            {savedNote}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#E4E1DA] text-[#57534E]">
                <th className="py-2 pr-3 font-semibold">Mã</th>
                <th className="py-2 px-3 font-semibold">Nhóm ngành</th>
                <th className="py-2 px-3 font-semibold">Nhánh con</th>
                <th className="py-2 px-3 font-semibold">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {allCategories.map((cat) => (
                <tr key={cat.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-[#0B3B8C] tabular-nums">{cat.id}</td>
                  <td className="py-2.5 px-3 font-medium text-[#18181B]">{cat.name}</td>
                  <td className="py-2.5 px-3 text-[#57534E]">{cat.subcategories.slice(0, 4).join(' · ') || '—'}</td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => onToggleCategory(cat.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                        cat.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {cat.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-[#E4E1DA] p-5 rounded-xl space-y-4">
        <div className="border-b border-[#E4E1DA] pb-3">
          <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0B3B8C]" />
            Cơ chế Thương mại hóa (Monetization Feature Flags)
          </h2>
          <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2 mt-2 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
            <span>
              Chế độ <strong>vercel_sandbox</strong>: <code>livePaymentsEnabled = false</code>. Không kích hoạt thu tiền thật, thanh toán thật hay giao dịch thương mại thật ở giai đoạn thử nghiệm.
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {flagEntries.map(([key, flag]) => (
            <div key={key} className="border border-[#E4E1DA] rounded-lg p-3.5 bg-[#FAF9F6] space-y-1">
              <div className="text-xs font-semibold text-[#18181B]">{flag.label}</div>
              <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                enabled: {String(flag.enabled)} · sandboxReady: {String(flag.sandboxReady)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
