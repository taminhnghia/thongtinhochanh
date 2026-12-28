/**
 * Firestore Security Rules Test Suite (v13.0.0-rc1)
 *
 * Run with Firestore Emulator + @firebase/rules-unit-testing (Java 25+ required by firebase-tools):
 *   bun run test:rules
 *
 * In CI (CI=true or REQUIRE_EMULATOR=1), missing FIRESTORE_EMULATOR_HOST causes
 * a hard FAIL so emulator security checks can never be silently skipped.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

export interface SecurityRuleCase {
  id: number;
  name: string;
  actor: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  guardRule: string;
}

export const DIRTY_DOZEN_SECURITY_CASES: SecurityRuleCase[] = [
  { id: 1, name: 'Self-Assign Super Admin Role', actor: 'learner_uid_1', path: '/userRoles/learner_uid_1', operation: 'create', expected: 'PERMISSION_DENIED', guardRule: 'isSuperAdmin()' },
  { id: 2, name: 'Admin Email Spoofing (email_verified: false)', actor: 'spoofed', path: '/userRoles/target_uid', operation: 'update', expected: 'PERMISSION_DENIED', guardRule: 'email_verified == true' },
  { id: 3, name: 'Shadow Field Injection on User Profile', actor: 'learner_uid_1', path: '/users/learner_uid_1', operation: 'update', expected: 'PERMISSION_DENIED', guardRule: 'hasOnly() + affectedKeys()' },
  { id: 4, name: 'Cross-Learner Registration PII Snooping', actor: 'learner_uid_2', path: '/registrations/reg_owned_by_1', operation: 'get', expected: 'PERMISSION_DENIED', guardRule: 'existing().learnerUid == request.auth.uid' },
  { id: 5, name: 'Cross-School Lead List Snooping', actor: 'school_manager (ueh)', path: '/registrations', operation: 'list', expected: 'PERMISSION_DENIED', guardRule: 'isSchoolManagerFor(existing().institutionId)' },
  { id: 6, name: 'School Manager Self-Approving Course', actor: 'school_manager (ueh)', path: '/courses/c-new-ueh', operation: 'create', expected: 'PERMISSION_DENIED', guardRule: "approvalStatus == 'pending'" },
  { id: 7, name: 'Cross-School Course Hijacking', actor: 'school_manager (ueh)', path: '/courses/c-other', operation: 'update', expected: 'PERMISSION_DENIED', guardRule: 'isSchoolManagerFor(existing().institutionId)' },
  { id: 8, name: 'Orphaned Course Referencing Missing Institution', actor: 'editor', path: '/courses/c-orphan', operation: 'create', expected: 'PERMISSION_DENIED', guardRule: 'exists(/institutions/$(institutionId))' },
  { id: 9, name: 'Path ID Poisoning', actor: 'editor', path: '/courses/bad$id!injection', operation: 'create', expected: 'PERMISSION_DENIED', guardRule: 'isValidId(courseId)' },
  { id: 10, name: 'Value Poisoning on staffNote inside Registration', actor: 'school_manager (ueh)', path: '/registrations/reg_ueh_1', operation: 'update', expected: 'PERMISSION_DENIED', guardRule: "incoming().staffNote == ''" },
  { id: 11, name: 'Terminal State Bypass on Cancelled Lead', actor: 'school_manager (ueh)', path: '/registrations/reg_cancelled_1', operation: 'update', expected: 'PERMISSION_DENIED', guardRule: "existing().status != 'cancelled'" },
  { id: 12, name: 'Client Timestamp Forgery & Cross-School Registration Spoof', actor: 'learner_uid_1', path: '/registrations/reg_forged', operation: 'create', expected: 'PERMISSION_DENIED', guardRule: 'createdAt == request.time && institutionId match' },
  { id: 13, name: 'Learner Reading Segregated Internal Staff Notes', actor: 'learner_uid_1', path: '/registrationInternalNotes/reg_owned_by_1', operation: 'get', expected: 'PERMISSION_DENIED', guardRule: 'staff-only collection' },
  { id: 14, name: 'Learner Registering for Draft/Paused/Pending Course', actor: 'learner_uid_1', path: '/registrations/reg_draft_course', operation: 'create', expected: 'PERMISSION_DENIED', guardRule: 'isCourseOpenForRegistration()' },
  { id: 15, name: 'Tampering or Deleting Append-Only Audit Log', actor: 'super_admin', path: '/auditLogs/log_1', operation: 'update', expected: 'PERMISSION_DENIED', guardRule: 'allow update, delete: if false' },
  { id: 16, name: 'Unauthenticated Guest Listing Registrations', actor: 'guest', path: '/registrations', operation: 'list', expected: 'PERMISSION_DENIED', guardRule: 'staff or verified owner only' },
];

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('Static rule guards match all 16 adversarial specifications & modular isValidCourse helpers', () => {
  assert.match(rulesText, /function hasValidCourseKeys\(/);
  assert.match(rulesText, /function isValidCourseIdentity\(/);
  assert.match(rulesText, /function isValidCourseScheduleAndFee\(/);
  assert.match(rulesText, /function isValidCourseLocation\(/);
  assert.match(rulesText, /function isValidCourseFlags\(/);
  assert.match(rulesText, /function isValidCourseHierarchy\(/);
  assert.match(rulesText, /function isValidCourseMeta\(/);
  assert.match(rulesText, /function isCourseOpenForRegistration\(/);
  assert.match(rulesText, /function isCourseWindowOpenForServerTime\(/);
  assert.match(rulesText, /function isSeatIntentAllowedForCourse\(/);
  assert.match(rulesText, /function isValidCourseDisclosure\(/);
  assert.match(rulesText, /request\.time >= c\.openAtTs && request\.time < c\.closeAtTs/);
  assert.match(rulesText, /editorial_seed/);
  assert.match(rulesText, /match \/childProfiles\/\{childId\}/);
  assert.match(rulesText, /match \/applicationShares\/\{shareId\}/);
  assert.match(rulesText, /match \/partnerSubscriptions\/\{instId\}/);
  assert.match(rulesText, /incoming\(\)\.billingActive == false/);
  assert.match(rulesText, /resource != null && \(/);
  assert.match(rulesText, /function isVerifiedUser\(\)[\s\S]*?email_verified == true/);
  assert.match(rulesText, /match \/registrationInternalNotes\/\{registrationId\}/);
  assert.match(rulesText, /incoming\(\)\.staffNote == ''/);
  assert.match(rulesText, /c\.approvalStatus == 'approved'/);
  assert.match(rulesText, /match \/auditLogs\/\{logId\}[\s\S]*?allow update, delete: if false;/);
  assert.match(rulesText, /existing\(\)\.status in \['cancelled', 'rejected', 'withdrawn'\]/);
  assert.match(rulesText, /'institutionId' in incoming\(\) && isSchoolManagerFor\(incoming\(\)\.institutionId\)/);
  assert.match(rulesText, /match \/drivingPracticeBookings\/\{bookingId\}/);
  assert.match(rulesText, /function isValidDrivingHistoryAppend\(\)/);
  assert.match(rulesText, /incoming\(\)\.get\('bookingKind', 'self_plan'\) == existing\(\)\.get\('bookingKind', 'self_plan'\)/);
  assert.match(rulesText, /existing\(\)\.get\('bookingKind', 'self_plan'\) == 'self_plan'/);
  assert.match(rulesText, /existing\(\)\.status == 'scheduled' &&/);
  assert.match(rulesText, /incoming\(\)\.status == 'cancel_requested'/);
  assert.match(rulesText, /!\('handledByUid' in incoming\(\)\)/);
  assert.match(rulesText, /'institutionId' in incoming\(\) && isValidId\(incoming\(\)\.institutionId\)/);
  assert.match(rulesText, /'institutionId' in existing\(\) &&[\s\S]*?isSchoolManagerFor\(existing\(\)\.institutionId\)/);
  assert.equal(DIRTY_DOZEN_SECURITY_CASES.length, 16);
});

const hasEmulatorHost = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const requireEmulator = process.env.CI === 'true' || process.env.REQUIRE_EMULATOR === '1';

test('Firestore Emulator live enforcement: all 16 adversarial cases + first-time registration flow + driving bookings', async (t) => {
  if (!hasEmulatorHost) {
    if (requireEmulator) {
      assert.fail(
        'FIRESTORE_EMULATOR_HOST is missing in CI/strict mode. Install Java 25+ and run `bun run test:rules`.'
      );
    }
    t.skip('FIRESTORE_EMULATOR_HOST not set (Java 25 runtime unavailable in this container)');
    return;
  }

  const { initializeTestEnvironment, assertFails, assertSucceeds } = await import(
    '@firebase/rules-unit-testing'
  );
  const { serverTimestamp } = await import('firebase/firestore');

  const testEnv = await initializeTestEnvironment({
    projectId: 'demo-hochanh-rules-test',
    firestore: { rules: rulesText },
  });

  const makeCoursePayload = (overrides: Record<string, unknown> = {}) => ({
    id: 'course-approved',
    title: 'Khóa học đã duyệt kiểm thử',
    code: 'TST-01',
    institutionId: 'ueh',
    categoryId: 'kinh-te',
    subcategory: 'Tài chính',
    programType: 'chuyen-de',
    trainingSystem: 'Khóa chuyên đề',
    certificateName: 'Chứng nhận',
    startDate: '2027-01-10',
    scheduleText: 'Tối 2-4-6',
    timeSlot: 'Tối',
    duration: '8 tuần',
    tuitionVnd: 2000000,
    targetAudience: 'Người đi làm',
    summary: 'Tóm tắt khóa học kiểm thử trên emulator.',
    modules: ['Học phần 1'],
    campusName: 'Cơ sở chính',
    address: '59C Nguyễn Đình Chiểu',
    district: 'Quận 3',
    city: 'TP.HCM',
    lat: 10.782,
    lng: 106.695,
    views: 0,
    rating: 0,
    seatsLeft: 1,
    postedDate: '2026-12-19',
    approvalStatus: 'approved',
    dataSource: 'firestore',
    windowConfirmed: true,
    isContinuous: true,
    capacity: 10,
    activeHoldCount: 0,
    confirmedCount: 0,
    createdBy: 'editor-1',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  });

  const makeRegPayload = (overrides: Record<string, unknown> = {}) => ({
    courseId: 'course-approved',
    courseTitle: 'Khóa học đã duyệt kiểm thử',
    institutionId: 'ueh',
    institutionName: 'UEH',
    learnerUid: 'learner-1',
    learnerName: 'Học viên 1',
    phone: '0900000001',
    email: 'hv1@example.test',
    preferredSlot: 'Tối',
    note: '',
    intent: 'consult',
    status: 'new',
    staffNote: '',
    seatHeld: false,
    consentVersion: '2026-12-v1',
    idempotencyKey: 'consult-test01',
    recipientInstitutionId: 'ueh',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  });

  try {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const now = new Date();
      await db.doc('institutions/ueh').set({
        id: 'ueh', name: 'Đại học Kinh tế TP.HCM', shortName: 'UEH', monogram: 'UEH',
        emblemAccent: '#0F4C81', type: 'Đại học công lập', address: '59C Nguyễn Đình Chiểu',
        district: 'Quận 3', city: 'TP.HCM', lat: 10.782, lng: 106.695, hotline: '02838230082',
        accreditation: 'Bộ GD&ĐT', systemsOffered: ['Chính quy'], description: 'Cơ sở đào tạo công lập kiểm thử.',
        verified: true, createdAt: now, updatedAt: now,
      });
      await db.doc('institutions/other').set({
        id: 'other', name: 'Trường Đào Tạo Khác', shortName: 'OTHER', monogram: 'OT',
        emblemAccent: '#334155', type: 'Trung tâm đào tạo', address: '123 Đường Khác',
        district: 'Quận 1', city: 'TP.HCM', lat: 10.77, lng: 106.7, hotline: '02811112222',
        accreditation: 'Bộ GD&ĐT', systemsOffered: ['Chứng chỉ nghề'], description: 'Trường khác để kiểm tra chéo.',
        verified: true, createdAt: now, updatedAt: now,
      });
      await db.doc('userRoles/editor-1').set({
        uid: 'editor-1', email: 'ed@example.test', displayName: 'Editor',
        role: 'editor', managedInstitutionId: '', status: 'active', updatedBy: 'admin-1', updatedAt: now,
      });
      await db.doc('userRoles/mgr-ueh').set({
        uid: 'mgr-ueh', email: 'ueh@example.test', displayName: 'Quản lý UEH',
        role: 'school_manager', managedInstitutionId: 'ueh', status: 'active', updatedBy: 'admin-1', updatedAt: now,
      });
      await db.doc('userRoles/mgr-other').set({
        uid: 'mgr-other', email: 'other@example.test', displayName: 'Quản lý Trường Khác',
        role: 'school_manager', managedInstitutionId: 'other', status: 'active', updatedBy: 'admin-1', updatedAt: now,
      });
      await db.doc('users/learner-1').set({
        uid: 'learner-1', displayName: 'Học viên 1', email: 'hv1@example.test',
        savedCourseIds: [], preferredLocationId: '', createdAt: now, updatedAt: now,
      });
      await db.doc('courses/course-approved').set({ ...makeCoursePayload(), createdAt: now, updatedAt: now });
      await db.doc('courses/course-draft').set({ ...makeCoursePayload({ id: 'course-draft', approvalStatus: 'draft' }), createdAt: now, updatedAt: now });
      await db.doc('courses/course-paused').set({ ...makeCoursePayload({ id: 'course-paused', isPaused: true }), createdAt: now, updatedAt: now });
      await db.doc('courses/course-other').set({ ...makeCoursePayload({ id: 'course-other', institutionId: 'other' }), createdAt: now, updatedAt: now });
      await db.doc('registrations/reg-owned-by-1').set({ ...makeRegPayload(), createdAt: now, updatedAt: now });
      await db.doc('registrations/reg-cancelled-1').set({ ...makeRegPayload({ status: 'cancelled' }), createdAt: now, updatedAt: now });
      await db.doc('registrationInternalNotes/reg-owned-by-1').set({
        registrationId: 'reg-owned-by-1', institutionId: 'ueh',
        staffNote: 'Ghi chú nội bộ chỉ nhân sự xem', updatedBy: 'mgr-ueh', updatedAt: now,
      });
      await db.doc('auditLogs/log-1').set({
        entityType: 'course', entityId: 'course-approved', action: 'approve',
        actorUid: 'admin-1', actorRole: 'super_admin', createdAtIso: now.toISOString(),
      });
    });

    const guest = testEnv.unauthenticatedContext().firestore();
    const learner1 = testEnv.authenticatedContext('learner-1', { email_verified: true }).firestore();
    const learner2 = testEnv.authenticatedContext('learner-2', { email_verified: true }).firestore();
    const spoofed = testEnv.authenticatedContext('spoof', { email: 'tmn26101980@gmail.com', email_verified: false }).firestore();
    const editor = testEnv.authenticatedContext('editor-1', { email_verified: true }).firestore();
    const mgrUeh = testEnv.authenticatedContext('mgr-ueh', { email_verified: true }).firestore();
    const mgrOther = testEnv.authenticatedContext('mgr-other', { email_verified: true }).firestore();
    const admin = testEnv.authenticatedContext('admin-1', { email: 'tmn26101980@gmail.com', email_verified: true }).firestore();

    // Authorized writes must succeed, not merely deny adversarial writes.
    await assertSucceeds(editor.doc('courses/editor-valid').set(makeCoursePayload({ id: 'editor-valid' })));
    await assertSucceeds(editor.doc('courses/editor-valid').update({ title: 'Khóa học đã cập nhật', updatedAt: serverTimestamp() }));
    await assertSucceeds(mgrUeh.doc('courses/manager-valid').set(makeCoursePayload({
      id: 'manager-valid', createdBy: 'mgr-ueh', approvalStatus: 'pending',
    })));
    await assertSucceeds(mgrUeh.doc('courses/manager-valid').update({ title: 'Khóa học chờ duyệt cập nhật', updatedAt: serverTimestamp() }));
    await assertFails(mgrUeh.doc('courses/manager-valid').update({ approvalStatus: 'approved', updatedAt: serverTimestamp() }));
    await assertFails(editor.doc('courses/editor-valid').update({ title: 'x', updatedAt: serverTimestamp() }));
    await assertFails(editor.doc('courses/editor-valid').update({ unexpectedField: true, updatedAt: serverTimestamp() }));
    const { title: omittedTitle, ...missingRequiredCourse } = makeCoursePayload({ id: 'missing-required' });
    await assertFails(editor.doc('courses/missing-required').set(missingRequiredCourse));
    await assertFails(editor.doc('courses/invalid-flag').set(makeCoursePayload({ id: 'invalid-flag', windowConfirmed: 'yes' })));

    // Case 1: Self-assign super_admin
    await assertFails(learner1.doc('userRoles/learner-1').set({ uid: 'learner-1', email: 'h@e.test', displayName: 'H', role: 'super_admin', managedInstitutionId: '', status: 'active', updatedBy: 'learner-1', updatedAt: serverTimestamp() }));
    // Case 2: Spoofed unverified admin email
    await assertFails(spoofed.doc('userRoles/target').set({ uid: 'target', email: 't@e.test', displayName: 'T', role: 'super_admin', managedInstitutionId: '', status: 'active', updatedBy: 'spoof', updatedAt: serverTimestamp() }));
    // Case 3: Shadow field injection on user profile
    await assertFails(learner1.doc('users/learner-1').update({ role: 'super_admin', updatedAt: serverTimestamp() }));
    // Case 4: Cross-learner PII snooping
    await assertFails(learner2.doc('registrations/reg-owned-by-1').get());
    // Case 5: Cross-school registration list snooping
    await assertFails(mgrOther.collection('registrations').get());
    // Case 6: School manager self-approving course
    await assertFails(mgrUeh.doc('courses/c-new-ueh').set(makeCoursePayload({ id: 'c-new-ueh', institutionId: 'ueh', createdBy: 'mgr-ueh', approvalStatus: 'approved' })));
    // Case 7: Cross-school course hijacking
    await assertFails(mgrUeh.doc('courses/course-other').update({ title: 'Bị chiếm quyền', updatedAt: serverTimestamp() }));
    // Case 8: Orphaned course referencing missing institution
    await assertFails(editor.doc('courses/c-orphan').set(makeCoursePayload({ id: 'c-orphan', institutionId: 'nonexistent-school' })));
    // Case 9: Path ID poisoning
    await assertFails(editor.doc('courses/bad$id!injection').set(makeCoursePayload({ id: 'bad$id!injection' })));
    // Case 10: Staff note value poisoning in learner-readable registration
    await assertFails(mgrUeh.doc('registrations/reg-owned-by-1').update({ staffNote: 'Secret internal', updatedAt: serverTimestamp() }));
    // Case 11: Terminal state bypass on cancelled registration
    await assertFails(mgrUeh.doc('registrations/reg-cancelled-1').update({ status: 'new', updatedAt: serverTimestamp() }));
    // Case 12: Forged client timestamp & mismatched institution
    await assertFails(learner1.doc('registrations/reg-forged').set(makeRegPayload({ institutionId: 'other', createdAt: new Date(2020, 0, 1) })));
    // Case 13: Learner reading internal staff notes
    await assertFails(learner1.doc('registrationInternalNotes/reg-owned-by-1').get());
    // Case 14: Registering for draft or paused course
    await assertFails(learner1.doc('registrations/reg-draft').set(makeRegPayload({ courseId: 'course-draft' })));
    await assertFails(learner1.doc('registrations/reg-paused').set(makeRegPayload({ courseId: 'course-paused' })));
    // Case 15: Tampering/deleting append-only audit log
    await assertFails(admin.doc('auditLogs/log-1').update({ action: 'tampered' }));
    await assertFails(admin.doc('auditLogs/log-1').delete());
    // Case 16: Guest listing registrations
    await assertFails(guest.collection('registrations').get());

    // First-time learner path: reading NON-EXISTENT reg ID must FAIL, direct CREATE must SUCCEED
    await assertFails(learner1.doc('registrations/reg-first-time-001').get());
    await assertSucceeds(learner1.doc('registrations/reg-first-time-001').set(makeRegPayload({ idempotencyKey: 'first-time-001' })));
    // Two-session check: Learner 1 & UEH manager CAN read, other school manager CANNOT
    await assertSucceeds(learner1.doc('registrations/reg-first-time-001').get());
    await assertSucceeds(mgrUeh.doc('registrations/reg-first-time-001').get());
    await assertFails(mgrOther.doc('registrations/reg-first-time-001').get());

    // V5.0 checks: editorial_seed / unconfirmed window / full capacity hold rejected, waitlist allowed
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const now = new Date();
      await db.doc('courses/course-editorial').set({ ...makeCoursePayload({ id: 'course-editorial', dataSource: 'editorial_seed' }), createdAt: now, updatedAt: now });
      await db.doc('courses/course-full').set({ ...makeCoursePayload({ id: 'course-full', capacity: 1, activeHoldCount: 1, confirmedCount: 0 }), createdAt: now, updatedAt: now });
      await db.doc('childProfiles/child-p1').set({ id: 'child-p1', parentUid: 'learner-1', displayName: 'Bé An', updatedAt: now });
    });
    await assertFails(learner1.doc('registrations/reg-editorial').set(makeRegPayload({ courseId: 'course-editorial' })));
    await assertFails(learner1.doc('registrations/reg-full-hold').set(makeRegPayload({ courseId: 'course-full', intent: 'hold' })));
    await assertSucceeds(learner1.doc('registrations/reg-full-wait').set(makeRegPayload({ courseId: 'course-full', intent: 'waitlist' })));
    // Parent isolation & selective share revocation
    await assertFails(learner2.doc('childProfiles/child-p1').get());
    await assertSucceeds(learner1.doc('applicationShares/share-1').set({
      id: 'share-1', parentUid: 'learner-1', childProfileId: 'child-p1',
      institutionId: 'ueh', courseId: 'course-approved', status: 'active',
      fieldSnapshot: { displayName: 'Bé An' },
    }));
    await assertSucceeds(mgrUeh.doc('applicationShares/share-1').get());
    await assertFails(mgrOther.doc('applicationShares/share-1').get());
    await assertSucceeds(learner1.doc('applicationShares/share-1').update({ status: 'revoked' }));
    await assertFails(mgrUeh.doc('applicationShares/share-1').get());
    // Partner subscription billingActive MUST stay false
    await assertFails(admin.doc('partnerSubscriptions/ueh').set({ institutionId: 'ueh', tier: 'pro', status: 'sandbox', billingActive: true }));
    await assertSucceeds(admin.doc('partnerSubscriptions/ueh').set({ institutionId: 'ueh', tier: 'pro', status: 'sandbox', billingActive: false }));

    // V8.0 checks: Commercial activation flags strictly locked false
    await assertFails(admin.doc('featureFlags/commercial').set({ livePaymentsEnabled: false, subscriptionBillingEnabled: true }));
    await assertSucceeds(admin.doc('featureFlags/commercial').set({ livePaymentsEnabled: false, subscriptionBillingEnabled: false, commissionEnabled: false, leadBillingEnabled: false }));

    // V8.0 checks: Partner onboarding cannot self-approve or link institutionId from client
    await assertFails(learner1.doc('partnerApplications/app-self').set({ ownerUid: 'learner-1', organizationName: 'Fake Center', verificationStatus: 'verified' }));
    await assertFails(learner1.doc('partnerApplications/app-link').set({ ownerUid: 'learner-1', organizationName: 'Fake Center', verificationStatus: 'pending_review', linkedInstitutionId: 'ueh' }));
    await assertSucceeds(learner1.doc('partnerApplications/app-ok').set({ ownerUid: 'learner-1', organizationName: 'Trung tâm Hợp lệ', verificationStatus: 'pending_review' }));
    await assertFails(learner1.doc('partnerApplications/app-ok').update({ verificationStatus: 'workspace_active' }));
    await assertFails(learner2.doc('partnerApplications/app-ok').get());
    await assertSucceeds(admin.doc('partnerApplications/app-ok').update({ verificationStatus: 'verified', linkedInstitutionId: 'ueh' }));

    // V8.0 checks: RFQ public metadata vs segregated private contact consent gate
    await assertSucceeds(learner1.doc('educationRequests/rfq-1').set({ ownerUid: 'learner-1', title: 'Tìm khóa học lái xe B2 tại HCM', contactConsentShared: true, status: 'open' }));
    await assertSucceeds(learner1.doc('requestPrivateContacts/rfq-1').set({ requestId: 'rfq-1', ownerUid: 'learner-1', contactConsentShared: true, consentedPartnerIds: [] }));
    await assertSucceeds(mgrUeh.doc('educationRequests/rfq-1').get());
    await assertFails(mgrUeh.doc('requestPrivateContacts/rfq-1').get());
    await assertSucceeds(learner1.doc('requestPrivateContacts/rfq-1').update({ consentedPartnerIds: ['ueh'] }));
    await assertSucceeds(mgrUeh.doc('requestPrivateContacts/rfq-1').get());
    await assertFails(mgrOther.doc('requestPrivateContacts/rfq-1').get());

    // V8.0 checks: Cross-partner proposal isolation & learner response only
    await assertSucceeds(mgrUeh.doc('educationProposals/prop-1').set({ requestId: 'rfq-1', requestOwnerUid: 'learner-1', partnerId: 'ueh', tuitionVnd: 12000000, status: 'submitted' }));
    await assertFails(mgrOther.doc('educationProposals/prop-1').get());
    await assertFails(mgrOther.doc('educationProposals/prop-1').update({ status: 'accepted' }));
    await assertSucceeds(learner1.doc('educationProposals/prop-1').get());
    await assertSucceeds(learner1.doc('educationProposals/prop-1').update({ status: 'accepted', learnerFeedbackNote: 'Đồng ý lịch tối', updatedAtIso: '2026-12-22T00:00:00Z' }));

    // V8.1 checks: Booking engine owner isolation, no learner self-confirm, immutable resource lock guard
    await assertSucceeds(learner1.doc('educationBookings/bk-1').set({ ownerUid: 'learner-1', institutionId: 'ueh', status: 'requested', seatsRequested: 1 }));
    await assertFails(learner1.doc('educationBookings/bk-1').update({ status: 'confirmed' }));
    await assertFails(mgrOther.doc('educationBookings/bk-1').get());
    await assertSucceeds(mgrUeh.doc('educationBookings/bk-1').update({ status: 'confirmed' }));
    await assertSucceeds(learner1.doc('resourceLocks/lock-1').set({
      lockId: 'lock-1',
      ownerUid: 'learner-1',
      institutionId: 'ueh',
      resourceType: 'driving_vehicle',
      resourceId: 'xe-01',
      date: '2026-12-28',
      status: 'held',
    }));
    await assertFails(learner2.doc('resourceLocks/lock-1').set({
      lockId: 'lock-1',
      ownerUid: 'learner-2',
      institutionId: 'ueh',
      resourceType: 'driving_vehicle',
      resourceId: 'xe-01',
      date: '2026-12-28',
      status: 'held',
    }));
    await assertFails(learner1.doc('resourceLocks/lock-1').update({
      institutionId: 'other',
      status: 'released',
    }));
    await assertSucceeds(learner1.doc('resourceLocks/lock-1').update({ status: 'released' }));

    // V8.1 checks: Consent revoke blocks partner from reading private contact again
    await assertSucceeds(learner1.doc('requestPrivateContacts/rfq-1').update({ contactConsentShared: false, consentedPartnerIds: [] }));
    await assertFails(mgrUeh.doc('requestPrivateContacts/rfq-1').get());
    await assertFails(learner1.doc('requestPrivateContacts/rfq-1').update({ contactConsentShared: 'yes' }));

    // V8.1 checks: Role escalation & partner impersonation blocked
    await assertFails(learner1.doc('userRoles/learner-1').set({ role: 'super_admin' }));
    await assertFails(mgrUeh.doc('educationProposals/prop-impersonate').set({
      requestId: 'rfq-1', requestOwnerUid: 'learner-1', partnerId: 'other', tuitionVnd: 1000000, status: 'submitted',
    }));

    // V8.1 checks: School manager cannot self-verify scholarship/open-day opportunity
    await assertFails(mgrUeh.doc('educationOpportunities/opp-self-verify').set({
      title: 'Học bổng thử nghiệm', institutionId: 'ueh', verificationStatus: 'verified',
    }));
    await assertSucceeds(mgrUeh.doc('educationOpportunities/opp-pending').set({
      title: 'Open Day UEH', institutionId: 'ueh', verificationStatus: 'unverified',
    }));
    await assertSucceeds(editor.doc('educationOpportunities/opp-pending').update({
      verificationStatus: 'verified',
    }));

    // V8.0 checks: Learning Wallet owner isolation
    await assertSucceeds(learner1.doc('learningWalletItems/wal-1').set({ ownerUid: 'learner-1', amountVnd: 5000000 }));
    await assertFails(learner2.doc('learningWalletItems/wal-1').get());

    // V12.0 checks: drivingPracticeBookings immutable bookingKind, official delete block, cancel_requested, tenant school_manager
    await assertSucceeds(learner1.doc('drivingPracticeBookings/dp-self-1').set({
      ownerUid: 'learner-1', licenseCode: 'B', hours: 2, bookingKind: 'self_plan', status: 'scheduled',
    }));
    await assertSucceeds(learner1.doc('drivingPracticeBookings/dp-self-1').update({
      ownerUid: 'learner-1', hours: 2, bookingKind: 'self_plan', status: 'completed',
    }));
    await assertSucceeds(learner1.doc('drivingPracticeBookings/dp-self-1').delete());

    await assertSucceeds(learner1.doc('drivingPracticeBookings/dp-req-1').set({
      ownerUid: 'learner-1', institutionId: 'ueh', licenseCode: 'B', hours: 2, bookingKind: 'booking_request', status: 'scheduled',
    }));
    // Learner CANNOT tamper bookingKind to bypass official rules
    await assertFails(learner1.doc('drivingPracticeBookings/dp-req-1').update({
      ownerUid: 'learner-1', institutionId: 'ueh', hours: 2, bookingKind: 'self_plan', status: 'completed',
    }));
    // Learner CANNOT directly complete or directly cancel or delete official booking
    await assertFails(learner1.doc('drivingPracticeBookings/dp-req-1').update({
      ownerUid: 'learner-1', institutionId: 'ueh', hours: 2, bookingKind: 'booking_request', status: 'completed',
    }));
    await assertFails(learner1.doc('drivingPracticeBookings/dp-req-1').update({
      ownerUid: 'learner-1', institutionId: 'ueh', hours: 2, bookingKind: 'booking_request', status: 'cancelled',
    }));
    await assertFails(learner1.doc('drivingPracticeBookings/dp-req-1').delete());
    // Learner cannot submit cancellation without the matching authenticated actor UID.
    const cancelRequest = {
      ownerUid: 'learner-1', institutionId: 'ueh', hours: 2,
      bookingKind: 'booking_request', status: 'cancel_requested',
    };
    await assertFails(learner1.doc('drivingPracticeBookings/dp-req-1').update(cancelRequest));
    await assertFails(learner1.doc('drivingPracticeBookings/dp-req-1').update({
      ...cancelRequest, cancelRequestedByUid: 'learner-2',
    }));
    // Match the actual DrivingAcademyHub cancellation payload and keep the actor guard intact.
    await assertSucceeds(learner1.doc('drivingPracticeBookings/dp-req-1').update({
      ...cancelRequest, cancelRequestedByUid: 'learner-1', cancelRequestedAtIso: new Date().toISOString(),
    }));
    // Cross-tenant school_manager CANNOT read/update UEH booking
    await assertFails(mgrOther.doc('drivingPracticeBookings/dp-req-1').get());
    await assertFails(mgrOther.doc('drivingPracticeBookings/dp-req-1').update({
      ownerUid: 'learner-1', institutionId: 'ueh', bookingKind: 'center_confirmed', status: 'cancelled',
    }));
    // Same-tenant school_manager CAN confirm/cancel/complete UEH booking
    await assertSucceeds(mgrUeh.doc('drivingPracticeBookings/dp-req-1').get());
    await assertSucceeds(mgrUeh.doc('drivingPracticeBookings/dp-req-1').update({
      ownerUid: 'learner-1', institutionId: 'ueh', bookingKind: 'center_confirmed', status: 'cancelled',
    }));
  } finally {
    await testEnv.cleanup();
  }
});
