import type {
  AppRole,
  CourseProgram,
  RegistrationIntent,
  RegistrationStatus,
} from '../types/education';

export const REGISTRATION_INTENT_LABELS: Record<RegistrationIntent, string> = {
  consult: 'Yêu cầu tư vấn',
  callback: 'Hẹn gọi lại tư vấn',
  trial: 'Đăng ký học thử',
  visit: 'Đặt lịch tham quan',
  hold: 'Yêu cầu giữ chỗ',
  application: 'Nộp hồ sơ ứng tuyển',
  enroll: 'Xác nhận nhập học',
  waitlist: 'Đăng ký danh sách chờ',
};

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  new: 'Mới tiếp nhận',
  assigned: 'Đã phân công',
  contacted: 'Đã liên hệ',
  scheduled: 'Đã hẹn lịch',
  submitted: 'Đã nộp hồ sơ',
  needs_docs: 'Cần bổ sung hồ sơ',
  reviewing: 'Đang xét duyệt',
  enrolled: 'Đã xác nhận nhập học',
  rejected: 'Không đạt / từ chối',
  withdrawn: 'Học viên rút hồ sơ',
  transferred: 'Chuyển đợt / cơ sở',
  cancelled: 'Đã hủy',
};

export const ALLOWED_REGISTRATION_TRANSITIONS: Record<
  RegistrationStatus,
  RegistrationStatus[]
> = {
  new: ['assigned', 'contacted', 'scheduled', 'submitted', 'enrolled', 'cancelled', 'withdrawn'],
  assigned: ['contacted', 'scheduled', 'submitted', 'needs_docs', 'reviewing', 'cancelled', 'withdrawn'],
  contacted: ['scheduled', 'submitted', 'needs_docs', 'reviewing', 'enrolled', 'rejected', 'cancelled', 'withdrawn'],
  scheduled: ['contacted', 'submitted', 'needs_docs', 'reviewing', 'enrolled', 'rejected', 'cancelled', 'withdrawn'],
  submitted: ['needs_docs', 'reviewing', 'scheduled', 'enrolled', 'rejected', 'transferred', 'withdrawn', 'cancelled'],
  needs_docs: ['submitted', 'reviewing', 'withdrawn', 'cancelled', 'rejected'],
  reviewing: ['needs_docs', 'scheduled', 'enrolled', 'rejected', 'transferred', 'withdrawn', 'cancelled'],
  enrolled: ['transferred', 'withdrawn', 'cancelled'],
  rejected: [],
  withdrawn: [],
  transferred: ['submitted', 'reviewing', 'enrolled', 'cancelled'],
  cancelled: [],
};

