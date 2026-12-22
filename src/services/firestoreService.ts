import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QuerySnapshot,
} from 'firebase/firestore';
import {
  ADMISSION_NEWS,
  CLASSIFIED_NOTICES,
  INITIAL_COURSES,
  INSTITUTIONS,
} from '../data/educationData';
import {
  auth,
  db,
  handleFirestoreError,
  isBootstrappedSuperAdminEmail,
  isFirestoreOfflineError,
  OperationType,
  PRIMARY_SUPER_ADMIN_EMAIL,
} from '../firebase';
import {
  AppRole,
  ApplicationShareSnapshot,
  ApprovalStatus,
  CourseProgram,
  CourseRegistration,
  CourseReviewRecord,
  EditorialPostRecord,
  EffectiveAuthRole,
  Institution,
  ManagedChildProfile,
  RegistrationIntent,
  RegistrationInternalNote,
  RegistrationStatus,
  UserProfileRecord,
  UserRoleRecord,
} from '../types/education';
import {
  canTransitionRegistrationStatus,
  createContentBoundIdempotencyKey,
  createIdempotencyKey,
  evaluateAtomicSeatTransition,
  executeCreateFirstRegistration,
  registrationIdFromIdempotencyKey,
} from '../utils/submissionGuard';
import { parseToUtcMs } from '../utils/catalogCounting';

