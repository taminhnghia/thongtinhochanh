/**
 * V7.1–V8.0 Shared Connected Repository Layer
 * ---------------------------------------------------------------------------
 * Supports two transparent operating modes:
 *   1. Connected Mode: Firebase Firestore when user is authenticated & online.
 *   2. Sandbox Mode: UID-scoped localStorage clearly labeled as local/sandbox.
 *
 * CRITICAL SAFEGUARDS:
 * - Never claims a record was "sent to partner/admin" when stored locally.
 * - Never silently pushes localStorage personal data to Firestore without consent.
 * - Never self-grants partner/admin roles or verified badges from the client.
 * - Unified booking engine uses Firestore runTransaction + resourceLocks docs
 *   to prevent double-booking the same resource/date/timeSlot.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { assertRealWritesAllowed, auth, db, isFirestoreOfflineError } from '../firebase';
import type {
  ConnectedPartnerApplication,
  EducationBookingRecord,
  EducationPrivateContact,
  EducationProposalV8,
  EducationPublicRequest,
  LearningWalletEntry,
  PartnerApplicationStatus,
  ProposalStatusV8,
  RepositoryResult,
  UnifiedBookingStatus,
} from '../types/v8Types';
import { readScopedStorage, writeScopedStorage } from '../utils/accountStorage';
import {
  buildBookingSlotLockIds,
  buildResourceLockId,
  isBookingExpiredInVn,
  parseTimeSlotToMinutes,
} from '../utils/dataQuality';

function makeRequestId(prefix = 'REQ'): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).toUpperCase().slice(2, 6)}`;
}

const LOCAL_KEYS = {
  partnerApps: 'hha_v8_partner_applications_sandbox',
  rfqRequests: 'hha_v8_rfq_requests_sandbox',
  rfqProposals: 'hha_v8_rfq_proposals_sandbox',
  bookings: 'hha_v8_bookings_sandbox',
  wallet: 'hha_v8_learning_wallet_sandbox',
};

function getStorage(): Storage | null {
  return typeof window !== 'undefined' ? window.localStorage : null;
}

function isSignedInVerified(): boolean {
  return Boolean(auth.currentUser?.uid);
}

function isValidFirestoreId(id?: string | null): boolean {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id.trim());
}

function normalizeResourceSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'default';
}

function getWriteLockError<T>(fallbackData: T, requestId?: string): RepositoryResult<T> | null {
  const check = assertRealWritesAllowed();
  if (check.ok) return null;
  return {
    ok: false,
    mode: 'connected',
    status: 'failed',
    data: fallbackData,
    errorCode: check.code,
    requestId: requestId || makeRequestId('LOCK'),
    message: check.message,
  };
}

function shortCode(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${ts}${rand}`;
}

function describeFirestoreErr(error: unknown): { offline: boolean; permission: boolean; message: string } {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const offline = isFirestoreOfflineError(error);
  const permission = code === 'permission-denied';
  if (offline) {
    return {
      offline: true,
      permission: false,
      message: 'Đang ngoại tuyến hoặc chưa kết nối được Firebase Firestore. Vui lòng thử lại.',
    };
  }
  if (permission) {
    return {
      offline: false,
      permission: true,
      message:
        'Từ chối quyền truy cập Firestore (có thể email chưa xác minh hoặc không thuộc phạm vi tài khoản/đơn vị này).',
    };
  }
  return {
    offline: false,
    permission: false,
    message: error instanceof Error ? error.message : 'Lỗi kết nối dữ liệu.',
  };
}

// =============================================================================
// 1. Connected Partner Onboarding (partnerApplications)
// =============================================================================
export async function loadPartnerApplicationsRepo(
  userUid: string | null,
  isAdminOrEditor = false
): Promise<RepositoryResult<ConnectedPartnerApplication[]>> {
  if (!userUid || !isSignedInVerified()) {
    const local = userUid
      ? readScopedStorage<ConnectedPartnerApplication[]>(getStorage(), LOCAL_KEYS.partnerApps, userUid, [])
      : [];
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: Array.isArray(local) ? local : [],
      message: userUid
        ? 'Chế độ Sandbox cục bộ (chưa đăng nhập Firebase xác thực).'
        : 'Đăng nhập để xem và gửi hồ sơ đối tác lên Firestore.',
    };
  }

  try {
    const q = isAdminOrEditor
      ? query(collection(db, 'partnerApplications'), orderBy('createdAtIso', 'desc'), limit(60))
      : query(
          collection(db, 'partnerApplications'),
          where('ownerUid', '==', userUid),
          orderBy('createdAtIso', 'desc'),
          limit(30)
        );
    const snap = await getDocs(q);
    const rows: ConnectedPartnerApplication[] = snap.docs.map((d) => ({
      ...(d.data() as ConnectedPartnerApplication),
      id: d.id,
      storageMode: 'connected',
    }));
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: rows,
      message: `Đã đồng bộ ${rows.length} hồ sơ đối tác từ Firebase Firestore.`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'FIRESTORE_READ_FAILED',
      requestId: makeRequestId('PA'),
      message: `${info.message} Không tự chuyển sang dữ liệu Sandbox cục bộ khi ở chế độ Connected.`,
      retryable: info.offline,
    };
  }
}

export async function submitPartnerApplicationRepo(
  userUid: string | null,
  draft: Omit<
    ConnectedPartnerApplication,
    'id' | 'applicationCode' | 'ownerUid' | 'verificationStatus' | 'history' | 'createdAtIso' | 'updatedAtIso' | 'storageMode'
  >,
  saveAsSandboxWhenOffline = true
): Promise<RepositoryResult<ConnectedPartnerApplication | null>> {
  const nowIso = new Date().toISOString();
  const id = `pt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const applicationCode = shortCode('PT');
  const record: ConnectedPartnerApplication = {
    ...draft,
    id,
    applicationCode,
    ownerUid: userUid || 'guest',
    verificationStatus: 'pending_review',
    history: [
      {
        atIso: nowIso,
        actorUid: userUid || 'guest',
        actorLabel: draft.organizationName,
        status: 'pending_review',
        note: 'Gửi hồ sơ đăng ký đối tác mới.',
      },
    ],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    storageMode: 'sandbox',
  };

  if (!userUid || !isSignedInVerified()) {
    if (!saveAsSandboxWhenOffline) {
      return {
        ok: false,
        mode: 'sandbox',
        status: 'failed',
        data: null,
        message: 'Cần đăng nhập Google (Firebase) để gửi hồ sơ thật tới quản trị viên.',
      };
    }
    const current = userUid
      ? readScopedStorage<ConnectedPartnerApplication[]>(getStorage(), LOCAL_KEYS.partnerApps, userUid, [])
      : [];
    if (userUid) {
      writeScopedStorage(getStorage(), LOCAL_KEYS.partnerApps, userUid, [record, ...current]);
    }
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: record,
      message: `Đã lưu BẢN NHÁP cục bộ (${applicationCode}). CHƯA gửi tới quản trị viên vì chưa kết nối Firebase Auth.`,
    };
  }

  const writeLock = getWriteLockError<ConnectedPartnerApplication | null>(null);
  if (writeLock) return writeLock;

  try {
    const connectedRecord: ConnectedPartnerApplication = { ...record, storageMode: 'connected' };
    await setDoc(doc(db, 'partnerApplications', id), {
      ...connectedRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: connectedRecord,
      message: `Đã gửi hồ sơ ${applicationCode} lên Firebase Firestore. Đang chờ quản trị viên xét duyệt.`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: null,
      message: `${info.message} Hồ sơ CHƯA được gửi tới quản trị viên.`,
      retryable: info.offline,
    };
  }
}

export async function reviewPartnerApplicationRepo(params: {
  appId: string;
  nextStatus: PartnerApplicationStatus;
  reviewerUid: string;
  reviewerEmail: string;
  reviewerNote: string;
  linkedInstitutionId?: string;
}): Promise<RepositoryResult<boolean>> {
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Chỉ quản trị viên đã đăng nhập Firebase mới có thể duyệt hồ sơ đối tác.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false);
  if (writeLock) return writeLock;
  try {
    const ref = doc(db, 'partnerApplications', params.appId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Không tìm thấy hồ sơ đối tác.');
      const existing = snap.data() as ConnectedPartnerApplication;
      const nowIso = new Date().toISOString();
      const history = [
        ...(Array.isArray(existing.history) ? existing.history : []),
        {
          atIso: nowIso,
          actorUid: params.reviewerUid,
          actorLabel: params.reviewerEmail,
          status: params.nextStatus,
          note: params.reviewerNote.trim().slice(0, 300),
        },
      ].slice(-25);
      tx.update(ref, {
        verificationStatus: params.nextStatus,
        assignedReviewerUid: params.reviewerUid,
        assignedReviewerEmail: params.reviewerEmail,
        reviewerNote: params.reviewerNote.trim().slice(0, 300),
        ...(params.linkedInstitutionId ? { linkedInstitutionId: params.linkedInstitutionId } : {}),
        history,
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      });
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      message: `Đã cập nhật trạng thái hồ sơ sang "${params.nextStatus}".`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      message: info.message,
      retryable: info.offline,
    };
  }
}

// =============================================================================
// 2. Two-Way Education RFQ Marketplace (Public Request + Segregated Contact)
// =============================================================================
export async function loadEducationRequestsRepo(
  userUid: string | null,
  includeOpenMarketplace = false
): Promise<RepositoryResult<EducationPublicRequest[]>> {
  if (!userUid || !isSignedInVerified()) {
    const local = userUid
      ? readScopedStorage<EducationPublicRequest[]>(getStorage(), LOCAL_KEYS.rfqRequests, userUid, [])
      : [];
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: Array.isArray(local) ? local : [],
      message: 'Đang dùng chế độ Sandbox cục bộ (yêu cầu chưa công bố sang tài khoản đối tác khác).',
    };
  }
  try {
    const q = includeOpenMarketplace
      ? query(
          collection(db, 'educationRequests'),
          where('status', 'in', ['open', 'proposals_received']),
          orderBy('createdAtIso', 'desc'),
          limit(50)
        )
      : query(
          collection(db, 'educationRequests'),
          where('ownerUid', '==', userUid),
          orderBy('createdAtIso', 'desc'),
          limit(40)
        );
    const snap = await getDocs(q);
    const rows: EducationPublicRequest[] = snap.docs.map((d) => ({
      ...(d.data() as EducationPublicRequest),
      id: d.id,
      storageMode: 'connected',
    }));
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: rows,
      message: `Đã tải ${rows.length} nhu cầu học tập từ Firestore.`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      message: info.message,
      retryable: info.offline,
    };
  }
}

export async function createEducationRequestRepo(
  userUid: string | null,
  publicDraft: Omit<
    EducationPublicRequest,
    'id' | 'requestCode' | 'ownerUid' | 'status' | 'createdAtIso' | 'updatedAtIso' | 'storageMode' | 'reportCount'
  >,
  privateContactDraft: { contactName: string; contactPhone: string; contactEmail: string } | null
): Promise<RepositoryResult<EducationPublicRequest | null>> {
  const nowIso = new Date().toISOString();
  const id = `rfq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const requestCode = shortCode('RFQ');
  const record: EducationPublicRequest = {
    ...publicDraft,
    id,
    requestCode,
    ownerUid: userUid || 'guest',
    status: 'open',
    reportCount: 0,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    storageMode: 'sandbox',
  };

  if (!userUid || !isSignedInVerified()) {
    if (userUid) {
      const current = readScopedStorage<EducationPublicRequest[]>(
        getStorage(),
        LOCAL_KEYS.rfqRequests,
        userUid,
        []
      );
      writeScopedStorage(getStorage(), LOCAL_KEYS.rfqRequests, userUid, [record, ...current]);
    }
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: record,
      message: `Đã lưu bản nháp nhu cầu (${requestCode}) trên thiết bị. CHƯA gửi tới đối tác (cần đăng nhập Firebase).`,
    };
  }

  const writeLock = getWriteLockError<EducationPublicRequest | null>(null);
  if (writeLock) return writeLock;

  try {
    const batch = writeBatch(db);
    const connectedRecord: EducationPublicRequest = { ...record, storageMode: 'connected' };
    batch.set(doc(db, 'educationRequests', id), {
      ...connectedRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Segregate private contact into its own protected collection
    if (publicDraft.contactConsentShared && privateContactDraft) {
      const contactDoc: EducationPrivateContact = {
        requestId: id,
        ownerUid: userUid,
        contactConsentShared: true,
        contactName: privateContactDraft.contactName.trim().slice(0, 120),
        contactPhone: privateContactDraft.contactPhone.trim().slice(0, 24),
        contactEmail: privateContactDraft.contactEmail.trim().slice(0, 120),
        consentedPartnerIds: [],
        updatedAtIso: nowIso,
      };
      batch.set(doc(db, 'requestPrivateContacts', id), contactDoc);
    }
    await batch.commit();
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: connectedRecord,
      message: `Đã công bố nhu cầu ${requestCode} lên Firestore (thông tin liên hệ tách riêng, chỉ mở khi bạn đồng ý).`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: null,
      message: `${info.message} Yêu cầu CHƯA được gửi tới đối tác.`,
      retryable: info.offline,
    };
  }
}

export async function loadProposalsForUserRepo(
  userUid: string | null,
  managedInstitutionId?: string | null
): Promise<RepositoryResult<EducationProposalV8[]>> {
  if (!userUid || !isSignedInVerified()) {
    const local = userUid
      ? readScopedStorage<EducationProposalV8[]>(getStorage(), LOCAL_KEYS.rfqProposals, userUid, [])
      : [];
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: Array.isArray(local) ? local : [],
      message: 'Sandbox cục bộ — chỉ hiển thị dữ liệu thiết bị.',
    };
  }
  try {
    const q = managedInstitutionId
      ? query(
          collection(db, 'educationProposals'),
          where('partnerId', '==', managedInstitutionId),
          orderBy('createdAtIso', 'desc'),
          limit(50)
        )
      : query(
          collection(db, 'educationProposals'),
          where('requestOwnerUid', '==', userUid),
          orderBy('createdAtIso', 'desc'),
          limit(50)
        );
    const snap = await getDocs(q);
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: snap.docs.map((d) => ({
        ...(d.data() as EducationProposalV8),
        id: d.id,
        storageMode: 'connected',
      })),
      message: 'Đã đồng bộ báo giá từ Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      message: info.message,
      retryable: info.offline,
    };
  }
}

export async function submitPartnerProposalRepo(
  draft: Omit<EducationProposalV8, 'id' | 'status' | 'createdAtIso' | 'updatedAtIso' | 'storageMode'>
): Promise<RepositoryResult<EducationProposalV8 | null>> {
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: null,
      message: 'Đối tác cần đăng nhập tài khoản được cấp quyền trường để gửi báo giá thật.',
    };
  }
  const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  const payload: EducationProposalV8 = {
    ...draft,
    id,
    status: 'submitted',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    storageMode: 'connected',
  };
  const writeLock = getWriteLockError<EducationProposalV8 | null>(null);
  if (writeLock) return writeLock;
  try {
    await setDoc(doc(db, 'educationProposals', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: payload,
      message: 'Đã gửi báo giá chính thức tới học viên qua Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: null,
      message: info.message,
      retryable: info.offline,
    };
  }
}

export async function respondToProposalRepo(
  proposalId: string,
  status: ProposalStatusV8,
  learnerFeedbackNote?: string
): Promise<RepositoryResult<boolean>> {
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Cần đăng nhập Firebase để phản hồi báo giá.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false);
  if (writeLock) return writeLock;
  try {
    await updateDoc(doc(db, 'educationProposals', proposalId), {
      status,
      learnerFeedbackNote: (learnerFeedbackNote || '').trim().slice(0, 300),
      updatedAtIso: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      message: 'Đã cập nhật phản hồi đề xuất trên Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      message: info.message,
      retryable: info.offline,
    };
  }
}

export async function flagEducationRequestRepo(requestId: string): Promise<RepositoryResult<boolean>> {
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Cần đăng nhập Firebase để gửi phản ánh kiểm duyệt.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false);
  if (writeLock) return writeLock;
  try {
    await updateDoc(doc(db, 'educationRequests', requestId), {
      status: 'flagged',
      updatedAtIso: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      message: 'Đã gắn cờ kiểm duyệt nhu cầu trên Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      message: info.message,
    };
  }
}

// =============================================================================
// 3. Unified Education Booking Engine (Transactional Resource Conflict Check)
// =============================================================================
export async function loadEducationBookingsRepo(
  userUid: string | null,
  managedInstitutionId?: string | null
): Promise<RepositoryResult<EducationBookingRecord[]>> {
  if (!userUid || !isSignedInVerified()) {
    const local = userUid
      ? readScopedStorage<EducationBookingRecord[]>(getStorage(), LOCAL_KEYS.bookings, userUid, [])
      : [];
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: Array.isArray(local) ? local : [],
      message: 'Đang hiển thị lịch tự lập cục bộ (chưa đồng bộ tới trung tâm).',
    };
  }
  try {
    const q = managedInstitutionId
      ? query(
          collection(db, 'educationBookings'),
          where('institutionId', '==', managedInstitutionId),
          orderBy('date', 'desc'),
          limit(60)
        )
      : query(
          collection(db, 'educationBookings'),
          where('ownerUid', '==', userUid),
          orderBy('date', 'desc'),
          limit(60)
        );
    const snap = await getDocs(q);
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: snap.docs.map((d) => ({
        ...(d.data() as EducationBookingRecord),
        id: d.id,
        storageMode: 'connected',
      })),
      message: 'Đã đồng bộ lịch đặt từ Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      message: info.message,
      retryable: info.offline,
    };
  }
}

/**
 * Create a booking with atomic resource conflict check inside Firestore runTransaction.
 * Guarantees two users cannot confirm/reserve the same resource/date/timeSlot simultaneously.
 */
