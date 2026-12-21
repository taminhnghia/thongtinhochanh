import assert from 'node:assert/strict';
import test from 'node:test';
import type { CourseProgram, Institution } from '../src/types/education';
import {
  buildShareablePath,
  parseAppRoute,
  readFiltersFromSearch,
  serializeFiltersToSearch,
} from '../src/utils/appRouting';
import {
  calculateSafeRate,
  computeCatalogMetrics,
  formatTuitionDisplay,
  getRemainingSeats,
  getVerifiedOutcomeIfPublishable,
  matchesCatalogFilter,
  normalizeVietnameseText,
} from '../src/utils/catalogCounting';
import {
  AsyncSessionEpoch,
  evaluateAtomicSeatTransition,
  executeCreateFirstRegistration,
  InFlightSubmissionGuard,
  registrationIdFromIdempotencyKey,
} from '../src/utils/submissionGuard';
import {
  clearScopedStorageKeys,
  readScopedStorage,
  scopedStorageKey,
  writeScopedStorage,
  type StorageLike,
} from '../src/utils/accountStorage';
import { INITIAL_COURSES, INSTITUTIONS } from '../src/data/educationData';

function makeInstitution(overrides: Partial<Institution> = {}): Institution {
  return {
    id: 'school-a',
    name: 'Trường Đào Tạo A',
    shortName: 'Trường A',
    monogram: 'A',
    emblemAccent: '#0B3B8C',
    type: 'Đại học công lập',
    address: '123 Đường Mẫu',
    district: 'Quận 3',
    city: 'TP.HCM',
    lat: 10.77,
    lng: 106.69,
    hotline: '0281234567',
    accreditation: 'Kiểm định quốc gia',
    systemsOffered: ['Chứng chỉ nghề'],
    description: 'Đơn vị đào tạo mẫu dùng cho kiểm thử tự động.',
    isActive: true,
    verified: true,
    verificationStatus: 'verified',
    verificationRecordId: 'ver-001',
    ...overrides,
  };
}

function makeCourse(overrides: Partial<CourseProgram> = {}): CourseProgram {
  return {
    id: 'course-1',
    title: 'Phân tích dữ liệu Python thực chiến',
    code: 'DA-01',
    institutionId: 'school-a',
    programId: 'prog-da',
    cohortId: 'cohort-1',
    branchId: 'branch-1',
    classCount: 2,
    categoryId: 'data',
    subcategory: 'Python',
    programType: 'chung-chi',
    trainingSystem: 'Chứng chỉ nghề',
    certificateName: 'Chứng chỉ Phân tích dữ liệu',
    startDate: '2027-01-10',
    openAt: '2026-12-01T00:00:00Z',
    closeAt: '2027-01-05T00:00:00Z',
    scheduleText: 'Tối 2-4-6',
    timeSlot: 'Tối',
    duration: '8 tuần',
    tuitionVnd: 5_000_000,
    targetAudience: 'Người đi làm',
    summary: 'Khóa học dữ liệu dùng cho kiểm thử đếm số lượng thật.',
    modules: ['Python cơ bản'],
    campusName: 'Cơ sở 1',
    address: '123 Đường Mẫu',
    district: 'Quận 3',
    city: 'TP.HCM',
    lat: 10.77,
    lng: 106.69,
    views: 0,
    rating: 0,
    seatsLeft: 10,
    capacity: 10,
    activeHoldCount: 0,
    confirmedCount: 0,
    postedDate: '2026-12-01',
    approvalStatus: 'approved',
    ...overrides,
  };
}

