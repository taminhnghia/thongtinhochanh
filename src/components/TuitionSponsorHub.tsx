import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatVnd } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface TuitionSponsorHubProps {
  courses: CourseWithDistance[];
  defaultLearnerName: string;
  onOpenCourseById: (courseId: string) => void;
}

export default function TuitionSponsorHub({
  courses,
  defaultLearnerName,
  onOpenCourseById,
}: TuitionSponsorHubProps) {
  const [query, setQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id || ''
  );

  // Installment state
  const [months, setMonths] = useState<3 | 6 | 9>(6);
  const [downPaymentPercent, setDownPaymentPercent] = useState<0 | 20>(0);
  const [installmentRequested, setInstallmentRequested] = useState(false);

  // Company sponsorship L&D proposal state
  const [employeeName, setEmployeeName] = useState(
    defaultLearnerName || 'Nguyễn Minh Anh'
  );
  const [jobTitle, setJobTitle] = useState('Chuyên viên Vận hành / Kinh doanh');
  const [managerName, setManagerName] = useState('Anh/Chị Trưởng phòng & Bộ phận HR/L&D');
  const [sponsorPercent, setSponsorPercent] = useState<50 | 70 | 100>(70);
  const [kpiBenefit, setKpiBenefit] = useState(
    'Tối ưu quy trình báo cáo tuần, giảm 30% thời gian xử lý dữ liệu thủ công và nâng hiệu suất dự án Q1–Q2/2027.'
  );
  const [copied, setCopied] = useState(false);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses.slice(0, 15);
    return courses
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.institution?.shortName || '').toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [courses, query]);

  const selectedCourse =
    courses.find((c) => c.id === selectedCourseId) || courses[0];

  const tuition = selectedCourse?.tuitionVnd || 0;
  const downPaymentVnd = Math.round((tuition * downPaymentPercent) / 100);
  const financedVnd = Math.max(0, tuition - downPaymentVnd);
  const monthlyPaymentVnd = Math.round(financedVnd / months);

  const companyShareVnd = Math.round((tuition * sponsorPercent) / 100);
  const employeeShareVnd = Math.max(0, tuition - companyShareVnd);

  const proposalText = useMemo(() => {
    if (!selectedCourse) return '';
    return [
      'ĐƠN ĐỀ XUẤT HỖ TRỢ KINH PHÍ ĐÀO TẠO (L&D SPONSORSHIP PROPOSAL)',
      '------------------------------------------------------------------',
      `Kính gửi: ${managerName}`,
      `Người đề xuất: ${employeeName} — Vị trí: ${jobTitle}`,
      '',
      '1. THÔNG TIN CHƯƠNG TRÌNH ĐÀO TẠO',
      `- Tên khóa học: ${selectedCourse.title} (${selectedCourse.code})`,
      `- Đơn vị đào tạo: ${selectedCourse.institution?.name || selectedCourse.campusName}`,
      `- Chứng chỉ / Văn bằng: ${selectedCourse.certificateName}`,
      `- Thời lượng & Lịch học: ${selectedCourse.duration} (${selectedCourse.scheduleText} — không ảnh hưởng giờ hành chính)`,
      `- Ngày khai giảng dự kiến: ${selectedCourse.startDate}`,
      '',
      '2. ĐỀ XUẤT KINH PHÍ ĐỒNG TÀI TRỢ',
      `- Tổng học phí niêm yết (có hóa đơn tài chính): ${formatVnd(tuition)}`,
      `- Đề xuất Công ty tài trợ (${sponsorPercent}%): ${formatVnd(companyShareVnd)}`,
      `- Phần cá nhân tự đóng (${100 - sponsorPercent}%): ${formatVnd(employeeShareVnd)}`,
      '',
      '3. GIÁ TRỊ ÁP DỤNG TRỰC TIẾP VÀO CÔNG VIỆC (KPI)',
      `- ${kpiBenefit}`,
      '- Cam kết hoàn thành đầy đủ buổi học, nộp bản sao chứng chỉ tốt nghiệp và chia sẻ tài liệu thực hành cho nhóm sau khóa học.',
      '',
      'Rất mong nhận được sự xem xét và phê duyệt từ Quý Công ty.',
      'Trân trọng cảm ơn!',
      `${employeeName}`,
    ].join('\n');
  }, [
    selectedCourse,
    managerName,
    employeeName,
    jobTitle,
    tuition,
    sponsorPercent,
    companyShareVnd,
    employeeShareVnd,
    kpiBenefit,
  ]);

  const handleCopyProposal = async () => {
    try {
      await navigator.clipboard.writeText(proposalText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadTxt = () => {
    if (!selectedCourse) return;
    const blob = new Blob([proposalText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `De-xuat-tai-tro-hoc-phi-${selectedCourse.code}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header + Course Selector */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B3B8C]">
                Giải pháp tài chính học tập · Không áp lực đóng 1 lần
              </div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
                Ví Trả góp Học phí 0% &amp; Tạo Đơn Xin Công ty Đồng tài trợ
              </h3>
            </div>
            {selectedCourse && (
              <button
                type="button"
                onClick={() => onOpenCourseById(selectedCourse.id)}
                className="self-start md:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
              >
                Xem chi tiết khóa đang chọn
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm nhanh khóa học muốn tính trả góp / xin tài trợ..."
                className="w-full h-10 pl-9 pr-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
              />
            </div>
            <div className="md:col-span-7">
              <select
                aria-label="Chọn khóa học tính học phí"
                value={selectedCourse?.id || ''}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setInstallmentRequested(false);
                }}
                className="w-full h-10 px-3 text-sm font-medium text-[#0F172A] border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
              >
                {filteredCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.institution?.shortName || c.city}] {c.title} — {formatVnd(c.tuitionVnd)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Two Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          {/* Left: 0% Installment Calculator */}
          <div className="lg:col-span-5 p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#0B3B8C]" />
              <h4 className="font-serif text-base font-bold text-[#0F172A]">
                1. Bảng tính Trả góp Học phí 0% lãi suất
              </h4>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-semibold text-[#334155] mb-1.5">
                  Kỳ hạn trả góp
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([3, 6, 9] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMonths(m)}
                      className={`h-9 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                        months === m
                          ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                          : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0B3B8C]'
                      }`}
                    >
                      {m} tháng
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#334155] mb-1.5">
                  Trả trước ban đầu
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {([0, 20] as const).map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDownPaymentPercent(pct)}
                      className={`h-9 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                        downPaymentPercent === pct
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F172A]'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2.5 tabular-nums">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>Học phí gốc niêm yết</span>
                <span className="font-mono font-semibold text-[#0F172A]">
                  {formatVnd(tuition)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>Trả trước ({downPaymentPercent}%)</span>
                <span className="font-mono font-semibold text-[#0F172A]">
                  {formatVnd(downPaymentVnd)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>Lãi suất chuyển đổi</span>
                <span className="font-mono font-bold text-[#0B3B8C]">0% / năm</span>
              </div>
              <div className="pt-2.5 border-t border-[#CBD5E1] flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  Góp mỗi tháng ({months} kỳ)
                </span>
                <span className="font-mono text-xl font-bold text-[#DC2626]">
                  {formatVnd(monthlyPaymentVnd)}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#64748B] leading-relaxed">
              Áp dụng cho thẻ tín dụng 28 ngân hàng (Vietcombank, Techcombank, VPBank, ACB, VIB, MB...) hoặc hỗ trợ chia 2 đợt đóng trực tiếp tại phòng ghi danh nhà trường.
            </p>

            <button
              type="button"
              onClick={() => setInstallmentRequested(true)}
              className="w-full min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B3B8C] hover:bg-[#082B66] rounded-md transition-colors cursor-pointer"
            >
              {installmentRequested
                ? 'Đã ghi nhận phương án Trả góp 0% cho khóa học này'
                : 'Giữ phương án Trả góp 0% cho hồ sơ của tôi'}
            </button>
          </div>

          {/* Right: Company L&D Sponsorship Proposal Generator */}
          <div className="lg:col-span-7 p-4 sm:p-6 bg-[#FAFBFD] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#DC2626]" />
                <h4 className="font-serif text-base font-bold text-[#0F172A]">
                  2. Trình tạo Đơn Đề xuất Công ty Đồng tài trợ (L&amp;D)
                </h4>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#64748B]">Mức xin tài trợ:</span>
                {([50, 70, 100] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setSponsorPercent(pct)}
                    className={`px-2 py-1 font-semibold rounded border cursor-pointer ${
                      sponsorPercent === pct
                        ? 'bg-[#DC2626] text-white border-[#DC2626]'
                        : 'bg-white text-[#334155] border-[#CBD5E1]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                placeholder="Họ tên nhân sự"
                className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
              />
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Vị trí công tác"
                className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
              />
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="Người nhận (Sếp / HR)"
                className="h-9 px-3 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
              />
            </div>

            <input
              type="text"
              value={kpiBenefit}
              onChange={(e) => setKpiBenefit(e.target.value)}
              placeholder="Giá trị KPI mang lại cho công ty sau khóa học..."
              className="w-full h-9 px-3 text-xs border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
            />

            <div className="bg-white border border-[#CBD5E1] rounded-lg overflow-hidden">
              <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <FileText className="w-3.5 h-3.5 text-[#0B3B8C]" />
                  Bản nháp Đơn gửi Quản lý / HR (Công ty hỗ trợ {formatVnd(companyShareVnd)})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyProposal}
                    className="px-2.5 py-1 text-xs font-semibold text-[#0B3B8C] hover:bg-[#EFF6FF] rounded cursor-pointer inline-flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Đã sao chép' : 'Sao chép'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded cursor-pointer inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải file .txt
                  </button>
                </div>
              </div>
              <pre className="p-3.5 text-[11px] sm:text-xs font-sans text-[#334155] whitespace-pre-wrap leading-relaxed max-h-[210px] overflow-y-auto">
                {proposalText}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