export function canTransitionRegistrationStatus(
  from: RegistrationStatus,
  to: RegistrationStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_REGISTRATION_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Check both CRM lifecycle validity AND caller role authorization. */
export function canRoleTransitionRegistrationStatus(
  role: AppRole,
  from: RegistrationStatus,
  to: RegistrationStatus
): boolean {
  if (!canTransitionRegistrationStatus(from, to)) return false;
  if (role === 'learner' || role === 'parent') {
    return to === 'withdrawn' || to === 'cancelled' || (from === 'needs_docs' && to === 'submitted');
  }
  if (role === 'counselor') {
    return ['assigned', 'contacted', 'scheduled', 'needs_docs', 'reviewing', 'cancelled'].includes(to);
  }
  return role === 'school_manager' || role === 'editor' || role === 'super_admin';
}

/** Create a deterministic content-bound idempotency key so conflicting payloads with same intent are detectable. */
export function createContentBoundIdempotencyKey(parts: {
  uid: string;
  courseId: string;
  cohortId?: string;
  intent: RegistrationIntent;
  phoneOrEmail: string;
  clientNonce?: string;
}): string {
  const normalized = [
    parts.uid.trim(),
    parts.courseId.trim(),
    (parts.cohortId || 'default').trim(),
    parts.intent,
    parts.phoneOrEmail.trim().toLowerCase().replace(/\s+/g, ''),
  ].join('|');
  // FNV-1a 32-bit deterministic hash (pure JS, works in Node + browser)
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const digest = (hash >>> 0).toString(16).padStart(8, '0');
  const nonce = (parts.clientNonce || 'v1').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
  return `${parts.intent}-${digest}-${nonce}`.slice(0, 64);
}

/** Generate a safe, rules-compliant idempotency key for a single submission intent. */
export function createIdempotencyKey(prefix = 'req'): string {
  const rand =
    typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-6)}`;
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'req';
  return `${safePrefix}-${rand}`;
}

/** Derive a deterministic Firestore document ID from an idempotency key (optionally UID-scoped) so retries never duplicate records. */
export function registrationIdFromIdempotencyKey(
  idempotencyKey: string,
  learnerUid?: string
): string {
  const clean = idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  if (learnerUid) {
    const uidPart = learnerUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
    if (uidPart) {
      return `reg-${uidPart}-${clean}`.slice(0, 120);
    }
  }
  return `reg-${clean}`;
}

export interface CreateRegistrationDeps {
  courseExists: boolean;
  courseInstitutionId?: string;
  courseCohortId?: string;
  courseApprovalStatus?: string;
  coursePausedOrHidden?: boolean;
  courseWindowOpen?: boolean;
  writeCreate: () => Promise<void>;
  readExistingAfterError: () => Promise<{ exists: boolean; learnerUid?: string; record?: unknown }>;
}

/**
 * Pure create-first idempotent registration coordinator:
 * - NEVER calls getDoc on a non-existent registration ID prior to create (which rules deny).
 * - Validates course eligibility before attempting write.
 * - On write failure (e.g. ambiguous retry where the first request actually committed),
 *   reads the deterministic ID strictly for same-UID recovery and rethrows genuine denials.
 */
export async function executeCreateFirstRegistration<T>(
  learnerUid: string,
  expectedInstitutionId: string,
  expectedCohortId: string | undefined,
  deps: CreateRegistrationDeps
): Promise<{ status: 'created' } | { status: 'recovered'; record: T }> {
  if (!deps.courseExists) {
    throw new Error('Khóa học chưa tồn tại trên hệ thống Firestore. Không thể gửi yêu cầu.');
  }
  if (deps.courseInstitutionId && deps.courseInstitutionId !== expectedInstitutionId) {
    throw new Error('Thông tin cơ sở đào tạo không khớp với khóa học đã chọn.');
  }
  if (deps.courseApprovalStatus !== 'approved') {
    throw new Error('Khóa học hiện chưa được duyệt mở tuyển công khai.');
  }
  if (deps.coursePausedOrHidden) {
    throw new Error('Đợt tuyển sinh này đã tạm dừng hoặc đã đóng.');
  }
  if (deps.courseWindowOpen === false) {
    throw new Error('Khóa học đang ngoài thời hạn nhận hồ sơ tuyển sinh.');
  }
  if (expectedCohortId && deps.courseCohortId && expectedCohortId !== deps.courseCohortId) {
    throw new Error('Mã đợt tuyển sinh không khớp với khóa học đang mở.');
  }

  try {
    await deps.writeCreate();
    return { status: 'created' };
  } catch (writeError) {
    const recovered: { exists: boolean; learnerUid?: string; record?: unknown } =
      await deps.readExistingAfterError().catch(() => ({ exists: false }));
    if (recovered.exists && recovered.learnerUid === learnerUid && recovered.record) {
      return { status: 'recovered', record: recovered.record as T };
    }
    throw writeError;
  }
}

/** Client-side in-flight lock to block double-clicks and preserve one idempotency key per intent. */
export class InFlightSubmissionGuard {
  private activeKey: string | null = null;
  private inFlight = false;

  getOrCreateKey(intentFingerprint: string): string {
    if (!this.activeKey || !this.activeKey.startsWith(`${intentFingerprint}-`)) {
      this.activeKey = createIdempotencyKey(intentFingerprint);
    }
    return this.activeKey;
  }

  tryAcquire(): boolean {
    if (this.inFlight) return false;
    this.inFlight = true;
    return true;
  }

  release(succeeded: boolean): void {
    this.inFlight = false;
    if (succeeded) {
      this.activeKey = null;
    }
  }

  isBusy(): boolean {
    return this.inFlight;
  }

  reset(): void {
    this.inFlight = false;
    this.activeKey = null;
  }
}

export interface AtomicSeatState {
  capacity: number;
  activeHoldCount: number;
  confirmedCount: number;
}

export interface AtomicSeatMutationResult {
  ok: boolean;
  reason?: 'no_seats_left' | 'already_held' | 'not_held' | 'invalid_transition';
  nextSeatState: AtomicSeatState;
  nextSeatHeld: boolean;
  nextStatus: RegistrationStatus;
}

/**
 * Pure atomic seat transition model mirrored in Firestore `runTransaction`:
 * - Consult / contacted leads NEVER decrement seats.
 * - Confirming seat hold (`enrolled`) decrements available seats by 1 atomically.
 * - Cancelling a seat-held registration restores available seats EXACTLY ONCE.
 */
export function evaluateAtomicSeatTransition(
  seatState: AtomicSeatState,
  currentStatus: RegistrationStatus,
  currentSeatHeld: boolean,
  targetStatus: RegistrationStatus
): AtomicSeatMutationResult {
  if (!canTransitionRegistrationStatus(currentStatus, targetStatus)) {
    return {
      ok: false,
      reason: 'invalid_transition',
      nextSeatState: { ...seatState },
      nextSeatHeld: currentSeatHeld,
      nextStatus: currentStatus,
    };
  }

  const remaining = Math.max(
    0,
    seatState.capacity - seatState.activeHoldCount - seatState.confirmedCount
  );

  // Confirm enrollment / hold seat: decrement strictly once
  if (targetStatus === 'enrolled' && !currentSeatHeld) {
    if (remaining <= 0) {
      return {
        ok: false,
        reason: 'no_seats_left',
        nextSeatState: { ...seatState },
        nextSeatHeld: currentSeatHeld,
        nextStatus: currentStatus,
      };
    }
    return {
      ok: true,
      nextSeatState: {
        ...seatState,
        confirmedCount: seatState.confirmedCount + 1,
      },
      nextSeatHeld: true,
      nextStatus: 'enrolled',
    };
  }

  // Cancel: restore seat strictly once if it was held
  if (targetStatus === 'cancelled' && currentSeatHeld) {
    return {
      ok: true,
      nextSeatState: {
        ...seatState,
        confirmedCount: Math.max(0, seatState.confirmedCount - 1),
      },
      nextSeatHeld: false,
      nextStatus: 'cancelled',
    };
  }

  // Consult / contacted / cancelling a non-held lead never mutates seat counters
  return {
    ok: true,
    nextSeatState: { ...seatState },
    nextSeatHeld: currentSeatHeld,
    nextStatus: targetStatus,
  };
}

/**
 * Critical course fields whose modification MUST reset `approvalStatus` to `pending`
 * and `windowConfirmed` to `false` until a moderator re-verifies.
 */
export const CRITICAL_COURSE_FIELDS: Array<keyof CourseProgram> = [
  'title',
  'institutionId',
  'tuitionVnd',
  'feeConfirmed',
  'openAt',
  'closeAt',
  'openAtMs',
  'closeAtMs',
  'isContinuous',
  'capacity',
  'cohortId',
  'branchId',
  'officialSourceUrl',
];

export function requiresReapprovalOnCourseEdit(
  previous: Partial<CourseProgram>,
  next: Partial<CourseProgram>
): { required: boolean; changedFields: string[] } {
  const changedFields: string[] = [];
  for (const field of CRITICAL_COURSE_FIELDS) {
    if (next[field] !== undefined && previous[field] !== next[field]) {
      changedFields.push(String(field));
    }
  }
  return {
    required: changedFields.length > 0,
    changedFields,
  };
}

/** Decide whether a registration request can hold a seat or must route to waitlist. */
export function evaluateWaitlistOrSeatIntent(
  seatState: AtomicSeatState,
  requestedIntent: RegistrationIntent,
  waitlistEnabled: boolean
): {
  allowed: boolean;
  effectiveIntent: RegistrationIntent;
  decrementsSeat: boolean;
  reason?: 'full_no_waitlist' | 'routed_to_waitlist';
} {
  if (
    requestedIntent === 'consult' ||
    requestedIntent === 'callback' ||
    requestedIntent === 'trial' ||
    requestedIntent === 'visit' ||
    requestedIntent === 'application'
  ) {
    return { allowed: true, effectiveIntent: requestedIntent, decrementsSeat: false };
  }
  if (requestedIntent === 'waitlist') {
    return { allowed: true, effectiveIntent: 'waitlist', decrementsSeat: false };
  }
  const remaining = Math.max(
    0,
    seatState.capacity - seatState.activeHoldCount - seatState.confirmedCount
  );
  if (seatState.capacity > 0 && remaining <= 0) {
    if (waitlistEnabled) {
      return {
        allowed: true,
        effectiveIntent: 'waitlist',
        decrementsSeat: false,
        reason: 'routed_to_waitlist',
      };
    }
    return {
      allowed: false,
      effectiveIntent: requestedIntent,
      decrementsSeat: false,
      reason: 'full_no_waitlist',
    };
  }
  return {
    allowed: true,
    effectiveIntent: requestedIntent,
    decrementsSeat: true,
  };
}

/** Monotonic session epoch counter to discard stale async responses after user switching. */
export class AsyncSessionEpoch {
  private epoch = 0;

  advance(): number {
    this.epoch += 1;
    return this.epoch;
  }

  current(): number {
    return this.epoch;
  }

  isCurrent(capturedEpoch: number): boolean {
    return capturedEpoch === this.epoch;
  }
}