test('Hierarchy counting: 1 school / 2 branches / 1 program / 2 open cohorts / 3 classes → close 1 → close both', () => {
  const inst = makeInstitution();
  const c1 = makeCourse({ id: 'c1', cohortId: 'coh-1', branchId: 'br-1', classCount: 2 });
  const c2 = makeCourse({ id: 'c2', cohortId: 'coh-2', branchId: 'br-2', classCount: 1 });
  const now = '2026-12-20T05:00:00Z';

  // Both open: 1 school, 1 program, 2 cohorts, 3 classes, 2 branches
  const allOpen = computeCatalogMetrics([c1, c2], [inst], {}, now);
  assert.equal(allOpen.recruitingInstitutionsCount, 1);
  assert.equal(allOpen.recruitingProgramsCount, 1);
  assert.equal(allOpen.openCohortsCount, 2);
  assert.equal(allOpen.openClassesCount, 3);
  assert.equal(allOpen.branchesCount, 2);

  // Close cohort 2
  const oneClosed = computeCatalogMetrics([c1, { ...c2, isPaused: true }], [inst], {}, now);
  assert.equal(oneClosed.recruitingInstitutionsCount, 1);
  assert.equal(oneClosed.recruitingProgramsCount, 1);
  assert.equal(oneClosed.openCohortsCount, 1);
  assert.equal(oneClosed.openClassesCount, 2);
  assert.equal(oneClosed.excluded.paused, 1);

  // Close both cohorts
  const bothClosed = computeCatalogMetrics(
    [
      { ...c1, isPaused: true },
      { ...c2, isPaused: true },
    ],
    [inst],
    {},
    now
  );
  assert.equal(bothClosed.recruitingInstitutionsCount, 0);
  assert.equal(bothClosed.recruitingProgramsCount, 0);
  assert.equal(bothClosed.openCohortsCount, 0);
  assert.equal(bothClosed.openClassesCount, 0);
});

test('Excludes draft, demo, duplicate IDs, deleted, hidden, and respects [openAt, closeAt) boundary in Asia/Ho_Chi_Minh', () => {
  const inst = makeInstitution();
  const valid = makeCourse({
    id: 'valid-1',
    openAt: '2026-12-19', // 2026-12-18T17:00:00Z
    closeAt: '2026-12-19', // closes at 2026-12-19T16:59:59.999Z
  });
  const duplicate = { ...valid };
  const draft = makeCourse({ id: 'draft-1', approvalStatus: 'draft' });
  const demo = makeCourse({ id: 'demo-1', isDemo: true });
  const hidden = makeCourse({ id: 'hidden-1', isHidden: true });
  const deleted = makeCourse({ id: 'del-1', isDeleted: true });

  // Inside day in VN timezone (2026-12-19 00:30 ICT = 2026-12-18T17:30:00Z)
  const inside = computeCatalogMetrics(
    [valid, duplicate, draft, demo, hidden, deleted],
    [inst],
    {},
    '2026-12-18T17:30:00Z'
  );
  assert.equal(inside.openCohortsCount, 1);
  assert.equal(inside.platformTotalRows, 5); // duplicate deduped!
  assert.equal(inside.excluded.draftOrPending, 1);
  assert.equal(inside.excluded.demo, 1);
  assert.equal(inside.excluded.hidden, 1);
  assert.equal(inside.excluded.deleted, 1);

  // After midnight ICT (2026-12-20 00:00 ICT = 2026-12-19T17:00:00Z) -> closed!
  const afterMidnight = computeCatalogMetrics([valid], [inst], {}, '2026-12-19T17:00:00Z');
  assert.equal(afterMidnight.openCohortsCount, 0);
  assert.equal(afterMidnight.excluded.expired, 1);
});

test('81 approved active courses + 2 drafts → counts strictly 81 and never leaks drafts; accent-insensitive search finds #81', () => {
  const inst = makeInstitution();
  const approved81: CourseProgram[] = Array.from({ length: 81 }, (_, idx) =>
    makeCourse({
      id: `course-${idx + 1}`,
      programId: `prog-${idx + 1}`,
      cohortId: `coh-${idx + 1}`,
      title: idx === 80 ? 'Khóa học Kế toán trưởng Bộ Tài chính #81' : `Khóa học số ${idx + 1}`,
    })
  );
  const drafts = [
    makeCourse({ id: 'draft-a', approvalStatus: 'draft' }),
    makeCourse({ id: 'draft-b', approvalStatus: 'pending' }),
  ];

  const allMetrics = computeCatalogMetrics([...approved81, ...drafts], [inst], {}, '2026-12-20T05:00:00Z');
  assert.equal(allMetrics.recruitingProgramsCount, 81);
  assert.equal(allMetrics.excluded.draftOrPending, 2);

  // Accent-insensitive Vietnamese search finds course #81
  const searchMetrics = computeCatalogMetrics(
    [...approved81, ...drafts],
    [inst],
    { searchQuery: 'ke toan truong bo tai chinh' },
    '2026-12-20T05:00:00Z'
  );
  assert.equal(searchMetrics.recruitingProgramsCount, 1);
  assert.deepEqual(searchMetrics.activeCourseIds, ['course-81']);
});

