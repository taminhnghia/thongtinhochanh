import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Car,
  CheckCircle2,
  LayoutDashboard,
  Lock,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ADMIN_DIVISIONS } from '../data/adminDivisions';
import {
  loadDrivingPracticeForInstitutionRepo,
  loadPartnerApplicationsRepo,
  manageDrivingPracticeByCenterRepo,
  submitPartnerApplicationRepo,
  type DrivingPracticeRecordV13,
} from '../services/connectedMarketplaceService';
import type { PartnerMonetizationTier } from '../types/v7Types';
import type {
  ConnectedPartnerApplication,
  DataSyncStatus,
  ExtendedPartnerType,
  PartnerApplicationStatus,
  PartnerCrmStage,
  StorageMode,
} from '../types/v8Types';
import { formatVnDisplayDate } from '../utils/vnDateTime';
import { useLanguage } from '../i18n/LanguageContext';
import EducationBookingEnginePanel from './EducationBookingEnginePanel';

interface PartnerPortalHubProps {
  userUid: string | null;
  managedInstitutionId?: string | null;
  onBackToPortal: () => void;
  onOpenStorefront: () => void;
  onOpenCms?: () => void;
}

const PARTNER_TIERS: PartnerMonetizationTier[] = [
  {
    id: 'partner_basic',
    name: 'Partner Basic',
    target: 'Giảng viên, gia sư, trung tâm quy mô nhỏ',
    sandboxFeeNote: 'Sandbox — 0đ (chưa bật thu phí)',
    entitlements: [
      'Hồ sơ cơ sở & xác minh pháp lý cơ bản',
      'Đăng tối đa 5 khóa học / 1 chi nhánh',
      'Tiếp nhận yêu cầu tư vấn & CRM cơ bản',
    ],
    billingActive: false,
  },
  {
    id: 'partner_pro',
    name: 'Partner Pro',
    target: 'Trung tâm ngoại ngữ, lái xe, trường nghề',
    sandboxFeeNote: 'Sandbox — chưa kích hoạt thanh toán',
    entitlements: [
      'Quản lý đa chi nhánh, giảng viên & lịch thực hành',
      'Gửi đề xuất báo giá trên Sàn Nhu cầu Học tập',
      'Báo cáo hiệu quả tuyển sinh & quản lý ưu đãi',
    ],
    billingActive: false,
  },
  {
    id: 'partner_enterprise',
    name: 'Partner Enterprise',
    target: 'Trường đại học, chuỗi đào tạo & doanh nghiệp',
    sandboxFeeNote: 'Sandbox — hợp đồng triển khai sau khi phê duyệt',
    entitlements: [
      'Multi-tenant phân quyền nhiều vai trò (RBAC)',
      'Đấu nối NEXO ERP / ViecAI (chờ đồng ý dữ liệu)',
      'Gian hàng chính thức & API quản trị tuyển sinh',
    ],
    billingActive: false,
  },
];

export const EXTENDED_PARTNER_TYPE_LABELS: Record<ExtendedPartnerType, string> = {
  university: 'Trường đại học',
  college: 'Trường cao đẳng',
  vocational_school: 'Trường nghề / Xưởng thực hành',
  language_center: 'Trung tâm ngoại ngữ',
  driving_center: 'Trung tâm đào tạo & sát hạch lái xe',
  professional_center: 'Trung tâm đào tạo nghiệp vụ',
  corporate_trainer: 'Doanh nghiệp đào tạo (B2B)',
  independent_instructor: 'Giảng viên độc lập',
  tutor: 'Gia sư cá nhân',
  online_provider: 'Đơn vị đào tạo Online',
  talent_center: 'Trung tâm năng khiếu / Nghệ thuật / Thể thao',
  safety_trainer: 'Đơn vị đào tạo an toàn bắt buộc',
  school: 'Trường học (Phổ thông / ĐH / CĐ)',
  instructor_tutor: 'Giảng viên / Gia sư',
};

