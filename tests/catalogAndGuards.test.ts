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
  CERTIFICATION_CATALOG,
  DEFAULT_MONETIZATION_FLAGS,
  DRIVING_LICENSE_CLASSES,
  DRIVING_PRACTICE_QUESTIONS,
  DRIVING_SIMULATION_SCENARIOS,
  ECOSYSTEM_INTEGRATION_ADAPTERS,
  EDUCATION_ECOSYSTEM_CATEGORIES,
  HOMEPAGE_LEARNER_INTENTS,
  PROFESSIONAL_TRACKS,
  VOCATIONAL_TRACKS,
} from '../src/data/v6EcosystemData';
import { ADMIN_DIVISIONS, ADMIN_DIVISIONS_VERSION } from '../src/data/adminDivisions';
import {
  buildRobotsTxt,
  buildRuleBasedLearningPlan,
  buildSitemapXml,
  checkDistributedRateLimit,
  checkRateLimit,
  computeDegradedLimit,
  getRateLimiterMode,
  getRedisRuntimeStatus,
  handleAdminRoles,
  handleAiLearningNavigator,
  handleAiMockInterview,
  handleAiNaturalSearch,
  handleAiSkillGap,
  handleAuthMe,
  handleBootstrapPrimarySuperAdmin,
  handleCatalogTime,
  handleHealthCheck,
  handlePartnerEntitlement,
  handlePayosWebhook,
  handlePayosWebhookPersistent,
  handleSystemReadiness,
  handleTaxonomy,
  resetRateLimitsForTest,
} from '../src/server/sharedHandlers';
import {
  classifySupabasePublicKey,
  resolveSupabaseConfigStatus,
  SUPABASE_DEFAULT_REGION,
} from '../src/supabase/client';
import {
  buildSupabaseApiHeaders,
  getSupabaseServerConfigSummary,
} from '../src/server/supabaseServer';
import { buildSafeStoragePath } from '../src/supabase/storage';
import {
  buildPaymentIdempotencyKey,
  buildSystemReadinessReport,
  generateUniqueOrderCode,
  getPaymentAuditLogSummary,
  isLivePaymentsEnabled,
  processHardenedPayosWebhook,
  resetPaymentWebhookLedgerForTest,
  signPayosPayload,
  verifyPayosWebhookSignature,
} from '../src/server/providerInterfaces';
import {
  buildMasterDataCompletenessReport,
  classifyCourseTier,
  classifyInstitutionTier,
  csvSafeCell,
  detectDuplicateCourses,
  exportMasterDataCsv,
} from '../src/utils/masterDataLocalization';
import { resolveAppEnvironment, validateEnvironmentConfig } from '../src/utils/envConfig';
import {
  formatCurrencyVnd,
  formatLocaleDate,
  formatLocaleTime24,
  I18N_NAMESPACES,
  LOCALE_DICTIONARIES,
  resolveLocalizedField,
  translateKey,
} from '../src/i18n';
import {
  buildExternalDirectionsUrl,
  hasValidCoordinates,
  resolveMapProviderStatus,
} from '../src/utils/mapProviderAdapter';
import {
  addDaysVnIsoDate,
  formatVnDisplayDate,
  getTodayVnIsoDate,
  isValidFutureOrTodayVnDate,
} from '../src/utils/vnDateTime';
import { canSubmitVerifiedReview } from '../src/components/MarketplaceFlowTracker';
import {
  buildBookingSlotLockIds,
  buildDataQualityReport,
  buildResourceLockId,
  classifyEnrollmentEligibility,
  countUniqueEligibilityStats,
  createImportDryRunSnapshot,
  DEFAULT_COMMERCIAL_FLAGS,
  doTimeSlotsOverlap,
  evaluateInstitutionTrust,
  isAnyLiveBillingEnabled,
  isBookingExpiredInVn,
  parseDelimitedImportText,
  parseJsonImportText,
  parseTimeSlotToMinutes,
  SKILL_GRAPH_CATALOG,
  validateAndDetectCsvDuplicates,
} from '../src/utils/dataQuality';
import {
  auditMasterDataRecords,
  COMMERCIAL_TIER_BLUEPRINT,
  computePilotKpis,
  MODULE_INVENTORY,
  PILOT_PLAN_TARGETS,
  SIX_CORE_VERTICALS,
} from '../src/utils/pilotMetrics';
import {
  calculateSafeRate,
  computeCatalogMetrics,
  formatTuitionDisplay,
  getRemainingSeats,
  getUniqueConfirmedEnrollmentsSummary,
  getVerifiedOutcomeIfPublishable,
  matchesCatalogFilter,
  normalizeVietnameseText,
  selectCatalogSnapshot,
} from '../src/utils/catalogCounting';
import {
  AsyncSessionEpoch,
  canRoleTransitionRegistrationStatus,
  createContentBoundIdempotencyKey,
  evaluateAtomicSeatTransition,
  evaluateWaitlistOrSeatIntent,
  executeCreateFirstRegistration,
  InFlightSubmissionGuard,
  registrationIdFromIdempotencyKey,
  requiresReapprovalOnCourseEdit,
} from '../src/utils/submissionGuard';
import {
  clearScopedStorageKeys,
  readScopedStorage,
  scopedStorageKey,
  writeScopedStorage,
  type StorageLike,
} from '../src/utils/accountStorage';
import {
  createApplicationShare,
  filterProfilesOwnedByParent,
  getShareVisibleToSchool,
  revokeApplicationShare,
} from '../src/utils/familyProfiles';
import {
  checkPlanEntitlement,
  partitionOrganicAndSponsored,
  transitionSandboxPartnerPlan,
} from '../src/utils/partnerPlans';
import {
  parseNaturalQueryLocally,
  sanitizeNaturalSearchResult,
} from '../src/utils/naturalSearchParser';
import { buildCatalogMigrationDryRun } from '../scripts/migrateCatalogDryRun';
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

test('v5.0 A.1 parity: matchesCatalogFilter honors onlyRecruiting and selectCatalogSnapshot separates official (0) vs reference (229)', () => {
  const now = '2026-12-20T05:00:00Z';
  const instMap = new Map(INSTITUTIONS.map((i) => [i.id, i]));

  // matchesCatalogFilter with context MUST return 0 rows when onlyRecruiting is true on unverified INITIAL_COURSES
  const directFiltered = INITIAL_COURSES.filter((c) =>
    matchesCatalogFilter(
      c,
      { onlyRecruiting: true },
      { institutionMap: instMap, nowMs: Date.parse(now), requireOfficialSource: true }
    )
  );
  assert.equal(directFiltered.length, 0);

  // Unified snapshot guarantees 100% parity between list, counters, educationLevelCounts, and mapPoints
  const officialSnap = selectCatalogSnapshot(
    INITIAL_COURSES,
    INSTITUTIONS,
    { sourceMode: 'official', onlyRecruiting: true },
    now
  );
  assert.equal(officialSnap.items.length, 0);
  assert.equal(officialSnap.metrics.recruitingProgramsCount, 0);
  assert.equal(officialSnap.totalForEducationLevels, 0);
  assert.equal(officialSnap.mapPoints.length, 0);

  const refSnap = selectCatalogSnapshot(
    INITIAL_COURSES,
    INSTITUTIONS,
    { sourceMode: 'reference', onlyRecruiting: false },
    now
  );
  assert.equal(refSnap.officialItems.length, 0);
  assert.equal(refSnap.referenceItems.length, 229);
  assert.equal(refSnap.items.length, 229);
  assert.equal(refSnap.totalForEducationLevels, 229);
});

test('v5.0 A.3 skewed device clock vs server clock & gdtx/so-cap levels', () => {
  const inst = makeInstitution();
  const gdtxCourse = makeCourse({
    id: 'gdtx-1',
    educationLevel: 'gdtx',
    openAtMs: Date.parse('2026-12-20T00:00:00Z'),
    closeAtMs: Date.parse('2026-12-21T00:00:00Z'),
    windowConfirmed: true,
    dataSource: 'firestore',
  });
  const soCapCourse = makeCourse({
    id: 'socap-1',
    educationLevel: 'so-cap',
    openAtMs: Date.parse('2026-12-20T00:00:00Z'),
    closeAtMs: Date.parse('2026-12-21T00:00:00Z'),
    windowConfirmed: true,
    dataSource: 'firestore',
  });

  // Server time says window is open (2026-12-20T12:00Z)
  const serverOpen = selectCatalogSnapshot(
    [gdtxCourse, soCapCourse],
    [inst],
    { sourceMode: 'official', onlyRecruiting: true },
    '2026-12-20T12:00:00Z'
  );
  assert.equal(serverOpen.items.length, 2);
  assert.equal(serverOpen.educationLevelCounts.gdtx, 1);
  assert.equal(serverOpen.educationLevelCounts['so-cap'], 1);

  // Server time after exclusive end (2026-12-21T00:00Z) closes both even if device clock was skewed earlier
  const serverClosed = selectCatalogSnapshot(
    [gdtxCourse, soCapCourse],
    [inst],
    { sourceMode: 'official', onlyRecruiting: true },
    '2026-12-21T00:00:00Z'
  );
  assert.equal(serverClosed.items.length, 0);
  assert.equal(serverClosed.metrics.excluded.expired, 2);
});

