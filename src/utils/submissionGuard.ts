import type { RegistrationStatus } from '../types/education';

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

/** Derive a deterministic Firestore document ID from an idempotency key so retries never duplicate records. */
export function registrationIdFromIdempotencyKey(idempotencyKey: string): string {
  const clean = idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  return `reg-${clean}`;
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
