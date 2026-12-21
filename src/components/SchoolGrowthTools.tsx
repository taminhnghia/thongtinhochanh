import {
  Award,
  BarChart3,
  CalendarPlus,
  CheckCircle2,
  Copy,
  Download,
  Kanban,
  Percent,
  Plus,
  QrCode,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Video,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { CATEGORY_GROUPS } from '../data/educationData';
import {
  CertificateRecord,
  CourseProgram,
  CourseRegistration,
  Institution,
  OnlineEventCategory,
  OnlineEventItem,
  RegistrationStatus,
  VoucherCampaign,
} from '../types/education';
import { formatVnd } from '../utils/distance';

export type SchoolToolSubTab = 'kanban' | 'vouchers' | 'analytics' | 'bulk' | 'certs_events';

interface SchoolGrowthToolsProps {
  institutions: Institution[];
  managedInstitutionId: string;
  courses: CourseProgram[];
  registrations: CourseRegistration[];
  vouchers: VoucherCampaign[];
  issuedCertificates: CertificateRecord[];
  onlineEvents: OnlineEventItem[];
  onUpdateRegistrationStatus: (regId: string, status: RegistrationStatus, staffNote: string) => Promise<void> | void;
  onAddVoucher: (voucher: VoucherCampaign) => void;
  onToggleVoucher: (voucherId: string) => void;
  onDeleteVoucher: (voucherId: string) => void;
  onBulkCreateCourses: (courses: CourseProgram[]) => Promise<void> | void;
  onIssueCertificate: (cert: CertificateRecord) => void;
  onCreateOnlineEvent: (ev: OnlineEventItem) => void;
  onOpenLiveStudio: (ev: OnlineEventItem, role: 'instructor' | 'learner') => void;
}

type KanbanStage = 'new' | 'contacted' | 'trial' | 'deposit' | 'enrolled';

const KANBAN_COLUMNS: { id: KanbanStage; label: string; accent: string; mapToStatus: RegistrationStatus }[] = [
  { id: 'new', label: '1. Mới đăng ký', accent: 'border-t-[#DC2626]', mapToStatus: 'new' },
  { id: 'contacted', label: '2. Đã tư vấn', accent: 'border-t-[#0B3B8C]', mapToStatus: 'contacted' },
  { id: 'trial', label: '3. Hẹn test / Học thử', accent: 'border-t-[#D97706]', mapToStatus: 'contacted' },
  { id: 'deposit', label: '4. Đã cọc VietQR', accent: 'border-t-[#0284C7]', mapToStatus: 'contacted' },
  { id: 'enrolled', label: '5. Đã nhập học', accent: 'border-t-[#15803D]', mapToStatus: 'enrolled' },
];

const DISTRICT_DEMAND_HEATMAP = [
  { district: 'Quận 1 & Quận 3', searches: 1420, supply: 14, gap: 'Ổn định' },
  { district: 'TP. Thủ Đức (Khu Công nghệ cao)', searches: 1180, supply: 4, gap: 'Thiếu lớp tối' },
  { district: 'Quận Bình Thạnh & Phú Nhuận', searches: 960, supply: 5, gap: 'Nhu cầu cao' },
  { district: 'Quận 7 (Phú Mỹ Hưng)', searches: 840, supply: 3, gap: 'Rất thiếu lớp B2B/IELTS' },
  { district: 'Quận Cầu Giấy (Hà Nội)', searches: 1090, supply: 6, gap: 'Cần thêm lớp Data/AI' },
];

const UNMET_KEYWORDS = [
  { keyword: 'Sales B2B công nghệ buổi tối', monthlySearches: 640, matchingCourses: 1, opportunity: 'Rất cao' },
  { keyword: 'AI tự động hóa cho Hành chính - Nhân sự', monthlySearches: 590, matchingCourses: 2, opportunity: 'Rất cao' },
  { keyword: 'IELTS cấp tốc cuối tuần Quận 7', monthlySearches: 480, matchingCourses: 1, opportunity: 'Cao' },
  { keyword: 'Power BI tài chính cho Kế toán trưởng', monthlySearches: 410, matchingCourses: 2, opportunity: 'Cao' },
];

const SAMPLE_CSV = `Tên khóa học,Mã lớp,Ngày khai giảng,Học phí VND,Lịch học,Hình thức
Quản trị Bán hàng B2B Công nghệ (Khóa mới),UEH-B2B-27,2027-01-20,6800000,Tối T2-T4-T6 (18:30-21:00),offline
AI Thực chiến cho Quản lý Vận hành,KHTN-AI-27,2027-01-25,3900000,Thứ 7 & CN (08:30-11:30),online`;

export default function SchoolGrowthTools({
  institutions,
  managedInstitutionId,
  courses,
  registrations,
  vouchers,
  issuedCertificates,
  onlineEvents,
  onUpdateRegistrationStatus,
  onAddVoucher,
  onToggleVoucher,
  onDeleteVoucher,
  onBulkCreateCourses,
  onIssueCertificate,
  onCreateOnlineEvent,
  onOpenLiveStudio,
}: SchoolGrowthToolsProps) {
  const [subTab, setSubTab] = useState<SchoolToolSubTab>('kanban');
  const [notice, setNotice] = useState('');

  // Kanban local extended stage mapping (overlays on Firestore status)
  const [kanbanOverrides, setKanbanOverrides] = useState<Record<string, KanbanStage>>({});

  // Voucher form
  const defaultInstId = managedInstitutionId || institutions[0]?.id || 'ueh';
  const [vcInstId, setVcInstId] = useState(defaultInstId);
  const [vcCode, setVcCode] = useState('');
  const [vcTitle, setVcTitle] = useState('');
  const [vcType, setVcType] = useState<VoucherCampaign['type']>('early-bird');
  const [vcDiscount, setVcDiscount] = useState('15');
  const [vcMaxUses, setVcMaxUses] = useState('50');
  const [vcExpires, setVcExpires] = useState('2027-03-31');

  // Bulk CSV & Clone state
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [bulkInstId, setBulkInstId] = useState(defaultInstId);
  const [importing, setImporting] = useState(false);

  // e-Certificate Issuer form
  const [certHolder, setCertHolder] = useState('');
  const [certCourse, setCertCourse] = useState(courses[0]?.title || 'Chuyên viên Phân tích Dữ liệu & Power BI');
  const [certInstId, setCertInstId] = useState(defaultInstId);
  const [certGrade, setCertGrade] = useState('Xuất sắc');

  // Online Event Creator form
  const [evTitle, setEvTitle] = useState('');
  const [evCat, setEvCat] = useState<OnlineEventCategory>('trial-class');
  const [evSpeaker, setEvSpeaker] = useState('');
  const [evDate, setEvDate] = useState('2027-01-12');
  const [evTime, setEvTime] = useState('19:30 – 21:00');
  const [evFee, setEvFee] = useState('0');
  const [evSummary, setEvSummary] = useState('');

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const getLeadStage = (reg: CourseRegistration): KanbanStage => {
    if (kanbanOverrides[reg.id]) return kanbanOverrides[reg.id];
    if (reg.status === 'enrolled') return 'enrolled';
    if (reg.staffNote.includes('[Cọc VietQR]')) return 'deposit';
    if (reg.staffNote.includes('[Học thử]') || reg.note.includes('[Học thử 1 buổi]')) return 'trial';
    if (reg.status === 'contacted') return 'contacted';
    return 'new';
  };

  const handleMoveLead = async (reg: CourseRegistration, nextStage: KanbanStage) => {
    setKanbanOverrides((prev) => ({ ...prev, [reg.id]: nextStage }));
    const col = KANBAN_COLUMNS.find((c) => c.id === nextStage)!;
    const tag =
      nextStage === 'trial'
        ? '[Học thử]'
        : nextStage === 'deposit'
        ? '[Cọc VietQR]'
        : '';
    const cleanedNote = reg.staffNote.replace(/\[(Học thử|Cọc VietQR)\]\s*/g, '').trim();
    const nextNote = tag ? `${tag} ${cleanedNote}`.trim() : cleanedNote;
    await onUpdateRegistrationStatus(reg.id, col.mapToStatus, nextNote);
    flashNotice(`Đã chuyển hồ sơ ${reg.learnerName} sang cột “${col.label}”.`);
  };

  const handleCreateVoucher = (e: FormEvent) => {
    e.preventDefault();
    if (!vcCode.trim() || !vcTitle.trim()) return;
    const inst = institutions.find((i) => i.id === vcInstId) || institutions[0];
    onAddVoucher({
      id: `vc-${Date.now()}`,
      code: vcCode.trim().toUpperCase().replace(/\s+/g, ''),
      institutionId: inst?.id || 'ueh',
      institutionName: inst?.name || 'Đơn vị đào tạo',
      title: vcTitle.trim(),
      type: vcType,
      discountPercent: Math.min(50, Math.max(5, Number(vcDiscount) || 10)),
      maxUses: Math.max(1, Number(vcMaxUses) || 50),
      usedCount: 0,
      expiresAt: vcExpires,
      active: true,
    });
    setVcCode('');
    setVcTitle('');
    flashNotice('Đã phát hành mã học bổng / Voucher mới lên cổng công khai!');
  };

  const parsedCsvRows = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    return lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      return {
        title: cols[0] || '',
        code: cols[1] || `KH-${Math.floor(1000 + Math.random() * 9000)}`,
        startDate: cols[2] || '2027-01-20',
        tuitionVnd: Number(cols[3]) || 3500000,
        scheduleText: cols[4] || 'Tối T2-T4-T6 (18:30 – 21:00)',
        isOnline: (cols[5] || '').toLowerCase().includes('online'),
      };
    }).filter((r) => r.title.length > 2);
  }, [csvText]);

  const handleImportCsv = async () => {
    if (parsedCsvRows.length === 0) return;
    setImporting(true);
    const inst = institutions.find((i) => i.id === bulkInstId) || institutions[0];
    const newCourses: CourseProgram[] = parsedCsvRows.map((row, idx) => ({
      id: `bulk-${Date.now()}-${idx}`,
      title: row.title,
      code: row.code,
      institutionId: inst?.id || 'ueh',
      categoryId: CATEGORY_GROUPS[0].id,
      subcategory: CATEGORY_GROUPS[0].subcategories[0],
      programType: 'chuyen-de',
      trainingSystem: 'Khóa chuyên đề',
      certificateName: `Chứng nhận hoàn thành ${inst?.shortName || 'Đào tạo'}`,
      startDate: row.startDate,
      scheduleText: row.scheduleText,
      timeSlot: row.scheduleText.toLowerCase().includes('t7') ? 'Cuối tuần' : 'Tối',
      duration: '08 tuần',
      tuitionVnd: row.tuitionVnd,
      targetAudience: 'Người đi làm & sinh viên năm cuối',
      summary: `Lớp khai giảng đợt mới nhập hàng loạt bởi ${inst?.name || 'nhà trường'}.`,
      modules: [
        'Học phần 1: Nền tảng & phân tích tình huống thực tế',
        'Học phần 2: Thực hành công cụ chuyên sâu & dự án cuối khóa',
      ],
      campusName: row.isOnline ? 'Lớp học trực tuyến' : inst?.shortName || 'Cơ sở chính',
      address: row.isOnline ? 'Trực tuyến qua Phòng Live TTHH' : inst?.address || 'TP.HCM',
      district: inst?.district || 'Quận 1',
      city: inst?.city || 'TP.HCM',
      lat: inst?.lat || 10.7769,
      lng: inst?.lng || 106.7009,
      isOnline: row.isOnline,
      views: 0,
      rating: 0,
      seatsLeft: 0,
      postedDate: new Date().toISOString().slice(0, 10),
      approvalStatus: 'pending',
    }));
    await onBulkCreateCourses(newCourses);
    setImporting(false);
    flashNotice(`Đã nhập & xuất bản thành công ${newCourses.length} khóa học mới từ bảng CSV!`);
  };

  const handleCloneCourse = async (source: CourseProgram) => {
    const cloned: CourseProgram = {
      ...source,
      id: `clone-${Date.now()}`,
      code: `${source.code}-K2`,
      title: `${source.title} (Đợt khai giảng tiếp theo)`,
      startDate: '2027-02-10',
      seatsLeft: 0,
      views: 0,
      rating: 0,
      postedDate: new Date().toISOString().slice(0, 10),
      approvalStatus: 'pending',
    };
    await onBulkCreateCourses([cloned]);
    flashNotice(`Đã nhân bản nhanh khóa “${cloned.title}”!`);
  };

  const handleIssueNewCert = (e: FormEvent) => {
    e.preventDefault();
    if (!certHolder.trim() || !certCourse.trim()) return;
    const inst = institutions.find((i) => i.id === certInstId) || institutions[0];
    const code = `TTHH-${(inst?.monogram || 'EDU').toUpperCase()}-2027-${Math.floor(1000 + Math.random() * 9000)}`;
    const today = new Date();
    const issueDate = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    onIssueCertificate({
      code,
      holderName: certHolder.trim(),
      courseTitle: certCourse.trim(),
      institutionShortName: inst?.shortName || 'Đối tác',
      issueDate,
      grade: certGrade,
      status: 'Hợp lệ',
    });
    setCertHolder('');
    flashNotice(`Đã cấp chứng chỉ số QR mã ${code} — có thể tra cứu xác thực ngay lập tức!`);
  };

  const handlePublishEvent = (e: FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evSpeaker.trim()) return;
    const inst = institutions.find((i) => i.id === defaultInstId) || institutions[0];
    const created: OnlineEventItem = {
      id: `ev-cms-${Date.now()}`,
      title: evTitle.trim(),
      category: evCat,
      institutionId: inst?.id || 'ueh',
      institutionName: inst?.name || 'Đơn vị đào tạo',
      speakerName: evSpeaker.trim(),
      speakerRole: `Giảng viên đại diện ${inst?.shortName || ''}`,
      date: evDate,
      timeRange: evTime,
      platform: 'Phòng Live TTHH',
      feeVnd: Math.max(0, Number(evFee) || 0),
      seatsLeft: 50,
      registeredCount: 1,
      isLiveNow: true,
      summary:
        evSummary.trim() ||
        'Buổi học & giao lưu trực tuyến tương tác trực tiếp cùng giảng viên và ban tuyển sinh.',
      agenda: [
        'Phần 1: Chia sẻ kiến thức trọng tâm & xu hướng thị trường 2027',
        'Phần 2: Thực hành tương tác trên bảng trắng trực tuyến',
        'Phần 3: Giải đáp hồ sơ & tặng ưu đãi học phí cho người tham dự',
      ],
      relatedCategoryId: CATEGORY_GROUPS[0].id,
    };
    onCreateOnlineEvent(created);
    setEvTitle('');
    setEvSpeaker('');
    setEvSummary('');
    flashNotice('Đã tạo sự kiện Online mới! Sự kiện đã hiển thị ngay trên trang công khai.');
  };

  const downloadCsvTemplate = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau-nhap-lich-khai-giang.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar */}
      <div className="bg-white border border-[#E2E8F0] p-4 space-y-3">
        <div>
          <p className="text-xs font-semibold text-[#DC2626]">
            Bộ công cụ Tăng trưởng Tuyển sinh &amp; Vận hành dành cho Nhà trường
          </p>
          <h2 className="font-serif text-xl font-bold text-[#0F172A]">
            Mini-CRM Kanban · Voucher Học bổng · Báo cáo Nhu cầu · Nhập CSV &amp; Cấp Chứng chỉ QR
          </h2>
        </div>

        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 p-1 bg-[#EEF2F7] rounded-md overflow-x-auto">
          {[
            { id: 'kanban', label: 'Phễu CRM Kanban', icon: Kanban },
            { id: 'vouchers', label: `Học bổng & Voucher (${vouchers.length})`, icon: Tag },
            { id: 'analytics', label: 'Báo cáo & Bản đồ nhiệt', icon: BarChart3 },
            { id: 'bulk', label: 'Nhập CSV & Nhân bản lớp', icon: Upload },
            { id: 'certs_events', label: 'Chứng chỉ QR & Sự kiện Live', icon: QrCode },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as SchoolToolSubTab)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0B3B8C] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-medium text-[#15803D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}
      </div>

      {/* ====================================================================
          1. KANBAN MINI-CRM PIPELINE
         ==================================================================== */}
      {subTab === 'kanban' && (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 min-w-[920px]">
            {KANBAN_COLUMNS.map((col, colIdx) => {
              const colLeads = registrations.filter(
                (r) => r.status !== 'cancelled' && getLeadStage(r) === col.id
              );
              return (
                <div
                  key={col.id}
                  className={`bg-[#F8FAFC] border border-[#E2E8F0] border-t-[3px] ${col.accent} p-3 flex flex-col gap-2.5 min-h-[320px]`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] pb-2 border-b border-[#E2E8F0]">
                    <span>{col.label}</span>
                    <span className="font-mono text-[#0B3B8C] tabular-nums">
                      {colLeads.length}
                    </span>
                  </div>

                  {colLeads.length === 0 ? (
                    <p className="text-[11px] text-[#94A3B8] italic py-4 text-center">
                      Chưa có hồ sơ
                    </p>
                  ) : (
                    colLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="bg-white border border-[#E2E8F0] p-2.5 space-y-1.5 text-xs shadow-2xs"
                      >
                        <div className="font-semibold text-[#0F172A]">{lead.learnerName}</div>
                        <div className="font-mono text-[11px] text-[#0B3B8C]">{lead.phone}</div>
                        <p className="text-[11px] text-[#475569] line-clamp-2">
                          {lead.courseTitle}
                        </p>
                        {lead.note && (
                          <p className="text-[11px] text-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 rounded">
                            {lead.note}
                          </p>
                        )}
                        <div className="pt-1.5 border-t border-[#E2E8F0] flex items-center justify-between gap-1">
                          {colIdx > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleMoveLead(lead, KANBAN_COLUMNS[colIdx - 1].id)
                              }
                              className="text-[11px] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                            >
                              &larr; Lùi
                            </button>
                          ) : (
                            <span />
                          )}
                          {colIdx < KANBAN_COLUMNS.length - 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                handleMoveLead(lead, KANBAN_COLUMNS[colIdx + 1].id)
                              }
                              className="text-[11px] font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                            >
                              Chuyển bước &rarr;
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          2. VOUCHERS, SCHOLARSHIPS & EARLY BIRD CAMPAIGNS
         ==================================================================== */}
      {subTab === 'vouchers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateVoucher}
            className="lg:col-span-5 bg-white border border-[#E2E8F0] p-4 space-y-3 text-xs"
          >
            <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#DC2626]" />
              Phát hành Mã Học bổng / Voucher mới
            </h3>

            <div>
              <label className="block font-medium text-[#334155] mb-1">Đơn vị áp dụng</label>
              <select
                value={vcInstId}
                onChange={(e) => setVcInstId(e.target.value)}
                disabled={Boolean(managedInstitutionId)}
                className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-[#334155] mb-1">Mã Voucher *</label>
                <input
                  required
                  type="text"
                  value={vcCode}
                  onChange={(e) => setVcCode(e.target.value)}
                  placeholder="VD: XUAN2027"
                  className="w-full h-10 px-2.5 font-mono uppercase bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                />
              </div>
              <div>
                <label className="block font-medium text-[#334155] mb-1">Loại ưu đãi</label>
                <select
                  value={vcType}
                  onChange={(e) => setVcType(e.target.value as VoucherCampaign['type'])}
                  className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                >
                  <option value="early-bird">Đăng ký sớm (Early Bird)</option>
                  <option value="group">Ưu đãi nhóm</option>
                  <option value="scholarship">Học bổng khuyến học</option>
                  <option value="b2b">Đào tạo doanh nghiệp B2B</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#334155] mb-1">Tên chương trình *</label>
              <input
                required
                type="text"
                value={vcTitle}
                onChange={(e) => setVcTitle(e.target.value)}
                placeholder="VD: Học bổng 15% cho người chuyển ngành"
                className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-medium text-[#334155] mb-1">Giảm (%)</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={vcDiscount}
                  onChange={(e) => setVcDiscount(e.target.value)}
                  className="w-full h-10 px-2.5 font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                />
              </div>
              <div>
                <label className="block font-medium text-[#334155] mb-1">Số suất</label>
                <input
                  type="number"
                  min={1}
                  value={vcMaxUses}
                  onChange={(e) => setVcMaxUses(e.target.value)}
                  className="w-full h-10 px-2.5 font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                />
              </div>
              <div>
                <label className="block font-medium text-[#334155] mb-1">Hết hạn</label>
                <input
                  type="date"
                  value={vcExpires}
                  onChange={(e) => setVcExpires(e.target.value)}
                  className="w-full h-10 px-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[40px] font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded cursor-pointer"
            >
              Phát hành mã ưu đãi ngay
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {vouchers.map((v) => (
              <div
                key={v.id}
                className="bg-white border border-[#E2E8F0] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0B3B8C]">{v.code}</span>
                    <span className="inline-flex items-center gap-0.5 font-mono font-bold text-[#DC2626]">
                      <Percent className="w-3 h-3" />
                      -{v.discountPercent}%
                    </span>
                    <span
                      className={`font-semibold ${
                        v.active ? 'text-[#15803D]' : 'text-[#64748B]'
                      }`}
                    >
                      · {v.active ? 'Đang chạy' : 'Tạm dừng'}
                    </span>
                  </div>
                  <p className="font-semibold text-[#0F172A] mt-0.5">{v.title}</p>
                  <p className="text-[#64748B] tabular-nums">
                    {v.institutionName} · Đã dùng {v.usedCount}/{v.maxUses} · Hạn {v.expiresAt}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleVoucher(v.id)}
                    className="px-2.5 py-1.5 border border-[#CBD5E1] rounded font-semibold text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    {v.active ? 'Tạm dừng' : 'Kích hoạt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteVoucher(v.id)}
                    aria-label="Xóa voucher"
                    className="p-1.5 text-[#DC2626] hover:bg-[#FEF2F2] rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          3. DEMAND HEATMAP & CONVERSION ANALYTICS
         ==================================================================== */}
      {subTab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="bg-white border border-[#E2E8F0] p-4">
              <div className="text-xs text-[#64748B]">Tổng lượt xem khóa học (đo thật)</div>
              <div className="font-mono text-2xl font-bold text-[#0B3B8C] mt-1">
                {(() => {
                  const realViews = courses.reduce((s, c) => s + (c.viewEventCount || 0), 0);
                  return realViews > 0 ? realViews.toLocaleString('vi-VN') : 'Chưa đo';
                })()}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Chỉ hiển thị khi có sự kiện xem thật
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] p-4">
              <div className="text-xs text-[#64748B]">Tỷ lệ chuyển đổi đăng ký</div>
              <div className="font-mono text-2xl font-bold text-[#0F172A] mt-1">Chưa đo</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Cần tích hợp đo lường chuyển đổi thực tế
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] p-4">
              <div className="text-xs text-[#64748B]">Hồ sơ tuyển sinh trong phễu</div>
              <div className="font-mono text-2xl font-bold text-[#0F172A] mt-1">
                {registrations.length}
              </div>
              <div className="text-[11px] text-[#0B3B8C] mt-0.5">
                {registrations.filter((r) => r.status === 'enrolled').length} đã nhập học
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] p-4">
              <div className="text-xs text-[#64748B]">Sự kiện &amp; Lớp Online</div>
              <div className="font-mono text-2xl font-bold text-[#15803D] mt-1">
                {onlineEvents.reduce((s, e) => s + e.registeredCount, 0)}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                Lượt giữ chỗ sự kiện Live
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-[#E2E8F0] p-4 space-y-3">
              <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#DC2626]" />
                Bản đồ nhiệt Nhu cầu tìm kiếm theo Quận / Khu vực
              </h3>
              <div className="space-y-3 text-xs">
                {DISTRICT_DEMAND_HEATMAP.map((row) => {
                  const pct = Math.min(100, Math.round((row.searches / 1500) * 100));
                  return (
                    <div key={row.district} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F172A]">{row.district}</span>
                        <span className="font-mono text-[#0B3B8C] tabular-nums">
                          {row.searches} lượt tìm · {row.supply} lớp ({row.gap})
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#EEF2F7] rounded overflow-hidden">
                        <div
                          className="h-full bg-[#0B3B8C]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] p-4 space-y-3">
              <h3 className="font-serif text-base font-bold text-[#0F172A]">
                Từ khóa học viên đang tìm nhiều nhưng trường chưa mở đủ lớp
              </h3>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                    <th className="py-2 pr-2">Từ khóa tìm kiếm</th>
                    <th className="py-2 px-2 text-right">Lượt tìm/tháng</th>
                    <th className="py-2 pl-2 text-right">Cơ hội mở lớp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] tabular-nums">
                  {UNMET_KEYWORDS.map((kw) => (
                    <tr key={kw.keyword}>
                      <td className="py-2.5 pr-2 font-medium text-[#0F172A]">
                        {kw.keyword}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-[#0B3B8C] font-semibold">
                        {kw.monthlySearches}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-[#DC2626]">
                        {kw.opportunity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          4. BULK CSV IMPORT & 1-CLICK COURSE CLONING
         ==================================================================== */}
      {subTab === 'bulk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-[#0F172A]">
                Nhập lịch khai giảng hàng loạt từ Excel / CSV
              </h3>
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="inline-flex items-center gap-1 text-[#0B3B8C] font-semibold hover:underline cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Tải file mẫu (.csv)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="font-medium text-[#334155]">Trường đăng tải:</label>
              <select
                value={bulkInstId}
                onChange={(e) => setBulkInstId(e.target.value)}
                disabled={Boolean(managedInstitutionId)}
                className="h-9 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
              >
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full p-3 font-mono text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#475569] tabular-nums">
                Đã nhận diện hợp lệ: <strong>{parsedCsvRows.length}</strong> khóa học mới
              </span>
              <button
                type="button"
                disabled={importing || parsedCsvRows.length === 0}
                onClick={handleImportCsv}
                className="min-h-[40px] px-4 py-2 font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] disabled:opacity-40 rounded cursor-pointer"
              >
                {importing
                  ? 'Đang xuất bản...'
                  : `Xuất bản hàng loạt (${parsedCsvRows.length} lớp)`}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] p-4 space-y-3 text-xs">
            <h3 className="font-serif text-base font-bold text-[#0F172A]">
              Nhân bản nhanh khóa học cho đợt khai giảng kế tiếp
            </h3>
            <div className="space-y-2 max-h-[260px] overflow-y-auto">
              {courses.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] truncate">{c.title}</div>
                    <div className="text-[#64748B] tabular-nums">
                      {c.code} · {formatVnd(c.tuitionVnd)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCloneCourse(c)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-[#0B3B8C] bg-white border border-[#BFDBFE] rounded hover:bg-[#EEF4FF] shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Nhân bản
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. DIGITAL e-CERTIFICATE QR ISSUER + ONLINE EVENT PUBLISHER
         ==================================================================== */}
      {subTab === 'certs_events' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Issue Digital QR Certificates */}
          <div className="bg-white border border-[#E2E8F0] p-4 space-y-4 text-xs">
            <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#0B3B8C]" />
              Cấp Chứng chỉ số QR (Đồng bộ Tra cứu công khai)
            </h3>

            <form onSubmit={handleIssueNewCert} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-[#334155] mb-1">
                    Họ tên học viên tốt nghiệp *
                  </label>
                  <input
                    required
                    type="text"
                    value={certHolder}
                    onChange={(e) => setCertHolder(e.target.value)}
                    placeholder="Trần Minh Khoa"
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#334155] mb-1">Xếp loại</label>
                  <select
                    value={certGrade}
                    onChange={(e) => setCertGrade(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  >
                    <option value="Xuất sắc">Xuất sắc</option>
                    <option value="Giỏi">Giỏi</option>
                    <option value="Khá">Khá</option>
                    <option value="Hoàn thành">Hoàn thành</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#334155] mb-1">Tên khóa học *</label>
                <input
                  required
                  type="text"
                  value={certCourse}
                  onChange={(e) => setCertCourse(e.target.value)}
                  className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                />
              </div>

              <div>
                <label className="block font-medium text-[#334155] mb-1">Đơn vị cấp</label>
                <select
                  value={certInstId}
                  onChange={(e) => setCertInstId(e.target.value)}
                  disabled={Boolean(managedInstitutionId)}
                  className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                >
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full min-h-[40px] font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded cursor-pointer"
              >
                Cấp mã Chứng chỉ QR mới
              </button>
            </form>

            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <div className="font-semibold text-[#475569]">
                Chứng chỉ vừa cấp ({issuedCertificates.length})
              </div>
              {issuedCertificates.slice(0, 4).map((c) => (
                <div
                  key={c.code}
                  className="p-2.5 bg-[#F7F9FC] border border-[#E2E8F0] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-mono font-bold text-[#0B3B8C]">{c.code}</div>
                    <div className="text-[#0F172A] font-medium">
                      {c.holderName} · {c.grade}
                    </div>
                  </div>
                  <span className="text-[11px] text-[#15803D] font-semibold">{c.issueDate}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Create Online Event / Webinar + Launch Instructor Live Room */}
          <div className="bg-white border border-[#E2E8F0] p-4 space-y-4 text-xs">
            <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
              <CalendarPlus className="w-4 h-4 text-[#DC2626]" />
              Tạo Sự kiện Online / Lớp học thử &amp; Mở Phòng Live
            </h3>

            <form onSubmit={handlePublishEvent} className="space-y-2.5">
              <div>
                <label className="block font-medium text-[#334155] mb-1">
                  Tên sự kiện / Lớp học Online *
                </label>
                <input
                  required
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="VD: Lớp học thử Phân tích Dữ liệu bán hàng bằng Power BI"
                  className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-[#334155] mb-1">Loại hình</label>
                  <select
                    value={evCat}
                    onChange={(e) => setEvCat(e.target.value as OnlineEventCategory)}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  >
                    <option value="trial-class">Lớp học thử Online</option>
                    <option value="workshop">Workshop thực chiến</option>
                    <option value="online-course">Khóa học Online trực tiếp</option>
                    <option value="webinar">Hội thảo Tuyển sinh</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#334155] mb-1">
                    Giảng viên / Diễn giả *
                  </label>
                  <input
                    required
                    type="text"
                    value={evSpeaker}
                    onChange={(e) => setEvSpeaker(e.target.value)}
                    placeholder="ThS. Nguyễn Minh Quang"
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-[#334155] mb-1">Ngày diễn ra</label>
                  <input
                    type="date"
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="w-full h-10 px-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#334155] mb-1">Khung giờ</label>
                  <input
                    type="text"
                    value={evTime}
                    onChange={(e) => setEvTime(e.target.value)}
                    className="w-full h-10 px-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#334155] mb-1">Phí (0 = Free)</label>
                  <input
                    type="number"
                    min={0}
                    value={evFee}
                    onChange={(e) => setEvFee(e.target.value)}
                    className="w-full h-10 px-2 font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
              </div>

              <input
                type="text"
                value={evSummary}
                onChange={(e) => setEvSummary(e.target.value)}
                placeholder="Mô tả ngắn nội dung buổi học trực tuyến..."
                className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
              />

              <button
                type="submit"
                className="w-full min-h-[40px] font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded cursor-pointer"
              >
                Đăng sự kiện Online lên Cổng thông tin
              </button>
            </form>

            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <div className="font-semibold text-[#475569]">
                Mở nhanh Phòng dạy tương tác (Chế độ Giảng viên)
              </div>
              {onlineEvents.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 bg-[#F7F9FC] border border-[#E2E8F0] flex items-center justify-between gap-2"
                >
                  <span className="font-medium text-[#0F172A] truncate">{ev.title}</span>
                  <button
                    type="button"
                    onClick={() => onOpenLiveStudio(ev, 'instructor')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded shrink-0 cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Dạy Live
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
