/**
 * V7.5–V8.0 Pure Utilities: Data Quality Audit, CSV Import Dry-Run,
 * Booking Resource Lock Keys, Trust Center Methodology & Commercial Flags.
 */

import type { CourseProgram, Institution } from '../types/education';
import { isOfficialCourse, parseToUtcMs } from './catalogCounting';
import type {
  BookingResourceType,
  CommercialFeatureFlags,
  CsvImportPreviewRow,
  DataGovernanceStatus,
  SkillGraphLink,
} from '../types/v8Types';

export const DEFAULT_COMMERCIAL_FLAGS: CommercialFeatureFlags = {
  livePaymentsEnabled: false,
  subscriptionBillingEnabled: false,
  commissionEnabled: false,
  leadBillingEnabled: false,
  premiumListingEnabled: false,
  partnerAdsEnabled: false,
  aiPremiumEnabled: false,
  corporateBillingEnabled: false,
  sandboxPricingConfig: {
    partner_basic: { monthlyVndRef: 0, leadFeeVndRef: 0, commissionPctRef: 0 },
    partner_pro: { monthlyVndRef: 499_000, leadFeeVndRef: 35_000, commissionPctRef: 5 },
    partner_enterprise: { monthlyVndRef: 1_990_000, leadFeeVndRef: 25_000, commissionPctRef: 3 },
  },
  updatedAtIso: '2026-12-22T00:00:00.000Z',
  note: 'Sandbox config only. Không phát sinh giao dịch tài chính thật khi livePaymentsEnabled = false.',
};

export function isAnyLiveBillingEnabled(flags: CommercialFeatureFlags): boolean {
  return (
    flags.livePaymentsEnabled ||
    flags.subscriptionBillingEnabled ||
    flags.commissionEnabled ||
    flags.leadBillingEnabled ||
    flags.premiumListingEnabled ||
    flags.partnerAdsEnabled ||
    flags.aiPremiumEnabled ||
    flags.corporateBillingEnabled
  );
}

/** Deterministic resource-slot lock document ID preventing double booking via Firestore transaction. */
export function buildResourceLockId(
  institutionId: string,
  resourceType: BookingResourceType,
  resourceId: string,
  dateIso: string,
  timeSlot: string
): string {
  const safe = (v: string) =>
    v
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32) || 'x';
  return `lock_${safe(institutionId)}_${safe(resourceType)}_${safe(resourceId)}_${safe(dateIso)}_${safe(timeSlot)}`.slice(
    0,
    120
  );
}

/** Parse a booking timeSlot string (e.g. "08:00-10:00", "08:30 – 10:30", "8h-10h") into [startMin, endMin). */
export function parseTimeSlotToMinutes(timeSlot: string): { startMin: number; endMin: number } | null {
  const normalized = timeSlot
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/(\d{1,2})h(\d{2})?/gi, (_, h: string, m?: string) => `${h}:${m || '00'}`);
  const match = normalized.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const startMin = Number(match[1]) * 60 + Number(match[2]);
  const endMin = Number(match[3]) * 60 + Number(match[4]);
  if (
    Number.isNaN(startMin) ||
    Number.isNaN(endMin) ||
    startMin < 0 ||
    endMin > 1440 ||
    endMin <= startMin
  ) {
    return null;
  }
  return { startMin, endMin };
}

