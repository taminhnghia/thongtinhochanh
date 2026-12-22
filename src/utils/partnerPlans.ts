import type {
  PartnerPlanEntitlement,
  PartnerPlanTier,
  PartnerSubscriptionRecord,
} from '../types/education';

/**
 * Non-billing partner entitlement matrix (Free / Pro / Business / Enterprise).
 * Sponsored placement is strictly separated from verification status and organic search ranking.
 */
export const PARTNER_PLAN_ENTITLEMENTS: Record<PartnerPlanTier, PartnerPlanEntitlement> = {
  free: {
    tier: 'free',
    label: 'Free (Cơ bản)',
    maxPrograms: 5,
    maxBranches: 1,
    maxCounselors: 2,
    analyticsEnabled: false,
    qrEnabled: false,
    campaignsEnabled: false,
    apiAccess: false,
    note: 'Miễn phí để xác minh đơn vị và nhận hồ sơ tuyển sinh cơ bản. Không tự khóa trường hiện hữu.',
  },
  pro: {
    tier: 'pro',
    label: 'Pro (Trường đối tác)',
    maxPrograms: 30,
    maxBranches: 5,
    maxCounselors: 10,
    analyticsEnabled: true,
    qrEnabled: true,
    campaignsEnabled: false,
    apiAccess: false,
    note: 'Mở rộng báo cáo nguồn đăng ký, mã QR tuyển sinh và phân công tư vấn viên.',
  },
  business: {
    tier: 'business',
    label: 'Business (Hệ thống đa cơ sở)',
    maxPrograms: 150,
    maxBranches: 25,
    maxCounselors: 50,
    analyticsEnabled: true,
    qrEnabled: true,
    campaignsEnabled: true,
    apiAccess: false,
    note: 'Phù hợp hệ thống giáo dục nhiều chi nhánh và chiến dịch tuyển sinh theo đợt.',
  },
  enterprise: {
    tier: 'enterprise',
    label: 'Enterprise (Tích hợp API)',
    maxPrograms: 1000,
    maxBranches: 200,
    maxCounselors: 500,
    analyticsEnabled: true,
    qrEnabled: true,
    campaignsEnabled: true,
    apiAccess: true,
    note: 'Kết nối API/webhook CRM riêng theo cấu hình bảo mật được xác nhận.',
  },
};

export interface PartnerUsageMetrics {
  programsCount: number;
  branchesCount: number;
  counselorsCount: number;
}

export type EntitlementResource =
  | 'program'
  | 'branch'
  | 'counselor'
  | 'analytics'
  | 'qr'
  | 'campaigns'
  | 'api';

export interface EntitlementCheckResult {
  allowed: boolean;
  tier: PartnerPlanTier;
  limit?: number;
  current?: number;
  reason?: string;
}

/**
 * Server-compatible entitlement check. Never locks existing read access or deletes data on downgrade.
 */
export function checkPlanEntitlement(
  tier: PartnerPlanTier,
  usage: PartnerUsageMetrics,
  resource: EntitlementResource
): EntitlementCheckResult {
  const ent = PARTNER_PLAN_ENTITLEMENTS[tier] || PARTNER_PLAN_ENTITLEMENTS.free;

  switch (resource) {
    case 'program':
      return usage.programsCount < ent.maxPrograms
        ? { allowed: true, tier, limit: ent.maxPrograms, current: usage.programsCount }
        : {
            allowed: false,
            tier,
            limit: ent.maxPrograms,
            current: usage.programsCount,
            reason: `Gói ${ent.label} giới hạn tối đa ${ent.maxPrograms} chương trình mới.`,
          };
    case 'branch':
      return usage.branchesCount < ent.maxBranches
        ? { allowed: true, tier, limit: ent.maxBranches, current: usage.branchesCount }
        : {
            allowed: false,
            tier,
            limit: ent.maxBranches,
            current: usage.branchesCount,
            reason: `Gói ${ent.label} giới hạn tối đa ${ent.maxBranches} chi nhánh mới.`,
          };
    case 'counselor':
      return usage.counselorsCount < ent.maxCounselors
        ? { allowed: true, tier, limit: ent.maxCounselors, current: usage.counselorsCount }
        : {
            allowed: false,
            tier,
            limit: ent.maxCounselors,
            current: usage.counselorsCount,
            reason: `Gói ${ent.label} giới hạn tối đa ${ent.maxCounselors} tư vấn viên.`,
          };
    case 'analytics':
      return {
        allowed: ent.analyticsEnabled,
        tier,
        reason: ent.analyticsEnabled ? undefined : `Tính năng báo cáo nâng cao yêu cầu gói Pro trở lên.`,
      };
    case 'qr':
      return {
        allowed: ent.qrEnabled,
        tier,
        reason: ent.qrEnabled ? undefined : `Tính năng mã QR tuyển sinh yêu cầu gói Pro trở lên.`,
      };
    case 'campaigns':
      return {
        allowed: ent.campaignsEnabled,
        tier,
        reason: ent.campaignsEnabled ? undefined : `Trang chiến dịch theo đợt yêu cầu gói Business trở lên.`,
      };
    case 'api':
      return {
        allowed: ent.apiAccess,
        tier,
        reason: ent.apiAccess ? undefined : `Tích hợp API trường yêu cầu gói Enterprise.`,
      };
  }
}

/**
 * Sandbox upgrade / downgrade transition that NEVER activates real billing and ALWAYS preserves existing data.
 */
export function transitionSandboxPartnerPlan(
  current: PartnerSubscriptionRecord,
  nextTier: PartnerPlanTier,
  actorUid: string,
  nowIso: string = new Date().toISOString()
): PartnerSubscriptionRecord {
  return {
    ...current,
    tier: nextTier,
    status: 'sandbox',
    updatedAtIso: nowIso,
    updatedBy: actorUid,
    billingActive: false,
  };
}

/**
 * Ensure sponsored content is separated from organic ranking and never mutates verification status.
 */
export function partitionOrganicAndSponsored<T extends { isSponsored?: boolean }>(
  items: T[]
): { organic: T[]; sponsored: T[] } {
  const organic: T[] = [];
  const sponsored: T[] = [];
  for (const item of items) {
    if (item.isSponsored === true) {
      sponsored.push(item);
    } else {
      organic.push(item);
    }
  }
  return { organic, sponsored };
}