test('v5.0 B family profiles: 2 parents, multiple children, selective field share & revoke isolation', () => {
  const nowIso = '2026-12-21T00:00:00Z';
  const childA1 = {
    id: 'child-a1',
    parentUid: 'parent-A',
    displayName: 'Nguyễn An',
    birthYear: 2012,
    educationLevel: 'thcs' as const,
    phone: '0901111111',
    transcriptSummary: 'Học sinh giỏi 8.9',
    documents: [{ id: 'doc-1', label: 'Học bạ', kind: 'transcript' as const, sensitive: true, allowAiProcessing: false as const, uploadedAtIso: nowIso }],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  const childA2 = { ...childA1, id: 'child-a2', displayName: 'Nguyễn Bình' };
  const childB1 = { ...childA1, id: 'child-b1', parentUid: 'parent-B', displayName: 'Trần Chi' };

  assert.equal(filterProfilesOwnedByParent([childA1, childA2, childB1], 'parent-A').length, 2);
  assert.equal(filterProfilesOwnedByParent([childA1, childA2, childB1], 'parent-B').length, 1);

  // Parent B cannot create share for Parent A's child
  assert.throws(() =>
    createApplicationShare('parent-B', childA1, {
      id: 'share-bad',
      institutionId: 'school-1',
      courseId: 'c-1',
      sharedFields: ['displayName'],
      sharedDocumentIds: [],
    })
  );

  // Selective share reveals only consented fields to target school, hides from other school
  const share = createApplicationShare('parent-A', childA1, {
    id: 'share-1',
    institutionId: 'school-1',
    courseId: 'c-1',
    sharedFields: ['displayName', 'educationLevel'],
    sharedDocumentIds: ['doc-1'],
  });
  const visibleToTarget = getShareVisibleToSchool(share, 'school-1');
  assert.ok(visibleToTarget);
  assert.equal(visibleToTarget?.fieldSnapshot.displayName, 'Nguyễn An');
  assert.equal(visibleToTarget?.fieldSnapshot.phone, undefined);
  assert.equal(visibleToTarget?.fieldSnapshot.transcriptSummary, undefined);
  assert.equal(getShareVisibleToSchool(share, 'school-2'), null);

  // Revoke immediately blocks target school access
  const revoked = revokeApplicationShare('parent-A', share, 'Đổi nguyện vọng');
  assert.equal(getShareVisibleToSchool(revoked, 'school-1'), null);
});

test('v5.0 A.3/A.4/B waitlist vs hold, content-bound idempotency, extended CRM RBAC, unique enrollments & critical-edit re-approval', () => {
  const fullState = { capacity: 5, activeHoldCount: 2, confirmedCount: 3 };
  assert.equal(evaluateWaitlistOrSeatIntent(fullState, 'hold', false).allowed, false);
  const routed = evaluateWaitlistOrSeatIntent(fullState, 'hold', true);
  assert.equal(routed.allowed, true);
  assert.equal(routed.effectiveIntent, 'waitlist');
  assert.equal(routed.decrementsSeat, false);
  assert.equal(evaluateWaitlistOrSeatIntent(fullState, 'consult', false).decrementsSeat, false);

  const k1 = createContentBoundIdempotencyKey({ uid: 'u1', courseId: 'c1', intent: 'hold', phoneOrEmail: '0900111222', clientNonce: 'n1' });
  const k2 = createContentBoundIdempotencyKey({ uid: 'u1', courseId: 'c1', intent: 'hold', phoneOrEmail: '0900111222', clientNonce: 'n1' });
  const k3 = createContentBoundIdempotencyKey({ uid: 'u1', courseId: 'c1', intent: 'consult', phoneOrEmail: '0900111222', clientNonce: 'n1' });
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);

  assert.equal(canRoleTransitionRegistrationStatus('learner', 'new', 'enrolled'), false);
  assert.equal(canRoleTransitionRegistrationStatus('learner', 'new', 'withdrawn'), true);
  assert.equal(canRoleTransitionRegistrationStatus('counselor', 'assigned', 'scheduled'), true);
  assert.equal(canRoleTransitionRegistrationStatus('counselor', 'scheduled', 'enrolled'), false);
  assert.equal(canRoleTransitionRegistrationStatus('school_manager', 'reviewing', 'enrolled'), true);
  assert.equal(canRoleTransitionRegistrationStatus('school_manager', 'rejected', 'new'), false);

  const enrollSummary = getUniqueConfirmedEnrollmentsSummary([
    { status: 'enrolled', learnerUid: 'u1', email: 'a@test.vn' },
    { status: 'enrolled', learnerUid: 'u1', email: 'a@test.vn' }, // duplicate confirmed row
    { status: 'enrolled', learnerUid: 'u2', email: 'b@test.vn' },
    { status: 'contacted', learnerUid: 'u3', email: 'c@test.vn' },
  ]);
  assert.equal(enrollSummary.totalLeadRows, 4);
  assert.equal(enrollSummary.confirmedRows, 3);
  assert.equal(enrollSummary.uniqueConfirmedLearners, 2);
  assert.equal(enrollSummary.duplicateConfirmedRows, 1);

  const noReapp = requiresReapprovalOnCourseEdit({ summary: 'Cũ', tuitionVnd: 1000 }, { summary: 'Mới' });
  assert.equal(noReapp.required, false);
  const needsReapp = requiresReapprovalOnCourseEdit({ tuitionVnd: 1000, closeAt: '2027-01-01' }, { closeAt: '2027-02-01' });
  assert.equal(needsReapp.required, true);
  assert.deepEqual(needsReapp.changedFields, ['closeAt']);
});

test('v5.0 C partner entitlements, sandbox switch, sponsored ranking separation, natural search sanitizer & migration dry-run', () => {
  assert.equal(checkPlanEntitlement('free', { programsCount: 4, branchesCount: 1, counselorsCount: 1 }, 'program').allowed, true);
  assert.equal(checkPlanEntitlement('free', { programsCount: 5, branchesCount: 1, counselorsCount: 1 }, 'program').allowed, false);
  assert.equal(checkPlanEntitlement('free', { programsCount: 0, branchesCount: 0, counselorsCount: 0 }, 'analytics').allowed, false);
  assert.equal(checkPlanEntitlement('pro', { programsCount: 0, branchesCount: 0, counselorsCount: 0 }, 'analytics').allowed, true);

  const upgraded = transitionSandboxPartnerPlan(
    { institutionId: 'ueh', tier: 'free', status: 'active', updatedAtIso: '2026-12-20T00:00:00Z', updatedBy: 'admin', billingActive: false },
    'business',
    'admin'
  );
  assert.equal(upgraded.tier, 'business');
  assert.equal(upgraded.status, 'sandbox');
  assert.equal(upgraded.billingActive, false);

  const partitioned = partitionOrganicAndSponsored([
    { id: '1', isSponsored: true },
    { id: '2', isSponsored: false },
    { id: '3' },
  ]);
  assert.deepEqual(partitioned.sponsored.map((x) => x.id), ['1']);
  assert.deepEqual(partitioned.organic.map((x) => x.id), ['2', '3']);

  const localParsed = parseNaturalQueryLocally('khóa sơ cấp online dưới 5 triệu');
  assert.equal(localParsed.selectedEducationLevel, 'so-cap');
  assert.equal(localParsed.radiusFilter, 'online');
  assert.equal(localParsed.maxTuitionVnd, 5_000_000);

  const sanitized = sanitizeNaturalSearchResult(
    {
      searchQuery: 'python',
      selectedProgramType: 'INVALID',
      selectedEducationLevel: 'gdtx',
      radiusFilter: 'online',
      maxTuitionVnd: 3000000,
      onlyRecruiting: true,
      suggestedCourseIds: ['real-1', 'hallucinated-999'],
    },
    new Set(['real-1'])
  );
  assert.equal(sanitized.selectedProgramType, 'all');
  assert.equal(sanitized.selectedEducationLevel, 'gdtx');
  assert.deepEqual(sanitized.suggestedCourseIds, ['real-1']);

  const dryRun = buildCatalogMigrationDryRun(INITIAL_COURSES, '2026-12-21T00:00:00Z');
  assert.equal(dryRun.dryRun, true);
  assert.equal(dryRun.totalScanned, 229);
  assert.equal(dryRun.missingApprovalCount, 129);
  assert.equal(dryRun.entries.filter((e) => e.action === 'ready_mapped').length, 0);
});

test('v6.0 ecosystem taxonomy HH01-HH16, 10 intents, driving/vocational/professional/cert honesty metadata', () => {
  assert.equal(EDUCATION_ECOSYSTEM_CATEGORIES.length, 16);
  const ids = EDUCATION_ECOSYSTEM_CATEGORIES.map((c) => c.id);
  for (let i = 1; i <= 16; i++) {
    assert.ok(ids.includes(`HH${String(i).padStart(2, '0')}`), `Missing HH${String(i).padStart(2, '0')}`);
  }
  assert.equal(HOMEPAGE_LEARNER_INTENTS.length, 10);
  assert.equal(VOCATIONAL_TRACKS.length, 12);
  assert.equal(PROFESSIONAL_TRACKS.length, 12);

  // Driving Academy reference items must never claim approved official exams
  for (const lic of DRIVING_LICENSE_CLASSES) {
    assert.equal(lic.trustTier, 'editorial_reference');
    assert.equal(lic.approvalStatus, 'pending');
    assert.ok(lic.version.length > 0 && lic.effectiveDate.length > 0);
  }
  for (const q of DRIVING_PRACTICE_QUESTIONS) {
    assert.equal(q.approvalStatus, 'pending');
    assert.ok(q.source.length > 0 && q.version.length > 0);
  }
  assert.ok(DRIVING_SIMULATION_SCENARIOS.length >= 3);

  // Professional Academy distinguishes all 4 legal tiers
  const legalTiers = new Set(PROFESSIONAL_TRACKS.map((t) => t.legalTier));
  assert.equal(legalTiers.size, 4);

  // Certification Center stays strictly reference-tagged
  assert.ok(CERTIFICATION_CATALOG.length >= 6);
  assert.ok(CERTIFICATION_CATALOG.every((c) => c.trustTier === 'editorial_reference'));
});

test('v6.0 clean SEO paths and legacy hash compatibility for all academies', () => {
  const routes: Array<[string, string]> = [
    ['/lai-xe', 'driving'],
    ['/hoc-nghe', 'vocational'],
    ['/nghiep-vu', 'professional'],
    ['/chung-chi', 'certifications'],
    ['/lo-trinh-ai', 'ai-navigator'],
    ['/ho-so-hoc-tap', 'passport'],
  ];
  for (const [path, expectedView] of routes) {
    assert.equal(parseAppRoute(path, '').view, expectedView);
    assert.equal(parseAppRoute('/', `#${path}`).view, expectedView);
    assert.equal(buildShareablePath(expectedView as Parameters<typeof buildShareablePath>[0]), path);
  }
});

test('v6.0 monetization flags strictly locked off in Vercel sandbox and integration adapters require consent', () => {
  assert.equal(DEFAULT_MONETIZATION_FLAGS.environment, 'vercel_sandbox');
  assert.equal(DEFAULT_MONETIZATION_FLAGS.livePaymentsEnabled, false);
  const flagKeys = [
    'commission',
    'leadFee',
    'partnerSubscription',
    'sponsoredListing',
    'premiumLearning',
    'examPracticeSub',
    'corporateTraining',
    'educationSaas',
    'affiliateReferral',
  ] as const;
  for (const k of flagKeys) {
    assert.equal(DEFAULT_MONETIZATION_FLAGS[k].enabled, false, `Billing flag ${k} must be false in sandbox`);
  }

  const adapterIds = ECOSYSTEM_INTEGRATION_ADAPTERS.map((a) => a.id);
  assert.deepEqual(adapterIds.sort(), ['nexo-erp', 'roar-coffee', 'viecai', 'vinaoffice']);
  assert.ok(ECOSYSTEM_INTEGRATION_ADAPTERS.every((a) => a.requiresUserConsent === true));
});