test('Zero-denominator rates, unconfirmed free tuition, missing quota, and unverified alumni outcomes never fabricate numbers', () => {
  assert.equal(calculateSafeRate(0, 0).label, 'Chưa đủ dữ liệu');
  assert.equal(calculateSafeRate(5, 10).percent, 50);

  assert.equal(formatTuitionDisplay({ tuitionVnd: 0, feeConfirmed: false }), 'Liên hệ trường');
  assert.equal(formatTuitionDisplay({ tuitionVnd: 0, feeConfirmed: true }), 'Miễn phí');
  assert.equal(formatTuitionDisplay({ tuitionVnd: 0, tuitionKnown: false }), 'Liên hệ trường');

  assert.equal(getRemainingSeats({ capacity: null }).label, 'Liên hệ trường');
  assert.equal(getRemainingSeats({ capacity: 10, activeHoldCount: 2, confirmedCount: 3 }).count, 5);
  assert.equal(getRemainingSeats({ capacity: 10, activeHoldCount: 4, confirmedCount: 6, waitlistEnabled: true }).status, 'waitlist');

  assert.equal(getVerifiedOutcomeIfPublishable({}), null);
  assert.equal(
    getVerifiedOutcomeIfPublishable({
      verifiedOutcome: {
        source: 'Khảo sát nội bộ',
        sampleSize: 40,
        period: 'Q3/2026',
        method: 'Email',
        publishConsent: false,
        completionRate: 90,
        instructorRating: 4.5,
        facilityRating: 4.5,
        salaryBeforeM: 10,
        salaryAfterM: 15,
      },
    }),
    null
  );
  assert.equal(normalizeVietnameseText('Đào tạo Kế toán'), 'dao tao ke toan');
});

test('Account switching epoch discards stale async responses from Account A', () => {
  const epoch = new AsyncSessionEpoch();
  const epochA = epoch.advance();
  const epochB = epoch.advance(); // User switched to Account B before A resolved

  assert.equal(epoch.isCurrent(epochA), false);
  assert.equal(epoch.isCurrent(epochB), true);
});

test('Double-click idempotency guard reuses key on failure and clears on success', () => {
  const guard = new InFlightSubmissionGuard();
  const k1 = guard.getOrCreateKey('course1-enroll');
  assert.equal(guard.tryAcquire(), true);
  assert.equal(guard.tryAcquire(), false); // double-click blocked!

  guard.release(false); // failed write
  const k2 = guard.getOrCreateKey('course1-enroll');
  assert.equal(k1, k2); // retries reuse exact same key
  assert.equal(
    registrationIdFromIdempotencyKey(k1),
    registrationIdFromIdempotencyKey(k2)
  );

  assert.equal(guard.tryAcquire(), true);
  guard.release(true); // succeeded write
  const k3 = guard.getOrCreateKey('course1-enroll');
  assert.notEqual(k3, k1); // new submission intent gets fresh key
});

test('Atomic last-seat transition: consult does not decrement, last seat accepts only 1, cancel restores exactly once', () => {
  const oneSeat = { capacity: 1, activeHoldCount: 0, confirmedCount: 0 };

  // Consultation lead does not decrement seats
  const contacted = evaluateAtomicSeatTransition(oneSeat, 'new', false, 'contacted');
  assert.equal(contacted.ok, true);
  assert.equal(contacted.nextSeatState.confirmedCount, 0);
  assert.equal(contacted.nextSeatHeld, false);

  // Request 1 takes the last seat
  const req1 = evaluateAtomicSeatTransition(oneSeat, 'contacted', false, 'enrolled');
  assert.equal(req1.ok, true);
  assert.equal(req1.nextSeatState.confirmedCount, 1);
  assert.equal(req1.nextSeatHeld, true);

  // Request 2 tries to take the same last seat -> rejected!
  const req2 = evaluateAtomicSeatTransition(req1.nextSeatState, 'contacted', false, 'enrolled');
  assert.equal(req2.ok, false);
  assert.equal(req2.reason, 'no_seats_left');

  // Cancel restores seat once
  const cancel1 = evaluateAtomicSeatTransition(req1.nextSeatState, 'enrolled', true, 'cancelled');
  assert.equal(cancel1.ok, true);
  assert.equal(cancel1.nextSeatState.confirmedCount, 0);
  assert.equal(cancel1.nextSeatHeld, false);

  // Repeating cancel on cancelled state is blocked / cannot double-restore
  const cancel2 = evaluateAtomicSeatTransition(cancel1.nextSeatState, 'cancelled', false, 'cancelled');
  assert.equal(cancel2.ok, true);
  assert.equal(cancel2.nextSeatState.confirmedCount, 0);
});