export async function createTransactionalBookingRepo(
  userUid: string | null,
  draft: Omit<
    EducationBookingRecord,
    'id' | 'bookingCode' | 'ownerUid' | 'status' | 'resourceVerified' | 'createdAtIso' | 'updatedAtIso' | 'storageMode'
  >,
  options?: {
    idempotencyKey?: string;
    maxCapacity?: number;
    additionalResources?: Array<{ resourceType: EducationBookingRecord['resourceType']; resourceId: string }>;
    resourceUnavailable?: boolean;
  }
): Promise<RepositoryResult<EducationBookingRecord | null>> {
  const requestId = makeRequestId('BKREQ');
  const nowIso = new Date().toISOString();
  const safeIdKey = options?.idempotencyKey?.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const id = safeIdKey ? `bk_${safeIdKey}` : `bk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const bookingCode = shortCode('BK');

  if (options?.resourceUnavailable) {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: null,
      errorCode: 'RESOURCE_UNAVAILABLE',
      requestId,
      message: 'Tài nguyên/xe/giảng viên hiện tạm ngừng hoạt động hoặc nghỉ đột xuất. Vui lòng chọn khung khác.',
    };
  }

  if (isBookingExpiredInVn(draft.date, draft.timeSlot)) {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: null,
      errorCode: 'BOOKING_EXPIRED',
      requestId,
      message: 'Ngày/khung giờ đã qua theo giờ Việt Nam (Asia/Ho_Chi_Minh).',
    };
  }

  if (typeof options?.maxCapacity === 'number' && draft.seatsRequested > options.maxCapacity) {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: null,
      errorCode: 'CAPACITY_EXCEEDED',
      requestId,
      message: `Số chỗ yêu cầu (${draft.seatsRequested}) vượt quá sức chứa tối đa (${options.maxCapacity}).`,
    };
  }

  if (!userUid || !isSignedInVerified()) {
    const local: EducationBookingRecord = {
      ...draft,
      id,
      bookingCode,
      ownerUid: userUid || 'guest',
      status: 'requested',
      resourceVerified: false,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      storageMode: 'sandbox',
    };
    if (userUid) {
      const current = readScopedStorage<EducationBookingRecord[]>(
        getStorage(),
        LOCAL_KEYS.bookings,
        userUid,
        []
      );
      writeScopedStorage(getStorage(), LOCAL_KEYS.bookings, userUid, [local, ...current]);
    }
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: local,
      requestId,
      message: `Đã lưu kế hoạch lịch (${bookingCode}) trên thiết bị. CHƯA gửi tới trung tâm và CHƯA khóa tài nguyên thật.`,
    };
  }

  const writeLock = getWriteLockError<EducationBookingRecord | null>(null, requestId);
  if (writeLock) return writeLock;

  const parsedRange = parseTimeSlotToMinutes(draft.timeSlot);
  const allResources = [
    { resourceType: draft.resourceType, resourceId: draft.resourceId },
    ...(options?.additionalResources || []),
  ];
  const lockIds = buildBookingSlotLockIds(draft.institutionId, allResources, draft.date, draft.timeSlot, 30);
  const primaryLockId = lockIds[0] || buildResourceLockId(draft.institutionId, draft.resourceType, draft.resourceId, draft.date, draft.timeSlot);
  const bookingRef = doc(db, 'educationBookings', id);

  try {
    const connectedRecord: EducationBookingRecord = {
      ...draft,
      id,
      bookingCode,
      ownerUid: userUid,
      status: 'requested',
      resourceVerified: true,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      storageMode: 'connected',
    };

    await runTransaction(db, async (tx) => {
      // STRICT: Execute ALL tx.get() reads BEFORE any tx.set() / tx.update() writes
      const existingBookingSnap = safeIdKey ? await tx.get(bookingRef) : null;
      if (existingBookingSnap?.exists()) {
        return; // Idempotent retry: already committed with the same idempotencyKey
      }

      const lockRefs = lockIds.map((lid) => doc(db, 'resourceLocks', lid));
      const lockSnaps = await Promise.all(lockRefs.map((ref) => tx.get(ref)));
      for (const lockSnap of lockSnaps) {
        if (lockSnap.exists()) {
          const lockData = lockSnap.data() as { status?: string; ownerUid?: string };
          if (lockData.status !== 'released') {
            throw new Error('CONFLICT_RESOURCE_SLOT');
          }
        }
      }

      // Now execute ALL writes atomically
      lockRefs.forEach((lockRef, idx) => {
        const lid = lockIds[idx];
        tx.set(lockRef, {
          lockId: lid,
          bookingId: id,
          institutionId: draft.institutionId,
          resourceType: draft.resourceType,
          resourceId: draft.resourceId,
          date: draft.date,
          timeSlot: draft.timeSlot,
          intervalStartMin: parsedRange?.startMin ?? null,
          intervalEndMin: parsedRange?.endMin ?? null,
          ownerUid: userUid,
          status: 'held',
          updatedAt: serverTimestamp(),
        });
      });
      tx.set(bookingRef, {
        ...connectedRecord,
        lockId: primaryLockId,
        lockIds,
        requestId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: connectedRecord,
      requestId,
      message: `Đã tạo yêu cầu đặt lịch ${bookingCode} và khóa ${lockIds.length} khung tài nguyên (${draft.resourceLabel}) qua Firestore transaction.`,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'CONFLICT_RESOURCE_SLOT') {
      return {
        ok: false,
        mode: 'connected',
        status: 'failed',
        data: null,
        errorCode: 'CONFLICT_RESOURCE_SLOT',
        requestId,
        message: 'Khung giờ/khoảng thời gian hoặc tài nguyên này trùng với lịch đã đặt trước. Vui lòng chọn giờ/xe/phòng khác.',
      };
    }
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: null,
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'BOOKING_TX_FAILED',
      requestId,
      message: `${info.message} Chưa xác nhận giữ lịch.`,
      retryable: info.offline,
    };
  }
}

export async function updateBookingStatusRepo(
  booking: EducationBookingRecord,
  nextStatus: UnifiedBookingStatus,
  staffConfirmationNote?: string
): Promise<RepositoryResult<boolean>> {
  const requestId = makeRequestId('BKUPD');
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'AUTH_REQUIRED',
      requestId,
      message: 'Cần đăng nhập Firebase để cập nhật trạng thái đặt lịch.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false, requestId);
  if (writeLock) return writeLock;
  const shouldRelease = nextStatus === 'cancelled' || nextStatus === 'completed';
  try {
    await runTransaction(db, async (tx) => {
      const bookingRef = doc(db, 'educationBookings', booking.id);
      // STRICT: ALL reads MUST precede ALL writes inside Firestore transactions
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        throw new Error('BOOKING_NOT_FOUND');
      }
      const stored = bookingSnap.data() as { lockIds?: string[]; lockId?: string };
      const fallbackLockIds = buildBookingSlotLockIds(
        booking.institutionId,
        [{ resourceType: booking.resourceType, resourceId: booking.resourceId }],
        booking.date,
        booking.timeSlot,
        30
      );
      const lockIdsToRelease = Array.isArray(stored.lockIds) && stored.lockIds.length > 0
        ? stored.lockIds
        : stored.lockId
          ? [stored.lockId]
          : fallbackLockIds;

      const lockRefs = shouldRelease ? lockIdsToRelease.map((lid) => doc(db, 'resourceLocks', lid)) : [];
      const lockSnaps = shouldRelease ? await Promise.all(lockRefs.map((ref) => tx.get(ref))) : [];

      // Now execute writes atomically
      tx.update(bookingRef, {
        status: nextStatus,
        ...(staffConfirmationNote ? { staffConfirmationNote: staffConfirmationNote.trim().slice(0, 240) } : {}),
        updatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      if (shouldRelease) {
        lockSnaps.forEach((snap, idx) => {
          if (snap.exists()) {
            tx.update(lockRefs[idx], { status: 'released', updatedAt: serverTimestamp() });
          }
        });
      }
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      requestId,
      message: `Đã chuyển trạng thái lịch sang "${nextStatus}"${shouldRelease ? ' và giải phóng khóa tài nguyên.' : '.'}`,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'BOOKING_NOT_FOUND') {
      return {
        ok: false,
        mode: 'connected',
        status: 'failed',
        data: false,
        errorCode: 'BOOKING_NOT_FOUND',
        requestId,
        message: 'Không tìm thấy lịch đặt trên Firestore.',
      };
    }
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'BOOKING_UPDATE_FAILED',
      requestId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

// =============================================================================
// 4. Learning Wallet (Sandbox Planning Tool Only — Owner-Isolated)
// =============================================================================
export async function loadLearningWalletRepo(
  userUid: string | null
): Promise<RepositoryResult<LearningWalletEntry[]>> {
  if (!userUid || !isSignedInVerified()) {
    const local = userUid
      ? readScopedStorage<LearningWalletEntry[]>(getStorage(), LOCAL_KEYS.wallet, userUid, [])
      : [];
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: Array.isArray(local) ? local : [],
      message: 'Công cụ lập kế hoạch ngân sách cục bộ (không phải ví điện tử / thanh toán thật).',
    };
  }
  try {
    const q = query(
      collection(db, 'learningWalletItems'),
      where('ownerUid', '==', userUid),
      orderBy('createdAtIso', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: snap.docs.map((d) => ({ ...(d.data() as LearningWalletEntry), id: d.id })),
      message: 'Đã đồng bộ kế hoạch ngân sách học tập từ Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'WALLET_READ_FAILED',
      requestId: makeRequestId('WAL'),
      message: `${info.message} Không tự chuyển sang Sandbox khi đọc Firestore thất bại.`,
      retryable: info.offline,
    };
  }
}

export async function saveLearningWalletEntryRepo(
  userUid: string | null,
  entry: Omit<LearningWalletEntry, 'id' | 'ownerUid' | 'createdAtIso' | 'updatedAtIso'>
): Promise<RepositoryResult<LearningWalletEntry | null>> {
  const nowIso = new Date().toISOString();
  const id = `wal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record: LearningWalletEntry = {
    ...entry,
    id,
    ownerUid: userUid || 'guest',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  if (!userUid || !isSignedInVerified()) {
    if (userUid) {
      const current = readScopedStorage<LearningWalletEntry[]>(
        getStorage(),
        LOCAL_KEYS.wallet,
        userUid,
        []
      );
      writeScopedStorage(getStorage(), LOCAL_KEYS.wallet, userUid, [record, ...current]);
    }
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: record,
      message: 'Đã lưu khoản dự toán trên thiết bị (Sandbox — không phát sinh giao dịch thật).',
    };
  }
  const writeLock = getWriteLockError<LearningWalletEntry | null>(null);
  if (writeLock) return writeLock;
  try {
    await setDoc(doc(db, 'learningWalletItems', id), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: record,
      message: 'Đã lưu dự toán học tập vào Firestore (không phải ví điện tử / thanh toán).',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: null,
      message: info.message,
      retryable: info.offline,
    };
  }
}