test('v6.1 sharedHandlers parity: catalog time, taxonomy, entitlement, rate limit & honest rule-based fallback', () => {
  const timeRes = handleCatalogTime('vercel_serverless');
  assert.equal(timeRes.status, 200);
  assert.equal((timeRes.body as { timezone: string }).timezone, 'Asia/Ho_Chi_Minh');

  const taxRes = handleTaxonomy();
  assert.equal(taxRes.status, 200);
  assert.equal((taxRes.body as { livePaymentsEnabled: boolean }).livePaymentsEnabled, false);
  assert.equal((taxRes.body as { categories: unknown[] }).categories.length, 16);

  const entOk = handlePartnerEntitlement({ tier: 'free', resource: 'program', currentUsage: 2 });
  assert.equal(entOk.status, 200);
  assert.equal((entOk.body as { billingActive: boolean; allowed: boolean }).billingActive, false);
  assert.equal((entOk.body as { allowed: boolean }).allowed, true);

  const entBad = handlePartnerEntitlement({ tier: 'invalid', resource: 'program' });
  assert.equal(entBad.status, 400);

  resetRateLimitsForTest();
  assert.equal(checkRateLimit('test-ip', 2, 1000, 100).allowed, true);
  assert.equal(checkRateLimit('test-ip', 2, 1000, 200).allowed, true);
  assert.equal(checkRateLimit('test-ip', 2, 1000, 300).allowed, false);
  assert.equal(checkRateLimit('test-ip', 2, 1000, 1500).allowed, true);

  const fallback = buildRuleBasedLearningPlan({
    goal: 'Học nghề điện lạnh buổi tối',
    mode: 'Chọn nghề',
    budgetVnd: 15000000,
    catalog: [{ id: 'c-1', title: 'Sửa chữa điện lạnh cơ bản', tuitionVnd: 12000000, city: 'TP.HCM', verified: false }],
  });
  assert.equal(fallback.mode, 'rule_based_fallback');
  assert.equal(fallback.aiAvailable, false);
  assert.equal(fallback.steps.length, 7);
  assert.deepEqual(fallback.suggestedCourseIds, ['c-1']);
});

test('v6.2–v6.5 vnDateTime, versioned admin divisions, SEO sitemap/robots, new routes & verified review gate', () => {
  const fixedNow = new Date('2026-12-22T02:00:00Z');
  const todayVn = getTodayVnIsoDate(fixedNow);
  assert.equal(todayVn, '2026-12-22');
  assert.equal(addDaysVnIsoDate(3, fixedNow), '2026-12-25');
  assert.equal(isValidFutureOrTodayVnDate('2026-12-21', fixedNow), false);
  assert.equal(isValidFutureOrTodayVnDate('2026-12-22', fixedNow), true);
  assert.equal(formatVnDisplayDate('2026-12-25'), '25/12/2026');

  assert.ok(ADMIN_DIVISIONS_VERSION.length > 0);
  assert.ok(ADMIN_DIVISIONS.length >= 8);

  assert.equal(parseAppRoute('/doi-tac', '').view, 'partner-portal');
  assert.equal(parseAppRoute('/dang-nhu-cau', '').view, 'requests');
  assert.equal(buildShareablePath('partner-portal'), '/doi-tac');
  assert.equal(buildShareablePath('requests'), '/dang-nhu-cau');

  const robots = buildRobotsTxt('https://hochanh.asia');
  assert.ok(robots.includes('Disallow: /cms'));
  assert.ok(robots.includes('Disallow: /ho-so-hoc-tap'));
  assert.ok(robots.includes('Sitemap: https://hochanh.asia/sitemap.xml'));

  const sitemap = buildSitemapXml('https://hochanh.asia', [], []);
  assert.ok(sitemap.includes('/doi-tac'));
  assert.ok(sitemap.includes('/dang-nhu-cau'));
  assert.ok(sitemap.includes('/lai-xe'));

  assert.equal(canSubmitVerifiedReview('discover'), false);
  assert.equal(canSubmitVerifiedReview('consult'), false);
  assert.equal(canSubmitVerifiedReview('enroll'), false);
  assert.equal(canSubmitVerifiedReview('learning'), true);
  assert.equal(canSubmitVerifiedReview('completed'), true);
});

test('v8.0 commercial flags locked false, deterministic resourceLock IDs & Trust Center independence', () => {
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.livePaymentsEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.subscriptionBillingEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.commissionEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.leadBillingEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.premiumListingEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.partnerAdsEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.aiPremiumEnabled, false);
  assert.equal(DEFAULT_COMMERCIAL_FLAGS.corporateBillingEnabled, false);
  assert.equal(isAnyLiveBillingEnabled(DEFAULT_COMMERCIAL_FLAGS), false);

  const lockA = buildResourceLockId('UEH', 'driving_vehicle', 'Xe B2-05', '2026-12-30', '07:30 – 09:30');
  const lockB = buildResourceLockId('ueh', 'driving_vehicle', 'xe b2 05', '2026-12-30', '07:30 – 09:30');
  const lockC = buildResourceLockId('ueh', 'driving_vehicle', 'xe b2 06', '2026-12-30', '07:30 – 09:30');
  assert.equal(lockA, lockB);
  assert.notEqual(lockA, lockC);

  const inst = makeInstitution({ id: 'trust-inst', verified: true });
  const course = makeCourse({ institutionId: 'trust-inst', tuitionVnd: 5000000, certificateName: 'Cert A' });
  const evalResult = evaluateInstitutionTrust(inst, [course], 2);
  assert.ok(evalResult.scorePct > 0 && evalResult.scorePct <= 100);
  const unverifiedEval = evaluateInstitutionTrust({ ...inst, verified: false }, [course], 2);
  assert.equal(evalResult.scorePct - unverifiedEval.scorePct, 20);
  assert.ok(SKILL_GRAPH_CATALOG.length >= 4);
});

test('v8.0 Data Quality 7-status report & CSV import dry-run validation/duplicate detection', () => {
  const inst = makeInstitution({ id: 'inst-dq', verified: false });
  const c1 = makeCourse({ id: 'dq-ref', institutionId: 'inst-dq', dataSource: 'editorial_seed', tuitionVnd: 0, tuitionKnown: false });
  const c2 = makeCourse({ id: 'dq-draft', institutionId: 'inst-dq', approvalStatus: 'draft' });
  const c3 = makeCourse({ id: 'dq-verified', institutionId: 'inst-dq', approvalStatus: 'approved', verificationStatus: 'verified' });
  const c4 = makeCourse({ id: 'dq-expired', institutionId: 'inst-dq', closeAt: '2020-01-01T00:00:00Z' });
  const report = buildDataQualityReport([c1, c2, c3, c4], [inst], '2026-12-22');
  assert.equal(report.totalCourses, 4);
  assert.equal(report.byStatus.reference, 1);
  assert.equal(report.byStatus.draft, 1);
  assert.equal(report.byStatus.verified, 1);
  assert.equal(report.byStatus.expired, 1);
  assert.equal(report.missingTuitionCount, 1);
  assert.equal(report.unverifiedInstitutionsCount, 1);

  const csv = [
    'title,institutionId,tuitionVnd,startDate',
    `${c3.title},inst-dq,5000000,2027-01-15`,
    'Khóa mới hợp lệ,inst-dq,7500000,2027-02-01',
    'Khóa mới hợp lệ,inst-dq,7500000,2027-02-01',
    'Ngắn,,abc,bad-date',
  ].join('\n');
  const parsed = parseDelimitedImportText(csv);
  assert.equal(parsed.rows.length, 4);
  const preview = validateAndDetectCsvDuplicates(
    parsed.rows,
    { titleCol: 'title', institutionCol: 'institutionId', tuitionCol: 'tuitionVnd', startDateCol: 'startDate' },
    [c3]
  );
  assert.equal(preview[0].duplicateOfId, 'dq-verified');
  assert.equal(preview[1].issues.length, 0);
  assert.equal(preview[2].duplicateOfId, 'batch-duplicate');
  assert.ok(preview[3].issues.length >= 3);
});

test('v8.3 booking interval overlap, 30-min atomic bucket lock collision, multi-resource & VN expiration', () => {
  assert.deepEqual(parseTimeSlotToMinutes('08:00-10:00'), { startMin: 480, endMin: 600 });
  assert.deepEqual(parseTimeSlotToMinutes('8h30 – 10h00'), { startMin: 510, endMin: 600 });
  assert.equal(parseTimeSlotToMinutes('invalid'), null);
  assert.equal(doTimeSlotsOverlap('08:00-10:00', '09:00-11:00'), true);
  assert.equal(doTimeSlotsOverlap('08:00-10:00', '10:00-12:00'), false);

  const bucketsA = buildBookingSlotLockIds('ueh', [{ resourceType: 'driving_vehicle', resourceId: 'xe-01' }], '2026-12-30', '08:00-10:00');
  const bucketsB = buildBookingSlotLockIds('ueh', [{ resourceType: 'driving_vehicle', resourceId: 'xe-01' }], '2026-12-30', '09:00-11:00');
  const bucketsC = buildBookingSlotLockIds('ueh', [{ resourceType: 'driving_vehicle', resourceId: 'xe-01' }], '2026-12-30', '10:00-12:00');
  assert.ok(bucketsA.some((id) => bucketsB.includes(id)), 'Overlapping intervals must share at least one lock bucket');
  assert.ok(!bucketsA.some((id) => bucketsC.includes(id)), 'Back-to-back intervals must not collide');

  const multiRes = buildBookingSlotLockIds(
    'ueh',
    [
      { resourceType: 'driving_vehicle', resourceId: 'xe-01' },
      { resourceType: 'instructor', resourceId: 'gv-02' },
    ],
    '2026-12-30',
    '08:00-09:00'
  );
  assert.equal(multiRes.length, 4); // 2 resources x 2 buckets

  const fixedNow = Date.parse('2026-12-23T05:00:00Z'); // 12:00 in Asia/Ho_Chi_Minh
  assert.equal(isBookingExpiredInVn('2026-12-23', '08:00-10:00', fixedNow), true);
  assert.equal(isBookingExpiredInVn('2026-12-23', '14:00-16:00', fixedNow), false);
});

