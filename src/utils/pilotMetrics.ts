/**
 * V8.4 & V8.7 Pure Utilities:
 * - Module Inventory Classification (audit existing modules without duplication)
 * - Grounded Pilot KPI Calculator (strictly zero fake KPIs; null on 0 denominator)
 * - Master Data Audit Summary (reference vs verified separation & source completeness)
 */

import type { CourseProgram, Institution } from '../types/education';
import type {
  ConnectedPartnerApplication,
  EducationBookingRecord,
  EducationPublicRequest,
} from '../types/v8Types';

export type ModuleReadinessStatus =
  | 'fully_connected'
  | 'partially_connected'
  | 'sandbox_only'
  | 'ui_only'
  | 'blocked'
  | 'deprecated';

export interface ModuleInventoryEntry {
  id: string;
  name: string;
  routeOrLocation: string;
  status: ModuleReadinessStatus;
  note: string;
}

export const MODULE_INVENTORY: ModuleInventoryEntry[] = [
  { id: 'auth_rbac', name: 'Firebase Auth & RBAC', routeOrLocation: 'src/firebase.ts, firestore.rules', status: 'fully_connected', note: '25 collections, default deny, không tự nâng quyền.' },
  { id: 'partner_onboarding', name: 'Partner Onboarding & Review Queue', routeOrLocation: '/doi-tac, Admin CMS', status: 'partially_connected', note: 'Đã nối Firestore + fallback Sandbox rõ ràng; chờ E2E 2 phiên.' },
  { id: 'rfq_marketplace', name: 'Two-Way RFQ & Private Contacts', routeOrLocation: '/dang-nhu-cau', status: 'partially_connected', note: 'Tách requestPrivateContacts + hàm thu hồi consent; chờ E2E 3 phiên.' },
  { id: 'booking_engine', name: 'Unified Booking Engine', routeOrLocation: 'EducationBookingEnginePanel.tsx', status: 'partially_connected', note: 'Khóa khoảng thời gian 30 phút atomic trong runTransaction; chờ emulator concurrency test.' },
  { id: 'driving_academy', name: 'Driving Academy Pro', routeOrLocation: '/lai-xe', status: 'partially_connected', note: 'Đã nối lưu lịch tập Firestore; quy định & luyện thi mang tính tham khảo, không kết nối cơ quan sát hạch.' },
  { id: 'vocational_pro', name: 'Vocational & Professional Academy', routeOrLocation: '/hoc-nghe, /nghiep-vu', status: 'partially_connected', note: 'Dùng DynamicAcademyShell + lọc địa phương; chưa gắn dữ liệu việc làm/lương chính thức.' },
  { id: 'cert_trust', name: 'Certification Trust Center', routeOrLocation: '/chung-chi', status: 'sandbox_only', note: 'Không giả lập xác minh từ cơ quan nhà nước.' },
  { id: 'family_learning', name: 'Family Learning', routeOrLocation: 'FamilyProfilesPanel.tsx', status: 'partially_connected', note: 'Rules cô lập parentUid & thu hồi applicationShares; chờ emulator test.' },
  { id: 'corporate_learning', name: 'Corporate Learning (B2B)', routeOrLocation: 'B2BTrainingHub.tsx', status: 'sandbox_only', note: 'Yêu cầu đào tạo doanh nghiệp ở mức khung; thanh toán doanh nghiệp khóa false.' },
  { id: 'crm_pipeline', name: 'Education CRM 9 giai đoạn', routeOrLocation: 'AdminCms.tsx, PartnerPortalHub.tsx', status: 'partially_connected', note: 'Đọc/ghi registrations & proposals theo tenant.' },
  { id: 'scholarship_openday', name: 'Scholarship Finder & Open Day', routeOrLocation: 'FlashScholarshipHub.tsx, OnlineEventsHub.tsx', status: 'partially_connected', note: 'Collection educationOpportunities chặn trường tự gán verified.' },
  { id: 'learning_passport', name: 'Learning Passport & Skill Graph', routeOrLocation: '/ho-so-hoc-tap', status: 'sandbox_only', note: '4 adapter (ViecAI, NEXO ERP, VinaOffice, ROAR Coffee) đang ở Sandbox.' },
  { id: 'learning_wallet', name: 'Learning Wallet (Budget Planner)', routeOrLocation: 'LearningWalletPanel.tsx', status: 'sandbox_only', note: 'Chỉ lập kế hoạch ngân sách; không phải ví điện tử / thanh toán.' },
  { id: 'trust_center', name: 'Trust Center (8 tiêu chí)', routeOrLocation: 'AdminCms.tsx → trust_center', status: 'fully_connected', note: 'Chấm điểm độc lập với gói trả phí.' },
  { id: 'pilot_ops', name: 'Pilot Operations Center', routeOrLocation: 'AdminCms.tsx → pilot_ops', status: 'fully_connected', note: 'Hiển thị số liệu thật (0 khi rỗng), xuất CSV/JSON.' },
  { id: 'billing_payments', name: 'Commercial Billing (8 flags)', routeOrLocation: 'CommercialActivationPanel.tsx', status: 'blocked', note: 'Chủ đích khóa toàn bộ 8 cờ = false.' },
];

