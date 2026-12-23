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
import { auth, db, isFirestoreOfflineError } from '../firebase';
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
import { buildResourceLockId } from '../utils/dataQuality';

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
    const fallback = readScopedStorage<ConnectedPartnerApplication[]>(
      getStorage(),
      LOCAL_KEYS.partnerApps,
      userUid,
      []
    );
    return {
      ok: false,
      mode: 'sandbox',
      status: info.offline ? 'offline' : 'failed',
      data: Array.isArray(fallback) ? fallback : [],
      message: `${info.message} Đang hiển thị bản nháp cục bộ nếu có.`,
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
  >
): Promise<RepositoryResult<EducationBookingRecord | null>> {
  const nowIso = new Date().toISOString();
  const id = `bk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const bookingCode = shortCode('BK');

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
      message: `Đã lưu kế hoạch lịch (${bookingCode}) trên thiết bị. CHƯA gửi tới trung tâm và CHƯA khóa tài nguyên thật.`,
    };
  }

  const lockId = buildResourceLockId(
    draft.institutionId,
    draft.resourceType,
    draft.resourceId,
    draft.date,
    draft.timeSlot
  );
  const bookingRef = doc(db, 'educationBookings', id);
  const lockRef = doc(db, 'resourceLocks', lockId);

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
      const lockSnap = await tx.get(lockRef);
      if (lockSnap.exists()) {
        const lockData = lockSnap.data() as { status?: string; bookingId?: string };
        if (lockData.status !== 'released') {
          throw new Error('CONFLICT_RESOURCE_SLOT');
        }
      }
      tx.set(lockRef, {
        lockId,
        bookingId: id,
        institutionId: draft.institutionId,
        resourceType: draft.resourceType,
        resourceId: draft.resourceId,
        date: draft.date,
        timeSlot: draft.timeSlot,
        ownerUid: userUid,
        status: 'held',
        updatedAt: serverTimestamp(),
      });
      tx.set(bookingRef, {
        ...connectedRecord,
        lockId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: connectedRecord,
      message: `Đã tạo yêu cầu đặt lịch ${bookingCode} và giữ khung tài nguyên (${draft.resourceLabel}) qua Firestore transaction.`,
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'CONFLICT_RESOURCE_SLOT') {
      return {
        ok: false,
        mode: 'connected',
        status: 'failed',
        data: null,
        errorCode: 'CONFLICT_RESOURCE_SLOT',
        message: 'Khung giờ và tài nguyên này đã có người đặt trước. Vui lòng chọn giờ/xe/phòng khác.',
      };
    }
    const info = describeFirestoreErr(err);
    return {
      ok: false,
      mode: 'connected',
      status: info.offline ? 'offline' : 'failed',
      data: null,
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
  if (!isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Cần đăng nhập Firebase để cập nhật trạng thái đặt lịch.',
    };
  }
  const lockId = buildResourceLockId(
    booking.institutionId,
    booking.resourceType,
    booking.resourceId,
    booking.date,
    booking.timeSlot
  );
  try {
    await runTransaction(db, async (tx) => {
      const bookingRef = doc(db, 'educationBookings', booking.id);
      const lockRef = doc(db, 'resourceLocks', lockId);
      tx.update(bookingRef, {
        status: nextStatus,
        ...(staffConfirmationNote ? { staffConfirmationNote: staffConfirmationNote.trim().slice(0, 240) } : {}),
        updatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      if (nextStatus === 'cancelled' || nextStatus === 'completed') {
        const lockSnap = await tx.get(lockRef);
        if (lockSnap.exists()) {
          tx.update(lockRef, { status: 'released', updatedAt: serverTimestamp() });
        }
      }
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      message: `Đã chuyển trạng thái lịch sang "${nextStatus}".`,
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
    const fallback = readScopedStorage<LearningWalletEntry[]>(
      getStorage(),
      LOCAL_KEYS.wallet,
      userUid,
      []
    );
    return {
      ok: false,
      mode: 'sandbox',
      status: info.offline ? 'offline' : 'failed',
      data: Array.isArray(fallback) ? fallback : [],
      message: info.message,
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
      message: info.permission
        ? 'Bạn chưa có quyền xem thông tin liên hệ riêng tư của yêu cầu này.'
        : info.message,
    };
  }
}

/** Optional opt-in cloud sync for driving practice bookings stored in Firestore */
export async function saveDrivingPracticeConnectedRepo(
  userUid: string | null,
  booking: {
    id: string;
    licenseCode: string;
    date: string;
    timeSlot: string;
    hours: number;
    centerName: string;
    instructorName?: string;
    vehicleLabel?: string;
    bookingKind: 'self_plan' | 'booking_request';
    instructorNote?: string;
  }
): Promise<RepositoryResult<boolean>> {
  if (!userUid || !isSignedInVerified()) {
    return {
      ok: false,
      mode: 'sandbox',
      status: 'failed',
      data: false,
      message: 'Đang ở chế độ Sandbox cục bộ — lịch chỉ lưu trên thiết bị của bạn.',
    };
  }
  try {
    await setDoc(doc(db, 'drivingPracticeBookings', booking.id), {
      ...booking,
      ownerUid: userUid,
      status: 'scheduled',
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
    return {
      ok: true,
      mode: 'connected',
      status: 'success',
      data: true,
      message:
        booking.bookingKind === 'booking_request'
          ? 'Đã gửi yêu cầu lịch tập lên Firestore (chờ trung tâm xác nhận).'
          : 'Đã lưu lịch tự lập lên tài khoản Firebase của bạn.',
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