/** True if two timeSlot strings on the same date overlap in real time. */
export function doTimeSlotsOverlap(slotA: string, slotB: string): boolean {
  const a = parseTimeSlotToMinutes(slotA);
  const b = parseTimeSlotToMinutes(slotB);
  if (!a || !b) {
    return slotA.trim().toLowerCase() === slotB.trim().toLowerCase();
  }
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

/**
 * Generates deterministic 30-minute bucket lock IDs covering the full interval [startMin, endMin)
 * across a resource list so overlapping intervals (e.g. 08:00-10:00 vs 09:00-11:00) collide
 * atomically inside a single Firestore runTransaction.
 */
export function buildBookingSlotLockIds(
  institutionId: string,
  resources: Array<{ resourceType: BookingResourceType; resourceId: string }>,
  dateIso: string,
  timeSlot: string,
  bucketMinutes = 30
): string[] {
  const parsed = parseTimeSlotToMinutes(timeSlot);
  const lockIds = new Set<string>();
  const step = Math.max(15, Math.min(60, bucketMinutes));
  for (const res of resources) {
    if (!parsed) {
      lockIds.add(buildResourceLockId(institutionId, res.resourceType, res.resourceId, dateIso, timeSlot));
      continue;
    }
    const firstBucket = Math.floor(parsed.startMin / step) * step;
    for (let m = firstBucket; m < parsed.endMin; m += step) {
      lockIds.add(
        buildResourceLockId(institutionId, res.resourceType, res.resourceId, dateIso, `m${m}`)
      );
    }
  }
  return Array.from(lockIds).slice(0, 32);
}

/** Checks if a booking date/timeSlot has already passed in Asia/Ho_Chi_Minh (UTC+7). */
export function isBookingExpiredInVn(
  dateIso: string,
  timeSlot: string,
  nowMs = Date.now()
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso.trim())) return false;
  const parsed = parseTimeSlotToMinutes(timeSlot);
  const endMin = parsed ? parsed.endMin : 23 * 60 + 59;
  const hh = String(Math.floor(endMin / 60)).padStart(2, '0');
  const mm = String(endMin % 60).padStart(2, '0');
  const endUtcMs = Date.parse(`${dateIso.trim()}T${hh === '24' ? '23:59' : `${hh}:${mm}`}:00+07:00`);
  if (Number.isNaN(endUtcMs)) return false;
  return endUtcMs < nowMs;
}

/** Determine one of 7 explicit governance statuses for any course record using VN timezone timestamps. */
export function classifyCourseGovernanceStatus(
  course: CourseProgram,
  todayIso: string,
  nowMs?: number
): DataGovernanceStatus {
  if (course.isDeleted || course.isHidden) return 'archived';
  if (course.approvalStatus === 'draft') return 'draft';
  if (course.approvalStatus === 'expired') return 'expired';
  const refNowMs =
    typeof nowMs === 'number' && Number.isFinite(nowMs)
      ? nowMs
      : (parseToUtcMs(todayIso, 'start') ?? Date.now());
  const closeMs =
    typeof course.closeAtMs === 'number' && Number.isFinite(course.closeAtMs)
      ? course.closeAtMs
      : parseToUtcMs(course.closeAt, 'end');
  if (closeMs !== null && refNowMs >= closeMs) {
    return 'expired';
  }
  if (!isOfficialCourse(course)) {
    return 'reference';
  }
  if (course.approvalStatus === 'pending') return 'pending_verification';
  if (course.approvalStatus === 'approved' && course.verificationStatus === 'verified') {
    return 'verified';
  }
  if (course.approvalStatus === 'approved') return 'published';
  return 'reference';
}

export interface DataQualityReport {
  totalCourses: number;
  totalInstitutions: number;
  byStatus: Record<DataGovernanceStatus, number>;
  missingTuitionCount: number;
  missingStartDateCount: number;
  missingCertificateCount: number;
  missingVerifiedWindowCount: number;
  unverifiedInstitutionsCount: number;
  completenessPct: number;
}

