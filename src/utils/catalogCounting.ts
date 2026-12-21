import type {
  CourseProgram,
  EducationLevel,
  Institution,
  ProgramType,
  VerifiedOutcomeMetadata,
} from '../types/education';

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const VN_UTC_OFFSET = '+07:00';

export const EDUCATION_LEVEL_LABELS: Record<EducationLevel, string> = {
  'mam-non': 'Mầm non',
  'tieu-hoc': 'Tiểu học',
  thcs: 'THCS',
  thpt: 'THPT',
  'trung-cap': 'Trung cấp',
  'cao-dang': 'Cao đẳng',
  'dai-hoc': 'Đại học',
  'sau-dai-hoc': 'Sau đại học',
  'ngan-han': 'Khóa ngắn hạn',
  'chung-chi': 'Chứng chỉ',
  'du-hoc': 'Du học',
  'doanh-nghiep': 'Đào tạo doanh nghiệp',
};

export interface CatalogFilterCriteria {
  searchQuery?: string;
  selectedProgramType?: ProgramType | 'all';
  selectedInstitutionId?: string;
  selectedCategoryId?: string;
  selectedSubcategory?: string;
  selectedEducationLevel?: EducationLevel | 'all';
  radiusFilter?: string; // 'all' | 'online' | number km string
  hasUserSelectedLocation?: boolean;
  includeDemo?: boolean;
  onlyRecruiting?: boolean;
}

export interface SeatAvailability {
  status: 'available' | 'full' | 'waitlist' | 'contact';
  count: number | null;
  label: string;
}

export interface SafeRateResult {
  available: boolean;
  percent: number | null;
  label: string;
}

export interface ExclusionBreakdown {
  missingApproval: number;
  missingWindow: number;
  draftOrPending: number;
  rejectedOrFlagged: number;
  demo: number;
  deleted: number;
  hidden: number;
  paused: number;
  notYetOpen: number;
  expired: number;
  full: number;
  inactiveInstitution: number;
}

export interface CatalogMetrics {
  snapshotAtIso: string;
  timezone: typeof VN_TIMEZONE;
  platformTotalRows: number;
  recruitingInstitutionsCount: number;
  verifiedInstitutionsCount: number;
  recruitingProgramsCount: number;
  openCohortsCount: number;
  openClassesCount: number;
  branchesCount: number;
  waitlistCohortsCount: number;
  legacyUnmappedPostingsCount: number;
  excluded: ExclusionBreakdown;
  activeCourseIds: string[];
  activeInstitutionIds: string[];
  activeProgramIds: string[];
}

export interface ReconciliationSnapshot {
  source: 'firestore' | 'editorial_seed' | 'mixed';
  criteriaSummary: string;
  snapshotAtIso: string;
  timezone: typeof VN_TIMEZONE;
  metrics: CatalogMetrics;
  matchingRows: Array<{
    id: string;
    institutionId: string;
    programId: string;
    cohortId: string;
    mapped: boolean;
    title: string;
    approvalStatus: string;
    openWindowLabel: string;
    seatsLabel: string;
    dataSource: string;
  }>;
  excludedRows: Array<{
    id: string;
    title: string;
    reason: string;
  }>;
}