test('Shareable URLs, legacy hash compatibility, and URL filter serialization', () => {
  assert.deepEqual(parseAppRoute('/truong/ueh', ''), {
    view: 'school',
    entityId: 'ueh',
    schoolId: 'ueh',
    programId: null,
    cohortId: null,
    legacyHash: false,
  });
  assert.deepEqual(parseAppRoute('/chuong-trinh/da-101', ''), {
    view: 'program',
    entityId: 'da-101',
    schoolId: null,
    programId: 'da-101',
    cohortId: null,
    legacyHash: false,
  });
  assert.deepEqual(parseAppRoute('/', '#/truong/hcmus-csc'), {
    view: 'school',
    entityId: 'hcmus-csc',
    schoolId: 'hcmus-csc',
    programId: null,
    cohortId: null,
    legacyHash: true,
  });
  assert.equal(buildShareablePath('cohort', 'dot-2027-01'), '/dot/dot-2027-01');

  const qs = serializeFiltersToSearch({
    q: 'python',
    inst: 'ueh',
    radius: '5',
    sort: 'tuition',
  });
  const parsed = readFiltersFromSearch(qs);
  assert.equal(parsed.q, 'python');
  assert.equal(parsed.inst, 'ueh');
  assert.equal(parsed.radius, '5');
  assert.equal(parsed.sort, 'tuition');
});

test('Location radius filter excludes online & out-of-range courses and differentiates locations', () => {
  const onlineCourse = { ...makeCourse({ id: 'online-1', isOnline: true }), distanceKm: 0 };
  const tanBinhCourse = { ...makeCourse({ id: 'tb-1', district: 'Tân Bình' }), distanceKm: 2.4 };
  const district1Course = { ...makeCourse({ id: 'q1-1', district: 'Quận 1' }), distanceKm: 8.6 };
  const missingDistCourse = makeCourse({ id: 'nodist-1' });
  const catalog = [onlineCourse, tanBinhCourse, district1Course, missingDistCourse];

  // Strict 5 km radius keeps only in-person courses within 5 km
  const within5km = catalog.filter((c) =>
    matchesCatalogFilter(c, { radiusFilter: '5', hasUserSelectedLocation: true })
  );
  assert.deepEqual(within5km.map((c) => c.id), ['tb-1']);

  // Online-only filter keeps only online courses
  const onlineOnly = catalog.filter((c) =>
    matchesCatalogFilter(c, { radiusFilter: 'online', hasUserSelectedLocation: true })
  );
  assert.deepEqual(onlineOnly.map((c) => c.id), ['online-1']);

  // Nationwide ('all') returns all courses regardless of distance
  const allAreas = catalog.filter((c) =>
    matchesCatalogFilter(c, { radiusFilter: 'all', hasUserSelectedLocation: true })
  );
  assert.equal(allAreas.length, 4);

  // If user has NOT selected a location yet, numeric radius does not unexpectedly drop courses
  const beforeSelect = catalog.filter((c) =>
    matchesCatalogFilter(c, { radiusFilter: '5', hasUserSelectedLocation: false })
  );
  assert.equal(beforeSelect.length, 4);
});