export function buildDataQualityReport(
  courses: CourseProgram[],
  institutions: Institution[],
  todayIso: string
): DataQualityReport {
  const byStatus: Record<DataGovernanceStatus, number> = {
    reference: 0,
    draft: 0,
    pending_verification: 0,
    verified: 0,
    published: 0,
    expired: 0,
    archived: 0,
  };
  let missingTuitionCount = 0;
  let missingStartDateCount = 0;
  let missingCertificateCount = 0;
  let missingVerifiedWindowCount = 0;
  let completeFieldsSum = 0;

  for (const c of courses) {
    const st = classifyCourseGovernanceStatus(c, todayIso);
    byStatus[st] += 1;
    let score = 0;
    if (c.title?.trim()) score += 1;
    if (c.tuitionKnown !== false && Number(c.tuitionVnd) > 0) {
      score += 1;
    } else {
      missingTuitionCount += 1;
    }
    if (c.startDate?.trim()) {
      score += 1;
    } else {
      missingStartDateCount += 1;
    }
    if (c.certificateName?.trim()) {
      score += 1;
    } else {
      missingCertificateCount += 1;
    }
    if (c.windowConfirmed && c.closeAt) {
      score += 1;
    } else {
      missingVerifiedWindowCount += 1;
    }
    completeFieldsSum += score / 5;
  }

  const unverifiedInstitutionsCount = institutions.filter((i) => !i.verified).length;
  const completenessPct =
    courses.length > 0 ? Math.round((completeFieldsSum / courses.length) * 100) : 0;

  return {
    totalCourses: courses.length,
    totalInstitutions: institutions.length,
    byStatus,
    missingTuitionCount,
    missingStartDateCount,
    missingCertificateCount,
    missingVerifiedWindowCount,
    unverifiedInstitutionsCount,
    completenessPct,
  };
}

/** Parse CSV/TSV text safely into row dictionaries (never executes or writes to production). */
export function parseDelimitedImportText(text: string): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [], rows: [] };
  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };
  const headers = splitLine(lines[0]).map((h, idx) => h || `col_${idx + 1}`);
  const rows = lines.slice(1, 201).map((line) => {
    const vals = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] || '';
    });
    return obj;
  });
  return { headers, rows };
}

/** Parse JSON array text safely into normalized string row dictionaries (dry-run only; never writes production). */
export function parseJsonImportText(text: string): {
  headers: string[];
  rows: Record<string, string>[];
  error?: string;
} {
  const trimmed = text.trim();
  if (!trimmed) return { headers: [], rows: [] };
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && 'records' in parsed && Array.isArray((parsed as { records?: unknown }).records)
        ? ((parsed as { records: unknown[] }).records)
        : null;
    if (!list) {
      return { headers: [], rows: [], error: 'JSON phải là mảng đối tượng [...] hoặc { "records": [...] }.' };
    }
    const headerSet = new Set<string>();
    const rows = list.slice(0, 200).map((item) => {
      const obj: Record<string, string> = {};
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
          headerSet.add(k);
          obj[k] = v === null || v === undefined ? '' : String(v).trim();
        }
      }
      return obj;
    });
    return { headers: Array.from(headerSet), rows };
  } catch (err) {
    return {
      headers: [],
      rows: [],
      error: err instanceof Error ? `Lỗi cú pháp JSON: ${err.message}` : 'Không thể phân tích JSON.',
    };
  }
}

export interface EnrollmentEligibilityBreakdown {
  isVerifiedProvider: boolean;
  isVerifiedCourse: boolean;
  isOpenEnrollment: boolean;
  reasons: string[];
}

/**
 * V10.1–V11.0 Strict 3-tier eligibility distinction (VN timezone timestamp precision):
 * - Verified Provider != Verified Course
 * - Verified Course != Open Enrollment
 * - Having an officialSourceUrl NEVER auto-verifies a record.
 * - Excludes deleted/inactive/demo institutions, hidden/paused/deleted/demo courses.
 */
