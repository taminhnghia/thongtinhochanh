import type { RegistrationIntent, RegistrationStatus } from '../types/education';

export const REGISTRATION_INTENT_LABELS: Record<RegistrationIntent, string> = {
  consult: 'Yêu cầu tư vấn',
  callback: 'Hẹn gọi lại tư vấn',
  trial: 'Đăng ký học thử',
  hold: 'Yêu cầu giữ chỗ',
  enroll: 'Xác nhận nhập học',
};

export const ALLOWED_REGISTRATION_TRANSITIONS: Record<
  RegistrationStatus,
  RegistrationStatus[]
> = {
  new: ['contacted', 'enrolled', 'cancelled'],
  contacted: ['enrolled', 'cancelled'],
  enrolled: ['cancelled'],
  cancelled: [],
};

export function canTransitionRegistrationStatus(
  from: RegistrationStatus,
  to: RegistrationStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_REGISTRATION_TRANSITIONS[from]?.includes(to) ?? false;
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