export interface PilotKpiSnapshot {
  verifiedPartners: number;
  pendingPartners: number;
  verifiedCourses: number;
  referenceCourses: number;
  totalRfqs: number;
  respondedRfqs: number;
  rfqResponseRatePct: number | null;
  totalBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  bookingConfirmRatePct: number | null;
  bookingCompletionRatePct: number | null;
  errorLogsCount: number;
}

export function computePilotKpis(params: {
  courses: CourseProgram[];
  partnerApps: ConnectedPartnerApplication[];
  rfqs: EducationPublicRequest[];
  bookings: EducationBookingRecord[];
  errorLogsCount: number;
}): PilotKpiSnapshot {
  const verifiedPartners = params.partnerApps.filter(
    (p) => p.verificationStatus === 'verified' || p.verificationStatus === 'workspace_active'
  ).length;
  const pendingPartners = params.partnerApps.filter(
    (p) => p.verificationStatus === 'pending_review' || p.verificationStatus === 'submitted' || p.verificationStatus === 'docs_requested'
  ).length;
  const verifiedCourses = params.courses.filter(
    (c) => !c.isDeleted && c.approvalStatus === 'approved' && c.verificationStatus === 'verified' && c.dataSource !== 'editorial_seed' && c.dataSource !== 'demo'
  ).length;
  const referenceCourses = params.courses.filter(
    (c) => !c.isDeleted && (c.dataSource === 'editorial_seed' || c.dataSource === 'demo' || c.isDemo || c.verificationStatus !== 'verified')
  ).length;
  const totalRfqs = params.rfqs.length;
  const respondedRfqs = params.rfqs.filter((r) => r.status === 'proposals_received' || r.status === 'closed').length;
  const totalBookings = params.bookings.length;
  const confirmedBookings = params.bookings.filter((b) => b.status === 'confirmed' || b.status === 'completed').length;
  const completedBookings = params.bookings.filter((b) => b.status === 'completed').length;

  return {
    verifiedPartners,
    pendingPartners,
    verifiedCourses,
    referenceCourses,
    totalRfqs,
    respondedRfqs,
    rfqResponseRatePct: totalRfqs > 0 ? Math.round((respondedRfqs / totalRfqs) * 100) : null,
    totalBookings,
    confirmedBookings,
    completedBookings,
    bookingConfirmRatePct: totalBookings > 0 ? Math.round((confirmedBookings / totalBookings) * 100) : null,
    bookingCompletionRatePct: confirmedBookings > 0 ? Math.round((completedBookings / confirmedBookings) * 100) : null,
    errorLogsCount: params.errorLogsCount,
  };
}

export interface MasterDataAuditSummary {
  totalCourses: number;
  totalInstitutions: number;
  verifiedCourses: number;
  referenceCourses: number;
  missingSourceUrlCourses: number;
  missingTuitionCourses: number;
  missingDurationCourses: number;
  missingCertificateCourses: number;
  verifiedInstitutions: number;
  referenceInstitutions: number;
}