export function classifyEnrollmentEligibility(
  course: CourseProgram,
  institution: Institution | undefined,
  todayIso: string,
  nowMs?: number
): EnrollmentEligibilityBreakdown {
  const reasons: string[] = [];
  const institutionActive = Boolean(
    institution &&
      !institution.isDeleted &&
      institution.isActive !== false &&
      !institution.isDemo
  );
  const isVerifiedProvider = Boolean(
    institutionActive &&
      institution?.verified &&
      institution?.verificationStatus === 'verified'
  );
  if (!institutionActive) {
    reasons.push('Đơn vị đào tạo không tồn tại, đã xóa, ngừng hoạt động hoặc là dữ liệu demo');
  } else if (!isVerifiedProvider) {
    reasons.push('Đơn vị đào tạo chưa xác minh pháp lý');
  }

  const isReference = !isOfficialCourse(course);
  const isVerifiedCourse =
    !isReference &&
    course.approvalStatus === 'approved' &&
    course.verificationStatus === 'verified' &&
    !course.isDeleted;
  if (!isVerifiedCourse) {
    reasons.push(isReference ? 'Khóa học đang ở trạng thái tham khảo/demo (reference)' : 'Khóa học chưa được kiểm duyệt verified');
  }

  const refNowMs =
    typeof nowMs === 'number' && Number.isFinite(nowMs)
      ? nowMs
      : (parseToUtcMs(todayIso, 'start') ?? Date.now());

  let windowOpen = Boolean(course.windowConfirmed || course.isContinuous);
  if (!course.isContinuous) {
    const openMs =
      typeof course.openAtMs === 'number' && Number.isFinite(course.openAtMs)
        ? course.openAtMs
        : parseToUtcMs(course.openAt, 'start');
    const closeMs =
      typeof course.closeAtMs === 'number' && Number.isFinite(course.closeAtMs)
        ? course.closeAtMs
        : parseToUtcMs(course.closeAt, 'end');
    if (openMs !== null && closeMs !== null && closeMs <= openMs) {
      windowOpen = false;
      reasons.push('Khung giờ tuyển sinh không hợp lệ (closeAt <= openAt)');
    } else {
      if (openMs !== null && refNowMs < openMs) {
        windowOpen = false;
        reasons.push('Chưa tới thời điểm mở tuyển sinh (giờ Việt Nam)');
      }
      if (closeMs !== null && refNowMs >= closeMs) {
        windowOpen = false;
        reasons.push('Đã hết hạn tuyển sinh (giờ Việt Nam)');
      }
    }
  }
  if (!windowOpen && !reasons.some((r) => r.includes('tuyển sinh'))) {
    reasons.push('Chưa xác nhận lịch/hạn tuyển sinh');
  }
  if (course.isPaused) reasons.push('Khóa học đang tạm dừng nhận hồ sơ');
  if (course.isHidden || course.isDeleted) reasons.push('Khóa học đã ẩn hoặc lưu trữ');

  const isOpenEnrollment =
    institutionActive &&
    isVerifiedProvider &&
    isVerifiedCourse &&
    windowOpen &&
    !course.isPaused &&
    !course.isHidden &&
    !course.isDeleted;

  return { isVerifiedProvider, isVerifiedCourse, isOpenEnrollment, reasons };
}

export interface UniqueEligibilityStats {
  verifiedProviderCount: number;
  unverifiedProviderCount: number;
  verifiedCourseCount: number;
  openEnrollmentCount: number;
  referenceCourseCount: number;
}

/** P0 Fix: Counts Verified Providers strictly by UNIQUE active institutionId (never repeated per course). */
export function countUniqueEligibilityStats(
  courses: CourseProgram[],
  institutions: Institution[],
  todayIso: string,
  nowMs?: number
): UniqueEligibilityStats {
  const activeInsts = institutions.filter((i) => !i.isDeleted && i.isActive !== false && !i.isDemo);
  const instMap = new Map(institutions.map((i) => [i.id, i]));
  const verifiedProviderIds = new Set<string>();
  const unverifiedProviderIds = new Set<string>();

  for (const inst of activeInsts) {
    if (inst.verified && inst.verificationStatus === 'verified') {
      verifiedProviderIds.add(inst.id);
    } else {
      unverifiedProviderIds.add(inst.id);
    }
  }

  let verifiedCourseCount = 0;
  let openEnrollmentCount = 0;
  let referenceCourseCount = 0;

  for (const c of courses) {
    if (c.isDeleted) continue;
    const el = classifyEnrollmentEligibility(c, instMap.get(c.institutionId), todayIso, nowMs);
    if (el.isVerifiedCourse) {
      verifiedCourseCount += 1;
    } else {
      referenceCourseCount += 1;
    }
    if (el.isOpenEnrollment) {
      openEnrollmentCount += 1;
    }
  }

  return {
    verifiedProviderCount: verifiedProviderIds.size,
    unverifiedProviderCount: unverifiedProviderIds.size,
    verifiedCourseCount,
    openEnrollmentCount,
    referenceCourseCount,
  };
}

