import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ADMIN_DIVISIONS } from '../data/adminDivisions';
import type { PartnerMonetizationTier, PartnerOnboardingRecord } from '../types/v7Types';
import { readScopedStorage, writeScopedStorage } from '../utils/accountStorage';

interface PartnerPortalHubProps {
  userUid: string | null;
  managedInstitutionId?: string | null;
  onBackToPortal: () => void;
  onOpenStorefront: () => void;
  onOpenCms?: () => void;
}

const PARTNER_APPS_KEY = 'hha_v7_partner_applications_v1';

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

const PARTNER_TYPE_LABELS: Record<PartnerOnboardingRecord['partnerType'], string> = {
  school: 'Trường học (Phổ thông / ĐH / CĐ)',
  language_center: 'Trung tâm ngoại ngữ',
  driving_center: 'Trung tâm đào tạo & sát hạch lái xe',
  vocational_school: 'Trường nghề / Xưởng thực hành',
  corporate_trainer: 'Đơn vị đào tạo doanh nghiệp',
  instructor_tutor: 'Giảng viên / Gia sư độc lập',
};

export default function PartnerPortalHub({
  userUid,
  managedInstitutionId,
  onBackToPortal,
  onOpenStorefront,
  onOpenCms,
}: PartnerPortalHubProps) {
  const [applications, setApplications] = useState<PartnerOnboardingRecord[]>([]);
  const [organizationName, setOrganizationName] = useState('');
  const [partnerType, setPartnerType] = useState<PartnerOnboardingRecord['partnerType']>('vocational_school');
  const [taxCodeOrLicense, setTaxCodeOrLicense] = useState('');
  const [city, setCity] = useState('TP.HCM');
  const [wardOrArea, setWardOrArea] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [sandboxPlanTier, setSandboxPlanTier] =
    useState<PartnerOnboardingRecord['sandboxPlanTier']>('partner_basic');
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!userUid) {
      setApplications([]);
      return;
    }
    const stored = readScopedStorage<PartnerOnboardingRecord[]>(
      typeof window !== 'undefined' ? window.localStorage : null,
      PARTNER_APPS_KEY,
      userUid,
      []
    );
    setApplications(Array.isArray(stored) ? stored : []);
  }, [userUid]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!organizationName.trim() || !contactEmail.trim() || !contactPhone.trim()) return;
    const record: PartnerOnboardingRecord = {
      id: `pt-${Date.now()}`,
      ownerUid: userUid || 'guest',
      organizationName: organizationName.trim().slice(0, 160),
      partnerType,
      taxCodeOrLicense: taxCodeOrLicense.trim().slice(0, 80),
      city,
      wardOrArea: wardOrArea.trim().slice(0, 80),
      contactEmail: contactEmail.trim().slice(0, 120),
      contactPhone: contactPhone.trim().slice(0, 24),
      verificationStatus: 'pending_review',
      sandboxPlanTier,
      createdAtIso: new Date().toISOString(),
    };
    const next = [record, ...applications];
    setApplications(next);
    if (userUid) {
      writeScopedStorage(
        typeof window !== 'undefined' ? window.localStorage : null,
        PARTNER_APPS_KEY,
        userUid,
        next
      );
    }
    setOrganizationName('');
    setTaxCodeOrLicense('');
    setWardOrArea('');
    setSubmittedMsg(
      'Đã ghi nhận hồ sơ đăng ký đối tác ở trạng thái Chờ xác minh pháp lý (sandbox cục bộ theo tài khoản, chưa phát sinh phí).'
    );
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
        <div className="flex items-center gap-2">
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
              Vào CMS quản trị
            </button>
          )}
        </div>
      </div>

      <header className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B3B8C] font-semibold">
          <Building2 className="w-4 h-4" />
          <span>Cổng Đối tác Giáo dục Thống nhất · Multi-Tenant Isolation</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A]">
          Đăng ký &amp; Quản trị Đối tác Đào tạo
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl leading-relaxed">
          Dành cho trường học, trung tâm ngoại ngữ, trung tâm lái xe, trường nghề, đơn vị đào tạo doanh nghiệp, giảng viên và gia sư. Mỗi đối tác chỉ được truy cập dữ liệu trong phạm vi đơn vị mình quản lý.
        </p>
        <div className="flex items-start gap-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg px-3.5 py-2.5 text-[#334155]">
          <Lock className="w-4 h-4 text-[#0B3B8C] shrink-0 mt-0.5" />
          <span>
            Chế độ hiện tại: <strong>Vercel Sandbox (livePaymentsEnabled = false)</strong>. Không phát sinh phí đăng ký, hoa hồng hay thanh toán trực tuyến thật cho tới khi chủ dự án phê duyệt.
            {managedInstitutionId ? ` · Tài khoản hiện gắn đơn vị quản lý: ${managedInstitutionId}.` : ''}
          </span>
        </div>
      </header>

      {/* 3 Sandbox Partner Tiers */}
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
        {/* Partner Onboarding Form */}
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
              Loại hình đối tác
              <select
                value={partnerType}
                onChange={(e) => setPartnerType(e.target.value as PartnerOnboardingRecord['partnerType'])}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
              >
                {(Object.entries(PARTNER_TYPE_LABELS) as Array<[PartnerOnboardingRecord['partnerType'], string]>).map(
                  ([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  )
                )}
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
          </div>

          {submittedMsg && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
              {submittedMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-sm font-semibold cursor-pointer"
          >
            Gửi hồ sơ đăng ký đối tác
          </button>
        </form>

        {/* Partner Tenant Isolation & Existing Applications */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0B3B8C]" />
              Nguyên tắc cô lập đa đối tác (Multi-Tenant)
            </h3>
            <ul className="text-xs text-[#475569] space-y-1.5 leading-relaxed">
              <li>· Đối tác chỉ đọc/sửa khóa học, chi nhánh, giảng viên và học viên thuộc <code>institutionId</code> được cấp quyền.</li>
              <li>· Mọi chỉnh sửa quan trọng (học phí, thời hạn, trạng thái xác minh) phải qua quy trình duyệt lại tại CMS.</li>
              <li>· Không được truy cập thông tin liên hệ người học khi chưa có đồng ý rõ ràng.</li>
            </ul>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0B3B8C]" />
              Hồ sơ đã gửi trong tài khoản ({applications.length})
            </h3>
            {applications.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                {userUid
                  ? 'Chưa có hồ sơ đăng ký đối tác nào trong tài khoản này.'
                  : 'Đăng nhập để lưu hồ sơ đăng ký đối tác riêng theo tài khoản của bạn.'}
              </p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {applications.map((app) => (
                  <div key={app.id} className="py-2.5 text-xs space-y-0.5">
                    <div className="font-semibold text-[#0F172A]">{app.organizationName}</div>
                    <div className="text-[#475569]">
                      {PARTNER_TYPE_LABELS[app.partnerType]} · {app.city}
                    </div>
                    <div className="text-amber-800 font-medium">
                      Trạng thái: Chờ xác minh pháp lý · Gói: {app.sandboxPlanTier}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
