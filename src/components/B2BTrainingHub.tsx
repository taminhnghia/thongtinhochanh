import {
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Send,
  Users,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  B2B_PARTNER_RATE_CARDS,
  B2B_TRAINING_TOPICS,
} from '../data/ecosystemData';
import { B2BTrainingRequest } from '../types/education';
import { formatVnd } from '../utils/distance';

interface B2BTrainingHubProps {
  requests: B2BTrainingRequest[];
  onSubmitRequest: (req: B2BTrainingRequest) => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
}

const FORMAT_OPTIONS: {
  label: B2BTrainingRequest['format'];
  multiplier: number;
  note: string;
}[] = [
  {
    label: 'Tại doanh nghiệp (In-house)',
    multiplier: 1.0,
    note: 'Giảng viên giảng dạy trực tiếp tại văn phòng công ty',
  },
  {
    label: 'Trực tuyến tương tác (Online Live)',
    multiplier: 0.82,
    note: 'Tiết kiệm chi phí hội trường, linh hoạt nhiều chi nhánh',
  },
  {
    label: 'Kết hợp (Hybrid)',
    multiplier: 0.92,
    note: '50% thực hành trực tiếp + 50% cố vấn dự án trực tuyến',
  },
];

export default function B2BTrainingHub({
  requests,
  onSubmitRequest,
  onOpenSchoolSubpage,
}: B2BTrainingHubProps) {
  const [topicId, setTopicId] = useState(B2B_TRAINING_TOPICS[0].id);
  const [headcount, setHeadcount] = useState(25);
  const [durationDays, setDurationDays] = useState(B2B_TRAINING_TOPICS[0].recommendedDays);
  const [format, setFormat] = useState<B2BTrainingRequest['format']>(
    'Tại doanh nghiệp (In-house)'
  );
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<string[]>([
    'ueh',
    'hcmus-csc',
  ]);

  // RFP submission form
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('TP.HCM');
  const [note, setNote] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const selectedTopic = useMemo(
    () =>
      B2B_TRAINING_TOPICS.find((t) => t.id === topicId) || B2B_TRAINING_TOPICS[0],
    [topicId]
  );

  const formatMeta = useMemo(
    () => FORMAT_OPTIONS.find((f) => f.label === format) || FORMAT_OPTIONS[0],
    [format]
  );

  const volumeDiscount = headcount >= 60 ? 0.88 : headcount >= 35 ? 0.93 : 1.0;

  const schoolQuotes = useMemo(() => {
    const classGroups = Math.ceil(headcount / 35);
    return B2B_PARTNER_RATE_CARDS.map((card) => {
      const instructionFee =
        selectedTopic.baseRatePerDayVnd *
        durationDays *
        classGroups *
        card.multiplier *
        formatMeta.multiplier;
      const materialsFee =
        selectedTopic.perHeadMaterialVnd * headcount * durationDays * 0.65;
      const totalVnd = Math.round((instructionFee + materialsFee) * volumeDiscount / 100000) * 100000;
      const perHeadVnd = Math.round(totalVnd / Math.max(1, headcount) / 10000) * 10000;

      return {
        ...card,
        totalVnd,
        perHeadVnd,
        classGroups,
      };
    });
  }, [selectedTopic, durationDays, headcount, formatMeta.multiplier, volumeDiscount]);

  const avgEstimatedVnd = useMemo(() => {
    const picked = schoolQuotes.filter((q) =>
      selectedSchoolIds.includes(q.institutionId)
    );
    const list = picked.length > 0 ? picked : schoolQuotes;
    return Math.round(
      list.reduce((sum, q) => sum + q.totalVnd, 0) / list.length
    );
  }, [schoolQuotes, selectedSchoolIds]);

  const toggleSchool = (instId: string) => {
    setSelectedSchoolIds((prev) => {
      if (prev.includes(instId)) {
        return prev.length > 1 ? prev.filter((id) => id !== instId) : prev;
      }
      return [...prev, instId];
    });
  };

  const handleSubmitRfp = (e: FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim() || !phone.trim()) return;

    const pickedNames = B2B_PARTNER_RATE_CARDS.filter((c) =>
      selectedSchoolIds.includes(c.institutionId)
    ).map((c) => c.shortName);

    const newReq: B2BTrainingRequest = {
      id: `b2b-${Date.now()}`,
      companyName: companyName.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      topicId: selectedTopic.id,
      topicTitle: selectedTopic.title,
      headcount,
      durationDays,
      format,
      city,
      selectedInstitutionIds: selectedSchoolIds,
      selectedInstitutionNames: pickedNames,
      estimatedTotalVnd: avgEstimatedVnd,
      note: note.trim(),
      status: 'Mới tiếp nhận',
      createdAt: new Date().toLocaleDateString('vi-VN'),
    };

    onSubmitRequest(newReq);
    setSubmittedNotice(
      `Đã gửi yêu cầu báo giá chính thức tới ${pickedNames.join(', ')} cho ${companyName.trim()}. Bộ phận Đào tạo Doanh nghiệp sẽ gửi đề cương chi tiết trong 4 giờ làm việc.`
    );
    setCompanyName('');
    setContactName('');
    setPhone('');
    setEmail('');
    setNote('');
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] bg-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0B3B8C] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#DC2626]" />
              Đào tạo Doanh nghiệp (B2B In-house) &amp; Báo giá Tự động
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 text-balance">
              Ước tính ngân sách đào tạo đội ngũ &amp; so sánh báo giá nhiều trường cùng lúc
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
              Dành cho phòng Nhân sự (HR/L&amp;D) và Ban Giám đốc: cấu hình quy mô nhân sự, so sánh chi phí đầu người minh bạch và gửi yêu cầu thiết kế chương trình riêng chỉ trong 1 phút.
            </p>
          </div>

          <div className="text-left lg:text-right tabular-nums shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#E2E8F0]">
            <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
              Ngân sách ước tính trung bình
            </div>
            <div className="font-serif text-2xl sm:text-3xl font-bold text-[#0B3B8C]">
              {formatVnd(avgEstimatedVnd)}
            </div>
            <div className="text-xs text-[#DC2626] font-medium">
              ~{formatVnd(Math.round(avgEstimatedVnd / headcount))} / nhân sự
              {volumeDiscount < 1 ? ` · Đã giảm ${Math.round((1 - volumeDiscount) * 100)}% nhóm lớn` : ''}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Interactive Configurator + Multi-School Comparison */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-4 sm:p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B3B8C]">
                <Calculator className="w-4 h-4" />
                1. Cấu hình nhu cầu đào tạo
              </div>

              <div>
                <label
                  htmlFor="b2b-topic"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  Chuyên đề đào tạo trọng tâm
                </label>
                <select
                  id="b2b-topic"
                  value={topicId}
                  onChange={(e) => {
                    const next = B2B_TRAINING_TOPICS.find((t) => t.id === e.target.value);
                    setTopicId(e.target.value);
                    if (next) setDurationDays(next.recommendedDays);
                  }}
                  className="w-full h-11 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0B3B8C] cursor-pointer"
                >
                  {B2B_TRAINING_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-[#475569] mt-1.5">{selectedTopic.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="b2b-headcount" className="font-semibold text-[#0F172A]">
                      Quy mô nhân sự tham gia
                    </label>
                    <span className="font-mono font-bold text-[#0B3B8C] tabular-nums">
                      {headcount} người
                    </span>
                  </div>
                  <input
                    id="b2b-headcount"
                    type="range"
                    min={15}
                    max={120}
                    step={5}
                    value={headcount}
                    onChange={(e) => setHeadcount(Number(e.target.value))}
                    className="w-full accent-[#0B3B8C] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums mt-0.5">
                    <span>15</span>
                    <span>35 (-7%)</span>
                    <span>60 (-12%)</span>
                    <span>120</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="b2b-days" className="font-semibold text-[#0F172A]">
                      Thời lượng chương trình
                    </label>
                    <span className="font-mono font-bold text-[#0B3B8C] tabular-nums">
                      {durationDays} ngày ({durationDays * 6} giờ)
                    </span>
                  </div>
                  <input
                    id="b2b-days"
                    type="range"
                    min={2}
                    max={6}
                    step={1}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-full accent-[#0B3B8C] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] tabular-nums mt-0.5">
                    <span>2 ngày</span>
                    <span>4 ngày</span>
                    <span>6 ngày</span>
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Hình thức tổ chức
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const active = format === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setFormat(opt.label)}
                        className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EEF4FF] border-[#0B3B8C] text-[#0B3B8C]'
                            : 'bg-white border-[#E2E8F0] text-[#334155] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-snug">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {opt.note}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deliverables summary */}
              <div className="pt-3 border-t border-[#E2E8F0]">
                <p className="text-xs font-semibold text-[#0F172A] mb-2">
                  Đầu ra cam kết trong gói đào tạo:
                </p>
                <ul className="space-y-1.5 text-xs text-[#334155]">
                  {selectedTopic.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Multi-School Auto Quote Comparison */}
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                  2. So sánh báo giá dự kiến từ 3 đơn vị đối tác
                </h3>
                <span className="text-xs text-[#64748B]">
                  Chọn trường muốn nhận hồ sơ năng lực
                </span>
              </div>

              <div className="space-y-3">
                {schoolQuotes.map((q) => {
                  const checked = selectedSchoolIds.includes(q.institutionId);
                  return (
                    <div
                      key={q.institutionId}
                      className={`p-4 rounded-xl border transition-colors ${
                        checked
                          ? 'bg-white border-[#0B3B8C] shadow-[0_2px_10px_-6px_rgba(11,59,140,0.2)]'
                          : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSchool(q.institutionId)}
                            aria-label={`Chọn báo giá từ ${q.institutionName}`}
                            className="mt-1 w-4 h-4 accent-[#0B3B8C] cursor-pointer"
                          />
                          <div>
                            <button
                              type="button"
                              onClick={() => onOpenSchoolSubpage(q.institutionId)}
                              className="font-serif text-base font-bold text-[#0F172A] hover:text-[#0B3B8C] text-left cursor-pointer"
                            >
                              {q.institutionName}
                            </button>
                            <p className="text-xs text-[#475569] mt-0.5">{q.strengths}</p>
                            <p className="text-[11px] text-[#64748B] mt-1">
                              {q.certificationNote} · Chuẩn bị {q.leadTimeDays} ngày · {q.classGroups} lớp
                            </p>
                          </div>
                        </div>

                        <div className="text-left sm:text-right pl-7 sm:pl-0 shrink-0 tabular-nums">
                          <div className="font-serif text-lg font-bold text-[#0B3B8C]">
                            {formatVnd(q.totalVnd)}
                          </div>
                          <div className="text-xs text-[#DC2626] font-semibold">
                            {formatVnd(q.perHeadVnd)} / học viên
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Formal RFP Submission Form + Recent Requests */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleSubmitRfp}
              className="p-5 bg-white border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                    Nhận đề cương &amp; Báo giá chính thức
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Đồng bộ trực tiếp tới Cổng Đối tác của {selectedSchoolIds.length} trường đã chọn
                  </p>
                </div>
                <FileSpreadsheet className="w-5 h-5 text-[#0B3B8C] shrink-0" />
              </div>

              {submittedNotice && (
                <div className="p-3 bg-[#EEF4FF] border border-[#BFDBFE] rounded-lg text-xs text-[#0B3B8C] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submittedNotice}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Tên doanh nghiệp / Đơn vị *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="VD: Công ty TNHH Công nghệ Minh Long"
                  className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Người phụ trách (HR/L&amp;D) *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Họ tên & chức danh"
                    className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Email công ty
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hr@doanhnghiep.vn"
                    className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                    Khu vực triển khai
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white cursor-pointer"
                  >
                    <option value="TP.HCM">TP.HCM</option>
                    <option value="Hà Nội">Hà Nội</option>
                    <option value="Đà Nẵng">Đà Nẵng</option>
                    <option value="Bình Dương / Đồng Nai">Bình Dương / Đồng Nai</option>
                    <option value="Toàn quốc (Online)">Toàn quốc (Online)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Yêu cầu tùy chỉnh đề cương / Lịch dự kiến
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Mong muốn dùng bộ số liệu bán hàng nội bộ của công ty, dạy cuối tuần..."
                  className="w-full p-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Gửi yêu cầu báo giá ({selectedSchoolIds.length} trường)
              </button>
            </form>

            {/* Recent B2B RFPs */}
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#0B3B8C]" />
                  Hồ sơ B2B đã gửi ({requests.length})
                </span>
                <span className="text-[11px] font-normal text-[#64748B]">
                  Lưu trữ tự động
                </span>
              </div>
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 bg-white border border-[#E2E8F0] rounded-lg text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">
                        {req.companyName}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#0B3B8C] shrink-0">
                        {req.status}
                      </span>
                    </div>
                    <p className="text-[#475569] mt-0.5 line-clamp-1">
                      {req.topicTitle}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                      {req.headcount} nhân sự · {req.durationDays} ngày · Dự toán{' '}
                      <strong className="text-[#0F172A]">
                        {formatVnd(req.estimatedTotalVnd)}
                      </strong>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