export interface ImportDryRunSnapshot {
  versionId: string;
  createdAtIso: string;
  format: 'csv' | 'json';
  rowCount: number;
  validCount: number;
  invalidCount: number;
  note: string;
  rawPayload: string;
}

export function createImportDryRunSnapshot(
  format: 'csv' | 'json',
  rows: CsvImportPreviewRow[],
  rawPayload: string,
  note = 'Bản chụp dry-run cục bộ (chưa ghi production).'
): ImportDryRunSnapshot {
  const validCount = rows.filter((r) => r.issues.length === 0).length;
  return {
    versionId: `IMP-${Date.now().toString(36).toUpperCase()}`,
    createdAtIso: new Date().toISOString(),
    format,
    rowCount: rows.length,
    validCount,
    invalidCount: rows.length - validCount,
    note,
    rawPayload,
  };
}

export function validateAndDetectCsvDuplicates(
  rows: Record<string, string>[],
  mapping: { titleCol: string; institutionCol: string; tuitionCol: string; startDateCol: string },
  existingCourses: Pick<CourseProgram, 'id' | 'title' | 'institutionId'>[]
): CsvImportPreviewRow[] {
  const existingKeys = new Map<string, string>();
  for (const c of existingCourses) {
    existingKeys.set(`${c.title.trim().toLowerCase()}__${c.institutionId.trim().toLowerCase()}`, c.id);
  }
  const seenInBatch = new Set<string>();

  return rows.map((raw, idx) => {
    const mappedTitle = (raw[mapping.titleCol] || '').trim();
    const mappedInstitution = (raw[mapping.institutionCol] || '').trim();
    const mappedTuition = (raw[mapping.tuitionCol] || '').trim();
    const mappedStartDate = (raw[mapping.startDateCol] || '').trim();
    const issues: string[] = [];

    if (mappedTitle.length < 5) issues.push('Tên khóa học quá ngắn (< 5 ký tự)');
    if (!mappedInstitution) issues.push('Thiếu mã/tên cơ sở đào tạo');
    if (mappedTuition && (Number.isNaN(Number(mappedTuition.replace(/[.,\s]/g, ''))) || Number(mappedTuition.replace(/[.,\s]/g, '')) < 0)) {
      issues.push('Học phí không hợp lệ');
    }
    if (mappedStartDate && !/^\d{4}-\d{2}-\d{2}$/.test(mappedStartDate) && !/^\d{2}\/\d{2}\/\d{4}$/.test(mappedStartDate)) {
      issues.push('Ngày khai giảng chưa đúng định dạng YYYY-MM-DD hoặc DD/MM/YYYY');
    }

    const dupKey = `${mappedTitle.toLowerCase()}__${mappedInstitution.toLowerCase()}`;
    let duplicateOfId = existingKeys.get(dupKey);
    if (!duplicateOfId && seenInBatch.has(dupKey) && mappedTitle) {
      duplicateOfId = 'batch-duplicate';
      issues.push('Trùng lặp ngay trong tệp CSV');
    } else if (duplicateOfId) {
      issues.push(`Có khả năng trùng bản ghi hiện có (${duplicateOfId})`);
    }
    if (mappedTitle) seenInBatch.add(dupKey);

    return {
      rowIndex: idx + 1,
      raw,
      mappedTitle,
      mappedInstitution,
      mappedTuition,
      mappedStartDate,
      issues,
      duplicateOfId,
    };
  });
}