const APP_STATUS_LABELS: Record<PartnerApplicationStatus, { label: string; cls: string }> = {
  submitted: { label: 'Đã tiếp nhận', cls: 'bg-blue-50 text-[#0B3B8C] border-blue-200' },
  pending_review: { label: 'Chờ xác minh pháp lý', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  docs_requested: { label: 'Yêu cầu bổ sung hồ sơ', cls: 'bg-orange-50 text-orange-800 border-orange-200' },
  approved: { label: 'Đã phê duyệt', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  verified: { label: 'Đã xác minh', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  rejected: { label: 'Từ chối', cls: 'bg-red-50 text-[#DC2626] border-red-200' },
  workspace_active: { label: 'Đã cấp Workspace', cls: 'bg-emerald-700 text-white border-emerald-700' },
};

const WORKSPACE_MODULES = [
  'Tổng quan Dashboard',
  'Chi nhánh',
  'Nhân viên',
  'Giảng viên',
  'Khóa học',
  'Lớp học & Khai giảng',
  'Lịch thực hành',
  'Cơ sở vật chất',
  'Học viên',
  'CRM tuyển sinh (9 bước)',
  'Báo giá RFQ',
  'Đánh giá & Phản hồi',
  'Báo cáo hiệu quả',
  'Gian hàng trường',
];

const CRM_STAGES: Array<{ id: PartnerCrmStage; label: string }> = [
  { id: 'new_lead', label: 'Lead mới' },
  { id: 'contacted', label: 'Đã liên hệ' },
  { id: 'qualified', label: 'Đủ điều kiện' },
  { id: 'consultation', label: 'Tư vấn' },
  { id: 'trial_class', label: 'Học thử' },
  { id: 'application', label: 'Nộp hồ sơ' },
  { id: 'enrollment', label: 'Nhập học' },
  { id: 'learning', label: 'Đang học' },
  { id: 'completed', label: 'Hoàn thành' },
];

export default function PartnerPortalHub({
  userUid,
  managedInstitutionId,
  onBackToPortal,
  onOpenStorefront,
  onOpenCms,
}: PartnerPortalHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [applications, setApplications] = useState<ConnectedPartnerApplication[]>([]);
  const [mode, setMode] = useState<StorageMode>('sandbox');
  const [syncStatus, setSyncStatus] = useState<DataSyncStatus>('idle');
  const [organizationName, setOrganizationName] = useState('');
  const [partnerType, setPartnerType] = useState<ExtendedPartnerType>('vocational_school');
  const [taxCodeOrLicense, setTaxCodeOrLicense] = useState('');
  const [city, setCity] = useState('TP.HCM');
  const [wardOrArea, setWardOrArea] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [sandboxPlanTier, setSandboxPlanTier] =
    useState<PartnerMonetizationTier['id']>('partner_basic');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'onboarding' | 'workspace'>(
    managedInstitutionId ? 'workspace' : 'onboarding'
  );
  const [drivingQueue, setDrivingQueue] = useState<DrivingPracticeRecordV13[]>([]);
  const [drivingQueueLoading, setDrivingQueueLoading] = useState(false);
  const [drivingQueueMsg, setDrivingQueueMsg] = useState<string | null>(null);
  const [editingDrvId, setEditingDrvId] = useState<string | null>(null);
  const [drvDateDraft, setDrvDateDraft] = useState('');
  const [drvSlotDraft, setDrvSlotDraft] = useState('07:30 – 09:30');
  const [drvInstructorDraft, setDrvInstructorDraft] = useState('');
  const [drvVehicleDraft, setDrvVehicleDraft] = useState('');
  const [drvNoteDraft, setDrvNoteDraft] = useState('');

  const loadDrivingQueue = useCallback(async () => {
    if (!managedInstitutionId || !userUid) {
      setDrivingQueue([]);
      return;
    }
    setDrivingQueueLoading(true);
    const res = await loadDrivingPracticeForInstitutionRepo(managedInstitutionId);
    setDrivingQueueLoading(false);
    if (res.ok) {
      setDrivingQueue(res.data);
      setDrivingQueueMsg(res.message);
    } else {
      setDrivingQueueMsg(res.message);
    }
  }, [managedInstitutionId, userUid]);

  useEffect(() => {
    if (activeTab === 'workspace' && managedInstitutionId) {
      void loadDrivingQueue();
    }
  }, [activeTab, managedInstitutionId, loadDrivingQueue]);

  const handleDrivingAction = async (
    booking: DrivingPracticeRecordV13,
    action: 'confirm' | 'reject' | 'reschedule' | 'assign' | 'approve_cancel' | 'complete'
  ) => {
    if (!userUid) return;
    const res = await manageDrivingPracticeByCenterRepo({
      booking,
      actorUid: userUid,
      action,
      date: action === 'reschedule' ? drvDateDraft || booking.date : undefined,
      timeSlot: action === 'reschedule' ? drvSlotDraft || booking.timeSlot : undefined,
      instructorName: action === 'assign' || action === 'confirm' ? drvInstructorDraft || booking.instructorName : undefined,
      vehicleLabel: action === 'assign' || action === 'confirm' ? drvVehicleDraft || booking.vehicleLabel : undefined,
      note: drvNoteDraft || undefined,
    });
    setDrivingQueueMsg(res.message);
    if (res.ok) {
      setEditingDrvId(null);
      setDrvNoteDraft('');
      await loadDrivingQueue();
    }
  };

  const loadApps = useCallback(async () => {
    setSyncStatus('loading');
    const res = await loadPartnerApplicationsRepo(userUid, false);
    setApplications(res.data);
    setMode(res.mode);
    setSyncStatus(res.status);
    if (!res.ok) {
      setFeedback({ type: 'warn', text: res.message });
    }
  }, [userUid]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!organizationName.trim() || !contactEmail.trim() || !contactPhone.trim()) return;
    setSyncStatus('pending');
    const res = await submitPartnerApplicationRepo(userUid, {
      organizationName: organizationName.trim().slice(0, 160),
      partnerType,
      taxCodeOrLicense: taxCodeOrLicense.trim().slice(0, 80),
      city,
      wardOrArea: wardOrArea.trim().slice(0, 80),
      contactEmail: contactEmail.trim().slice(0, 120),
      contactPhone: contactPhone.trim().slice(0, 24),
      website: website.trim().slice(0, 200) || undefined,
      sandboxPlanTier,
    });
    setMode(res.mode);
    setSyncStatus(res.status);
    if (res.ok && res.data) {
      setApplications((prev) => [res.data!, ...prev]);
      setOrganizationName('');
      setTaxCodeOrLicense('');
      setWardOrArea('');
      setWebsite('');
      setFeedback({
        type: res.mode === 'connected' ? 'ok' : 'warn',
        text: res.message,
      });
    } else {
      setFeedback({ type: 'err', text: res.message });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPortal}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334155] hover:text-[#0B3B8C] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Về Cổng tuyển sinh
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[11px] font-semibold px-2.5 py-1 rounded border ${
              mode === 'connected'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-900 border-amber-200'
            }`}
          >
            {mode === 'connected' ? 'Connected Mode · Firebase' : 'Sandbox cục bộ'}
          </span>
          <button
            type="button"
            onClick={onOpenStorefront}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#0B3B8C] text-[#0B3B8C] hover:bg-[#EEF4FF] cursor-pointer"
          >
            Mở Cổng Trường / Gian hàng
          </button>
          {onOpenCms && (
            <button
              type="button"
              onClick={onOpenCms}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] cursor-pointer"
            >
              {isEn ? 'Open Admin CMS' : 'Vào trang quản trị'}
            </button>
          )}
        </div>
      </div>

      <header className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B3B8C] font-semibold">
          <Building2 className="w-4 h-4" />
          <span>
            {isEn
              ? 'Education Partner Portal · Onboarding & Partner Workspace'
              : 'Cổng Đối tác Giáo dục · Tiếp nhận và Không gian làm việc đối tác'}
          </span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A]">
          {isEn
            ? 'Partner Registration & Administration'
            : 'Đăng ký và Quản trị Đối tác Đào tạo'}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl leading-relaxed">
          {isEn ? (
            <>
              Connected workflow:{' '}
              <strong>Register → Review → Legal Verification → Approve → Provision Organization → Activate Workspace</strong>.
              Clients cannot self-grant partner permissions or verified badges.
            </>
          ) : (
            <>
              Quy trình kết nối thật:{' '}
              <strong>Đăng ký → Xét duyệt → Xác minh pháp lý → Phê duyệt → Tạo đơn vị → Cấp không gian làm việc</strong>.
              Trình khách không thể tự cấp quyền quản trị đối tác hay nhãn đã xác minh.
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('onboarding')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                activeTab === 'onboarding'
                  ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                  : 'border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              {isEn ? 'Partner registration (12 types)' : 'Đăng ký đối tác (12 loại hình)'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('workspace')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                activeTab === 'workspace'
                  ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                  : 'border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              {isEn ? 'Partner Workspace' : 'Không gian làm việc đối tác'}
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#475569]">
            <Lock className="w-3.5 h-3.5 text-[#0B3B8C]" />
            <span>livePaymentsEnabled = false</span>
          </div>
        </div>
      </header>

      {feedback && (
        <div
          className={`flex items-start gap-2 text-xs px-4 py-3 rounded-xl border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'warn'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeTab === 'workspace' ? (
        <div className="space-y-6">
          {!managedInstitutionId ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-2 text-sm text-amber-950">
              <div className="font-bold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-700" />
                {isEn
                  ? 'Workspace is not yet activated for this account'
                  : 'Không gian làm việc chưa được kích hoạt cho tài khoản này'}
              </div>
              <p className="text-xs leading-relaxed">
                {isEn ? (
                  <>
                    To enforce multi-tenant access control, only accounts approved by an administrator with{' '}
                    <code>managedInstitutionId</code> assigned in <code>userRoles</code> can access organization data. Submit your application under{' '}
                    <strong>Partner registration</strong>.
                  </>
                ) : (
                  <>
                    Để bảo đảm phân quyền đa đối tác thực tế, chỉ tài khoản được quản trị viên phê duyệt và gắn{' '}
                    <code>managedInstitutionId</code> trong <code>userRoles</code> mới mở được dữ liệu vận hành riêng của đơn vị. Hãy gửi hồ sơ ở mục{' '}
                    <strong>Đăng ký đối tác</strong>.
                  </>
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#0F172A]">
                      {isEn ? 'Organization workspace:' : 'Không gian đơn vị:'}{' '}
                      <span className="font-mono text-[#0B3B8C]">{managedInstitutionId}</span>
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {isEn
                        ? 'All course, quote, booking, and CRM queries are scoped strictly to this institutionId by Firestore Security Rules.'
                        : 'Mọi truy vấn khóa học, báo giá, lịch hẹn và quản lý khách hàng đều bị ràng buộc đúng institutionId bởi quy tắc bảo mật Firestore.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenStorefront}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#0B3B8C] text-white cursor-pointer"
                  >
                    {isEn ? 'Open course & storefront manager' : 'Mở quản trị khóa học và gian hàng'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-[11px]">
                  {WORKSPACE_MODULES.map((mod) => (
                    <div
                      key={mod}
                      className="px-2.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155] font-medium"
                    >
                      {mod}
                    </div>
                  ))}
                </div>

                <div className="pt-2 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                    {isEn ? '9-stage admissions CRM pipeline' : 'Quy trình quản lý tuyển sinh 9 giai đoạn'}
                  </h3>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {CRM_STAGES.map((st, idx) => (
                      <div
                        key={st.id}
                        className="shrink-0 px-2.5 py-1.5 rounded border border-[#CBD5E1] bg-white text-[11px] font-medium text-[#334155]"
                      >
                        <span className="font-mono text-[#0B3B8C] mr-1">{idx + 1}.</span>
                        {st.label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tenant-Scoped Driving Practice Booking Queue */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#0F172A] flex items-center gap-2">
                      <Car className="w-4 h-4 text-[#0B3B8C]" />
                      Hàng đợi Lịch thực hành Lái xe ({drivingQueue.length})
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Xác nhận, từ chối, đổi lịch (hoán đổi khóa chống trùng tài nguyên), phân công giáo viên &amp; xe và duyệt yêu cầu hủy đúng tenant <code>{managedInstitutionId}</code>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadDrivingQueue()}
                    disabled={drivingQueueLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${drivingQueueLoading ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>
                {drivingQueueMsg && (
                  <p className="text-xs text-[#0B3B8C] bg-[#EEF4FF] border border-[#BFDBFE] rounded-lg px-3 py-2">
                    {drivingQueueMsg}
                  </p>
                )}
                {drivingQueue.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    Chưa có yêu cầu lịch thực hành lái xe chính thức nào gửi tới đơn vị này.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
                    {drivingQueue.map((item) => {
                      const isEditing = editingDrvId === item.id;
                      const isTerminal = item.status === 'completed' || item.status === 'cancelled';
                      return (
                        <div key={item.id} className="p-3.5 space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2 font-semibold text-[#0F172A]">
                                <span>Hạng {item.licenseCode}</span>
                                <span className="font-mono text-[#0B3B8C] tabular-nums">
                                  {formatVnDisplayDate(item.date)} · {item.timeSlot} ({item.hours}h)
                                </span>
                                <span className="px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[10px]">
                                  {item.bookingKind === 'center_confirmed' ? 'Đã xác nhận' : 'Chờ duyệt'}
                                </span>
                                {item.status === 'cancel_requested' && (
                                  <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-800 border border-orange-200 text-[10px]">
                                    Học viên yêu cầu hủy
                                  </span>
                                )}
                                {item.status === 'completed' && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px]">
                                    Đã hoàn thành
                                  </span>
                                )}
                                {item.status === 'cancelled' && (
                                  <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px]">
                                    Đã hủy
                                  </span>
                                )}
                              </div>
                              <div className="text-[#475569]">
                                GV: {item.instructorName || 'Chưa phân công'} · Xe: {item.vehicleLabel || 'Chưa phân công'}
                              </div>
                              {item.statusHistory && item.statusHistory.length > 0 && (
                                <div className="text-[11px] text-[#64748B]">
                                  Lịch sử: {item.statusHistory.length} mốc cập nhật
                                  {item.handledByUid ? ` · Xử lý cuối: ${item.handledByUid}` : ''}
                                </div>
                              )}
                            </div>

                            {!isTerminal && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.bookingKind === 'booking_request' && item.status === 'scheduled' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDrivingAction(item, 'confirm')}
                                    className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer"
                                  >
                                    Xác nhận
                                  </button>
                                )}
                                {item.status === 'cancel_requested' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDrivingAction(item, 'approve_cancel')}
                                    className="px-2.5 py-1 rounded bg-orange-700 text-white font-semibold cursor-pointer"
                                  >
                                    Duyệt hủy
                                  </button>
                                )}
                                {item.status === 'scheduled' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingDrvId(isEditing ? null : item.id);
                                        setDrvDateDraft(item.date);
                                        setDrvSlotDraft(item.timeSlot);
                                        setDrvInstructorDraft(item.instructorName || '');
                                        setDrvVehicleDraft(item.vehicleLabel || '');
                                      }}
                                      className="px-2.5 py-1 rounded border border-[#0B3B8C] text-[#0B3B8C] font-semibold cursor-pointer"
                                    >
                                      Đổi lịch / Phân công
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDrivingAction(item, 'complete')}
                                      className="px-2.5 py-1 rounded bg-[#0B3B8C] text-white font-semibold cursor-pointer"
                                    >
                                      Hoàn thành
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDrivingAction(item, 'reject')}
                                      className="px-2.5 py-1 rounded border border-red-300 text-[#DC2626] font-semibold cursor-pointer"
                                    >
                                      Từ chối
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>

                          {isEditing && !isTerminal && (
                            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                              <input
                                type="date"
                                value={drvDateDraft}
                                onChange={(e) => setDrvDateDraft(e.target.value)}
                                className="h-9 px-2 border border-[#CBD5E1] rounded bg-white text-xs"
                              />
                              <select
                                value={drvSlotDraft}
                                onChange={(e) => setDrvSlotDraft(e.target.value)}
                                className="h-9 px-2 border border-[#CBD5E1] rounded bg-white text-xs"
                              >
                                <option value="07:30 – 09:30">07:30 – 09:30</option>
                                <option value="09:30 – 11:30">09:30 – 11:30</option>
                                <option value="13:30 – 15:30">13:30 – 15:30</option>
                                <option value="16:00 – 18:00">16:00 – 18:00</option>
                                <option value="18:30 – 20:30">18:30 – 20:30</option>
                              </select>
                              <input
                                type="text"
                                value={drvInstructorDraft}
                                onChange={(e) => setDrvInstructorDraft(e.target.value)}
                                placeholder="Giáo viên phụ trách"
                                className="h-9 px-2 border border-[#CBD5E1] rounded bg-white text-xs"
                              />
                              <input
                                type="text"
                                value={drvVehicleDraft}
                                onChange={(e) => setDrvVehicleDraft(e.target.value)}
                                placeholder="Biển số / Loại xe"
                                className="h-9 px-2 border border-[#CBD5E1] rounded bg-white text-xs"
                              />
                              <input
                                type="text"
                                value={drvNoteDraft}
                                onChange={(e) => setDrvNoteDraft(e.target.value)}
                                placeholder="Ghi chú xử lý cho học viên..."
                                className="h-9 px-2 border border-[#CBD5E1] rounded bg-white text-xs sm:col-span-2"
                              />
                              <button
                                type="button"
                                onClick={() => void handleDrivingAction(item, 'assign')}
                                className="h-9 px-3 rounded bg-[#0F172A] text-white font-semibold cursor-pointer"
                              >
                                Lưu phân công GV/Xe
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDrivingAction(item, 'reschedule')}
                                className="h-9 px-3 rounded bg-[#0B3B8C] text-white font-semibold cursor-pointer"
                              >
                                Lưu đổi lịch (kiểm tra trùng)
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <EducationBookingEnginePanel
                userUid={userUid}
                managedInstitutionId={managedInstitutionId}
                defaultInstitutionId={managedInstitutionId}
                defaultInstitutionName={`Đơn vị ${managedInstitutionId}`}
                heading="Điều phối lịch hẹn & tài nguyên đơn vị"
              />
            </div>
          )}
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PARTNER_TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  sandboxPlanTier === tier.id ? 'border-[#0B3B8C] ring-1 ring-[#0B3B8C]/20' : 'border-[#E2E8F0]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif text-lg font-bold text-[#0F172A]">{tier.name}</h2>
                    <span className="text-[11px] font-mono text-[#64748B]">billing: OFF</span>
                  </div>
                  <p className="text-xs text-[#475569]">{tier.target}</p>
                  <p className="text-xs font-semibold text-amber-800">{tier.sandboxFeeNote}</p>
                  <ul className="space-y-1.5 pt-2 text-xs text-[#334155]">
                    {tier.entitlements.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => setSandboxPlanTier(tier.id)}
                  className={`w-full py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                    sandboxPlanTier === tier.id
                      ? 'bg-[#0B3B8C] border-[#0B3B8C] text-white'
                      : 'border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {sandboxPlanTier === tier.id ? 'Đang chọn gói thử nghiệm' : 'Chọn gói sandbox'}
                </button>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#0F172A]">Hồ sơ đăng ký đối tác mới</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block text-xs font-medium text-[#334155] sm:col-span-2">
                  Tên đơn vị đào tạo / Giảng viên *
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Ví dụ: Trung tâm Đào tạo Nghề ABC"
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[#334155]">
                  Loại hình đối tác (12 nhóm)
                  <select
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value as ExtendedPartnerType)}
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
                  >
                    {(Object.entries(EXTENDED_PARTNER_TYPE_LABELS) as Array<[ExtendedPartnerType, string]>)
                      .slice(0, 12)
                      .map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#334155]">
                  Mã số thuế / Số giấy phép đào tạo
                  <input
                    type="text"
                    value={taxCodeOrLicense}
                    onChange={(e) => setTaxCodeOrLicense(e.target.value)}
                    placeholder="Dùng để xác minh pháp lý"
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[#334155]">
                  Tỉnh / Thành phố
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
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
                    placeholder="Ví dụ: Phường An Phú"
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[#334155]">
                  Email liên hệ chính thức *
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="tuyensinh@donvi.edu.vn"
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[#334155]">
                  Số điện thoại phụ trách *
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[#334155] sm:col-span-2">
                  Website / Hồ sơ pháp lý công khai (tùy chọn)
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={syncStatus === 'pending'}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {syncStatus === 'pending'
                  ? 'Đang gửi hồ sơ…'
                  : userUid
                  ? 'Gửi hồ sơ đăng ký lên hệ thống'
                  : 'Lưu bản nháp cục bộ (cần đăng nhập để gửi thật)'}
              </button>
            </form>

            <aside className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#0B3B8C]" />
                    Hồ sơ đã gửi ({applications.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => void loadApps()}
                    className="text-[11px] inline-flex items-center gap-1 text-[#0B3B8C] cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncStatus === 'loading' ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>
                {applications.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    {userUid
                      ? 'Chưa có hồ sơ đăng ký đối tác nào trong tài khoản này.'
                      : 'Đăng nhập Google để gửi hồ sơ thật tới quản trị viên.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#F1F5F9]">
                    {applications.map((app) => {
                      const st = APP_STATUS_LABELS[app.verificationStatus] || APP_STATUS_LABELS.pending_review;
                      return (
                        <div key={app.id} className="py-3 text-xs space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[11px] text-[#0B3B8C] font-semibold mr-1.5">
                                {app.applicationCode}
                              </span>
                              <strong className="text-[#0F172A]">{app.organizationName}</strong>
                            </div>
                            <span className={`shrink-0 px-2 py-0.5 rounded border text-[10px] font-semibold ${st.cls}`}>
                              {st.label}
                            </span>
                          </div>
                          <div className="text-[#475569]">
                            {EXTENDED_PARTNER_TYPE_LABELS[app.partnerType]} · {app.city} ·{' '}
                            {app.storageMode === 'connected' ? 'Firestore' : 'Bản nháp cục bộ'}
                          </div>
                          {app.reviewerNote && (
                            <p className="text-[11px] text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1">
                              Ghi chú xét duyệt: {app.reviewerNote}
                            </p>
                          )}
                          {app.linkedInstitutionId && (
                            <p className="text-[11px] text-emerald-800 font-medium">
                              Đã gắn đơn vị: <code>{app.linkedInstitutionId}</code>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