/** Accent-insensitive Vietnamese text normalization for search matching. */
export function normalizeVietnameseText(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse a timestamp or YYYY-MM-DD date string into epoch ms.
 * Date-only values are interpreted as Asia/Ho_Chi_Minh (+07:00).
 */
export function parseToUtcMs(
  value: string | undefined,
  boundary: 'start' | 'end' = 'start'
): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Date-only YYYY-MM-DD interpreted strictly in Asia/Ho_Chi_Minh
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const timePart = boundary === 'start' ? 'T00:00:00' : 'T23:59:59.999';
    const parsed = Date.parse(`${trimmed}${timePart}${VN_UTC_OFFSET}`);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

/** Compute remaining seat count strictly from quota - active holds - confirmed enrollments. */
export function getRemainingSeats(course: Partial<CourseProgram>): SeatAvailability {
  const hasExplicitCapacity =
    typeof course.capacity === 'number' && Number.isFinite(course.capacity) && course.capacity > 0;
  if (hasExplicitCapacity) {
    const holds = Math.max(0, Number(course.activeHoldCount) || 0);
    const confirmed = Math.max(0, Number(course.confirmedCount) || 0);
    const remaining = Math.max(0, (course.capacity as number) - holds - confirmed);
    if (remaining > 0) {
      return {
        status: 'available',
        count: remaining,
        label: `Còn ${remaining} suất`,
      };
    }
    return course.waitlistEnabled
      ? { status: 'waitlist', count: 0, label: 'Danh sách chờ' }
      : { status: 'full', count: 0, label: 'Đã đủ chỉ tiêu' };
  }

  // Legacy unmapped records only expose seatsLeft if explicitly provided and > 0
  if (
    course.capacity === null ||
    typeof course.seatsLeft !== 'number' ||
    !Number.isFinite(course.seatsLeft)
  ) {
    return { status: 'contact', count: null, label: 'Liên hệ trường' };
  }

  if (course.seatsLeft > 0) {
    return {
      status: 'available',
      count: course.seatsLeft,
      label: `Còn ${course.seatsLeft} suất`,
    };
  }

  return course.waitlistEnabled
    ? { status: 'waitlist', count: 0, label: 'Danh sách chờ' }
    : { status: 'full', count: 0, label: 'Đã đủ chỉ tiêu' };
}

/** Distinguish confirmed free tuition from unknown/contact-school pricing. */
export function formatTuitionDisplay(
  course: Pick<CourseProgram, 'tuitionVnd' | 'feeConfirmed' | 'tuitionKnown'>,
  lang: 'vi' | 'en' = 'vi'
): string {
  if (course.tuitionKnown === false) {
    return lang === 'en' ? 'Contact school' : 'Liên hệ trường';
  }
  if (!Number.isFinite(course.tuitionVnd) || course.tuitionVnd < 0) {
    return lang === 'en' ? 'Contact school' : 'Liên hệ trường';
  }
  if (course.tuitionVnd === 0) {
    if (course.feeConfirmed === true) {
      return lang === 'en' ? 'Free (confirmed)' : 'Miễn phí';
    }
    return lang === 'en' ? 'Contact school' : 'Liên hệ trường';
  }
  return `${new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'vi-VN').format(course.tuitionVnd)} đ`;
}

/** Never divide by zero or return fabricated percentages. */
export function calculateSafeRate(numerator: number, denominator: number): SafeRateResult {
  if (!Number.isFinite(denominator) || denominator <= 0) {
    return { available: false, percent: null, label: 'Chưa đủ dữ liệu' };
  }
  const safeNum = Number.isFinite(numerator) ? Math.max(0, numerator) : 0;
  const pct = Math.round((safeNum / denominator) * 1000) / 10;
  return { available: true, percent: pct, label: `${pct}% (${safeNum}/${denominator})` };
}

/** Verify alumni outcome metadata before allowing any outcome metric in live UI. */
export function getVerifiedOutcomeIfPublishable(
  course: Pick<CourseProgram, 'verifiedOutcome'>
): VerifiedOutcomeMetadata | null {
  const meta = course.verifiedOutcome;
  if (!meta) return null;
  if (meta.publishConsent !== true) return null;
  if (!meta.source?.trim() || !meta.period?.trim() || !meta.method?.trim()) return null;
  if (!Number.isFinite(meta.sampleSize) || meta.sampleSize <= 0) return null;
  return meta;
}

/** Verify whether an institution can display the "đã xác minh" badge. */
export function isInstitutionOfficiallyVerified(
  inst: Pick<Institution, 'verified' | 'verificationStatus' | 'verificationRecordId'> | undefined
): boolean {
  if (!inst) return false;
  if (inst.verificationStatus === 'verified' && Boolean(inst.verificationRecordId)) {
    return true;
  }
  return Boolean(inst.verified && inst.verificationRecordId);
}

/** Infer standardized education level from legacy trainingSystem when unmapped. */
export function inferEducationLevel(course: Pick<CourseProgram, 'educationLevel' | 'trainingSystem' | 'programType'>): EducationLevel {
  if (course.educationLevel) return course.educationLevel;
  const sys = (course.trainingSystem || '').toLowerCase();
  if (sys.includes('sau đại học')) return 'sau-dai-hoc';
  if (sys.includes('đại học') || sys.includes('cao đẳng')) return 'dai-hoc';
  if (sys.includes('trung cấp')) return 'trung-cap';
  if (sys.includes('chứng chỉ')) return 'chung-chi';
  return course.programType === 'chung-chi' ? 'chung-chi' : 'ngan-han';
}

export type CourseExclusionReason =
  | 'deleted'
  | 'demo'
  | 'hidden'
  | 'paused'
  | 'missing_approval'
  | 'missing_window'
  | 'draft_or_pending'
  | 'rejected_or_flagged'
  | 'inactive_institution'
  | 'not_yet_open'
  | 'expired'
  | 'full';

/** Check whether a course/cohort is currently open and publicly recruiting under [openAt, closeAt). */
export function evaluateRecruitingStatus(
  course: CourseProgram,
  institutionMap: Map<string, Institution>,
  nowMs: number,
  options: { includeDemo?: boolean } = {}
): { recruiting: boolean; waitlist: boolean; reason?: CourseExclusionReason } {
  if (course.isDeleted) return { recruiting: false, waitlist: false, reason: 'deleted' };
  if (course.isDemo && !options.includeDemo) {
    return { recruiting: false, waitlist: false, reason: 'demo' };
  }
  if (course.isHidden) return { recruiting: false, waitlist: false, reason: 'hidden' };
  if (course.isPaused) return { recruiting: false, waitlist: false, reason: 'paused' };

  // STRICT: Missing approvalStatus MUST NOT default to 'approved'
  const status = course.approvalStatus;
  if (!status) {
    return { recruiting: false, waitlist: false, reason: 'missing_approval' };
  }
  if (status === 'draft' || status === 'pending') {
    return { recruiting: false, waitlist: false, reason: 'draft_or_pending' };
  }
  if (status === 'rejected' || status === 'flagged') {
    return { recruiting: false, waitlist: false, reason: 'rejected_or_flagged' };
  }
  if (status === 'expired') {
    return { recruiting: false, waitlist: false, reason: 'expired' };
  }
  if (status !== 'approved') {
    return { recruiting: false, waitlist: false, reason: 'missing_approval' };
  }

  const inst = institutionMap.get(course.institutionId);
  if (
    !inst ||
    inst.isDeleted ||
    inst.isActive === false ||
    (inst.isDemo && !options.includeDemo)
  ) {
    return { recruiting: false, waitlist: false, reason: 'inactive_institution' };
  }

  // Enforce half-open [openAt, closeAt) window; missing/unconfirmed window awaits reconciliation unless explicitly continuous
  if (course.isContinuous !== true) {
    if (course.windowConfirmed === false) {
      return { recruiting: false, waitlist: false, reason: 'missing_window' };
    }
    const openMs = parseToUtcMs(course.openAt, 'start');
    const closeMs = parseToUtcMs(course.closeAt, 'end');
    if (openMs === null || closeMs === null || closeMs <= openMs) {
      return { recruiting: false, waitlist: false, reason: 'missing_window' };
    }
    if (nowMs < openMs) {
      return { recruiting: false, waitlist: false, reason: 'not_yet_open' };
    }
    if (nowMs >= closeMs) {
      return { recruiting: false, waitlist: false, reason: 'expired' };
    }
  }

  const seats = getRemainingSeats(course);
  if (seats.status === 'full') {
    return { recruiting: false, waitlist: false, reason: 'full' };
  }
  if (seats.status === 'waitlist') {
    return { recruiting: false, waitlist: true, reason: 'full' };
  }

  return { recruiting: true, waitlist: false };
}

/** Shared filter predicate used identically by course list AND counters. */
export function matchesCatalogFilter(
  course: CourseProgram & { distanceKm?: number; institution?: Institution },
  filter: CatalogFilterCriteria
): boolean {
  if (filter.selectedProgramType && filter.selectedProgramType !== 'all') {
    if (course.programType !== filter.selectedProgramType) return false;
  }
  if (filter.selectedInstitutionId && filter.selectedInstitutionId !== 'all') {
    if (course.institutionId !== filter.selectedInstitutionId) return false;
  }
  if (filter.selectedCategoryId && filter.selectedCategoryId !== 'all') {
    if (course.categoryId !== filter.selectedCategoryId) return false;
  }
  if (filter.selectedSubcategory) {
    if (
      normalizeVietnameseText(course.subcategory) !==
      normalizeVietnameseText(filter.selectedSubcategory)
    ) {
      return false;
    }
  }
  if (filter.selectedEducationLevel && filter.selectedEducationLevel !== 'all') {
    if (inferEducationLevel(course) !== filter.selectedEducationLevel) return false;
  }
  if (filter.radiusFilter === 'online') {
    if (!course.isOnline) return false;
  } else if (
    filter.radiusFilter &&
    filter.radiusFilter !== 'all' &&
    filter.hasUserSelectedLocation !== false
  ) {
    const maxKm = Number(filter.radiusFilter);
    if (Number.isFinite(maxKm) && maxKm > 0) {
      if (
        course.isOnline ||
        typeof course.distanceKm !== 'number' ||
        !Number.isFinite(course.distanceKm) ||
        course.distanceKm > maxKm
      ) {
        return false;
      }
    }
  }
  if (filter.searchQuery && filter.searchQuery.trim()) {
    const q = normalizeVietnameseText(filter.searchQuery);
    const haystack = normalizeVietnameseText(
      [
        course.title,
        course.code,
        course.summary,
        course.certificateName,
        course.trainingSystem,
        course.subcategory,
        course.district,
        course.city,
        course.address,
        course.campusName,
        course.institution?.name || '',
        course.institution?.shortName || '',
      ].join(' ')
    );
    if (!haystack.includes(q)) return false;
  }
  return true;
}

/**
 * Compute authoritative distinct catalog metrics without inflation,
 * offsetting, or double-counting legacy vs structured records.
 */
export function computeCatalogMetrics(
  courses: (CourseProgram & { distanceKm?: number; institution?: Institution })[],
  institutions: Institution[],
  filter: CatalogFilterCriteria = {},
  nowUtcIso: string = new Date().toISOString()
): CatalogMetrics {
  const nowMs = Date.parse(nowUtcIso);
  const instMap = new Map<string, Institution>();
  for (const inst of institutions) {
    instMap.set(inst.id, inst);
  }

  const excluded: ExclusionBreakdown = {
    missingApproval: 0,
    missingWindow: 0,
    draftOrPending: 0,
    rejectedOrFlagged: 0,
    demo: 0,
    deleted: 0,
    hidden: 0,
    paused: 0,
    notYetOpen: 0,
    expired: 0,
    full: 0,
    inactiveInstitution: 0,
  };

  const activeInstIds = new Set<string>();
  const verifiedInstIds = new Set<string>();
  const activeProgramIds = new Set<string>();
  const activeCohortIds = new Set<string>();
  const activeBranchKeys = new Set<string>();
  const activeCourseIds: string[] = [];
  const waitlistCohortIds = new Set<string>();
  const legacyUnmappedIds = new Set<string>();
  let openClassesCount = 0;

  // Deduplicate by record ID first so no record is ever counted twice
  const dedupedCourses = new Map<string, CourseProgram & { distanceKm?: number; institution?: Institution }>();
  for (const c of courses) {
    if (!dedupedCourses.has(c.id)) {
      dedupedCourses.set(c.id, c);
    }
  }

  for (const course of dedupedCourses.values()) {
    if (!matchesCatalogFilter(course, filter)) continue;

    const status = evaluateRecruitingStatus(course, instMap, nowMs, {
      includeDemo: filter.includeDemo,
    });

    if (!status.recruiting) {
      if (status.waitlist) {
        waitlistCohortIds.add(course.cohortId || course.id);
      }
      switch (status.reason) {
        case 'missing_approval':
          excluded.missingApproval += 1;
          break;
        case 'missing_window':
          excluded.missingWindow += 1;
          break;
        case 'draft_or_pending':
          excluded.draftOrPending += 1;
          break;
        case 'rejected_or_flagged':
          excluded.rejectedOrFlagged += 1;
          break;
        case 'demo':
          excluded.demo += 1;
          break;
        case 'deleted':
          excluded.deleted += 1;
          break;
        case 'hidden':
          excluded.hidden += 1;
          break;
        case 'paused':
          excluded.paused += 1;
          break;
        case 'not_yet_open':
          excluded.notYetOpen += 1;
          break;
        case 'expired':
          excluded.expired += 1;
          break;
        case 'full':
          excluded.full += 1;
          break;
        case 'inactive_institution':
          excluded.inactiveInstitution += 1;
          break;
      }
      continue;
    }

    activeCourseIds.push(course.id);
    activeInstIds.add(course.institutionId);
    if (isInstitutionOfficiallyVerified(instMap.get(course.institutionId))) {
      verifiedInstIds.add(course.institutionId);
    }

    const isMappedHierarchy = Boolean(course.programId && course.cohortId);
    if (isMappedHierarchy) {
      activeProgramIds.add(course.programId as string);
      activeCohortIds.add(course.cohortId as string);
    } else {
      legacyUnmappedIds.add(course.id);
      activeProgramIds.add(course.programId || course.id);
      activeCohortIds.add(course.cohortId || course.id);
    }

    activeBranchKeys.add(
      course.branchId || `${course.institutionId}::${normalizeVietnameseText(course.campusName || course.address)}`
    );
    openClassesCount += Math.max(1, Number(course.classCount) || 1);
  }

  return {
    snapshotAtIso: nowUtcIso,
    timezone: VN_TIMEZONE,
    platformTotalRows: dedupedCourses.size,
    recruitingInstitutionsCount: activeInstIds.size,
    verifiedInstitutionsCount: verifiedInstIds.size,
    recruitingProgramsCount: activeProgramIds.size,
    openCohortsCount: activeCohortIds.size,
    openClassesCount,
    branchesCount: activeBranchKeys.size,
    waitlistCohortsCount: waitlistCohortIds.size,
    legacyUnmappedPostingsCount: legacyUnmappedIds.size,
    excluded,
    activeCourseIds,
    activeInstitutionIds: Array.from(activeInstIds),
    activeProgramIds: Array.from(activeProgramIds),
  };
}

/** Build an auditable reconciliation snapshot for the Admin CMS. */
export function buildReconciliationSnapshot(
  source: ReconciliationSnapshot['source'],
  courses: CourseProgram[],
  institutions: Institution[],
  nowUtcIso: string = new Date().toISOString()
): ReconciliationSnapshot {
  const nowMs = Date.parse(nowUtcIso);
  const instMap = new Map(institutions.map((i) => [i.id, i]));
  const metrics = computeCatalogMetrics(courses, institutions, {}, nowUtcIso);

  const matchingRows: ReconciliationSnapshot['matchingRows'] = [];
  const excludedRows: ReconciliationSnapshot['excludedRows'] = [];
  const seen = new Set<string>();

  for (const c of courses) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const ev = evaluateRecruitingStatus(c, instMap, nowMs);
    if (!ev.recruiting) {
      excludedRows.push({
        id: c.id,
        title: c.title,
        reason: ev.reason || 'unknown',
      });
      continue;
    }
    const seats = getRemainingSeats(c);
    matchingRows.push({
      id: c.id,
      institutionId: c.institutionId,
      programId: c.programId || `(legacy:${c.id})`,
      cohortId: c.cohortId || `(legacy:${c.id})`,
      mapped: Boolean(c.programId && c.cohortId),
      title: c.title,
      approvalStatus: c.approvalStatus || 'missing',
      openWindowLabel: c.isContinuous
        ? 'Liên tục'
        : c.openAt && c.closeAt
        ? `${c.openAt} → ${c.closeAt}`
        : 'Chờ đối soát thời hạn',
      seatsLabel: seats.label,
      dataSource: c.dataSource || (source === 'editorial_seed' ? 'editorial_seed' : 'firestore'),
    });
  }

  return {
    source,
    criteriaSummary:
      'approvalStatus == approved · đơn vị đang hoạt động · không demo/xóa/ẩn/tạm dừng · nằm trong khung [openAt, closeAt) theo Asia/Ho_Chi_Minh hoặc liên tục · còn chỉ tiêu',
    snapshotAtIso: nowUtcIso,
    timezone: VN_TIMEZONE,
    metrics,
    matchingRows,
    excludedRows,
  };
}