export interface TrustCriterionResult {
  key: string;
  label: string;
  passed: boolean;
  weight: number;
  note: string;
}

/**
 * Transparent 8-criteria Trust Center evaluation.
 * STRICT RULE: Paid partner plans NEVER influence verification status or trust score.
 */
export function evaluateInstitutionTrust(
  institution: Institution,
  instCourses: CourseProgram[],
  verifiedReviewsCount: number
): { scorePct: number; criteria: TrustCriterionResult[] } {
  const hasCompleteCourses =
    instCourses.length > 0 && instCourses.every((c) => c.summary?.trim() && c.duration?.trim());
  const hasTransparentFees =
    instCourses.length > 0 &&
    instCourses.every((c) => c.tuitionKnown !== false && (Number(c.tuitionVnd) > 0 || Boolean(c.tuitionNote?.trim())));
  const hasCertSource = instCourses.some((c) => Boolean(c.certificateName?.trim()));
  const hasRecentUpdate = instCourses.some((c) => Boolean(c.dataUpdatedAtIso || c.postedDate));

  const criteria: TrustCriterionResult[] = [
    {
      key: 'legal_verified',
      label: 'Hồ sơ pháp lý đã xác minh',
      passed: Boolean(institution.verified),
      weight: 20,
      note: institution.verified ? 'Đã đối chiếu từ CMS' : 'Chưa xác minh — cần kiểm tra giấy phép',
    },
    {
      key: 'contact_verified',
      label: 'Thông tin liên hệ đã xác minh',
      passed: Boolean(institution.hotline?.trim() && institution.address?.trim()),
      weight: 10,
      note: institution.hotline ? 'Có hotline & địa chỉ cơ sở' : 'Thiếu thông tin liên hệ đầy đủ',
    },
    {
      key: 'course_completeness',
      label: 'Thông tin khóa học đầy đủ',
      passed: hasCompleteCourses,
      weight: 15,
      note: `${instCourses.length} khóa học trong danh mục`,
    },
    {
      key: 'fee_transparency',
      label: 'Học phí minh bạch',
      passed: hasTransparentFees,
      weight: 15,
      note: hasTransparentFees ? 'Có học phí/ghi chú rõ ràng' : 'Cần bổ sung học phí/phí phát sinh',
    },
    {
      key: 'certificate_reference',
      label: 'Chứng chỉ có nguồn tham chiếu',
      passed: hasCertSource,
      weight: 10,
      note: hasCertSource ? 'Có tên chứng chỉ/loại văn bằng' : 'Chưa ghi rõ nguồn chứng chỉ',
    },
    {
      key: 'verified_reviews',
      label: 'Đánh giá từ học viên đã xác minh',
      passed: verifiedReviewsCount > 0,
      weight: 10,
      note: verifiedReviewsCount > 0 ? `${verifiedReviewsCount} đánh giá hợp lệ` : 'Chưa có đánh giá xác minh',
    },
    {
      key: 'response_sla',
      label: 'Tốc độ phản hồi (đang theo dõi)',
      passed: false,
      weight: 10,
      note: 'Chỉ chấm điểm khi có dữ liệu CRM thực trên production',
    },
    {
      key: 'update_history',
      label: 'Lịch sử cập nhật dữ liệu',
      passed: hasRecentUpdate,
      weight: 10,
      note: hasRecentUpdate ? 'Có mốc ngày cập nhật' : 'Chưa ghi nhận mốc cập nhật',
    },
  ];

  const earned = criteria.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  return { scorePct: earned, criteria };
}

