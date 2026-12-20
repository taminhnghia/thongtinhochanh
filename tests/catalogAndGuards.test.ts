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
  InFlightSubmissionGuard,
  registrationIdFromIdempotencyKey,
} from '../src/utils/submissionGuard';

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