test('v4.1.1 create-first registration never reads non-existent ID before write and recovers safely on ambiguous retry', async () => {
  // Happy path: write succeeds, readExistingAfterError MUST NOT be called
  let readCalledOnHappyPath = false;
  let writeCount = 0;
  const happy = await executeCreateFirstRegistration('uid-learner-a', 'school-a', 'coh-1', {
    courseExists: true,
    courseInstitutionId: 'school-a',
    courseCohortId: 'coh-1',
    courseApprovalStatus: 'approved',
    coursePausedOrHidden: false,
    courseWindowOpen: true,
    writeCreate: async () => {
      writeCount += 1;
    },
    readExistingAfterError: async () => {
      readCalledOnHappyPath = true;
      return { exists: false };
    },
  });
  assert.equal(happy.status, 'created');
  assert.equal(writeCount, 1);
  assert.equal(readCalledOnHappyPath, false);

  // Ambiguous retry: write rejects, same UID record already committed -> recovered!
  const recovered = await executeCreateFirstRegistration<{ id: string }>(
    'uid-learner-a',
    'school-a',
    'coh-1',
    {
      courseExists: true,
      courseInstitutionId: 'school-a',
      courseCohortId: 'coh-1',
      courseApprovalStatus: 'approved',
      coursePausedOrHidden: false,
      courseWindowOpen: true,
      writeCreate: async () => {
        throw new Error('PERMISSION_DENIED_ALREADY_EXISTS');
      },
      readExistingAfterError: async () => ({
        exists: true,
        learnerUid: 'uid-learner-a',
        record: { id: 'reg-uid-learner-a-k1' },
      }),
    }
  );
  assert.equal(recovered.status, 'recovered');
  if (recovered.status === 'recovered') {
    assert.equal(recovered.record.id, 'reg-uid-learner-a-k1');
  }

  // Cross-UID collision must NOT recover another user's record
  await assert.rejects(
    () =>
      executeCreateFirstRegistration('uid-learner-b', 'school-a', 'coh-1', {
        courseExists: true,
        courseInstitutionId: 'school-a',
        courseCohortId: 'coh-1',
        courseApprovalStatus: 'approved',
        coursePausedOrHidden: false,
        courseWindowOpen: true,
        writeCreate: async () => {
          throw new Error('PERMISSION_DENIED');
        },
        readExistingAfterError: async () => ({
          exists: true,
          learnerUid: 'uid-learner-a',
          record: { id: 'reg-uid-learner-a-k1' },
        }),
      }),
    /PERMISSION_DENIED/
  );

  // Validation gates: wrong school, missing approval, expired window, wrong cohort all rejected before write
  let illegalWrites = 0;
  const illegalDeps = {
    courseExists: true,
    courseInstitutionId: 'school-a',
    courseCohortId: 'coh-1',
    courseApprovalStatus: 'approved',
    coursePausedOrHidden: false,
    courseWindowOpen: true,
    writeCreate: async () => {
      illegalWrites += 1;
    },
    readExistingAfterError: async () => ({ exists: false }),
  };
  await assert.rejects(() =>
    executeCreateFirstRegistration('uid-a', 'school-WRONG', 'coh-1', illegalDeps)
  );
  await assert.rejects(() =>
    executeCreateFirstRegistration('uid-a', 'school-a', 'coh-1', {
      ...illegalDeps,
      courseApprovalStatus: undefined,
    })
  );
  await assert.rejects(() =>
    executeCreateFirstRegistration('uid-a', 'school-a', 'coh-1', {
      ...illegalDeps,
      courseWindowOpen: false,
    })
  );
  await assert.rejects(() =>
    executeCreateFirstRegistration('uid-a', 'school-a', 'coh-WRONG', illegalDeps)
  );
  assert.equal(illegalWrites, 0);
});

test('v4.1.1 strict approval & window rules: missing approval or unconfirmed window never auto-pass', () => {
  const inst = makeInstitution();
  const now = '2026-12-20T05:00:00Z';
  const missingApproval = makeCourse({ id: 'no-app', approvalStatus: undefined });
  const missingWindow = makeCourse({ id: 'no-win', openAt: undefined, closeAt: undefined });
  const unconfirmedWindow = makeCourse({ id: 'unconf-win', windowConfirmed: false });
  const continuous = makeCourse({
    id: 'cont-1',
    openAt: undefined,
    closeAt: undefined,
    isContinuous: true,
  });

  const m = computeCatalogMetrics(
    [missingApproval, missingWindow, unconfirmedWindow, continuous],
    [inst],
    {},
    now
  );
  assert.equal(m.recruitingProgramsCount, 1);
  assert.deepEqual(m.activeCourseIds, ['cont-1']);
  assert.equal(m.excluded.missingApproval, 1);
  assert.equal(m.excluded.missingWindow, 2);
});