/** Explicit opt-in migration helper: ONLY runs when user clicks consent button. */
export async function readPrivateContactIfConsented(
  requestId: string
): Promise<RepositoryResult<EducationPrivateContact | null>> {
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: null,
      message: 'Cần đăng nhập Firebase để kiểm tra quyền truy cập liên hệ.',
    };
  }
  try {
    const snap = await getDoc(doc(db, 'requestPrivateContacts', requestId));
    if (!snap.exists()) {
      return {
        ok: true,
        mode: 'connected',
        status: 'success',
        data: null,
        message: 'Người học chưa bật đồng ý chia sẻ thông tin liên hệ.',
      };
    }
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: snap.data() as EducationPrivateContact,
      message: 'Đã đọc thông tin liên hệ được phép chia sẻ.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.permission ? 'failed' : info.offline ? 'offline' : 'failed',
      data: null,
      errorCode: info.permission ? 'PERMISSION_DENIED' : info.offline ? 'OFFLINE' : 'CONTACT_READ_FAILED',
      requestId: makeRequestId('CNT'),
      message: info.permission
        ? 'Bạn chưa có quyền xem thông tin liên hệ riêng tư của yêu cầu này.'
        : info.message,
    };
  }
}

/** Explicit grant/revoke helper for RFQ private contact sharing consent. */
export async function updatePrivateContactConsentRepo(
  requestId: string,
  contactConsentShared: boolean,
  consentedPartnerIds: string[]
): Promise<RepositoryResult<boolean>> {
  const trackingId = makeRequestId('CNS');
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'AUTH_REQUIRED',
      requestId: trackingId,
      message: 'Cần đăng nhập Firebase để cập nhật quyền chia sẻ thông tin liên hệ.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false, trackingId);
  if (writeLock) return writeLock;
  try {
    const cleanPartners = Array.from(
      new Set(
        consentedPartnerIds
          .map((p) => p.trim())
          .filter((p) => /^[a-zA-Z0-9_-]{1,64}$/.test(p))
      )
    ).slice(0, 20);
    await updateDoc(doc(db, 'requestPrivateContacts', requestId), {
      contactConsentShared: Boolean(contactConsentShared),
      consentedPartnerIds: contactConsentShared ? cleanPartners : [],
      updatedAtIso: new Date().toISOString(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      requestId: trackingId,
      message: contactConsentShared
        ? `Đã cập nhật đồng ý chia sẻ liên hệ cho ${cleanPartners.length} đối tác đã chọn.`
        : 'Đã thu hồi toàn bộ quyền chia sẻ thông tin liên hệ của yêu cầu này.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'CONSENT_UPDATE_FAILED',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

/** Load driving practice bookings from Firestore for cross-device sync (never silently falls back to Sandbox on read failure). */
export async function loadDrivingPracticeConnectedRepo(
  userUid: string | null
): Promise<
  RepositoryResult<
    Array<{
      id: string;
      licenseCode: string;
      date: string;
      timeSlot: string;
      hours: number;
      centerName: string;
      institutionId?: string;
      instructorName?: string;
      vehicleLabel?: string;
      bookingKind: 'self_plan' | 'booking_request' | 'center_confirmed';
      instructorNote?: string;
      status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
      cancelRequestedByUid?: string;
      cancelRequestedAtIso?: string;
      handledByUid?: string;
      handledAtIso?: string;
      statusHistory?: Array<{
        atIso: string;
        actorUid: string;
        status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
        note?: string;
      }>;
      createdAtIso: string;
    }>
  >
> {
  if (!userUid || !isSignedInVerified()) {
    return {
      ok: true,
      mode: 'sandbox',
      status: 'success',
      data: [],
      message: 'Đang dùng chế độ Sandbox cục bộ (chưa đồng bộ giữa các thiết bị).',
    };
  }
  const trackingId = makeRequestId('DRV');
  try {
    const q = query(
      collection(db, 'drivingPracticeBookings'),
      where('ownerUid', '==', userUid),
      limit(50)
    );
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          licenseCode: String(raw.licenseCode || 'B'),
          date: String(raw.date || ''),
          timeSlot: String(raw.timeSlot || ''),
          hours: typeof raw.hours === 'number' ? raw.hours : 2,
          centerName: String(raw.centerName || 'Chưa chọn cơ sở cụ thể'),
          institutionId: typeof raw.institutionId === 'string' && raw.institutionId.trim() ? raw.institutionId : undefined,
          instructorName: typeof raw.instructorName === 'string' ? raw.instructorName : undefined,
          vehicleLabel: typeof raw.vehicleLabel === 'string' ? raw.vehicleLabel : undefined,
          bookingKind: (
            raw.bookingKind === 'center_confirmed' || raw.bookingKind === 'booking_request'
              ? raw.bookingKind
              : 'self_plan'
          ) as 'self_plan' | 'booking_request' | 'center_confirmed',
          instructorNote: typeof raw.instructorNote === 'string' ? raw.instructorNote : undefined,
          status: (
            raw.status === 'completed' || raw.status === 'cancelled' || raw.status === 'cancel_requested'
              ? raw.status
              : 'scheduled'
          ) as 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled',
          cancelRequestedByUid: typeof raw.cancelRequestedByUid === 'string' ? raw.cancelRequestedByUid : undefined,
          cancelRequestedAtIso: typeof raw.cancelRequestedAtIso === 'string' ? raw.cancelRequestedAtIso : undefined,
          handledByUid: typeof raw.handledByUid === 'string' ? raw.handledByUid : undefined,
          handledAtIso: typeof raw.handledAtIso === 'string' ? raw.handledAtIso : undefined,
          statusHistory: Array.isArray(raw.statusHistory)
            ? (raw.statusHistory as Array<{
                atIso: string;
                actorUid: string;
                status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
                note?: string;
              }>)
            : undefined,
          createdAtIso:
            typeof raw.createdAtIso === 'string' ? raw.createdAtIso : new Date().toISOString(),
        };
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: rows,
      requestId: trackingId,
      message: `Đã đồng bộ ${rows.length} lịch thực hành lái xe từ Firestore.`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      errorCode: info.offline ? 'OFFLINE' : 'FIRESTORE_READ_ERROR',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

export interface DrivingPracticeRecordV13 {
  id: string;
  ownerUid?: string;
  licenseCode: string;
  date: string;
  timeSlot: string;
  hours: number;
  centerName: string;
  institutionId?: string;
  linkedBookingId?: string;
  instructorName?: string;
  vehicleLabel?: string;
  bookingKind: 'self_plan' | 'booking_request' | 'center_confirmed';
  instructorNote?: string;
  status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
  cancelRequestedByUid?: string;
  cancelRequestedAtIso?: string;
  handledByUid?: string;
  handledAtIso?: string;
  statusHistory?: Array<{
    atIso: string;
    actorUid: string;
    status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
    note?: string;
  }>;
  createdAtIso: string;
}

function mapDrivingPracticeDoc(id: string, raw: Record<string, unknown>): DrivingPracticeRecordV13 {
  return {
    id,
    ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : undefined,
    licenseCode: String(raw.licenseCode || 'B'),
    date: String(raw.date || ''),
    timeSlot: String(raw.timeSlot || ''),
    hours: typeof raw.hours === 'number' ? raw.hours : 2,
    centerName: String(raw.centerName || 'Chưa chọn cơ sở cụ thể'),
    institutionId: typeof raw.institutionId === 'string' && raw.institutionId.trim() ? raw.institutionId : undefined,
    linkedBookingId: typeof raw.linkedBookingId === 'string' && raw.linkedBookingId.trim() ? raw.linkedBookingId : undefined,
    instructorName: typeof raw.instructorName === 'string' ? raw.instructorName : undefined,
    vehicleLabel: typeof raw.vehicleLabel === 'string' ? raw.vehicleLabel : undefined,
    bookingKind: (
      raw.bookingKind === 'center_confirmed' || raw.bookingKind === 'booking_request'
        ? raw.bookingKind
        : 'self_plan'
    ) as 'self_plan' | 'booking_request' | 'center_confirmed',
    instructorNote: typeof raw.instructorNote === 'string' ? raw.instructorNote : undefined,
    status: (
      raw.status === 'completed' || raw.status === 'cancelled' || raw.status === 'cancel_requested'
        ? raw.status
        : 'scheduled'
    ) as 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled',
    cancelRequestedByUid: typeof raw.cancelRequestedByUid === 'string' ? raw.cancelRequestedByUid : undefined,
    cancelRequestedAtIso: typeof raw.cancelRequestedAtIso === 'string' ? raw.cancelRequestedAtIso : undefined,
    handledByUid: typeof raw.handledByUid === 'string' ? raw.handledByUid : undefined,
    handledAtIso: typeof raw.handledAtIso === 'string' ? raw.handledAtIso : undefined,
    statusHistory: Array.isArray(raw.statusHistory)
      ? (raw.statusHistory as DrivingPracticeRecordV13['statusHistory'])
      : undefined,
    createdAtIso: typeof raw.createdAtIso === 'string' ? raw.createdAtIso : new Date().toISOString(),
  };
}

/** Tenant-scoped loader for driving center managers (school_manager). */
export async function loadDrivingPracticeForInstitutionRepo(
  managedInstitutionId: string | null
): Promise<RepositoryResult<DrivingPracticeRecordV13[]>> {
  if (!managedInstitutionId || !isValidFirestoreId(managedInstitutionId) || !isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: [],
      errorCode: 'TENANT_SCOPE_REQUIRED',
      message: 'Cần tài khoản quản lý trung tâm đã đăng nhập và gắn institutionId hợp lệ.',
    };
  }
  const trackingId = makeRequestId('DRVM');
  try {
    const q = query(
      collection(db, 'drivingPracticeBookings'),
      where('institutionId', '==', managedInstitutionId),
      limit(60)
    );
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => mapDrivingPracticeDoc(d.id, d.data() as Record<string, unknown>))
      .filter((r) => r.bookingKind !== 'self_plan')
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: rows,
      requestId: trackingId,
      message: `Đã tải ${rows.length} yêu cầu/lịch thực hành lái xe của đơn vị ${managedInstitutionId}.`,
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: [],
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'FIRESTORE_READ_ERROR',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

/**
 * Center manager actions on official driving practice bookings:
 * confirm, reject, reschedule (atomic lock swap), assign instructor/vehicle, approve_cancel, complete.
 * Syncs linked `educationBookings` + `resourceLocks` atomically and appends immutable `statusHistory`.
 */
export async function manageDrivingPracticeByCenterRepo(params: {
  booking: DrivingPracticeRecordV13;
  actorUid: string;
  action: 'confirm' | 'reject' | 'reschedule' | 'assign' | 'approve_cancel' | 'complete';
  date?: string;
  timeSlot?: string;
  instructorName?: string;
  vehicleLabel?: string;
  note?: string;
}): Promise<RepositoryResult<boolean>> {
  const trackingId = makeRequestId('DRVA');
  const writeLock = getWriteLockError<boolean>(false, trackingId);
  if (writeLock) return writeLock;
  if (!isSignedInVerified() || !params.booking.institutionId) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'AUTH_OR_TENANT_REQUIRED',
      requestId: trackingId,
      message: 'Cần tài khoản quản lý trung tâm đã đăng nhập để xử lý lịch lái xe.',
    };
  }

  const nowIso = new Date().toISOString();
  const b = params.booking;
  const instId = params.booking.institutionId;
  const nextDate = (params.date || b.date).trim();
  const nextSlot = (params.timeSlot || b.timeSlot).trim();
  const nextInstructor = params.instructorName !== undefined ? params.instructorName.trim().slice(0, 120) : b.instructorName;
  const nextVehicle = params.vehicleLabel !== undefined ? params.vehicleLabel.trim().slice(0, 120) : b.vehicleLabel;

  let nextBookingKind: DrivingPracticeRecordV13['bookingKind'] = b.bookingKind;
  let nextStatus: DrivingPracticeRecordV13['status'] = b.status;
  let linkedNextStatus: UnifiedBookingStatus | null = null;
  let releaseOldLocks = false;
  let acquireNewLocks = false;

  if (params.action === 'confirm') {
    nextBookingKind = 'center_confirmed';
    nextStatus = 'scheduled';
    linkedNextStatus = 'confirmed';
  } else if (params.action === 'reject' || params.action === 'approve_cancel') {
    nextStatus = 'cancelled';
    linkedNextStatus = 'cancelled';
    releaseOldLocks = true;
  } else if (params.action === 'complete') {
    nextStatus = 'completed';
    linkedNextStatus = 'completed';
    releaseOldLocks = true;
  } else if (params.action === 'reschedule') {
    nextBookingKind = 'center_confirmed';
    nextStatus = 'scheduled';
    linkedNextStatus = 'confirmed';
    releaseOldLocks = true;
    acquireNewLocks = true;
  } else if (params.action === 'assign') {
    nextBookingKind = 'center_confirmed';
  }

  const actionLabels: Record<typeof params.action, string> = {
    confirm: 'Trung tâm xác nhận lịch tập',
    reject: 'Trung tâm từ chối yêu cầu lịch tập',
    reschedule: `Trung tâm đổi lịch sang ${nextDate} (${nextSlot})`,
    assign: `Phân công GV/xe: ${nextInstructor || 'Chưa ghi'} · ${nextVehicle || 'Chưa ghi'}`,
    approve_cancel: 'Trung tâm phê duyệt hủy lịch',
    complete: 'Trung tâm xác nhận hoàn thành buổi tập',
  };

  try {
    await runTransaction(db, async (tx) => {
      const drvRef = doc(db, 'drivingPracticeBookings', b.id);
      const drvSnap = await tx.get(drvRef);
      if (!drvSnap.exists()) throw new Error('BOOKING_NOT_FOUND');
      const live = drvSnap.data() as Record<string, unknown>;
      const liveHist = Array.isArray(live.statusHistory) ? live.statusHistory : [];
      const linkedId = typeof live.linkedBookingId === 'string' && live.linkedBookingId ? live.linkedBookingId : b.linkedBookingId;
      const linkedRef = linkedId ? doc(db, 'educationBookings', linkedId) : null;
      const linkedSnap = linkedRef ? await tx.get(linkedRef) : null;
      const linkedData = linkedSnap?.exists() ? (linkedSnap.data() as { lockIds?: string[] }) : null;

      const oldLockIds = Array.isArray(linkedData?.lockIds) ? linkedData!.lockIds! : [];
      const newResources: Array<{ resourceType: EducationBookingRecord['resourceType']; resourceId: string }> = [
        { resourceType: 'seat_pool', resourceId: `driving-${normalizeResourceSlug(b.licenseCode)}` },
        ...(nextInstructor ? [{ resourceType: 'instructor' as const, resourceId: normalizeResourceSlug(nextInstructor) }] : []),
        ...(nextVehicle ? [{ resourceType: 'driving_vehicle' as const, resourceId: normalizeResourceSlug(nextVehicle) }] : []),
      ];
      const newLockIds = acquireNewLocks
        ? buildBookingSlotLockIds(instId, newResources, nextDate, nextSlot, 30)
        : [];
      const parsedNewRange = parseTimeSlotToMinutes(nextSlot);

      // STRICT: all reads before writes
      const oldLockRefs = releaseOldLocks ? oldLockIds.map((lid) => doc(db, 'resourceLocks', lid)) : [];
      const oldLockSnaps = releaseOldLocks ? await Promise.all(oldLockRefs.map((ref) => tx.get(ref))) : [];
      const newLockRefs = acquireNewLocks ? newLockIds.map((lid) => doc(db, 'resourceLocks', lid)) : [];
      const newLockSnaps = acquireNewLocks ? await Promise.all(newLockRefs.map((ref) => tx.get(ref))) : [];

      if (acquireNewLocks) {
        newLockSnaps.forEach((snap, idx) => {
          const lid = newLockIds[idx];
          if (snap.exists() && !oldLockIds.includes(lid)) {
            const ld = snap.data() as { status?: string };
            if (ld.status !== 'released') throw new Error('CONFLICT_RESOURCE_SLOT');
          }
        });
      }

      const nextHistory = [
        ...liveHist,
        {
          atIso: nowIso,
          actorUid: params.actorUid,
          status: nextStatus,
          note: (params.note?.trim() || actionLabels[params.action]).slice(0, 240),
        },
      ].slice(-25);

      const drvPatch: Record<string, unknown> = {
        bookingKind: nextBookingKind,
        status: nextStatus,
        date: nextDate,
        timeSlot: nextSlot,
        handledByUid: params.actorUid,
        handledAtIso: nowIso,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      };
      if (nextInstructor !== undefined) drvPatch.instructorName = nextInstructor;
      if (nextVehicle !== undefined) drvPatch.vehicleLabel = nextVehicle;
      if (params.note !== undefined) drvPatch.instructorNote = params.note.trim().slice(0, 300);

      // Release old locks
      if (releaseOldLocks) {
        oldLockSnaps.forEach((snap, idx) => {
          const lid = oldLockIds[idx];
          if (snap.exists() && !newLockIds.includes(lid)) {
            tx.update(oldLockRefs[idx], { status: 'released', updatedAt: serverTimestamp() });
          }
        });
      }
      // Acquire new locks on reschedule
      if (acquireNewLocks) {
        newLockRefs.forEach((ref, idx) => {
          tx.set(ref, {
            lockId: newLockIds[idx],
            bookingId: linkedId || b.id,
            institutionId: instId,
            resourceType: 'seat_pool',
            resourceId: `driving-${normalizeResourceSlug(b.licenseCode)}`,
            date: nextDate,
            timeSlot: nextSlot,
            intervalStartMin: parsedNewRange?.startMin ?? null,
            intervalEndMin: parsedNewRange?.endMin ?? null,
            ownerUid: b.ownerUid || params.actorUid,
            status: 'held',
            updatedAt: serverTimestamp(),
          });
        });
      }
      // Sync linked educationBookings doc if present
      if (linkedRef && linkedSnap?.exists() && linkedNextStatus) {
        tx.update(linkedRef, {
          status: linkedNextStatus,
          date: nextDate,
          timeSlot: nextSlot,
          ...(acquireNewLocks ? { lockIds: newLockIds } : {}),
          staffConfirmationNote: (params.note?.trim() || actionLabels[params.action]).slice(0, 240),
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        });
      }
      tx.update(drvRef, drvPatch);
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      requestId: trackingId,
      message: `${actionLabels[params.action]} thành công (đã lưu lịch sử & đồng bộ khóa tài nguyên).`,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'CONFLICT_RESOURCE_SLOT') {
      return {
        ok: false,
        mode: 'connected',
        status: 'failed',
        data: false,
        errorCode: 'CONFLICT_RESOURCE_SLOT',
        requestId: trackingId,
        message: 'Khung giờ/giáo viên/xe mới đang bị trùng với lịch khác. Vui lòng chọn khung khác.',
      };
    }
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'FIRESTORE_WRITE_ERROR',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

/**
 * Save driving practice booking to Firestore.
 * - `self_plan`: writes personal schedule to `drivingPracticeBookings`.
 * - `booking_request`: REQUIRES valid `institutionId`, then atomically creates
 *   `drivingPracticeBookings` + `educationBookings` + `resourceLocks` via transaction
 *   so double-booking the same slot/instructor/vehicle is prevented.
 */
export async function saveDrivingPracticeConnectedRepo(
  userUid: string | null,
  booking: {
    id: string;
    licenseCode: string;
    date: string;
    timeSlot: string;
    hours: number;
    centerName: string;
    institutionId?: string;
    instructorName?: string;
    vehicleLabel?: string;
    bookingKind: 'self_plan' | 'booking_request';
    instructorNote?: string;
    createdAtIso?: string;
  }
): Promise<RepositoryResult<boolean>> {
  const trackingId = makeRequestId('DRV');
  if (booking.bookingKind === 'booking_request' && !isValidFirestoreId(booking.institutionId)) {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'MISSING_INSTITUTION_ID',
      requestId: trackingId,
      message: 'Vui lòng chọn một trung tâm đào tạo hợp lệ trước khi gửi yêu cầu đặt lịch chính thức.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false, trackingId);
  if (writeLock) return writeLock;
  if (!userUid || !isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      requestId: trackingId,
      message: 'Đang ở chế độ Sandbox cục bộ — lịch chỉ lưu trên thiết bị của bạn (chưa gửi tới trung tâm).',
    };
  }
  const createdAtIso = booking.createdAtIso || new Date().toISOString();
  try {
    const cleanPayload: Record<string, unknown> = {
      ...booking,
      createdAtIso,
      ownerUid: userUid,
      status: 'scheduled',
      statusHistory: [
        {
          atIso: createdAtIso,
          actorUid: userUid,
          status: 'scheduled',
          note:
            booking.bookingKind === 'booking_request'
              ? `Gửi yêu cầu đặt lịch tới cơ sở ${booking.institutionId}`
              : 'Tạo lịch tự lập',
        },
      ],
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    };
    if (!booking.institutionId) delete cleanPayload.institutionId;

    if (booking.bookingKind === 'self_plan') {
      await setDoc(doc(db, 'drivingPracticeBookings', booking.id), cleanPayload);
      return {
        ok: true,
        mode: 'connected',
        status: 'success',
        data: true,
        requestId: trackingId,
        message: 'Đã lưu lịch tự lập lên tài khoản Firebase của bạn.',
      };
    }

    // Official booking_request: atomic transaction across drivingPracticeBookings + educationBookings + resourceLocks
    const instId = booking.institutionId!.trim();
    const linkedBookingId = `bk_${booking.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)}`;
    const primaryResourceId = `driving-${normalizeResourceSlug(booking.licenseCode)}`;
    const allResources: Array<{ resourceType: EducationBookingRecord['resourceType']; resourceId: string }> = [
      { resourceType: 'seat_pool', resourceId: primaryResourceId },
      ...(booking.instructorName?.trim()
        ? [{ resourceType: 'instructor' as const, resourceId: normalizeResourceSlug(booking.instructorName) }]
        : []),
      ...(booking.vehicleLabel?.trim()
        ? [{ resourceType: 'driving_vehicle' as const, resourceId: normalizeResourceSlug(booking.vehicleLabel) }]
        : []),
    ];
    const lockIds = buildBookingSlotLockIds(instId, allResources, booking.date, booking.timeSlot, 30);
    const parsedRange = parseTimeSlotToMinutes(booking.timeSlot);
    const bookingCode = shortCode('DRV');

    await runTransaction(db, async (tx) => {
      const lockRefs = lockIds.map((lid) => doc(db, 'resourceLocks', lid));
      const lockSnaps = await Promise.all(lockRefs.map((ref) => tx.get(ref)));
      for (const lockSnap of lockSnaps) {
        if (lockSnap.exists()) {
          const ld = lockSnap.data() as { status?: string };
          if (ld.status !== 'released') {
            throw new Error('CONFLICT_RESOURCE_SLOT');
          }
        }
      }

      lockRefs.forEach((lockRef, idx) => {
        tx.set(lockRef, {
          lockId: lockIds[idx],
          bookingId: linkedBookingId,
          institutionId: instId,
          resourceType: 'seat_pool',
          resourceId: primaryResourceId,
          date: booking.date,
          timeSlot: booking.timeSlot,
          intervalStartMin: parsedRange?.startMin ?? null,
          intervalEndMin: parsedRange?.endMin ?? null,
          ownerUid: userUid,
          status: 'held',
          updatedAt: serverTimestamp(),
        });
      });

      tx.set(doc(db, 'educationBookings', linkedBookingId), {
        id: linkedBookingId,
        bookingCode,
        ownerUid: userUid,
        institutionId: instId,
        institutionName: booking.centerName,
        resourceType: 'seat_pool',
        resourceId: primaryResourceId,
        resourceLabel: `Thực hành lái xe hạng ${booking.licenseCode}${booking.instructorName ? ` · GV ${booking.instructorName}` : ''}`,
        date: booking.date,
        timeSlot: booking.timeSlot,
        seatsRequested: 1,
        note: (booking.instructorNote || '').slice(0, 300),
        status: 'requested',
        resourceVerified: true,
        lockId: lockIds[0],
        lockIds,
        createdAtIso,
        updatedAtIso: createdAtIso,
        storageMode: 'connected',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'drivingPracticeBookings', booking.id), {
        ...cleanPayload,
        institutionId: instId,
        linkedBookingId,
      });
    });

    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      requestId: trackingId,
      message: `Đã gửi yêu cầu lịch tập (${bookingCode}) tới cơ sở ${booking.centerName} và khóa ${lockIds.length} khung tài nguyên chống trùng lịch.`,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'CONFLICT_RESOURCE_SLOT') {
      return {
        ok: false,
        mode: 'connected',
        status: 'failed',
        data: false,
        errorCode: 'CONFLICT_RESOURCE_SLOT',
        requestId: trackingId,
        message: 'Khung giờ, giáo viên hoặc xe tập này đã có người đặt tại trung tâm. Vui lòng chọn ca/tài nguyên khác.',
      };
    }
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      errorCode: info.offline ? 'OFFLINE' : info.permission ? 'PERMISSION_DENIED' : 'FIRESTORE_WRITE_ERROR',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

/**
 * Update or request cancellation for a learner's driving practice booking in Firestore.
 * Guards:
 * - Learners CANNOT mutate `bookingKind` or `institutionId`.
 * - Learners CANNOT self-complete `booking_request` or `center_confirmed` sessions.
 * - Learners CANNOT directly cancel official sessions — only submit `cancel_requested`.
 */
export async function updateDrivingPracticeConnectedRepo(
  userUid: string | null,
  bookingId: string,
  currentBookingKind: 'self_plan' | 'booking_request' | 'center_confirmed',
  patch: {
    date?: string;
    timeSlot?: string;
    hours?: number;
    centerName?: string;
    instructorName?: string;
    vehicleLabel?: string;
    instructorNote?: string;
    status?: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
    historyNote?: string;
    existingHistory?: Array<{
      atIso: string;
      actorUid: string;
      status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
      note?: string;
    }>;
  }
): Promise<RepositoryResult<boolean>> {
  if (patch.status === 'completed' && currentBookingKind !== 'self_plan') {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'SELF_COMPLETION_FORBIDDEN',
      message: 'Học viên không thể tự xác nhận hoàn thành buổi tập chính thức hoặc yêu cầu đang chờ trung tâm.',
    };
  }
  if (patch.status === 'cancelled' && currentBookingKind !== 'self_plan') {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'DIRECT_CANCEL_FORBIDDEN',
      message: 'Lịch chính thức hoặc yêu cầu đang chờ trung tâm chỉ hỗ trợ gửi "Yêu cầu hủy" (lưu lịch sử & người xử lý).',
    };
  }
  if (!userUid || !isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Đang ở chế độ Sandbox cục bộ — thay đổi chỉ lưu trên thiết bị này.',
    };
  }
  const writeLock = getWriteLockError<boolean>(false);
  if (writeLock) return writeLock;
  const trackingId = makeRequestId('DRV');
  const nowIso = new Date().toISOString();
  try {
    const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.date !== undefined) cleanPatch.date = patch.date;
    if (patch.timeSlot !== undefined) cleanPatch.timeSlot = patch.timeSlot;
    if (patch.hours !== undefined) cleanPatch.hours = Math.max(1, Math.min(12, patch.hours));
    if (patch.centerName !== undefined) cleanPatch.centerName = patch.centerName;
    if (patch.instructorName !== undefined) cleanPatch.instructorName = patch.instructorName;
    if (patch.vehicleLabel !== undefined) cleanPatch.vehicleLabel = patch.vehicleLabel;
    if (patch.instructorNote !== undefined) cleanPatch.instructorNote = patch.instructorNote;
    if (patch.status !== undefined) {
      cleanPatch.status = patch.status;
      if (patch.status === 'cancel_requested') {
        cleanPatch.cancelRequestedByUid = userUid;
        cleanPatch.cancelRequestedAtIso = nowIso;
      }
      const prevHist = Array.isArray(patch.existingHistory) ? patch.existingHistory : [];
      cleanPatch.statusHistory = [
        ...prevHist,
        {
          atIso: nowIso,
          actorUid: userUid,
          status: patch.status,
          note:
            patch.historyNote ||
            (patch.status === 'cancel_requested'
              ? 'Học viên gửi yêu cầu hủy lịch chính thức'
              : patch.status === 'cancelled'
              ? 'Học viên hủy lịch tự lập'
              : patch.status === 'completed'
              ? 'Học viên đánh dấu hoàn thành lịch tự lập'
              : 'Cập nhật lịch thực hành'),
        },
      ].slice(-25);
    }
    await updateDoc(doc(db, 'drivingPracticeBookings', bookingId), cleanPatch);
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      requestId: trackingId,
      message:
        patch.status === 'cancel_requested'
          ? 'Đã gửi yêu cầu hủy lịch trên Firestore (giữ nguyên lịch sử chờ trung tâm xử lý).'
          : 'Đã cập nhật lịch thực hành trên Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      errorCode: info.offline ? 'OFFLINE' : 'FIRESTORE_WRITE_ERROR',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}

/**
 * Delete a learner's SELF-PLAN driving practice booking from Firestore.
 * Guard: Official bookings (`booking_request` / `center_confirmed`) CANNOT be deleted by learners.
 */
export async function deleteDrivingPracticeConnectedRepo(
  userUid: string | null,
  bookingId: string,
  currentBookingKind: 'self_plan' | 'booking_request' | 'center_confirmed' = 'self_plan'
): Promise<RepositoryResult<boolean>> {
  if (currentBookingKind !== 'self_plan') {
    return {
      ok: false,
      mode: userUid && isSignedInVerified() ? 'connected' : 'sandbox',
      status: 'failed',
      data: false,
      errorCode: 'OFFICIAL_BOOKING_DELETE_FORBIDDEN',
      message: 'Không thể xóa trực tiếp lịch chính thức / yêu cầu đã gửi. Vui lòng dùng nút "Yêu cầu hủy" để lưu lịch sử.',
    };
  }
  if (!userUid || !isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Đã xóa khỏi thiết bị (Sandbox).',
    };
  }
  const writeLock = getWriteLockError<boolean>(false);
  if (writeLock) return writeLock;
  const trackingId = makeRequestId('DRV');
  try {
    await deleteDoc(doc(db, 'drivingPracticeBookings', bookingId));
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      requestId: trackingId,
      message: 'Đã xóa lịch tự lập trên Firestore.',
    };
  } catch (err) {
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: false,
      errorCode: info.offline ? 'OFFLINE' : 'FIRESTORE_WRITE_ERROR',
      requestId: trackingId,
      message: info.message,
      retryable: info.offline,
    };
  }
}