function clip(value: string | undefined, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function formatTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    const d = val.toDate();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
      2,
      '0'
    )} · ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}/${d.getFullYear()}`;
  }
  return typeof val === 'string' ? val : 'Vừa cập nhật';
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Học viên'),
        email: String(data.email || user.email || ''),
        photoURL: data.photoURL ? String(data.photoURL) : undefined,
        savedCourseIds: Array.isArray(data.savedCourseIds)
          ? data.savedCourseIds.slice(0, 50)
          : [],
        preferredLocationId: String(data.preferredLocationId || ''),
      };
    }

    const newProfile = {
      uid: user.uid,
      displayName: clip(user.displayName || user.email?.split('@')[0] || 'Học viên', 120),
      email: clip(user.email || 'user@example.com', 180),
      ...(user.photoURL ? { photoURL: clip(user.photoURL, 500) } : {}),
      savedCourseIds: [] as string[],
      preferredLocationId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return {
      uid: newProfile.uid,
      displayName: newProfile.displayName,
      email: newProfile.email,
      photoURL: newProfile.photoURL,
      savedCourseIds: [],
      preferredLocationId: '',
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return {
        uid: user.uid,
        displayName: clip(user.displayName || user.email?.split('@')[0] || 'Học viên', 120),
        email: clip(user.email || '', 180),
        photoURL: user.photoURL ? clip(user.photoURL, 500) : undefined,
        savedCourseIds: [],
        preferredLocationId: '',
      };
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchEffectiveUserRole(user: User): Promise<EffectiveAuthRole> {
  const isBootstrapped =
    Boolean(user.emailVerified) && isBootstrappedSuperAdminEmail(user.email);

  const path = `userRoles/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'userRoles', user.uid));
    if (snap.exists()) {
      const data = snap.data();
      const role = (data.role as AppRole) || 'learner';
      const status = data.status === 'suspended' ? 'suspended' : 'active';
      if (isBootstrapped) {
        return {
          role: 'super_admin',
          managedInstitutionId: String(data.managedInstitutionId || ''),
          status: 'active',
          isBootstrappedAdmin: true,
        };
      }
      return {
        role: status === 'active' ? role : 'learner',
        managedInstitutionId: String(data.managedInstitutionId || ''),
        status,
      };
    }
  } catch (error) {
    if (!isFirestoreOfflineError(error)) {
      // If permission error happens on getDoc, handle cleanly via handler
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (isBootstrapped) {
    return {
      role: 'super_admin',
      managedInstitutionId: '',
      status: 'active',
      isBootstrappedAdmin: true,
    };
  }

  return {
    role: 'learner',
    managedInstitutionId: '',
    status: 'active',
  };
}

export async function saveUserPreferences(
  uid: string,
  patch: { savedCourseIds?: string[]; preferredLocationId?: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.savedCourseIds) {
      payload.savedCourseIds = patch.savedCourseIds.slice(0, 50).map((s) => clip(s, 64));
    }
    if (patch.preferredLocationId) {
      payload.preferredLocationId = clip(patch.preferredLocationId, 40);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface PublicCatalogResult {
  institutions: Institution[];
  courses: CourseProgram[];
  editorialPosts: EditorialPostRecord[];
  isSeeded: boolean;
  /** True when live Firestore query succeeded (even if 0 courses returned). */
  isFirestoreLive: boolean;
  hasMoreCourses: boolean;
  hasMoreInstitutions: boolean;
  hasMorePosts: boolean;
  isCompleteCourses: boolean;
  isCompleteInstitutions: boolean;
  serverTotalCourses: number | null;
  serverTotalInstitutions: number | null;
  loadedAtIso: string;
  offline?: boolean;
}

async function fetchAllCursorPages<T>(
  collectionName: string,
  pageSize: number,
  maxPages: number,
  baseConstraints: ReturnType<typeof where>[] = []
): Promise<{ items: T[]; hasMore: boolean }> {
  const deduped = new Map<string, T>();
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  let hasMore = false;

  for (let page = 0; page < maxPages; page += 1) {
    const constraints: QueryConstraint[] = [
      ...baseConstraints,
      orderBy(documentId()),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(pageSize),
    ];
    const snap: QuerySnapshot<DocumentData> = await getDocs(
      query(collection(db, collectionName), ...constraints)
    );
    for (const d of snap.docs) {
      if (!deduped.has(d.id)) {
        deduped.set(d.id, { ...(d.data() as T), id: d.id });
      }
    }
    if (snap.docs.length < pageSize) {
      hasMore = false;
      break;
    }
    cursor = snap.docs[snap.docs.length - 1];
    hasMore = page === maxPages - 1;
  }

  return { items: Array.from(deduped.values()), hasMore };
}

async function safeGetCollectionCount(
  collectionName: string,
  baseConstraints: ReturnType<typeof where>[] = []
): Promise<number | null> {
  try {
    const agg = await getCountFromServer(
      query(collection(db, collectionName), ...baseConstraints)
    );
    const count = agg.data().count;
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

export async function loadPublicCatalog(): Promise<PublicCatalogResult> {
  try {
    const approvedFilter = [where('approvalStatus', '==', 'approved')];
    const [instRes, courseRes, postRes, instCount, courseCount] = await Promise.all([
      fetchAllCursorPages<Institution>('institutions', 200, 200),
      fetchAllCursorPages<CourseProgram>('courses', 200, 200, approvedFilter),
      fetchAllCursorPages<EditorialPostRecord>('editorialPosts', 100, 50),
      safeGetCollectionCount('institutions'),
      safeGetCollectionCount('courses', approvedFilter),
    ]);

    return {
      institutions: instRes.items,
      courses: courseRes.items,
      editorialPosts: postRes.items,
      isSeeded: instRes.items.length > 0 || courseRes.items.length > 0,
      isFirestoreLive: true,
      hasMoreCourses: courseRes.hasMore,
      hasMoreInstitutions: instRes.hasMore,
      hasMorePosts: postRes.hasMore,
      isCompleteCourses:
        !courseRes.hasMore &&
        (courseCount === null || courseCount <= courseRes.items.length),
      isCompleteInstitutions:
        !instRes.hasMore &&
        (instCount === null || instCount <= instRes.items.length),
      serverTotalCourses: courseCount,
      serverTotalInstitutions: instCount,
      loadedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return {
        institutions: [],
        courses: [],
        editorialPosts: [],
        isSeeded: false,
        isFirestoreLive: false,
        hasMoreCourses: false,
        hasMoreInstitutions: false,
        hasMorePosts: false,
        isCompleteCourses: false,
        isCompleteInstitutions: false,
        serverTotalCourses: null,
        serverTotalInstitutions: null,
        loadedAtIso: new Date().toISOString(),
        offline: true,
      };
    }
    handleFirestoreError(error, OperationType.LIST, 'institutions|courses|editorialPosts');
  }
}

const FIRESTORE_BATCH_LIMIT = 180;

async function commitInChunks(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>
): Promise<void> {
  for (let i = 0; i < ops.length; i += FIRESTORE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + FIRESTORE_BATCH_LIMIT);
    slice.forEach((apply) => apply(batch));
    await batch.commit();
  }
}

export async function syncDailyBulletinsToFirestore(
  adminUser: User,
  bulletins = ADMISSION_NEWS.filter((n) => n.category === 'Điểm tin hàng ngày')
): Promise<{ syncedCount: number }> {
  try {
    const ops = bulletins.map((news) => (batch: ReturnType<typeof writeBatch>) => {
      batch.set(
        doc(db, 'editorialPosts', news.id),
        {
          id: news.id,
          kind: 'news',
          title: clip(news.title, 200),
          category: clip(news.category, 80),
          summary: clip(news.summary, 400),
          body: news.body.slice(0, 15).map((p) => clip(p, 1000)),
          ...(news.relatedCategoryId
            ? { relatedCategoryId: clip(news.relatedCategoryId, 40) }
            : {}),
          date: clip(news.date, 24),
          createdBy: adminUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    });
    await commitInChunks(ops);
    return { syncedCount: bulletins.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'editorialPosts');
  }
}

export async function seedInitialCatalog(adminUser: User): Promise<{
  institutionsCount: number;
  coursesCount: number;
  postsCount: number;
}> {
  // Batch 1: Institutions MUST be committed before courses due to exists() parent invariant
  try {
    const instOps = INSTITUTIONS.map((inst) => (batch: ReturnType<typeof writeBatch>) => {
      const ref = doc(db, 'institutions', inst.id);
      batch.set(ref, {
        id: inst.id,
        name: clip(inst.name, 180),
        shortName: clip(inst.shortName, 80),
        monogram: clip(inst.monogram, 8),
        emblemAccent: clip(inst.emblemAccent, 20),
        type: inst.type,
        address: clip(inst.address, 240),
        district: clip(inst.district, 60),
        city: clip(inst.city, 60),
        lat: Number(inst.lat),
        lng: Number(inst.lng),
        hotline: clip(inst.hotline, 40),
        accreditation: clip(inst.accreditation, 180),
        systemsOffered: inst.systemsOffered.slice(0, 10),
        description: clip(inst.description, 1200),
        admissionBanner: clip(
          inst.admissionBanner ||
            `Tuyển sinh đợt 1/2027 tại ${inst.shortName} — Ưu tiên tư vấn xếp lớp gần học viên`,
          240
        ),
        scholarshipNote: clip(
          inst.scholarshipNote ||
            'Liên hệ trực tiếp hotline cơ sở đào tạo để xác nhận ưu đãi và học bổng theo từng đợt.',
          400
        ),
        website: clip(inst.website || `https://thongtinhochanh.vn/truong/${inst.id}`, 200),
        verified: Boolean(inst.verified),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await commitInChunks(instOps);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'institutions');
  }

  // Batch 2: Courses & Editorial Posts & Super Admin role document (chunked safely <= 180 ops/batch)
  try {
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    for (const c of INITIAL_COURSES) {
      ops.push((batch) => {
        const ref = doc(db, 'courses', c.id);
        batch.set(ref, {
          id: c.id,
          title: clip(c.title, 200),
          code: clip(c.code, 32),
          institutionId: c.institutionId,
          categoryId: clip(c.categoryId, 40),
          subcategory: clip(c.subcategory, 80),
          programType: c.programType,
          trainingSystem: c.trainingSystem,
          certificateName: clip(c.certificateName, 200),
          startDate: clip(c.startDate, 20),
          scheduleText: clip(c.scheduleText, 140),
          timeSlot: c.timeSlot,
          duration: clip(c.duration, 80),
          tuitionVnd: Number(c.tuitionVnd) || 0,
          ...(c.tuitionNote ? { tuitionNote: clip(c.tuitionNote, 240) } : {}),
          targetAudience: clip(c.targetAudience, 260),
          summary: clip(c.summary, 800),
          modules: c.modules.slice(0, 12).map((m) => clip(m, 220)),
          campusName: clip(c.campusName, 140),
          address: clip(c.address, 240),
          district: clip(c.district, 60),
          city: clip(c.city, 60),
          lat: Number(c.lat),
          lng: Number(c.lng),
          isOnline: Boolean(c.isOnline),
          featured: Boolean(c.featured),
          mostViewed: false,
          views: 0,
          rating: 0,
          seatsLeft: 0,
          ...(c.image ? { image: clip(c.image, 240) } : {}),
          ...(c.programId ? { programId: clip(c.programId, 128) } : {}),
          ...(c.cohortId ? { cohortId: clip(c.cohortId, 128) } : {}),
          ...(c.branchId ? { branchId: clip(c.branchId, 128) } : {}),
          ...(typeof c.classCount === 'number' ? { classCount: c.classCount } : {}),
          ...(c.educationLevel ? { educationLevel: clip(c.educationLevel, 32) } : {}),
          ...(c.openAt ? { openAt: clip(c.openAt, 40) } : {}),
          ...(c.closeAt ? { closeAt: clip(c.closeAt, 40) } : {}),
          ...(typeof c.windowConfirmed === 'boolean'
            ? { windowConfirmed: c.windowConfirmed }
            : {}),
          ...(typeof c.isContinuous === 'boolean' ? { isContinuous: c.isContinuous } : {}),
          ...(typeof c.isPaused === 'boolean' ? { isPaused: c.isPaused } : {}),
          ...(typeof c.isHidden === 'boolean' ? { isHidden: c.isHidden } : {}),
          ...(typeof c.isDeleted === 'boolean' ? { isDeleted: c.isDeleted } : {}),
          ...(typeof c.isDemo === 'boolean' ? { isDemo: c.isDemo } : {}),
          ...(c.capacity !== undefined ? { capacity: c.capacity } : {}),
          ...(typeof c.tuitionKnown === 'boolean' ? { tuitionKnown: c.tuitionKnown } : {}),
          ...(typeof c.feeConfirmed === 'boolean' ? { feeConfirmed: c.feeConfirmed } : {}),
          dataSource: c.dataSource || 'editorial_seed',
          verificationStatus: c.verificationStatus || 'pending',
          postedDate: clip(c.postedDate, 20),
          approvalStatus: 'pending',
          createdBy: adminUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    for (const news of ADMISSION_NEWS) {
      ops.push((batch) => {
        batch.set(doc(db, 'editorialPosts', news.id), {
          id: news.id,
          kind: 'news',
          title: clip(news.title, 200),
          category: clip(news.category, 80),
          summary: clip(news.summary, 400),
          body: news.body.slice(0, 15).map((p) => clip(p, 1000)),
          ...(news.relatedCategoryId
            ? { relatedCategoryId: clip(news.relatedCategoryId, 40) }
            : {}),
          date: clip(news.date, 24),
          createdBy: adminUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    for (const ad of CLASSIFIED_NOTICES) {
      ops.push((batch) => {
        batch.set(doc(db, 'editorialPosts', ad.id), {
          id: ad.id,
          kind: 'classified',
          title: clip(ad.headline, 200),
          category: clip(ad.kicker, 80),
          summary: clip(ad.subline, 400),
          body: ad.details.slice(0, 15).map((p) => clip(p, 1000)),
          organizer: clip(ad.organizer, 160),
          deadline: clip(ad.deadline, 80),
          venue: clip(ad.venue, 180),
          highlightMetric: clip(ad.highlightMetric, 80),
          ...(ad.filterCategoryId
            ? { relatedCategoryId: clip(ad.filterCategoryId, 40) }
            : {}),
          date: '19/12/2026',
          createdBy: adminUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    ops.push((batch) => {
      batch.set(doc(db, 'userRoles', adminUser.uid), {
        uid: adminUser.uid,
        email: clip(adminUser.email || PRIMARY_SUPER_ADMIN_EMAIL, 180),
        displayName: clip(adminUser.displayName || 'Quản trị viên Hệ thống', 120),
        role: 'super_admin',
        managedInstitutionId: '',
        status: 'active',
        updatedBy: adminUser.uid,
        updatedAt: serverTimestamp(),
      });
    });

    await commitInChunks(ops);
    return {
      institutionsCount: INSTITUTIONS.length,
      coursesCount: INITIAL_COURSES.length,
      postsCount: ADMISSION_NEWS.length + CLASSIFIED_NOTICES.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'courses|editorialPosts');
  }
}

export async function loadCmsCourses(
  role: AppRole,
  managedInstitutionId: string
): Promise<CourseProgram[]> {
  if (!auth.currentUser) return [];
  const path = 'courses';
  try {
    const baseConstraints =
      role === 'school_manager' && managedInstitutionId
        ? [where('institutionId', '==', managedInstitutionId)]
        : [];
    const { items } = await fetchAllCursorPages<CourseProgram>(
      'courses',
      100,
      20,
      baseConstraints
    );
    return items;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCourseInFirestore(
  course: CourseProgram,
  actorUid: string,
  actorRole: AppRole
): Promise<CourseProgram> {
  const safeId = sanitizeId(course.id || course.code || `course-${Date.now()}`, 'course');
  const path = `courses/${safeId}`;
  const approvalStatus: ApprovalStatus =
    actorRole === 'super_admin' || actorRole === 'editor' ? 'approved' : 'pending';

  const payload = {
    id: safeId,
    title: clip(course.title, 200),
    code: clip(course.code || 'KH-2027', 32),
    institutionId: sanitizeId(course.institutionId, 'ueh'),
    categoryId: clip(course.categoryId, 40),
    subcategory: clip(course.subcategory, 80),
    programType: course.programType,
    trainingSystem: course.trainingSystem,
    certificateName: clip(course.certificateName, 200),
    startDate: clip(course.startDate, 20),
    scheduleText: clip(course.scheduleText, 140),
    timeSlot: course.timeSlot,
    duration: clip(course.duration, 80),
    tuitionVnd: Math.max(0, Math.min(500000000, Number(course.tuitionVnd) || 0)),
    ...(course.tuitionNote ? { tuitionNote: clip(course.tuitionNote, 240) } : {}),
    targetAudience: clip(course.targetAudience, 260),
    summary: clip(course.summary, 800),
    modules: (course.modules.length > 0
      ? course.modules
      : ['Nội dung nền tảng chuyên môn', 'Thực hành ứng dụng thực tế']
    )
      .slice(0, 12)
      .map((m) => clip(m, 220)),
    campusName: clip(course.campusName, 140),
    address: clip(course.address, 240),
    district: clip(course.district, 60),
    city: clip(course.city, 60),
    lat: Number(course.lat) || 10.7769,
    lng: Number(course.lng) || 106.7009,
    isOnline: Boolean(course.isOnline),
    featured: Boolean(course.featured && actorRole !== 'school_manager'),
    mostViewed: false,
    views: 0,
    rating: 0,
    seatsLeft: Math.max(0, Math.min(1000, Number(course.seatsLeft) || 0)),
    ...(course.openAt ? { openAt: clip(course.openAt, 40) } : {}),
    ...(course.closeAt ? { closeAt: clip(course.closeAt, 40) } : {}),
    ...(typeof course.windowConfirmed === 'boolean'
      ? { windowConfirmed: course.windowConfirmed }
      : {}),
    ...(typeof course.isContinuous === 'boolean'
      ? { isContinuous: course.isContinuous }
      : {}),
    postedDate: clip(course.postedDate || new Date().toISOString().slice(0, 10), 20),
    approvalStatus,
    createdBy: actorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'courses', safeId), payload);
    return {
      ...course,
      id: safeId,
      approvalStatus,
      createdBy: actorUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function moderateCourseInFirestore(
  courseId: string,
  updates: { approvalStatus?: ApprovalStatus; featured?: boolean; seatsLeft?: number }
): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.approvalStatus) payload.approvalStatus = updates.approvalStatus;
    if (typeof updates.featured === 'boolean') payload.featured = updates.featured;
    if (typeof updates.seatsLeft === 'number') {
      payload.seatsLeft = Math.max(0, Math.min(1000, updates.seatsLeft));
    }
    await updateDoc(doc(db, 'courses', courseId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCourseInFirestore(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveInstitutionInFirestore(
  inst: Institution,
  isNew: boolean,
  actorRole: AppRole
): Promise<Institution> {
  const safeId = sanitizeId(inst.id || inst.shortName, 'school');
  const path = `institutions/${safeId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'institutions', safeId), {
        id: safeId,
        name: clip(inst.name, 180),
        shortName: clip(inst.shortName, 80),
        monogram: clip(inst.monogram, 8),
        emblemAccent: clip(inst.emblemAccent || '#0F4C81', 20),
        type: inst.type,
        address: clip(inst.address, 240),
        district: clip(inst.district, 60),
        city: clip(inst.city, 60),
        lat: Number(inst.lat) || 10.7769,
        lng: Number(inst.lng) || 106.7009,
        hotline: clip(inst.hotline, 40),
        accreditation: clip(inst.accreditation, 180),
        systemsOffered: inst.systemsOffered.slice(0, 10),
        description: clip(inst.description, 1200),
        admissionBanner: clip(inst.admissionBanner || '', 240),
        scholarshipNote: clip(inst.scholarshipNote || '', 400),
        website: clip(inst.website || '', 200),
        verified: Boolean(inst.verified ?? true),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const updatePayload: Record<string, unknown> = {
        address: clip(inst.address, 240),
        district: clip(inst.district, 60),
        city: clip(inst.city, 60),
        lat: Number(inst.lat) || 10.7769,
        lng: Number(inst.lng) || 106.7009,
        hotline: clip(inst.hotline, 40),
        accreditation: clip(inst.accreditation, 180),
        systemsOffered: inst.systemsOffered.slice(0, 10),
        description: clip(inst.description, 1200),
        admissionBanner: clip(inst.admissionBanner || '', 240),
        scholarshipNote: clip(inst.scholarshipNote || '', 400),
        website: clip(inst.website || '', 200),
        updatedAt: serverTimestamp(),
      };
      if (actorRole === 'super_admin' || actorRole === 'editor') {
        updatePayload.name = clip(inst.name, 180);
        updatePayload.shortName = clip(inst.shortName, 80);
        updatePayload.monogram = clip(inst.monogram, 8);
        updatePayload.emblemAccent = clip(inst.emblemAccent || '#0F4C81', 20);
        updatePayload.type = inst.type;
        updatePayload.verified = Boolean(inst.verified ?? true);
      }
      await updateDoc(doc(db, 'institutions', safeId), updatePayload);
    }
    return { ...inst, id: safeId };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

function mapRegistrationDoc(
  id: string,
  data: DocumentData
): CourseRegistration {
  return {
    id,
    courseId: String(data.courseId || ''),
    programId: data.programId ? String(data.programId) : undefined,
    cohortId: data.cohortId ? String(data.cohortId) : undefined,
    courseTitle: String(data.courseTitle || ''),
    institutionId: String(data.institutionId || ''),
    institutionName: String(data.institutionName || ''),
    recipientInstitutionId: data.recipientInstitutionId
      ? String(data.recipientInstitutionId)
      : String(data.institutionId || ''),
    learnerUid: String(data.learnerUid || ''),
    learnerName: String(data.learnerName || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    preferredSlot: String(data.preferredSlot || ''),
    intent:
      data.intent === 'consult' ||
      data.intent === 'callback' ||
      data.intent === 'trial' ||
      data.intent === 'visit' ||
      data.intent === 'hold' ||
      data.intent === 'application' ||
      data.intent === 'enroll' ||
      data.intent === 'waitlist'
        ? data.intent
        : undefined,
    trialMode: data.trialMode ? String(data.trialMode) : undefined,
    callbackSlot: data.callbackSlot ? String(data.callbackSlot) : undefined,
    voucherId: data.voucherId ? String(data.voucherId) : undefined,
    voucherCode: data.voucherCode ? String(data.voucherCode) : undefined,
    consentVersion: data.consentVersion ? String(data.consentVersion) : undefined,
    idempotencyKey: data.idempotencyKey ? String(data.idempotencyKey) : undefined,
    childProfileId: data.childProfileId ? String(data.childProfileId) : undefined,
    applicationShareId: data.applicationShareId ? String(data.applicationShareId) : undefined,
    seatHeld: Boolean(data.seatHeld),
    assigneeUid: data.assigneeUid ? String(data.assigneeUid) : undefined,
    responseDueAt: data.responseDueAt ? String(data.responseDueAt) : undefined,
    statusHistory: Array.isArray(data.statusHistory) ? data.statusHistory : undefined,
    note: String(data.note || ''),
    status: (data.status as RegistrationStatus) || 'new',
    staffNote: '', // Internal notes are strictly loaded separately for authorized staff
    createdAt: formatTimestamp(data.createdAt),
    updatedAtIso:
      data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : undefined,
    persistenceMode: 'firestore',
  };
}

export async function createRegistrationInFirestore(
  reg: Omit<CourseRegistration, 'id' | 'createdAt' | 'status' | 'staffNote'>,
  learnerUid: string
): Promise<CourseRegistration> {
  const safeCourseId = sanitizeId(reg.courseId, 'course');
  const safeInstId = sanitizeId(reg.institutionId, 'inst');
  const safeCohortId = reg.cohortId ? sanitizeId(reg.cohortId, 'coh') : undefined;
  const intent: RegistrationIntent =
    reg.intent === 'consult' ||
    reg.intent === 'callback' ||
    reg.intent === 'trial' ||
    reg.intent === 'visit' ||
    reg.intent === 'hold' ||
    reg.intent === 'application' ||
    reg.intent === 'enroll' ||
    reg.intent === 'waitlist'
      ? reg.intent
      : 'consult';
  const idempotencyKey = (
    reg.idempotencyKey ||
    createContentBoundIdempotencyKey({
      uid: learnerUid,
      courseId: safeCourseId,
      cohortId: safeCohortId,
      intent,
      phoneOrEmail: reg.phone || reg.email || '',
      clientNonce: createIdempotencyKey('v5').slice(-8),
    })
  )
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 64);
  const regId = registrationIdFromIdempotencyKey(idempotencyKey, learnerUid);
  const path = `registrations/${regId}`;

  try {
    // 1. Verify target course exists, matches institution/cohort, is approved, active, and open now.
    //    NEVER call getDoc on the non-existent registration ID prior to create (rules deny resource == null).
    const courseSnap = await getDoc(doc(db, 'courses', safeCourseId));
    const courseData = courseSnap.exists() ? courseSnap.data() : undefined;
    const clock = await fetchServerClockIso();
    const nowMs = Date.parse(clock.iso);
    const isWindowOpen = (() => {
      if (!courseData) return false;
      if (courseData.isDemo === true || courseData.dataSource === 'demo' || courseData.dataSource === 'editorial_seed') {
        return false;
      }
      if (courseData.isContinuous === true) return true;
      if (courseData.windowConfirmed === false) return false;
      const openMs =
        typeof courseData.openAtMs === 'number'
          ? courseData.openAtMs
          : parseToUtcMs(typeof courseData.openAt === 'string' ? courseData.openAt : undefined, 'start');
      const closeMs =
        typeof courseData.closeAtMs === 'number'
          ? courseData.closeAtMs
          : parseToUtcMs(typeof courseData.closeAt === 'string' ? courseData.closeAt : undefined, 'end');
      if (openMs === null || closeMs === null || closeMs <= openMs) return false;
      return nowMs >= openMs && nowMs < closeMs;
    })();

    const existingRef = doc(db, 'registrations', regId);
    const nowIso = clock.iso;

    const docPayload: Record<string, unknown> = {
      courseId: safeCourseId,
      courseTitle: clip(reg.courseTitle, 200),
      institutionId: safeInstId,
      institutionName: clip(reg.institutionName, 180),
      learnerUid,
      learnerName: clip(reg.learnerName, 120),
      phone: clip(reg.phone, 24),
      email: clip(reg.email, 180),
      preferredSlot: clip(reg.preferredSlot, 140),
      note: clip(reg.note, 400),
      status: 'new',
      staffNote: '', // Kept empty for legacy rule compatibility; real staff notes live in registrationInternalNotes
      ...(reg.programId ? { programId: sanitizeId(reg.programId, 'prog') } : {}),
      ...(safeCohortId ? { cohortId: safeCohortId } : {}),
      intent,
      ...(reg.trialMode ? { trialMode: clip(reg.trialMode, 120) } : {}),
      ...(reg.callbackSlot ? { callbackSlot: clip(reg.callbackSlot, 80) } : {}),
      ...(reg.voucherId ? { voucherId: sanitizeId(reg.voucherId, 'vc') } : {}),
      ...(reg.voucherCode ? { voucherCode: clip(reg.voucherCode, 40) } : {}),
      ...(reg.childProfileId ? { childProfileId: sanitizeId(reg.childProfileId, 'child') } : {}),
      ...(reg.applicationShareId ? { applicationShareId: sanitizeId(reg.applicationShareId, 'share') } : {}),
      consentVersion: clip(reg.consentVersion || '2026-12-v1', 32),
      idempotencyKey,
      recipientInstitutionId: safeInstId,
      seatHeld: false,
      statusHistory: [
        {
          status: 'new',
          changedBy: learnerUid,
          changedAtIso: nowIso,
          reason: `learner_${intent}`,
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const outcome = await executeCreateFirstRegistration<CourseRegistration>(
      learnerUid,
      safeInstId,
      safeCohortId,
      {
        courseExists: courseSnap.exists(),
        courseInstitutionId: courseData?.institutionId
          ? String(courseData.institutionId)
          : undefined,
        courseCohortId: courseData?.cohortId ? String(courseData.cohortId) : undefined,
        courseApprovalStatus: courseData?.approvalStatus
          ? String(courseData.approvalStatus)
          : undefined,
        coursePausedOrHidden: Boolean(
          courseData?.isPaused || courseData?.isHidden || courseData?.isDeleted
        ),
        courseWindowOpen: isWindowOpen,
        writeCreate: async () => {
          await setDoc(existingRef, docPayload);
        },
        readExistingAfterError: async () => {
          const snap = await getDoc(existingRef);
          if (!snap.exists()) return { exists: false };
          const d = snap.data();
          return {
            exists: true,
            learnerUid: String(d.learnerUid || ''),
            record: mapRegistrationDoc(snap.id, d),
          };
        },
      }
    );

    if (outcome.status === 'recovered') {
      return outcome.record;
    }

    return {
      ...reg,
      id: regId,
      courseId: safeCourseId,
      institutionId: safeInstId,
      cohortId: safeCohortId,
      recipientInstitutionId: safeInstId,
      intent,
      idempotencyKey,
      learnerUid,
      seatHeld: false,
      status: 'new',
      staffNote: '',
      createdAt: formatTimestamp(Timestamp.now()),
      persistenceMode: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface PaginatedRegistrationsResult {
  items: CourseRegistration[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function loadRegistrationsPageFromFirestore(
  role: AppRole,
  uid: string,
  managedInstitutionId: string,
  options: { pageSize?: number; cursor?: QueryDocumentSnapshot<DocumentData> | null } = {}
): Promise<PaginatedRegistrationsResult> {
  const path = 'registrations';
  const pageSize = Math.max(10, Math.min(100, options.pageSize || 50));
  try {
    const scopeConstraints =
      role === 'super_admin' || role === 'editor'
        ? []
        : role === 'school_manager' && managedInstitutionId
        ? [where('institutionId', '==', managedInstitutionId)]
        : [where('learnerUid', '==', uid)];

    const q = query(
      collection(db, 'registrations'),
      ...scopeConstraints,
      orderBy(documentId()),
      ...(options.cursor ? [startAfter(options.cursor)] : []),
      limit(pageSize)
    );
    const snap = await getDocs(q);
    return {
      items: snap.docs.map((d) => mapRegistrationDoc(d.id, d.data())),
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return { items: [], lastDoc: null, hasMore: false };
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadRegistrationsFromFirestore(
  role: AppRole,
  uid: string,
  managedInstitutionId: string
): Promise<CourseRegistration[]> {
  const all: CourseRegistration[] = [];
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  for (let page = 0; page < 20; page += 1) {
    const res = await loadRegistrationsPageFromFirestore(role, uid, managedInstitutionId, {
      pageSize: 100,
      cursor,
    });
    all.push(...res.items);
    if (!res.hasMore || !res.lastDoc) break;
    cursor = res.lastDoc;
  }
  return all;
}

/** Save staff-only internal notes in a segregated collection so learners can never read them. */
export async function saveRegistrationInternalNote(
  registrationId: string,
  institutionId: string,
  staffNote: string,
  actorUid: string
): Promise<void> {
  const safeRegId = sanitizeId(registrationId, 'reg');
  const path = `registrationInternalNotes/${safeRegId}`;
  try {
    await setDoc(doc(db, 'registrationInternalNotes', safeRegId), {
      registrationId: safeRegId,
      institutionId: sanitizeId(institutionId, 'inst'),
      staffNote: clip(staffNote, 1000),
      updatedBy: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadRegistrationInternalNotes(
  role: AppRole,
  managedInstitutionId: string
): Promise<Record<string, RegistrationInternalNote>> {
  if (role === 'learner') return {};
  const path = 'registrationInternalNotes';
  try {
    const scope =
      role === 'school_manager' && managedInstitutionId
        ? [where('institutionId', '==', managedInstitutionId)]
        : [];
    const { items } = await fetchAllCursorPages<Record<string, unknown>>(
      'registrationInternalNotes',
      100,
      10,
      scope
    );
    const map: Record<string, RegistrationInternalNote> = {};
    for (const item of items) {
      const regId = String(item.registrationId || item.id || '');
      if (regId) {
        map[regId] = {
          registrationId: regId,
          institutionId: String(item.institutionId || ''),
          staffNote: String(item.staffNote || ''),
          updatedBy: String(item.updatedBy || ''),
          updatedAt: formatTimestamp(item.updatedAt),
        };
      }
    }
    return map;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return {};
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Atomic Firestore transaction for CRM status updates and seat hold/release:
 * - Never decrements seats on consult/contacted leads.
 * - Decrements available seats by 1 strictly when confirming seat hold ('enrolled').
 * - Restores seats strictly once when cancelling a previously held seat.
 */
export async function updateRegistrationInFirestore(
  regId: string,
  status: RegistrationStatus,
  staffNote: string,
  actorUid?: string
): Promise<void> {
  const path = `registrations/${regId}`;
  const currentUid = actorUid || auth.currentUser?.uid || 'system';
  try {
    const regRef = doc(db, 'registrations', regId);
    const instId = await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regRef);
      if (!regSnap.exists()) {
        throw new Error('Không tìm thấy hồ sơ đăng ký.');
      }
      const regData = regSnap.data();
      const prevStatus = (regData.status as RegistrationStatus) || 'new';
      const prevSeatHeld = Boolean(regData.seatHeld);
      const courseId = String(regData.courseId || '');
      const courseRef = courseId ? doc(db, 'courses', courseId) : null;
      const courseSnap = courseRef ? await tx.get(courseRef) : null;

      if (!canTransitionRegistrationStatus(prevStatus, status)) {
        throw new Error(`Không thể chuyển trạng thái từ "${prevStatus}" sang "${status}".`);
      }

      if (courseSnap && courseSnap.exists()) {
        const cData = courseSnap.data();
        const hasQuota = typeof cData.capacity === 'number' && cData.capacity > 0;
        const capacity = hasQuota ? Number(cData.capacity) : Number(cData.seatsLeft || 0) + Number(cData.confirmedCount || 0);
        const mutation = evaluateAtomicSeatTransition(
          {
            capacity: Math.max(0, capacity),
            activeHoldCount: Math.max(0, Number(cData.activeHoldCount) || 0),
            confirmedCount: Math.max(0, Number(cData.confirmedCount) || 0),
          },
          prevStatus,
          prevSeatHeld,
          status
        );
        if (!mutation.ok) {
          throw new Error(
            mutation.reason === 'no_seats_left'
              ? 'Đợt tuyển sinh đã hết chỉ tiêu, không thể giữ thêm chỗ.'
              : 'Chuyển trạng thái không hợp lệ.'
          );
        }

        if (mutation.nextSeatHeld !== prevSeatHeld && courseRef) {
          const remaining = Math.max(
            0,
            mutation.nextSeatState.capacity -
              mutation.nextSeatState.activeHoldCount -
              mutation.nextSeatState.confirmedCount
          );
          tx.update(courseRef, {
            confirmedCount: mutation.nextSeatState.confirmedCount,
            seatsLeft: remaining,
            updatedAt: serverTimestamp(),
          });
        }

        const history = Array.isArray(regData.statusHistory) ? regData.statusHistory.slice(-19) : [];
        history.push({
          status,
          changedBy: currentUid,
          changedAtIso: new Date().toISOString(),
        });
        tx.update(regRef, {
          status,
          seatHeld: mutation.nextSeatHeld,
          statusHistory: history,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(regRef, {
          status,
          updatedAt: serverTimestamp(),
        });
      }

      return String(regData.institutionId || '');
    });

    if (staffNote.trim() && instId) {
      await saveRegistrationInternalNote(regId, instId, staffNote, currentUid);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelOwnRegistrationInFirestore(regId: string): Promise<void> {
  const path = `registrations/${regId}`;
  const currentUid = auth.currentUser?.uid || '';
  try {
    const regRef = doc(db, 'registrations', regId);
    await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regRef);
      if (!regSnap.exists()) {
        throw new Error('Không tìm thấy hồ sơ đăng ký.');
      }
      const regData = regSnap.data();
      const prevStatus = (regData.status as RegistrationStatus) || 'new';
      const prevSeatHeld = Boolean(regData.seatHeld);
      if (prevStatus === 'cancelled') {
        return; // Idempotent cancel
      }
      if (!canTransitionRegistrationStatus(prevStatus, 'cancelled')) {
        throw new Error('Không thể hủy hồ sơ ở trạng thái hiện tại.');
      }
      if (prevSeatHeld && regData.courseId) {
        const courseRef = doc(db, 'courses', String(regData.courseId));
        const courseSnap = await tx.get(courseRef);
        if (courseSnap.exists()) {
          const cData = courseSnap.data();
          const confirmed = Math.max(0, (Number(cData.confirmedCount) || 0) - 1);
          const nextSeats = Math.max(0, (Number(cData.seatsLeft) || 0) + 1);
          tx.update(courseRef, {
            confirmedCount: confirmed,
            seatsLeft: nextSeats,
            updatedAt: serverTimestamp(),
          });
        }
      }
      const history = Array.isArray(regData.statusHistory) ? regData.statusHistory.slice(-19) : [];
      history.push({
        status: 'cancelled',
        changedBy: currentUid || 'learner',
        changedAtIso: new Date().toISOString(),
        reason: 'learner_cancelled',
      });
      tx.update(regRef, {
        status: 'cancelled',
        seatHeld: false,
        statusHistory: history,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadAdminUsersAndRoles(): Promise<UserRoleRecord[]> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified) {
    return [];
  }
  try {
    await current.getIdToken();
    const [usersSnap, rolesSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'userRoles'), limit(100))),
    ]);

    const roleMap = new Map<string, UserRoleRecord>();
    for (const d of rolesSnap.docs) {
      const data = d.data();
      roleMap.set(d.id, {
        uid: d.id,
        email: String(data.email || ''),
        displayName: String(data.displayName || 'Người dùng'),
        role: (data.role as AppRole) || 'learner',
        managedInstitutionId: String(data.managedInstitutionId || ''),
        status: data.status === 'suspended' ? 'suspended' : 'active',
        updatedBy: String(data.updatedBy || ''),
        updatedAtText: formatTimestamp(data.updatedAt),
      });
    }

    for (const u of usersSnap.docs) {
      if (!roleMap.has(u.id)) {
        const data = u.data();
        const isBoot = isBootstrappedSuperAdminEmail(String(data.email || ''));
        roleMap.set(u.id, {
          uid: u.id,
          email: String(data.email || ''),
          displayName: String(data.displayName || 'Người dùng'),
          role: isBoot ? 'super_admin' : 'learner',
          managedInstitutionId: '',
          status: 'active',
          updatedBy: 'system',
          updatedAtText: formatTimestamp(data.updatedAt),
        });
      }
    }

    return Array.from(roleMap.values());
  } catch (error) {
    if (isFirestoreOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, 'users|userRoles');
  }
}

export async function assignUserRoleInFirestore(
  target: { uid: string; email: string; displayName: string },
  role: AppRole,
  managedInstitutionId: string,
  status: 'active' | 'suspended',
  adminUid: string
): Promise<UserRoleRecord> {
  const safeUid = sanitizeId(target.uid, 'uid');
  const path = `userRoles/${safeUid}`;
  const cleanInst = role === 'school_manager' ? clip(managedInstitutionId, 64) : '';
  try {
    await setDoc(doc(db, 'userRoles', safeUid), {
      uid: safeUid,
      email: clip(target.email, 180),
      displayName: clip(target.displayName, 120),
      role,
      managedInstitutionId: cleanInst,
      status,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    return {
      uid: safeUid,
      email: clip(target.email, 180),
      displayName: clip(target.displayName, 120),
      role,
      managedInstitutionId: cleanInst,
      status,
      updatedBy: adminUid,
      updatedAtText: 'Vừa cập nhật',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishEditorialPostInFirestore(
  post: Omit<EditorialPostRecord, 'id' | 'createdBy'>,
  actorUid: string
): Promise<EditorialPostRecord> {
  const id = `post-${Date.now()}`;
  const path = `editorialPosts/${id}`;
  try {
    await setDoc(doc(db, 'editorialPosts', id), {
      id,
      kind: post.kind,
      title: clip(post.title, 200),
      category: clip(post.category, 80),
      summary: clip(post.summary, 400),
      body: post.body.slice(0, 15).map((p) => clip(p, 1000)),
      ...(post.organizer ? { organizer: clip(post.organizer, 160) } : {}),
      ...(post.deadline ? { deadline: clip(post.deadline, 80) } : {}),
      ...(post.venue ? { venue: clip(post.venue, 180) } : {}),
      ...(post.highlightMetric
        ? { highlightMetric: clip(post.highlightMetric, 80) }
        : {}),
      ...(post.relatedCategoryId
        ? { relatedCategoryId: clip(post.relatedCategoryId, 40) }
        : {}),
      date: clip(post.date, 24),
      createdBy: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...post, id, createdBy: actorUid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteEditorialPostInFirestore(postId: string): Promise<void> {
  const path = `editorialPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'editorialPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCourseReviewsFromFirestore(
  courseId: string
): Promise<CourseReviewRecord[]> {
  const path = 'courseReviews';
  try {
    const q = query(
      collection(db, 'courseReviews'),
      where('courseId', '==', courseId),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        courseId: String(data.courseId || ''),
        institutionId: String(data.institutionId || ''),
        authorUid: String(data.authorUid || ''),
        authorName: String(data.authorName || 'Học viên'),
        kind: data.kind === 'question' ? 'question' : 'review',
        rating: Number(data.rating) || 0,
        comment: String(data.comment || ''),
        officialReply: String(data.officialReply || ''),
        repliedBy: String(data.repliedBy || ''),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCourseReviewInFirestore(
  input: {
    courseId: string;
    institutionId: string;
    kind: 'review' | 'question';
    rating: number;
    comment: string;
  },
  user: User
): Promise<CourseReviewRecord> {
  const reviewId = `rev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const path = `courseReviews/${reviewId}`;
  const authorName = clip(
    user.displayName || user.email?.split('@')[0] || 'Học viên',
    120
  );
  const cleanRating =
    input.kind === 'question' ? 0 : Math.max(1, Math.min(5, Math.round(input.rating)));

  try {
    await setDoc(doc(db, 'courseReviews', reviewId), {
      courseId: sanitizeId(input.courseId, 'course'),
      institutionId: sanitizeId(input.institutionId, 'inst'),
      authorUid: user.uid,
      authorName,
      kind: input.kind,
      rating: cleanRating,
      comment: clip(input.comment, 600),
      officialReply: '',
      repliedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: reviewId,
      courseId: input.courseId,
      institutionId: input.institutionId,
      authorUid: user.uid,
      authorName,
      kind: input.kind,
      rating: cleanRating,
      comment: clip(input.comment, 600),
      officialReply: '',
      repliedBy: '',
      createdAt: 'Vừa gửi',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyToCourseReviewInFirestore(
  reviewId: string,
  officialReply: string,
  repliedBy: string
): Promise<void> {
  const path = `courseReviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'courseReviews', reviewId), {
      officialReply: clip(officialReply, 500),
      repliedBy: clip(repliedBy, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Fetch trusted server timestamp from GET /api/catalog/time.
 * Falls back transparently to device clock with source='device' when unreachable.
 */
export async function fetchServerClockIso(): Promise<{
  iso: string;
  source: 'server' | 'device';
  offsetMs: number;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('/api/catalog/time', {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { serverNowIso?: string };
      if (data.serverNowIso && !Number.isNaN(Date.parse(data.serverNowIso))) {
        return {
          iso: data.serverNowIso,
          source: 'server',
          offsetMs: Date.parse(data.serverNowIso) - Date.now(),
        };
      }
    }
  } catch {
    // Offline or static host fallback — caller must display 'device' source honestly
  }
  return { iso: new Date().toISOString(), source: 'device', offsetMs: 0 };
}

/** Moderator approves or returns a course admission window with reason & server Timestamp bounds. */
export async function verifyCourseAdmissionWindow(params: {
  courseId: string;
  institutionId: string;
  decision: 'approved' | 'rejected' | 'pending';
  windowConfirmed: boolean;
  openAt?: string;
  closeAt?: string;
  isContinuous?: boolean;
  officialSourceUrl?: string;
  windowEvidenceNote?: string;
  reason?: string;
  actorUid: string;
  actorRole: AppRole;
}): Promise<void> {
  const safeId = sanitizeId(params.courseId, 'course');
  const openMs = params.isContinuous ? null : parseToUtcMs(params.openAt, 'start');
  const closeMs = params.isContinuous ? null : parseToUtcMs(params.closeAt, 'end');
  const nowIso = (await fetchServerClockIso()).iso;

  try {
    const updateData: Record<string, unknown> = {
      approvalStatus: params.decision,
      windowConfirmed: params.windowConfirmed,
      isContinuous: Boolean(params.isContinuous),
      windowVerifiedBy: params.actorUid,
      windowVerifiedAtIso: nowIso,
      dataUpdatedAtIso: nowIso,
      ...(params.openAt ? { openAt: clip(params.openAt, 40) } : {}),
      ...(params.closeAt ? { closeAt: clip(params.closeAt, 40) } : {}),
      ...(openMs !== null ? { openAtMs: openMs, openAtTs: Timestamp.fromMillis(openMs) } : {}),
      ...(closeMs !== null ? { closeAtMs: closeMs, closeAtTs: Timestamp.fromMillis(closeMs) } : {}),
      ...(params.officialSourceUrl ? { officialSourceUrl: clip(params.officialSourceUrl, 300) } : {}),
      ...(params.windowEvidenceNote ? { windowEvidenceNote: clip(params.windowEvidenceNote, 400) } : {}),
      ...(params.reason ? { rejectionReason: clip(params.reason, 400) } : {}),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'courses', safeId), updateData);
    await setDoc(doc(db, 'auditLogs', `win-${Date.now()}-${safeId.slice(0, 16)}`), {
      entityType: 'course',
      entityId: safeId,
      action: `window_${params.decision}`,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      institutionId: params.institutionId,
      reason: clip(params.reason || params.windowEvidenceNote || 'Đối soát khung tuyển sinh', 400),
      createdAtIso: nowIso,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${safeId}`);
  }
}

export async function saveChildProfileInFirestore(profile: ManagedChildProfile): Promise<void> {
  const safeId = sanitizeId(profile.id, 'child');
  try {
    await setDoc(doc(db, 'childProfiles', safeId), {
      ...profile,
      id: safeId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `childProfiles/${safeId}`);
  }
}

export async function loadChildProfilesFromFirestore(parentUid: string): Promise<ManagedChildProfile[]> {
  try {
    const q = query(collection(db, 'childProfiles'), where('parentUid', '==', parentUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ManagedChildProfile), id: d.id }));
  } catch (error) {
    if (isFirestoreOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, 'childProfiles');
  }
}

export async function saveApplicationShareInFirestore(share: ApplicationShareSnapshot): Promise<void> {
  const safeId = sanitizeId(share.id, 'share');
  try {
    await setDoc(doc(db, 'applicationShares', safeId), { ...share, id: safeId });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `applicationShares/${safeId}`);
  }
}

export async function revokeApplicationShareInFirestore(
  shareId: string,
  reason = 'Phụ huynh thu hồi quyền chia sẻ hồ sơ'
): Promise<void> {
  const safeId = sanitizeId(shareId, 'share');
  try {
    await updateDoc(doc(db, 'applicationShares', safeId), {
      status: 'revoked',
      revokeReason: clip(reason, 240),
      updatedAtIso: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applicationShares/${safeId}`);
  }
}