test('v8.6–v13.0 /api/health non-sensitive payload, zero-fake pilot KPIs & module inventory audit', () => {
  const health = handleHealthCheck('vercel_serverless', 'HLTH-TEST-1');
  assert.equal(health.status, 200);
  const body = health.body as Record<string, unknown>;
  assert.equal(body.status, 'ok');
  assert.equal(body.version, 'v17.0.0-rc2');
  assert.equal(body.pilotStage, 'supabase_migration_rc');
  assert.equal(body.livePaymentsEnabled, false);
  assert.equal(body.aiOptionalFallback, true);
  assert.equal(body.requestId, 'HLTH-TEST-1');
  assert.equal('GEMINI_API_KEY' in body, false);
  assert.equal('SUPABASE_SERVICE_ROLE_KEY' in body, false);
  assert.equal('apiKey' in body, false);

  const emptyKpis = computePilotKpis({
    courses: [],
    partnerApps: [],
    rfqs: [],
    bookings: [],
    errorLogsCount: 0,
  });
  assert.equal(emptyKpis.verifiedPartners, 0);
  assert.equal(emptyKpis.verifiedCourses, 0);
  assert.equal(emptyKpis.rfqResponseRatePct, null);
  assert.equal(emptyKpis.bookingConfirmRatePct, null);
  assert.equal(emptyKpis.bookingCompletionRatePct, null);

  const audit = auditMasterDataRecords(
    [makeCourse({ id: 'a1', dataSource: 'editorial_seed', tuitionVnd: 0, tuitionKnown: false, certificateName: '' })],
    [makeInstitution({ id: 'i1', verified: false })]
  );
  assert.equal(audit.verifiedCourses, 0);
  assert.equal(audit.referenceCourses, 1);
  assert.equal(audit.missingSourceUrlCourses, 1);
  assert.equal(audit.missingTuitionCourses, 1);
  assert.ok(MODULE_INVENTORY.length >= 12);
});

test('v9.2 JSON dry-run import, URL-never-auto-verifies, 3-tier eligibility & rollback snapshot', () => {
  const jsonOk = parseJsonImportText(JSON.stringify([
    { title: 'Khóa CNC nâng cao', institutionId: 'inst-1', tuitionVnd: 9500000, startDate: '2027-03-01' },
  ]));
  assert.equal(jsonOk.error, undefined);
  assert.equal(jsonOk.rows.length, 1);
  assert.equal(jsonOk.rows[0].title, 'Khóa CNC nâng cao');

  const jsonBad = parseJsonImportText('{invalid json');
  assert.ok(jsonBad.error);
  assert.equal(jsonBad.rows.length, 0);

  // Having an officialSourceUrl NEVER auto-verifies a course or provider
  const unverifiedInst = makeInstitution({
    id: 'i-u',
    verified: false,
    verificationStatus: 'unverified',
    verificationRecordId: undefined,
  });
  const verifiedInst = makeInstitution({ id: 'i-v', verified: true });
  const courseWithUrlButRef = makeCourse({
    id: 'c-ref-url',
    institutionId: 'i-v',
    officialSourceUrl: 'https://example.edu.vn/official',
    dataSource: 'editorial_seed',
    verificationStatus: 'unverified',
  });
  const el1 = classifyEnrollmentEligibility(courseWithUrlButRef, verifiedInst, '2026-12-25');
  assert.equal(el1.isVerifiedProvider, true);
  assert.equal(el1.isVerifiedCourse, false);
  assert.equal(el1.isOpenEnrollment, false);

  // Verified Course with unverified provider or unconfirmed window is NOT Open Enrollment
  const verifiedCourseClosed = makeCourse({
    id: 'c-ver-closed',
    institutionId: 'i-v',
    dataSource: 'firestore',
    approvalStatus: 'approved',
    verificationStatus: 'verified',
    windowConfirmed: false,
    isContinuous: false,
    isDemo: false,
    isHidden: false,
    isDeleted: false,
  });
  const el2 = classifyEnrollmentEligibility(verifiedCourseClosed, verifiedInst, '2026-12-25');
  assert.equal(el2.isVerifiedProvider, true);
  assert.equal(el2.isVerifiedCourse, true);
  assert.equal(el2.isOpenEnrollment, false);

  const el3 = classifyEnrollmentEligibility(
    { ...verifiedCourseClosed, windowConfirmed: true, closeAt: '2027-06-01T00:00:00Z' },
    unverifiedInst,
    '2026-12-25'
  );
  assert.equal(el3.isVerifiedProvider, false);
  assert.equal(el3.isOpenEnrollment, false);

  const el4 = classifyEnrollmentEligibility(
    { ...verifiedCourseClosed, windowConfirmed: true, closeAt: '2027-06-01T00:00:00Z', isPaused: false },
    verifiedInst,
    '2026-12-25'
  );
  assert.equal(el4.isOpenEnrollment, true);

  const snap = createImportDryRunSnapshot('json', [
    { rowIndex: 1, raw: {}, mappedTitle: 'A', mappedInstitution: 'i-v', mappedTuition: '1000', mappedStartDate: '2027-01-01', issues: [] },
  ], '[]');
  assert.ok(snap.versionId.startsWith('IMP-'));
  assert.equal(snap.validCount, 1);
  assert.equal(snap.invalidCount, 0);
});

test('v9.3–v10.0-rc1 six core verticals, pilot plan targets unachieved & 8 commercial items locked false', () => {
  assert.equal(SIX_CORE_VERTICALS.length, 6);
  const ids = SIX_CORE_VERTICALS.map((v) => v.id);
  assert.deepEqual(ids, ['driving', 'vocational', 'professional', 'language', 'digital', 'corporate']);

  assert.equal(PILOT_PLAN_TARGETS.isAchieved, false);
  assert.equal(PILOT_PLAN_TARGETS.verifiedProviders, 30);
  assert.equal(PILOT_PLAN_TARGETS.verifiedCourses, 150);
  assert.equal(PILOT_PLAN_TARGETS.pilotUsers, 500);
  assert.equal(PILOT_PLAN_TARGETS.realRfqs, 100);

  assert.equal(COMMERCIAL_TIER_BLUEPRINT.length, 8);
  assert.ok(COMMERCIAL_TIER_BLUEPRINT.every((item) => item.enabled === false));
});

test('v11.0.0-rc1 unique Verified Provider counting, VN timestamp [openAt, closeAt), 3 new hubs & 404 handling', () => {
  const instA = makeInstitution({ id: 'inst-a', verified: true, verificationStatus: 'verified', isActive: true, isDeleted: false, isDemo: false });
  const instDeleted = makeInstitution({ id: 'inst-del', verified: true, verificationStatus: 'verified', isDeleted: true });
  const instDemo = makeInstitution({ id: 'inst-demo', verified: true, verificationStatus: 'verified', isDemo: true });
  const c1 = makeCourse({
    id: 'c1',
    institutionId: 'inst-a',
    dataSource: 'firestore',
    approvalStatus: 'approved',
    verificationStatus: 'verified',
    windowConfirmed: true,
    openAt: '2026-12-25T10:00:00+07:00',
    closeAt: '2026-12-25T18:00:00+07:00',
  });
  const c2 = makeCourse({
    id: 'c2',
    institutionId: 'inst-a',
    dataSource: 'firestore',
    approvalStatus: 'approved',
    verificationStatus: 'verified',
    windowConfirmed: true,
    openAt: '2026-12-25T10:00:00+07:00',
    closeAt: '2026-12-25T18:00:00+07:00',
  });
  const cHidden = makeCourse({ ...c1, id: 'c-hidden', isHidden: true });
  const cDelInst = makeCourse({ ...c1, id: 'c-del-inst', institutionId: 'inst-del' });

  // Before 10:00 VN -> NOT open enrollment
  const beforeOpenMs = Date.parse('2026-12-25T09:59:00+07:00');
  const statsBefore = countUniqueEligibilityStats([c1, c2, cHidden, cDelInst], [instA, instDeleted, instDemo], '2026-12-25', beforeOpenMs);
  assert.equal(statsBefore.verifiedProviderCount, 1); // unique institutionId, NOT 2!
  assert.equal(statsBefore.openEnrollmentCount, 0);

  // Inside [10:00, 18:00) VN -> c1 & c2 open; hidden & deleted-institution excluded
  const insideMs = Date.parse('2026-12-25T12:00:00+07:00');
  const statsInside = countUniqueEligibilityStats([c1, c2, cHidden, cDelInst], [instA, instDeleted, instDemo], '2026-12-25', insideMs);
  assert.equal(statsInside.verifiedProviderCount, 1);
  assert.equal(statsInside.openEnrollmentCount, 2);

  // At 18:00 VN exact boundary -> expired (half-open interval)
  const atCloseMs = Date.parse('2026-12-25T18:00:00+07:00');
  const statsClosed = countUniqueEligibilityStats([c1, c2], [instA], '2026-12-25', atCloseMs);
  assert.equal(statsClosed.openEnrollmentCount, 0);

  // Dedicated 3 new hub routes + 404 fallback
  assert.equal(parseAppRoute('/ngoai-ngu', '').view, 'language');
  assert.equal(parseAppRoute('/cong-nghe', '').view, 'digital');
  assert.equal(parseAppRoute('/dao-tao-doanh-nghiep', '').view, 'corporate');
  assert.equal(buildShareablePath('language'), '/ngoai-ngu');
  assert.equal(buildShareablePath('digital'), '/cong-nghe');
  assert.equal(buildShareablePath('corporate'), '/dao-tao-doanh-nghiep');
  assert.equal(parseAppRoute('/duong-dan-khong-ton-tai', '').view, 'not-found');
  assert.equal(parseAppRoute('/', '').view, 'portal');

  // SIX_CORE_VERTICALS point to dedicated routes
  const routeMap = new Map(SIX_CORE_VERTICALS.map((v) => [v.id, v.route]));
  assert.equal(routeMap.get('language'), '/ngoai-ngu');
  assert.equal(routeMap.get('digital'), '/cong-nghe');
  assert.equal(routeMap.get('corporate'), '/dao-tao-doanh-nghiep');
});