export const SKILL_GRAPH_CATALOG: SkillGraphLink[] = [
  {
    id: 'sg-barista',
    occupation: 'Barista / Quản lý quầy pha chế',
    competencies: ['Pha chế espresso & đồ uống', 'Vận hành quầy & an toàn thực phẩm', 'Tính giá vốn F&B'],
    skills: ['Chiết xuất cà phê', 'Latte art', 'Quản lý nguyên liệu', 'Phục vụ khách hàng'],
    courseKeywords: ['barista', 'pha chế', 'cà phê', 'bánh'],
    certificateHints: ['Chứng nhận hoàn thành khóa nghề pha chế', 'Kiến thức VSATTP theo quy định'],
    careerOpportunities: ['Barista tại chuỗi cà phê / ROAR Coffee (adapter sandbox)', 'Trưởng ca quầy', 'Tự mở quán nhỏ'],
    assumptionsNote: 'Gợi ý khung nghề nghiệp tham khảo — không cam kết tuyển dụng hoặc mức lương.',
    trustTier: 'reference',
  },
  {
    id: 'sg-data',
    occupation: 'Chuyên viên Phân tích Dữ liệu (Data Analyst)',
    competencies: ['Xử lý & làm sạch dữ liệu', 'Trực quan hóa KPI', 'Tư duy bài toán kinh doanh'],
    skills: ['SQL', 'Excel nâng cao', 'Power BI / Looker Studio', 'Thống kê ứng dụng'],
    courseKeywords: ['dữ liệu', 'power bi', 'sql', 'data'],
    certificateHints: ['Chứng chỉ chuyên môn phân tích dữ liệu', 'Portfolio dự án thực tế'],
    careerOpportunities: ['Junior Data Analyst', 'BI Specialist', 'Business Operations Analyst'],
    assumptionsNote: 'Dự báo kỹ năng dựa trên nhu cầu phổ biến 2026; cần đối chiếu JD thực tế qua ViecAI khi bật live.',
    trustTier: 'estimated',
  },
  {
    id: 'sg-driving',
    occupation: 'Lái xe dịch vụ / Vận tải thương mại',
    competencies: ['Nắm vững luật giao thông', 'Xử lý tình huống an toàn', 'Bảo dưỡng xe cơ bản'],
    skills: ['Lý thuyết GPLX', 'Thực hành sa hình & đường trường', 'Lái xe phòng thủ'],
    courseKeywords: ['lái xe', 'gplx', 'ô tô', 'hạng b', 'hạng c'],
    certificateHints: ['Giấy phép lái xe do cơ quan có thẩm quyền cấp sau sát hạch'],
    careerOpportunities: ['Lái xe cá nhân / doanh nghiệp', 'Vận tải hành khách & hàng hóa'],
    assumptionsNote: 'Học Hành Asia chỉ hỗ trợ tra cứu & ôn luyện tham khảo; sát hạch do cơ quan chức năng thực hiện.',
    trustTier: 'reference',
  },
  {
    id: 'sg-hvac',
    occupation: 'Kỹ thuật viên Điện lạnh / Điện dân dụng',
    competencies: ['Đọc sơ đồ mạch', 'Lắp đặt & bảo trì thiết bị', 'An toàn điện bắt buộc'],
    skills: ['Sửa máy lạnh/tủ lạnh', 'Hàn ống đồng', 'Chẩn đoán lỗi inverter', 'An toàn lao động'],
    courseKeywords: ['điện lạnh', 'điện tử', 'cơ khí', 'an toàn'],
    certificateHints: ['Chứng chỉ nghề kỹ thuật', 'Huấn luyện an toàn điện theo nhóm'],
    careerOpportunities: ['Kỹ thuật viên bảo trì tòa nhà', 'Dịch vụ sửa chữa độc lập', 'Đội kỹ thuật doanh nghiệp'],
    assumptionsNote: 'Một số vị trí bắt buộc thẻ an toàn lao động theo quy định pháp luật hiện hành.',
    trustTier: 'reference',
  },
];