test('v4.1.1 zero courses with existing institutions returns 0; 2001 courses & 1001 institutions count without truncation', () => {
  const now = '2026-12-20T05:00:00Z';
  const existingSchools = [makeInstitution({ id: 's1' }), makeInstitution({ id: 's2' })];
  const emptyLive = computeCatalogMetrics([], existingSchools, {}, now);
  assert.equal(emptyLive.recruitingProgramsCount, 0);
  assert.equal(emptyLive.recruitingInstitutionsCount, 0);
  assert.equal(emptyLive.openCohortsCount, 0);

  const insts1001: Institution[] = Array.from({ length: 1001 }, (_, i) =>
    makeInstitution({ id: `inst-${i + 1}`, name: `Trường ${i + 1}` })
  );
  const courses2001: CourseProgram[] = Array.from({ length: 2001 }, (_, i) =>
    makeCourse({
      id: `c-${i + 1}`,
      institutionId: `inst-${(i % 1001) + 1}`,
      programId: `prog-${i + 1}`,
      cohortId: `coh-${i + 1}`,
    })
  );
  const big = computeCatalogMetrics(courses2001, insts1001, {}, now);
  assert.equal(big.platformTotalRows, 2001);
  assert.equal(big.recruitingProgramsCount, 2001);
  assert.equal(big.recruitingInstitutionsCount, 1001);
});

test('v4.1.1 UID-scoped storage isolates Account A from Account B and ignores signed-out guest', () => {
  const store = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };

  // Guest writes are refused (null key)
  assert.equal(scopedStorageKey('tthh_event_regs_v1', null), null);
  assert.equal(writeScopedStorage(mockStorage, 'tthh_event_regs_v1', null, ['guest-ev']), false);
  assert.equal(store.size, 0);

  // Account A writes private records
  assert.equal(writeScopedStorage(mockStorage, 'tthh_event_regs_v1', 'uid-A', ['ev-A']), true);
  assert.equal(writeScopedStorage(mockStorage, 'tthh_b2b_requests_v1', 'uid-A', ['b2b-A']), true);

  // Account B reads empty defaults — never receives Account A's records
  assert.deepEqual(readScopedStorage(mockStorage, 'tthh_event_regs_v1', 'uid-B', []), []);
  assert.deepEqual(readScopedStorage(mockStorage, 'tthh_b2b_requests_v1', 'uid-B', []), []);

  // Account A still has its own records
  assert.deepEqual(readScopedStorage(mockStorage, 'tthh_event_regs_v1', 'uid-A', []), ['ev-A']);

  // Clear Account A keys removes only A
  writeScopedStorage(mockStorage, 'tthh_event_regs_v1', 'uid-B', ['ev-B']);
  clearScopedStorageKeys(mockStorage, ['tthh_event_regs_v1'], 'uid-A');
  assert.deepEqual(readScopedStorage(mockStorage, 'tthh_event_regs_v1', 'uid-A', []), []);
  assert.deepEqual(readScopedStorage(mockStorage, 'tthh_event_regs_v1', 'uid-B', []), ['ev-B']);
});

test('v4.1.1 editorial INITIAL_COURSES honesty check: zero mostViewed simulated flags and no implicit approvals', () => {
  const mostViewedCount = INITIAL_COURSES.filter((c) => c.mostViewed).length;
  assert.equal(mostViewedCount, 0);

  const metrics = computeCatalogMetrics(INITIAL_COURSES, INSTITUTIONS, {}, '2026-12-20T05:00:00Z');
  assert.equal(metrics.platformTotalRows, 229);
  assert.equal(metrics.recruitingProgramsCount, 0);
  assert.equal(metrics.excluded.missingApproval, 129);
  assert.equal(metrics.excluded.missingWindow, 100);
});