test('v11.0.0-rc1 distributed rate limiter adapter reports honest mode & falls back cleanly', async () => {
  resetRateLimitsForTest();
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  try {
    assert.equal(getRateLimiterMode(), 'in_memory_instance');
    assert.equal(getRedisRuntimeStatus(), 'not_configured');
    const r1 = await checkDistributedRateLimit('test-v11-rl', 1, 10_000);
    assert.equal(r1.allowed, true);
    assert.equal(r1.mode, 'in_memory_instance');
    const r2 = await checkDistributedRateLimit('test-v11-rl', 1, 10_000);
    assert.equal(r2.allowed, false);
  } finally {
    if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    if (prevToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    resetRateLimitsForTest();
  }
});

test('v12.0.0-rc1 mock Upstash Redis atomic INCR/EXPIRE NX pipeline, 429 retryAfter, configured_unverified vs connected & outage fallback', async () => {
  resetRateLimitsForTest();
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.example.test';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';

  try {
    // Before any successful call, runtime status must stay configured_unverified (NOT connected)
    assert.equal(getRateLimiterMode(), 'upstash_redis_configured');
    assert.equal(getRedisRuntimeStatus(), 'configured_unverified');

    let redisCounter = 0;
    let lastBody = '';
    const okFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      redisCounter += 1;
      lastBody = String(init?.body || '');
      return new Response(JSON.stringify([{ result: [redisCounter, 58] }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const first = await checkDistributedRateLimit('ai:test-user', 1, 60_000, okFetch);
    assert.equal(first.allowed, true);
    assert.equal(first.mode, 'upstash_redis');
    assert.equal(getRedisRuntimeStatus(), 'connected');
    assert.ok(lastBody.includes('"EVAL"') && lastBody.includes('EXPIRE'));

    const second = await checkDistributedRateLimit('ai:test-user', 1, 60_000, okFetch);
    assert.equal(second.allowed, false);
    assert.equal(second.mode, 'upstash_redis');
    assert.equal(second.retryAfterSec, 58);

    // Partial pipeline command error MUST fall back safely & report degraded_fallback
    const partialErrFetch = (async () =>
      new Response(JSON.stringify([{ result: [1, 60] }, { error: 'ERR wrong type' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    const partialRes = await checkDistributedRateLimit('ai:partial-user', 10, 60_000, partialErrFetch);
    assert.equal(partialRes.mode, 'in_memory_fallback');
    assert.equal(partialRes.effectiveLimit, computeDegradedLimit(10));
    assert.equal(getRedisRuntimeStatus(), 'degraded_fallback');

    // Invalid JSON body MUST degrade safely
    const badJsonFetch = (async () =>
      new Response('not-json{{{', { status: 200, headers: { 'Content-Type': 'text/plain' } })) as typeof fetch;
    const badJsonRes = await checkDistributedRateLimit('ai:badjson-user', 10, 60_000, badJsonFetch);
    assert.equal(badJsonRes.mode, 'in_memory_fallback');
    assert.equal(getRedisRuntimeStatus(), 'degraded_fallback');

    // Network outage simulation -> must fall back safely with tighter cost cap
    const failFetch = (async () => {
      throw new Error('ECONNRESET');
    }) as typeof fetch;
    const degraded = await checkDistributedRateLimit('ai:outage-user', 20, 10_000, failFetch);
    assert.equal(degraded.allowed, true);
    assert.equal(degraded.mode, 'in_memory_fallback');
    assert.equal(degraded.effectiveLimit, 4);
    assert.equal(getRedisRuntimeStatus(), 'degraded_fallback');
  } finally {
    if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    else delete process.env.UPSTASH_REDIS_REST_URL;
    if (prevToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRateLimitsForTest();
  }
});

test('v13.0.0-rc1 malformed URL guard, strict 6-key envConfig & production write lock, mapProviderAdapter', () => {
  // Malformed percent encoding must NOT throw URIError — must return clean not-found (404)
  assert.equal(parseAppRoute('/truong/%E0%A4%A', '').view, 'not-found');
  assert.equal(parseAppRoute('/chuong-trinh/%ZZ', '').view, 'not-found');
  assert.equal(parseAppRoute('/dot/%E0%A4%A', '').view, 'not-found');
  assert.equal(parseAppRoute('/cong-truong/%E0%A4%A', '').view, 'not-found');
  assert.equal(parseAppRoute('/truong/ueh%2Dhcm', '').entityId, 'ueh-hcm');

  // Environment separation helper (demo / sandbox / staging / production)
  assert.equal(resolveAppEnvironment('demo'), 'demo');
  assert.equal(resolveAppEnvironment('sandbox'), 'sandbox');
  assert.equal(resolveAppEnvironment('staging'), 'staging');
  assert.equal(resolveAppEnvironment('production'), 'production');
  assert.equal(resolveAppEnvironment('unknown'), 'sandbox');

  // Missing production Firebase overrides MUST lock real writes
  const prodMissing = validateEnvironmentConfig({ VITE_APP_ENV: 'production' });
  assert.equal(prodMissing.environment, 'production');
  assert.equal(prodMissing.writesLocked, true);
  assert.equal(prodMissing.hasErrors, true);
  assert.ok(prodMissing.missingRequiredKeys.length === 6);

  // Partial override MUST NOT silently mix two projects
  const partial = validateEnvironmentConfig({
    VITE_APP_ENV: 'production',
    VITE_FIREBASE_API_KEY: 'only-one-key',
  });
  assert.equal(partial.firebasePartialOverride, true);
  assert.equal(partial.firebaseOverrideActive, false);
  assert.equal(partial.writesLocked, true);
  assert.equal(partial.hasErrors, true);

  // Full 6-key override unlocks writes cleanly
  const fullOverride = validateEnvironmentConfig({
    VITE_APP_ENV: 'production',
    VITE_FIREBASE_API_KEY: 'k',
    VITE_FIREBASE_AUTH_DOMAIN: 'd',
    VITE_FIREBASE_PROJECT_ID: 'p',
    VITE_FIREBASE_STORAGE_BUCKET: 'b',
    VITE_FIREBASE_MESSAGING_SENDER_ID: 'm',
    VITE_FIREBASE_APP_ID: 'a',
    VITE_GOOGLE_MAPS_API_KEY: 'gmap-key',
  });
  assert.equal(fullOverride.firebaseOverrideActive, true);
  assert.equal(fullOverride.writesLocked, false);
  assert.equal(fullOverride.hasErrors, false);
  assert.equal(fullOverride.mapsProvider, 'google_maps_configured');

  // Map provider adapter never fakes coordinates
  assert.equal(resolveMapProviderStatus('').provider, 'osm_leaflet_default');
  assert.equal(resolveMapProviderStatus('demo-key').provider, 'google_maps_configured');
  assert.equal(hasValidCoordinates({ lat: 0, lng: 0 }), false);
  assert.equal(hasValidCoordinates({ lat: 99, lng: 106 }), false);
  assert.equal(hasValidCoordinates({ lat: 10.77, lng: 106.69 }), true);
  assert.equal(buildExternalDirectionsUrl({ lat: 0, lng: 0 }), null);
  assert.ok(buildExternalDirectionsUrl({ lat: 10.77, lng: 106.69 }, 'osm_leaflet_default')?.includes('openstreetmap.org'));
  assert.ok(buildExternalDirectionsUrl({ lat: 10.77, lng: 106.69 }, 'google_maps_configured')?.includes('google.com/maps'));
});

test('v13.0.0-rc1 all 4 AI API handlers: consent checks, honest unconfigured fallback & degraded Redis cost cap', async () => {
  const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  try {
    resetRateLimitsForTest();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    // 1. Skill Gap: consent required & 503 when AI unavailable
    const sgNoConsent = await handleAiSkillGap({ profileText: 'Kinh nghiem ke toan 3 nam tai TPHCM' }, 'ip-sg', { aiClient: null });
    assert.equal(sgNoConsent.status, 400);
    const sgNoAi = await handleAiSkillGap(
      { consentGiven: true, profileText: 'Kinh nghiem ke toan 3 nam tai TPHCM muon chuyen sang Data Analyst' },
      'ip-sg',
      { aiClient: null }
    );
    assert.equal(sgNoAi.status, 503);
    assert.equal((sgNoAi.body as { aiAvailable: boolean }).aiAvailable, false);

    // 2. Mock Interview: short input -> 400, no AI -> 503
    const miBad = await handleAiMockInterview({ roleOrCourse: 'a' }, 'ip-mi', { aiClient: null });
    assert.equal(miBad.status, 400);
    const miNoAi = await handleAiMockInterview({ roleOrCourse: 'Kế toán trưởng' }, 'ip-mi', { aiClient: null });
    assert.equal(miNoAi.status, 503);

    // 3. Natural Search: consent required & no AI -> 503
    const nsNoConsent = await handleAiNaturalSearch({ query: 'hoc tieng anh' }, 'ip-ns', { aiClient: null });
    assert.equal(nsNoConsent.status, 400);
    const nsNoAi = await handleAiNaturalSearch({ consentGiven: true, query: 'hoc tieng anh ielts' }, 'ip-ns', { aiClient: null });
    assert.equal(nsNoAi.status, 503);

    // 4. Learning Navigator: honest rule-based fallback when AI is null
    const lnNoConsent = await handleAiLearningNavigator({ goal: 'Hoc lai xe o to' }, 'ip-ln', { aiClient: null });
    assert.equal(lnNoConsent.status, 400);
    const lnFallback = await handleAiLearningNavigator(
      {
        consentGiven: true,
        goal: 'Học lái xe ô tô hạng B tại TP.HCM',
        catalogSummary: [{ id: 'c1', title: 'Đào tạo lái xe hạng B', city: 'TP.HCM', verified: false }],
      },
      'ip-ln',
      { aiClient: null }
    );
    assert.equal(lnFallback.status, 200);
    assert.equal((lnFallback.body as { mode: string; aiAvailable: boolean }).mode, 'rule_based_fallback');
    assert.equal((lnFallback.body as { aiAvailable: boolean }).aiAvailable, false);

    // Degraded Redis cap enforcement on AI handler (skill-gap cap 10 -> degraded cap 4)
    process.env.UPSTASH_REDIS_REST_URL = 'https://example-upstash.invalid';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
    const timeoutFetch = (async () => {
      const e = new Error('timeout');
      e.name = 'AbortError';
      throw e;
    }) as typeof fetch;
    for (let i = 0; i < 4; i++) {
      const ok = await handleAiSkillGap({ consentGiven: false }, 'degraded-ip', {
        fetchImpl: timeoutFetch,
        aiClient: null,
      });
      assert.equal(ok.status, 400);
    }
    const capped = await handleAiSkillGap({ consentGiven: false }, 'degraded-ip', {
      fetchImpl: timeoutFetch,
      aiClient: null,
    });
    assert.equal(capped.status, 429);
    assert.equal(capped.headers?.['X-RateLimit-Mode'], 'in_memory_fallback');
    assert.equal(capped.headers?.['X-RateLimit-Limit'], '4');
  } finally {
    if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    else delete process.env.UPSTASH_REDIS_REST_URL;
    if (prevToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRateLimitsForTest();
  }
});

test('v14.0.0-rc1 25-namespace i18n parity, no cross-language fallback, Intl formatting & resolveLocalizedField', () => {
  assert.equal(I18N_NAMESPACES.length, 25);
  const viDict = LOCALE_DICTIONARIES.vi as unknown as Record<string, Record<string, string>>;
  const enDict = LOCALE_DICTIONARIES.en as unknown as Record<string, Record<string, string>>;

  for (const ns of I18N_NAMESPACES) {
    assert.ok(viDict[ns], `Missing VI namespace ${ns}`);
    assert.ok(enDict[ns], `Missing EN namespace ${ns}`);
    const viKeys = Object.keys(viDict[ns]).sort();
    const enKeys = Object.keys(enDict[ns]).sort();
    assert.deepEqual(viKeys, enKeys, `Key mismatch in namespace ${ns}`);
  }

  // Strict NO cross-language fallback: missing keys return [missing:...]
  assert.equal(
    translateKey('en', 'common.nonExistentKey' as unknown as Parameters<typeof translateKey>[1]),
    '[missing:common.nonExistentKey]'
  );

  // Interpolation works cleanly in both languages
  const viCount = translateKey('vi', 'institutions.coursesCount', { count: 12 });
  const enCount = translateKey('en', 'institutions.coursesCount', { count: 12 });
  assert.ok(viCount.includes('12'));
  assert.ok(enCount.includes('12'));
  assert.notEqual(viCount, enCount);

  // Intl formatting (Asia/Ho_Chi_Minh, NO currency conversion)
  const viCur = formatCurrencyVnd(1500000, 'vi');
  const enCur = formatCurrencyVnd(1500000, 'en');
  assert.ok(viCur.includes('1.500.000') && viCur.includes('₫'), `Unexpected VI currency: ${viCur}`);
  assert.ok(enCur.includes('VND') && enCur.includes('1,500,000'), `Unexpected EN currency: ${enCur}`);

  const viDate = formatLocaleDate('2026-12-26T08:00:00Z', 'vi');
  const enDate = formatLocaleDate('2026-12-26T08:00:00Z', 'en');
  assert.ok(viDate.includes('26/12/2026'), `Unexpected VI date: ${viDate}`);
  assert.ok(enDate.includes('26 Dec 2026'), `Unexpected EN date: ${enDate}`);

  const time24 = formatLocaleTime24('2026-12-26T08:30:00Z', 'en');
  assert.equal(time24, '15:30'); // Asia/Ho_Chi_Minh UTC+7

  // No silent Vietnamese leakage in English for single-language editorial fields
  const resolved = resolveLocalizedField(
    { vi: 'Khóa học lập trình web cơ bản' },
    'en'
  );
  assert.equal(resolved.isTranslated, false);
  assert.equal(resolved.text, 'English translation is not yet available.');
  assert.equal(
    resolveLocalizedField({ vi: 'Xin chào', en: 'Hello' }, 'en').text,
    'Hello'
  );
});

test('v14.0.0-rc1 bilingual AI API handlers, rule-based fallback, partner entitlement & hreflang sitemap', async () => {
  resetRateLimitsForTest();
  const viDiacritic = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

  // All 4 AI handlers return pure English errors when locale === 'en'
  const sgEn = await handleAiSkillGap({ locale: 'en', consentGiven: false }, 'i18n-en-1', { aiClient: null });
  assert.equal(sgEn.status, 400);
  assert.equal((sgEn.body as { errorCode: string }).errorCode, 'CONSENT_REQUIRED');
  assert.equal(viDiacritic.test(String((sgEn.body as { error: string }).error)), false);

  const miEn = await handleAiMockInterview({ locale: 'en', roleOrCourse: 'x' }, 'i18n-en-2', { aiClient: null });
  assert.equal(miEn.status, 400);
  assert.equal(viDiacritic.test(String((miEn.body as { error: string }).error)), false);

  const nsEn = await handleAiNaturalSearch({ locale: 'en', consentGiven: false }, 'i18n-en-3', { aiClient: null });
  assert.equal(nsEn.status, 400);
  assert.equal(viDiacritic.test(String((nsEn.body as { error: string }).error)), false);

  const lnEnFallback = await handleAiLearningNavigator(
    {
      locale: 'en',
      consentGiven: true,
      goal: 'Learn applied AI and data analytics in 6 months',
      budgetVnd: 15000000,
      catalogSummary: [{ id: 'c1', title: 'Applied AI Fundamentals', city: 'Ho Chi Minh City', tuitionVnd: 8000000, verified: false }],
    },
    'i18n-en-4',
    { aiClient: null }
  );
  assert.equal(lnEnFallback.status, 200);
  const enPlan = lnEnFallback.body as { locale: string; mode: string; summary: string; dataBasisNote: string; steps: Array<{ stageLabel: string; detail: string }> };
  assert.equal(enPlan.locale, 'en');
  assert.equal(enPlan.mode, 'rule_based_fallback');
  assert.equal(viDiacritic.test(enPlan.summary), false);
  assert.equal(viDiacritic.test(enPlan.dataBasisNote), false);
  assert.equal(enPlan.steps.length, 7);
  for (const step of enPlan.steps) {
    assert.equal(viDiacritic.test(step.stageLabel), false, `VI leaked into EN stageLabel: ${step.stageLabel}`);
    assert.equal(viDiacritic.test(step.detail), false, `VI leaked into EN detail: ${step.detail}`);
  }

  // Vietnamese rule-based plan responds in Vietnamese
  const lnVi = buildRuleBasedLearningPlan({
    locale: 'vi',
    goal: 'Học phân tích dữ liệu',
    catalog: [],
  });
  assert.equal(lnVi.locale, 'vi');
  assert.equal(viDiacritic.test(lnVi.summary), true);

  // Partner entitlement error respects locale + errorCode
  const entEn = handlePartnerEntitlement({ locale: 'en', tier: 'invalid', resource: 'program' });
  assert.equal(entEn.status, 400);
  assert.equal((entEn.body as { errorCode: string }).errorCode, 'INVALID_PARTNER_TIER');
  assert.equal(viDiacritic.test(String((entEn.body as { error: string }).error)), false);

  // Sitemap XML includes xhtml hreflang vi / en / x-default alternates
  const xml = buildSitemapXml('https://hochanh.asia', [{ id: 'inst-1' }], [{ id: 'course-1', postedDate: '2026-12-26' }]);
  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
  assert.ok(xml.includes('hreflang="vi"'));
  assert.ok(xml.includes('hreflang="en"'));
  assert.ok(xml.includes('hreflang="x-default"'));
  assert.ok(xml.includes('?lang=en'));
});

test('v15.0.0-rc1 masterDataLocalization: 4-tier classification, completeness, duplicates & formula-safe CSV export', () => {
  // Editorial seed stays strictly REFERENCE (never VERIFIED)
  const sampleSeed = INITIAL_COURSES[0];
  assert.equal(classifyCourseTier(sampleSeed), 'REFERENCE');
  assert.equal(classifyCourseTier(makeCourse({ isDemo: true })), 'DEMO');
  assert.equal(classifyCourseTier(makeCourse({ isDeleted: true })), 'ARCHIVED');
  // Missing https:// sourceUrl keeps even an approved Firestore course as REFERENCE
  assert.equal(
    classifyCourseTier(
      makeCourse({
        dataSource: 'firestore',
        approvalStatus: 'approved',
        verificationStatus: 'verified',
      })
    ),
    'REFERENCE'
  );
  assert.equal(
    classifyCourseTier(
      makeCourse({
        dataSource: 'firestore',
        approvalStatus: 'approved',
        verificationStatus: 'verified',
        sourceUrl: 'https://ueh.edu.vn/chuong-trinh',
      })
    ),
    'VERIFIED'
  );

  assert.equal(
    classifyInstitutionTier(
      makeInstitution({
        verified: true,
        verificationStatus: 'verified',
        sourceUrl: 'https://ueh.edu.vn',
      })
    ),
    'VERIFIED'
  );
  assert.equal(classifyInstitutionTier(makeInstitution({ isDemo: true })), 'DEMO');
  assert.equal(classifyInstitutionTier(makeInstitution({ isDeleted: true })), 'ARCHIVED');
  assert.equal(
    classifyInstitutionTier(makeInstitution({ verified: false, verificationStatus: 'unverified' })),
    'REFERENCE'
  );

  // Completeness report across full repository catalog (229 courses, 70 institutions)
  const report = buildMasterDataCompletenessReport(INITIAL_COURSES, INSTITUTIONS);
  assert.equal(report.totalCourses, 229);
  assert.equal(report.totalInstitutions, 70);
  assert.equal(report.courseTiers.VERIFIED, 0);
  assert.equal(report.courseTiers.REFERENCE, 229);
  assert.ok(report.englishCoveragePct >= 0 && report.englishCoveragePct <= 100);

  // Duplicate detection catches same normalized title + institutionId + startDate
  const dupes = detectDuplicateCourses([
    makeCourse({ id: 'd1', title: 'Khóa học Kế toán tổng hợp', institutionId: 'school-a', startDate: '2027-01-10' }),
    makeCourse({ id: 'd2', title: 'khoa hoc ke toan tong hop', institutionId: 'school-a', startDate: '2027-01-10' }),
    makeCourse({ id: 'd3', title: 'Khóa học Kế toán tổng hợp', institutionId: 'school-b', startDate: '2027-01-10' }),
  ]);
  assert.equal(dupes.length, 1);
  assert.deepEqual(dupes[0].courseIds, ['d1', 'd2']);

  // CSV formula-injection neutralization
  assert.equal(csvSafeCell('=cmd|"/c calc"!A0'), '"\'=cmd|""/c calc""!A0"');
  assert.equal(csvSafeCell('+1+1'), '"\'+1+1"');
  assert.equal(csvSafeCell('-100'), '"\'-100"');
  assert.equal(csvSafeCell('@SUM(A1:A2)'), '"\'@SUM(A1:A2)"');
  const csv = exportMasterDataCsv([makeCourse({ title: '=HYPERLINK("http://evil")' })], [makeInstitution()]);
  assert.ok(csv.includes('"\'=HYPERLINK'));
});

test('v15.0.0-rc1 providerInterfaces: PayOS HMAC-SHA256 verification, idempotency, readiness & locked webhook', () => {
  const orderCodeA = generateUniqueOrderCode(1735200000000, 123);
  const orderCodeB = generateUniqueOrderCode(1735200000000, 456);
  assert.notEqual(orderCodeA, orderCodeB);
  assert.ok(Number.isSafeInteger(orderCodeA) && orderCodeA > 0);

  const idem1 = buildPaymentIdempotencyKey({
    userId: 'uid-1',
    courseId: 'partner_pro',
    amountVnd: 500000,
    dateBucketIso: '2026-12-26T08:00:00Z',
  });
  const idem2 = buildPaymentIdempotencyKey({
    userId: 'uid-1',
    courseId: 'partner_pro',
    amountVnd: 500000,
    dateBucketIso: '2026-12-26T22:00:00Z',
  });
  const idem3 = buildPaymentIdempotencyKey({
    userId: 'uid-1',
    courseId: 'partner_pro',
    amountVnd: 500000,
    dateBucketIso: '2026-12-27T08:00:00Z',
  });
  assert.equal(idem1, idem2);
  assert.notEqual(idem1, idem3);

  // HMAC-SHA256 verification using timingSafeEqual
  const data = { orderCode: 123456, amount: 500000, description: 'Pilot subscription' };
  const secret = 'test-checksum-key-do-not-use-in-prod';
  const sig = signPayosPayload(data, secret);
  assert.equal(verifyPayosWebhookSignature({ data, signature: sig }, secret).valid, true);
  assert.equal(verifyPayosWebhookSignature({ data: { ...data, amount: 999999 }, signature: sig }, secret).valid, false);
  assert.equal(verifyPayosWebhookSignature({ data, signature: sig }, 'wrong-secret').valid, false);
  assert.equal(verifyPayosWebhookSignature({ data, signature: 'not-valid-hex' }, secret).valid, false);
  assert.equal(verifyPayosWebhookSignature({ data, signature: '' }, secret).valid, false);

  // Live payments locked when env keys missing or flag != 'true'
  const prevKeys = {
    LIVE_PAYMENTS_ENABLED: process.env.LIVE_PAYMENTS_ENABLED,
    PAYOS_CLIENT_ID: process.env.PAYOS_CLIENT_ID,
    PAYOS_API_KEY: process.env.PAYOS_API_KEY,
    PAYOS_CHECKSUM_KEY: process.env.PAYOS_CHECKSUM_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  };
  try {
    process.env.LIVE_PAYMENTS_ENABLED = 'false';
    delete process.env.PAYOS_CLIENT_ID;
    delete process.env.PAYOS_API_KEY;
    delete process.env.PAYOS_CHECKSUM_KEY;
    assert.equal(isLivePaymentsEnabled(), false);

    process.env.LIVE_PAYMENTS_ENABLED = 'true';
    assert.equal(isLivePaymentsEnabled(), false);

    process.env.PAYOS_CLIENT_ID = 'cid';
    process.env.PAYOS_API_KEY = 'SUPER_SECRET_DO_NOT_LEAK';
    process.env.PAYOS_CHECKSUM_KEY = 'ckey';
    assert.equal(isLivePaymentsEnabled(), true);

    // System readiness report never leaks secrets and reports 18 honest V17 checkpoints
    process.env.GEMINI_API_KEY = 'GEMINI_SECRET_DO_NOT_LEAK';
    const report = buildSystemReadinessReport({
      version: 'v17.0.0-rc2',
      rateLimiterRuntimeStatus: 'not_configured',
    });
    const serialized = JSON.stringify(report);
    assert.equal(serialized.includes('SUPER_SECRET_DO_NOT_LEAK'), false);
    assert.equal(serialized.includes('GEMINI_SECRET_DO_NOT_LEAK'), false);
    assert.equal(report.version, 'v17.0.0-rc2');
    assert.equal(report.services.length, 18);
    assert.equal(report.services.find((s) => s.id === 'ai')?.status, 'READY');
    assert.ok(report.summaryCounts && typeof report.summaryCounts.READY === 'number');
    for (const s of report.services) {
      assert.ok(['READY', 'NOT_CONFIGURED', 'DEGRADED', 'FAILED', 'UNVERIFIED'].includes(s.status));
    }

    // Shared handler responses with payments locked OFF
    process.env.LIVE_PAYMENTS_ENABLED = 'false';
    const readyRes = handleSystemReadiness('RDY-1');
    assert.equal(readyRes.status, 200);
    assert.equal((readyRes.body as { version: string; livePaymentsEnabled: boolean }).version, 'v17.0.0-rc2');
    assert.equal((readyRes.body as { version: string; livePaymentsEnabled: boolean }).livePaymentsEnabled, false);

    const lockedHook = handlePayosWebhook({ data, signature: sig });
    assert.equal(lockedHook.status, 503);
    assert.equal((lockedHook.body as { errorCode: string }).errorCode, 'PAYMENTS_DISABLED');
  } finally {
    for (const [k, v] of Object.entries(prevKeys)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test('v16.0.0-rc1 PayOS hardened webhook: HMAC, order/amount reconciliation, idempotency, anti-downgrade & non-PII audit', () => {
  resetPaymentWebhookLedgerForTest();
  const secret = 'v16-test-checksum-key-only-for-unit-tests';

  const makePayload = (orderCode: number, amount: number, extra: Record<string, unknown> = {}) => {
    const data = { orderCode, amount, description: 'Pilot plan', ...extra };
    return { data, signature: signPayosPayload(data, secret) };
  };

  // 1. Master lock OFF -> 503
  const locked = processHardenedPayosWebhook(makePayload(9001001, 500000), {
    checksumKey: secret,
    liveEnabledOverride: false,
  });
  assert.equal(locked.httpStatus, 503);
  assert.equal(locked.body.errorCode, 'PAYMENTS_DISABLED');

  // 2. Invalid HMAC signature -> 401
  const badSig = processHardenedPayosWebhook(
    { data: { orderCode: 9001001, amount: 500000 }, signature: '0'.repeat(64) },
    { checksumKey: secret, liveEnabledOverride: true }
  );
  assert.equal(badSig.httpStatus, 401);
  assert.equal(badSig.body.errorCode, 'INVALID_WEBHOOK_SIGNATURE');

  // 3. Invalid orderCode -> 400
  const badOrder = processHardenedPayosWebhook(makePayload(0, 500000), {
    checksumKey: secret,
    liveEnabledOverride: true,
  });
  assert.equal(badOrder.httpStatus, 400);
  assert.equal(badOrder.body.errorCode, 'INVALID_ORDER_CODE');

  // 4. Amount mismatch reconciliation -> 409
  const mismatch = processHardenedPayosWebhook(makePayload(9001001, 1000), {
    checksumKey: secret,
    liveEnabledOverride: true,
    expectedAmountVnd: 500000,
  });
  assert.equal(mismatch.httpStatus, 409);
  assert.equal(mismatch.body.errorCode, 'AMOUNT_MISMATCH');

  // 5. Valid PAID webhook -> 200 ACCEPTED
  const paidPayload = makePayload(9001001, 500000, { code: '00' });
  const accepted = processHardenedPayosWebhook(paidPayload, {
    checksumKey: secret,
    liveEnabledOverride: true,
    expectedAmountVnd: 500000,
  });
  assert.equal(accepted.httpStatus, 200);
  assert.equal(accepted.body.accepted, true);
  assert.equal(accepted.body.outcome, 'ACCEPTED');
  assert.equal(accepted.body.state, 'PAID');
  assert.equal(accepted.body.reconciliationPending, true);

  // 6. Exact replay -> 200 DUPLICATE_IGNORED
  const replay = processHardenedPayosWebhook(paidPayload, {
    checksumKey: secret,
    liveEnabledOverride: true,
    expectedAmountVnd: 500000,
  });
  assert.equal(replay.httpStatus, 200);
  assert.equal(replay.body.outcome, 'DUPLICATE_IGNORED');
  assert.equal(replay.body.duplicate, true);

  // 7. Out-of-order CANCELLED after PAID -> 200 OUT_OF_ORDER_IGNORED (never downgrades PAID)
  const lateCancel = processHardenedPayosWebhook(
    makePayload(9001001, 500000, { status: 'CANCELLED', event: 'late_cancel' }),
    { checksumKey: secret, liveEnabledOverride: true }
  );
  assert.equal(lateCancel.httpStatus, 200);
  assert.equal(lateCancel.body.outcome, 'OUT_OF_ORDER_IGNORED');
  assert.equal(lateCancel.body.state, 'PAID');

  // 8. Independent order cancelled cleanly -> 200 ACCEPTED, state CANCELLED
  const cleanCancel = processHardenedPayosWebhook(
    makePayload(9001002, 250000, { status: 'CANCELLED' }),
    { checksumKey: secret, liveEnabledOverride: true }
  );
  assert.equal(cleanCancel.httpStatus, 200);
  assert.equal(cleanCancel.body.accepted, true);
  assert.equal(cleanCancel.body.state, 'CANCELLED');

  // 9. Non-PII audit log records events without leaking secret/signature
  const auditSummary = getPaymentAuditLogSummary();
  assert.ok(auditSummary.totalEvents >= 5);
  const auditSerialized = JSON.stringify(auditSummary);
  assert.equal(auditSerialized.includes(secret), false);
  assert.equal(auditSerialized.includes(paidPayload.signature), false);
  assert.equal(auditSerialized.includes('@'), false);
  resetPaymentWebhookLedgerForTest();
});

test('v17.0.0-rc1 Supabase migration guards: config write-lock, rollback switch, safe storage path, server auth/RBAC & persistent PayOS RPC', async () => {
  // 1. Supabase client config status, Singapore default, production write-lock & Firebase rollback switch
  const prodMissing = resolveSupabaseConfigStatus({
    VITE_APP_ENV: 'production',
    VITE_BACKEND_PROVIDER: 'supabase',
    VITE_SUPABASE_URL: '',
    VITE_SUPABASE_ANON_KEY: '',
  });
  assert.equal(prodMissing.provider, 'supabase');
  assert.equal(prodMissing.configured, false);
  assert.equal(prodMissing.writesLocked, true);
  assert.equal(prodMissing.regionHint, SUPABASE_DEFAULT_REGION);

  const rollbackFirebase = resolveSupabaseConfigStatus({
    VITE_APP_ENV: 'production',
    VITE_BACKEND_PROVIDER: 'firebase',
    VITE_SUPABASE_URL: '',
    VITE_SUPABASE_ANON_KEY: '',
  });
  assert.equal(rollbackFirebase.provider, 'firebase');
  assert.equal(rollbackFirebase.writesLocked, false);

  const configuredProd = resolveSupabaseConfigStatus({
    VITE_APP_ENV: 'production',
    VITE_BACKEND_PROVIDER: 'supabase',
    VITE_SUPABASE_URL: 'https://example-sg.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'anon-key-length-more-than-20-chars',
  });
  assert.equal(configuredProd.provider, 'supabase');
  assert.equal(configuredProd.configured, true);
  assert.equal(configuredProd.writesLocked, false);

  // 2. Storage path builder blocks traversal and sanitizes filenames
  const safePath = buildSafeStoragePath('user_123/../evil', 'Báo cáo Hồ sơ.pdf');
  assert.equal(safePath.includes('..'), false);
  assert.match(safePath, /^user_123evil\/\d+-Bao-cao-Ho-so\.pdf$/);
  assert.throws(() => buildSafeStoragePath('../..', 'test.pdf'), /INVALID_STORAGE_FOLDER/);

  // 3. Server auth/RBAC & persistent payOS webhook with mocked fetch (zero external calls)
  const envBackup = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    LIVE_PAYMENTS_ENABLED: process.env.LIVE_PAYMENTS_ENABLED,
    PAYOS_CLIENT_ID: process.env.PAYOS_CLIENT_ID,
    PAYOS_API_KEY: process.env.PAYOS_API_KEY,
    PAYOS_CHECKSUM_KEY: process.env.PAYOS_CHECKSUM_KEY,
  };
  const secret = 'v17-test-checksum-key-do-not-use-in-prod';
  try {
    process.env.SUPABASE_URL = 'https://mock-sg.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'mock-anon-key-length-over-20-chars';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-role-key-over-20-chars';

    const makeMockFetch = (
      user: { id: string; email: string; email_confirmed_at: string | null },
      roleRow: { role: string; status: string; managed_institution_id?: string },
      rpcStatus = 200,
      rpcBody: unknown = { ok: true, outcome: 'ACCEPTED' }
    ): typeof fetch => {
      return (async (input: string | URL | Request) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url.endsWith('/auth/v1/user')) {
          return new Response(
            JSON.stringify({
              id: user.id,
              email: user.email,
              email_confirmed_at: user.email_confirmed_at,
              user_metadata: { full_name: 'Test User' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.includes('/rest/v1/user_roles?') && url.includes('select=role,managed_institution_id,status')) {
          return new Response(JSON.stringify([roleRow]), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        if (url.includes('/rest/v1/user_roles?select=user_id')) {
          return new Response(JSON.stringify([{ user_id: user.id, role: roleRow.role }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('/rest/v1/rpc/')) {
          return new Response(JSON.stringify(rpcBody), {
            status: rpcStatus,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('{}', { status: 404 });
      }) as typeof fetch;
    };

    // Missing token -> 401
    const noTokenMe = await handleAuthMe({});
    assert.equal(noTokenMe.status, 401);
    assert.equal((noTokenMe.body as { errorCode: string }).errorCode, 'MISSING_BEARER_TOKEN');

    // Valid token -> 200 server-derived role
    const verifiedAdmin = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'taminhnghia.com@gmail.com',
      email_confirmed_at: '2026-12-29T00:00:00Z',
    };
    const authMeRes = await handleAuthMe(
      { authorization: 'Bearer test-jwt-token-over-16-chars' },
      makeMockFetch(verifiedAdmin, { role: 'learner', status: 'active' })
    );
    assert.equal(authMeRes.status, 200);
    assert.equal((authMeRes.body as { role: string; eligibleForPrimaryAdminBootstrap: boolean }).role, 'learner');
    assert.equal((authMeRes.body as { eligibleForPrimaryAdminBootstrap: boolean }).eligibleForPrimaryAdminBootstrap, true);

    // Bootstrap rejects unverified email
    const unverifiedRes = await handleBootstrapPrimarySuperAdmin(
      { authorization: 'Bearer test-jwt-token-over-16-chars' },
      makeMockFetch({ ...verifiedAdmin, email_confirmed_at: null }, { role: 'learner', status: 'active' })
    );
    assert.equal(unverifiedRes.status, 403);
    assert.equal((unverifiedRes.body as { errorCode: string }).errorCode, 'EMAIL_NOT_VERIFIED');

    // Bootstrap rejects wrong email even if verified
    const wrongEmailRes = await handleBootstrapPrimarySuperAdmin(
      { authorization: 'Bearer test-jwt-token-over-16-chars' },
      makeMockFetch({ ...verifiedAdmin, email: 'attacker@example.com' }, { role: 'learner', status: 'active' })
    );
    assert.equal(wrongEmailRes.status, 403);
    assert.equal((wrongEmailRes.body as { errorCode: string }).errorCode, 'NOT_ELIGIBLE');

    // Bootstrap succeeds for verified taminhnghia.com@gmail.com
    const okBootstrap = await handleBootstrapPrimarySuperAdmin(
      { authorization: 'Bearer test-jwt-token-over-16-chars' },
      makeMockFetch(verifiedAdmin, { role: 'learner', status: 'active' }, 200, { ok: true })
    );
    assert.equal(okBootstrap.status, 200);
    assert.equal((okBootstrap.body as { role: string }).role, 'super_admin');

    // Admin roles blocks non-admin and allows active verified super_admin
    const deniedRoles = await handleAdminRoles(
      'GET',
      { authorization: 'Bearer test-jwt-token-over-16-chars' },
      undefined,
      makeMockFetch(verifiedAdmin, { role: 'learner', status: 'active' })
    );
    assert.equal(deniedRoles.status, 403);
    assert.equal((deniedRoles.body as { errorCode: string }).errorCode, 'SUPER_ADMIN_REQUIRED');

    const okRoles = await handleAdminRoles(
      'GET',
      { authorization: 'Bearer test-jwt-token-over-16-chars' },
      undefined,
      makeMockFetch(verifiedAdmin, { role: 'super_admin', status: 'active' })
    );
    assert.equal(okRoles.status, 200);
    assert.ok(Array.isArray((okRoles.body as { roles: unknown[] }).roles));

    // Persistent PayOS webhook persists via PostgreSQL RPC and handles AMOUNT_MISMATCH
    resetPaymentWebhookLedgerForTest();
    process.env.LIVE_PAYMENTS_ENABLED = 'true';
    process.env.PAYOS_CLIENT_ID = 'cid';
    process.env.PAYOS_API_KEY = 'akey';
    process.env.PAYOS_CHECKSUM_KEY = secret;
    const data = { orderCode: 9017001, amount: 300000, code: '00' };
    const signedPayload = { data, signature: signPayosPayload(data, secret) };

    const persistedOk = await handlePayosWebhookPersistent(
      signedPayload,
      makeMockFetch(verifiedAdmin, { role: 'super_admin', status: 'active' }, 200, {
        outcome: 'ACCEPTED',
        state: 'PAID',
      })
    );
    assert.equal(persistedOk.status, 200);
    assert.equal((persistedOk.body as { persisted: boolean }).persisted, true);

    resetPaymentWebhookLedgerForTest();
    const persistedMismatch = await handlePayosWebhookPersistent(
      signedPayload,
      makeMockFetch(verifiedAdmin, { role: 'super_admin', status: 'active' }, 200, {
        outcome: 'AMOUNT_MISMATCH',
      })
    );
    assert.equal(persistedMismatch.status, 409);
    assert.equal((persistedMismatch.body as { errorCode: string }).errorCode, 'AMOUNT_MISMATCH');
  } finally {
    resetPaymentWebhookLedgerForTest();
    for (const [k, v] of Object.entries(envBackup)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test('v17.0.0-rc2 Supabase Publishable & Secret API key compatibility and client secret-key rejection', () => {
  const fakeLegacyAnonJwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url')}.sig123456789`;
  const fakeServiceRoleJwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')}.sig123456789`;
  const fakePublishable = 'sb_publishable_TEST_KEY_VALUE_1234567890';
  const fakeSecret = 'sb_secret_TEST_KEY_VALUE_1234567890';

  assert.equal(classifySupabasePublicKey(fakePublishable), 'publishable');
  assert.equal(classifySupabasePublicKey(fakeLegacyAnonJwt), 'legacy_anon');
  assert.equal(classifySupabasePublicKey(fakeSecret), 'secret_rejected');
  assert.equal(classifySupabasePublicKey(fakeServiceRoleJwt), 'secret_rejected');

  // Client MUST reject secret key even if placed into VITE_SUPABASE_PUBLISHABLE_KEY
  const leakedSecretStatus = resolveSupabaseConfigStatus({
    VITE_APP_ENV: 'production',
    VITE_BACKEND_PROVIDER: 'supabase',
    VITE_SUPABASE_URL: 'https://example-sg.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: fakeSecret,
  });
  assert.equal(leakedSecretStatus.configured, false);
  assert.equal(leakedSecretStatus.writesLocked, true);
  assert.equal(leakedSecretStatus.keyFormat, 'secret_rejected');

  // Modern publishable key works cleanly
  const modernOk = resolveSupabaseConfigStatus({
    VITE_APP_ENV: 'production',
    VITE_BACKEND_PROVIDER: 'supabase',
    VITE_SUPABASE_URL: 'https://example-sg.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: fakePublishable,
  });
  assert.equal(modernOk.configured, true);
  assert.equal(modernOk.writesLocked, false);
  assert.equal(modernOk.keyFormat, 'publishable');

  // Header builder omits Authorization Bearer for opaque sb_secret_* keys, keeps it for legacy JWT & user tokens
  const modernHeaders = buildSupabaseApiHeaders(fakeSecret);
  assert.equal(modernHeaders.apikey, fakeSecret);
  assert.equal('Authorization' in modernHeaders, false);

  const userHeaders = buildSupabaseApiHeaders(fakePublishable, 'user-jwt-token-over-16-chars');
  assert.equal(userHeaders.apikey, fakePublishable);
  assert.equal(userHeaders.Authorization, 'Bearer user-jwt-token-over-16-chars');

  const legacyHeaders = buildSupabaseApiHeaders(fakeServiceRoleJwt);
  assert.equal(legacyHeaders.apikey, fakeServiceRoleJwt);
  assert.equal(legacyHeaders.Authorization, `Bearer ${fakeServiceRoleJwt}`);

  // Server summary detects modern_publishable_secret mode without leaking values
  const prev = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  try {
    process.env.SUPABASE_URL = 'https://example-sg.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = fakePublishable;
    process.env.SUPABASE_SECRET_KEY = fakeSecret;
    delete process.env.SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const summary = getSupabaseServerConfigSummary();
    assert.equal(summary.configuredClient, true);
    assert.equal(summary.configuredServer, true);
    assert.equal(summary.keyMode, 'modern_publishable_secret');
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