export function auditMasterDataRecords(
  courses: CourseProgram[],
  institutions: Institution[]
): MasterDataAuditSummary {
  const activeCourses = courses.filter((c) => !c.isDeleted);
  const activeInsts = institutions.filter((i) => !i.isDeleted);

  const verifiedCourses = activeCourses.filter(
    (c) => c.approvalStatus === 'approved' && c.verificationStatus === 'verified' && c.dataSource !== 'editorial_seed' && c.dataSource !== 'demo'
  ).length;
  const missingSourceUrlCourses = activeCourses.filter((c) => !c.officialSourceUrl || !/^https?:\/\//i.test(c.officialSourceUrl)).length;
  const missingTuitionCourses = activeCourses.filter((c) => !c.tuitionKnown && !c.tuitionVnd).length;
  const missingDurationCourses = activeCourses.filter((c) => !c.duration || !c.duration.trim()).length;
  const missingCertificateCourses = activeCourses.filter((c) => !c.certificateName || !c.certificateName.trim()).length;
  const verifiedInstitutions = activeInsts.filter((i) => i.verificationStatus === 'verified').length;

  return {
    totalCourses: activeCourses.length,
    totalInstitutions: activeInsts.length,
    verifiedCourses,
    referenceCourses: activeCourses.length - verifiedCourses,
    missingSourceUrlCourses,
    missingTuitionCourses,
    missingDurationCourses,
    missingCertificateCourses,
    verifiedInstitutions,
    referenceInstitutions: activeInsts.length - verifiedInstitutions,
  };
}

export interface CoreVerticalSummary {
  id: string;
  title: string;
  mappedCategories: string[];
  route: string;
  focusAreas: string;
}

/** V9.3 Six Core Education Verticals mapped onto the unified HH01–HH16 taxonomy (not 6 separate apps). */
export const SIX_CORE_VERTICALS: CoreVerticalSummary[] = [
  { id: 'driving', title: 'Học Hành Driving', mappedCategories: ['HH03'], route: '/lai-xe', focusAreas: 'GPLX, lịch thực hành, xe/giáo viên, luyện thi & nhắc sát hạch' },
  { id: 'vocational', title: 'Học Hành Vocational', mappedCategories: ['HH04', 'HH06'], route: '/hoc-nghe', focusAreas: 'Điện lạnh, cơ khí/CNC, ô tô, xây dựng, nông nghiệp, làm đẹp, F&B/pha chế' },
  { id: 'professional', title: 'Học Hành Professional', mappedCategories: ['HH05', 'HH09', 'HH10'], route: '/nghiep-vu', focusAreas: 'Kế toán, nhân sự, logistics, XNK, procurement, supply chain, PM, marketing, QA' },
  { id: 'language', title: 'Học Hành Language', mappedCategories: ['HH08'], route: '/ngoai-ngu', focusAreas: 'Tiếng Anh, Trung, Nhật, Hàn, giao tiếp, luyện thi & ngoại ngữ chuyên ngành' },
  { id: 'digital', title: 'Học Hành Digital', mappedCategories: ['HH07'], route: '/cong-nghe', focusAreas: 'AI, lập trình, thiết kế, Data Analytics, E-commerce, ERP/CRM, tự động hóa' },
  { id: 'corporate', title: 'Học Hành Corporate', mappedCategories: ['HH15', 'HH16'], route: '/dao-tao-doanh-nghiep', focusAreas: 'Đào tạo doanh nghiệp, onboarding, ma trận năng lực, quản lý & lãnh đạo' },
];

/**
 * V9.7 Proposed Pilot Targets — strictly planning goals, NEVER reported as achieved actuals.
 */
export const PILOT_PLAN_TARGETS = {
  isAchieved: false as const,
  label: 'Mục tiêu kế hoạch pilot đề xuất (không phải số liệu đã đạt)',
  verifiedProviders: 30,
  verifiedCourses: 150,
  pilotUsers: 500,
  realRfqs: 100,
} as const;

export interface CommercialReadinessItem {
  key: string;
  label: string;
  category: 'plan' | 'monetization';
  enabled: false;
  note: string;
}

/** V10.0-rc1 Commercial Readiness Blueprint — ALL 8 items strictly locked false. */
export const COMMERCIAL_TIER_BLUEPRINT: CommercialReadinessItem[] = [
  { key: 'partner_basic', label: 'Partner Basic', category: 'plan', enabled: false, note: 'Gói cơ bản tham khảo (billingActive: false)' },
  { key: 'partner_pro', label: 'Partner Professional', category: 'plan', enabled: false, note: 'Gói chuyên nghiệp tham khảo (billingActive: false)' },
  { key: 'partner_enterprise', label: 'Partner Enterprise', category: 'plan', enabled: false, note: 'Gói tổ chức/chuỗi đào tạo (billingActive: false)' },
  { key: 'verified_lead', label: 'Verified Lead', category: 'monetization', enabled: false, note: 'Khóa flag leadBillingEnabled = false' },
  { key: 'sponsored_listing', label: 'Sponsored Listing', category: 'monetization', enabled: false, note: 'Khóa flag premiumListingEnabled = false; tách biệt Trust Score' },
  { key: 'booking_commission', label: 'Booking Commission', category: 'monetization', enabled: false, note: 'Khóa flag commissionEnabled = false' },
  { key: 'corporate_training', label: 'Corporate Training', category: 'monetization', enabled: false, note: 'Khóa flag corporateBillingEnabled = false' },
  { key: 'premium_ai', label: 'Premium AI', category: 'monetization', enabled: false, note: 'Khóa flag aiPremiumEnabled = false' },
];

