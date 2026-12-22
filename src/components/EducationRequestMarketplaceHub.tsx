import {
  AlertTriangle,
  ArrowLeft,
  Flag,
  MessageSquarePlus,
  ShieldCheck,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ADMIN_DIVISIONS } from '../data/adminDivisions';
import { EDUCATION_ECOSYSTEM_CATEGORIES } from '../data/v6EcosystemData';
import type { EducationCategoryId } from '../types/education';
import type { EducationRequestRecord, LearningDeliveryFormat } from '../types/v7Types';
import { readScopedStorage, writeScopedStorage } from '../utils/accountStorage';
import { formatVnd } from '../utils/distance';

interface EducationRequestMarketplaceHubProps {
  userUid: string | null;
  onBackToPortal: () => void;
}

const REQUESTS_KEY = 'hha_v7_education_requests_v1';
const COOLDOWN_MS = 15_000;

const EXAMPLE_TEMPLATES: Array<{
  label: string;
  title: string;
  categoryId: EducationCategoryId;
  schedule: string;
  budget: number;
  count: number;
}> = [
  {
    label: 'Học lái xe hạng B gần nhà',
    title: 'Tìm trung tâm học lái xe ô tô hạng B gần nhà',
    categoryId: 'HH03',
    schedule: 'Cuối tuần hoặc buổi tối',
    budget: 18000000,
    count: 1,
  },
  {
    label: 'Khóa điện lạnh buổi tối',
    title: 'Tìm khóa học sửa chữa điện lạnh thực hành buổi tối',
    categoryId: 'HH04',
    schedule: 'Tối thứ 2–4–6 (18:30–21:00)',
    budget: 12000000,
    count: 1,
  },
  {
    label: 'Kế toán thực hành cuối tuần',
    title: 'Tìm lớp kế toán thực hành & kê khai thuế cuối tuần',
    categoryId: 'HH05',
    schedule: 'Thứ 7 & Chủ nhật',
    budget: 6000000,
    count: 1,
  },
  {
    label: 'Gia sư tiếng Anh',
    title: 'Tìm gia sư tiếng Anh giao tiếp 1-1 cho người đi làm',
    categoryId: 'HH08',
    schedule: '2 buổi/tuần linh hoạt',
    budget: 5000000,
    count: 1,
  },
  {
    label: 'Đào tạo 50 nhân viên',
    title: 'Doanh nghiệp cần đào tạo kỹ năng số & AI cho 50 nhân viên',
    categoryId: 'HH15',
    schedule: '2 ngày tập trung tại doanh nghiệp',
    budget: 80000000,
    count: 50,
  },
];

export default function EducationRequestMarketplaceHub({
  userUid,
  onBackToPortal,
}: EducationRequestMarketplaceHubProps) {
  const [requests, setRequests] = useState<EducationRequestRecord[]>([]);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<EducationCategoryId>('HH04');
  const [locationCity, setLocationCity] = useState('TP.HCM');
  const [wardOrArea, setWardOrArea] = useState('');
  const [deliveryFormat, setDeliveryFormat] = useState<LearningDeliveryFormat>('offline');
  const [budgetMaxVnd, setBudgetMaxVnd] = useState(10000000);
  const [preferredSchedule, setPreferredSchedule] = useState('Buổi tối hoặc cuối tuần');
  const [learnerCount, setLearnerCount] = useState(1);
  const [description, setDescription] = useState('');
  const [contactConsentShared, setContactConsentShared] = useState(false);
  const [contactHint, setContactHint] = useState('');
  const [lastPostTs, setLastPostTs] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!userUid) {
      setRequests([]);
      return;
    }
    const stored = readScopedStorage<EducationRequestRecord[]>(
      typeof window !== 'undefined' ? window.localStorage : null,
      REQUESTS_KEY,
      userUid,
      []
    );
    setRequests(Array.isArray(stored) ? stored : []);
  }, [userUid]);

  const persist = (next: EducationRequestRecord[]) => {
    setRequests(next);
    if (userUid) {
      writeScopedStorage(
        typeof window !== 'undefined' ? window.localStorage : null,
        REQUESTS_KEY,
        userUid,
        next
      );
    }
  };

  const applyTemplate = (tpl: (typeof EXAMPLE_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setCategoryId(tpl.categoryId);
    setPreferredSchedule(tpl.schedule);
    setBudgetMaxVnd(tpl.budget);
    setLearnerCount(tpl.count);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastPostTs < COOLDOWN_MS) {
      const wait = Math.ceil((COOLDOWN_MS - (now - lastPostTs)) / 1000);
      setFeedback({ type: 'err', text: `Chống spam: vui lòng đợi ${wait} giây trước khi gửi yêu cầu tiếp theo.` });
      return;
    }
    if (title.trim().length < 8) {
      setFeedback({ type: 'err', text: 'Vui lòng mô tả nhu cầu tối thiểu 8 ký tự.' });
      return;
    }
    const record: EducationRequestRecord = {
      id: `req-${now}`,
      ownerUid: userUid || 'guest',
      title: title.trim().slice(0, 160),
      categoryId,
      locationCity,
      wardOrArea: wardOrArea.trim().slice(0, 80) || undefined,
      deliveryFormat,
      budgetMaxVnd: Math.max(0, Number(budgetMaxVnd) || 0),
      preferredSchedule: preferredSchedule.trim().slice(0, 120),
      learnerCount: Math.max(1, Math.min(500, Number(learnerCount) || 1)),
      description: description.trim().slice(0, 600),
      contactConsentShared,
      contactHint: contactConsentShared ? contactHint.trim().slice(0, 100) : undefined,
      status: 'open',
      createdAtIso: new Date(now).toISOString(),
      reportCount: 0,
    };
    persist([record, ...requests]);
    setLastPostTs(now);
    setTitle('');
    setDescription('');
    setFeedback({
      type: 'ok',
      text: contactConsentShared
        ? 'Đã đăng nhu cầu (có cho phép đối tác đã xác minh liên hệ theo kênh bạn cung cấp). Bản ghi hiện lưu trong phiên tài khoản sandbox.'
        : 'Đã đăng nhu cầu ẩn danh thông tin liên hệ — chỉ mở khi bạn tự đồng ý chia sẻ.',
    });
  };

  const handleFlagComplaint = (id: string) => {
    persist(
      requests.map((r) =>
        r.id === id ? { ...r, status: 'flagged', reportCount: (r.reportCount || 0) + 1 } : r
      )
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <button
        type="button"
        onClick={onBackToPortal}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334155] hover:text-[#0B3B8C] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Về Cổng tuyển sinh
      </button>

      <header className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3B8C]">
          <MessageSquarePlus className="w-4 h-4" />
          <span>Education Request Marketplace · Sàn đăng nhu cầu học tập</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A]">
          Đăng nhu cầu học &amp; So sánh đề xuất từ đối tác
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl leading-relaxed">
          Nêu rõ mục tiêu, khu vực, khung giờ và ngân sách. Đối tác phù hợp sẽ gửi đề xuất khóa học &amp; báo giá minh bạch — thông tin liên hệ cá nhân chỉ chia sẻ khi bạn tích đồng ý.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {EXAMPLE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0B3B8C] hover:text-[#0B3B8C] cursor-pointer"
            >
              + {tpl.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreate} className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-bold text-[#0F172A]">Tạo yêu cầu đào tạo mới</h2>
          <label className="block text-xs font-medium text-[#334155]">
            Tiêu đề nhu cầu *
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Tìm khóa học pha chế mở quán tại TP.HCM"
              className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[#334155]">
              Nhóm ngành (HH01–HH16)
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value as EducationCategoryId)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
              >
                {EDUCATION_ECOSYSTEM_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              Hình thức học
              <select
                value={deliveryFormat}
                onChange={(e) => setDeliveryFormat(e.target.value as LearningDeliveryFormat)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
              >
                <option value="offline">Trực tiếp (Offline)</option>
                <option value="online">Trực tuyến (Online)</option>
                <option value="hybrid">Kết hợp (Hybrid)</option>
                <option value="one_on_one">Học 1-1 / Gia sư</option>
                <option value="group">Học nhóm</option>
                <option value="workshop">Workshop thực hành</option>
                <option value="corporate">Đào tạo tại doanh nghiệp</option>
                <option value="trial">Đăng ký học thử</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              Tỉnh / Thành phố
              <select
                value={locationCity}
                onChange={(e) => setLocationCity(e.target.value)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
              >
                {ADMIN_DIVISIONS.map((d) => (
                  <option key={d.code} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              Phường / Xã / Khu vực
              <input
                type="text"
                value={wardOrArea}
                onChange={(e) => setWardOrArea(e.target.value)}
                placeholder="Tùy chọn"
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              Ngân sách tối đa (VNĐ)
              <input
                type="number"
                min={0}
                step={500000}
                value={budgetMaxVnd}
                onChange={(e) => setBudgetMaxVnd(Number(e.target.value) || 0)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-mono"
              />
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              Số người học
              <input
                type="number"
                min={1}
                max={500}
                value={learnerCount}
                onChange={(e) => setLearnerCount(Number(e.target.value) || 1)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm font-mono"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-[#334155]">
            Khung giờ mong muốn
            <input
              type="text"
              value={preferredSchedule}
              onChange={(e) => setPreferredSchedule(e.target.value)}
              className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-[#334155]">
            Yêu cầu chi tiết (chứng chỉ, thiết bị, mục tiêu...)
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả thêm để đối tác báo giá sát nhu cầu..."
              className="mt-1 w-full p-3 border border-[#CBD5E1] rounded-lg text-sm"
            />
          </label>

          <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2">
            <label className="flex items-start gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={contactConsentShared}
                onChange={(e) => setContactConsentShared(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Tôi đồng ý chia sẻ thông tin liên hệ bên dưới với đối tác đào tạo phù hợp khi nhận đề xuất (có thể đóng yêu cầu bất cứ lúc nào).
              </span>
            </label>
            {contactConsentShared && (
              <input
                type="text"
                value={contactHint}
                onChange={(e) => setContactHint(e.target.value)}
                placeholder="SĐT hoặc Email nhận báo giá"
                className="w-full h-9 px-3 border border-[#CBD5E1] rounded-lg text-xs bg-white"
              />
            )}
          </div>

          {feedback && (
            <p
              className={`text-xs px-3 py-2 rounded-lg border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-[#DC2626]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-sm font-semibold cursor-pointer"
          >
            Đăng nhu cầu học tập
          </button>
        </form>

        <section className="lg:col-span-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Chống spam &amp; minh bạch đề xuất:</strong> Không hiển thị báo giá giả lập khi chưa có đối tác gửi thật. Hệ thống giới hạn gửi yêu cầu liên tiếp và có nút báo cáo khiếu nại cho từng mục.
            </span>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-bold text-[#0F172A]">
              Yêu cầu của bạn ({requests.length})
            </h2>
            {requests.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center border border-dashed border-[#CBD5E1] rounded-lg">
                Chưa có yêu cầu nào được đăng. Chọn mẫu nhanh phía trên hoặc nhập nhu cầu của bạn.
              </p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {requests.map((r) => (
                  <article key={r.id} className="py-3.5 space-y-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-[#0B3B8C] font-semibold mr-2">
                          {r.categoryId}
                        </span>
                        <strong className="text-sm text-[#0F172A]">{r.title}</strong>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded font-medium ${
                          r.status === 'flagged'
                            ? 'bg-red-50 text-[#DC2626] border border-red-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {r.status === 'flagged' ? 'Đã gửi khiếu nại' : 'Đang mở nhận đề xuất'}
                      </span>
                    </div>
                    <div className="text-[#475569]">
                      {r.locationCity}
                      {r.wardOrArea ? ` · ${r.wardOrArea}` : ''} · {r.learnerCount} học viên · Ngân sách:{' '}
                      <span className="font-mono font-semibold">{formatVnd(r.budgetMaxVnd)}</span>
                    </div>
                    <div className="text-[#64748B]">{r.preferredSchedule}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#475569]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C]" />
                        {r.contactConsentShared
                          ? 'Đã đồng ý chia sẻ liên hệ'
                          : 'Ẩn thông tin liên hệ'}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleFlagComplaint(r.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Flag className="w-3 h-3" />
                          Khiếu nại
                        </button>
                        <button
                          type="button"
                          onClick={() => persist(requests.filter((item) => item.id !== r.id))}
                          className="text-[11px] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                        >
                          Đóng &amp; xóa
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
