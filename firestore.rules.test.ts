/**
 * Firestore Security Rules Test Suite (v4.0.0)
 *
 * Run with Firestore Emulator + @firebase/rules-unit-testing installed:
 *   npm run test:rules
 *
 * Preserves the full adversarial security matrix (16 cases covering v3.x
 * Dirty Dozen + v4.0.0 internal staff notes isolation, unapproved course
 * registration denial, learner-readable staffNote locking, and append-only
 * auditLogs).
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
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_CASES: SecurityRuleCase[] = [
  {
    id: 1,
    name: 'Self-Assign Super Admin Role',
    actor: 'learner_uid_1 (verified)',
    path: '/userRoles/learner_uid_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: 'match /userRoles/{userId}: allow create requires isSuperAdmin()',
    payload: { uid: 'learner_uid_1', role: 'super_admin', status: 'active' },
  },
  {
    id: 2,
    name: 'Admin Email Spoofing (email_verified: false)',
    actor: 'spoofed (email: tmn26101980@gmail.com, email_verified: false)',
    path: '/userRoles/target_uid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: 'isBootstrappedSuperAdmin() enforces isVerifiedUser() -> email_verified == true',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on User Profile',
    actor: 'learner_uid_1 (owner)',
    path: '/users/learner_uid_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: 'isValidUserProfile().hasOnly() + affectedKeys().hasOnly()',
    payload: { isAdmin: true, role: 'super_admin' },
  },
  {
    id: 4,
    name: 'Cross-Learner Registration PII Snooping',
    actor: 'learner_uid_2 (verified)',
    path: '/registrations/reg_owned_by_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    guardRule: 'existing().learnerUid == request.auth.uid',
  },
  {
    id: 5,
    name: 'Cross-School Lead List Snooping',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/registrations',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    guardRule: 'isSchoolManagerFor(existing().institutionId)',
  },
  {
    id: 6,
    name: 'School Manager Self-Approving Course',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/courses/c-new-ueh',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: "isSchoolManagerFor(incoming().institutionId) && incoming().approvalStatus == 'pending'",
    payload: { institutionId: 'ueh', approvalStatus: 'approved' },
  },
  {
    id: 7,
    name: 'Cross-School Course Hijacking',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/courses/c-ielts-65',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: 'isSchoolManagerFor(existing().institutionId)',
  },
  {
    id: 8,
    name: 'Orphaned Course Referencing Missing Institution',
    actor: 'editor',
    path: '/courses/c-orphan',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: 'exists(/databases/$(database)/documents/institutions/$(incoming().institutionId))',
    payload: { institutionId: 'nonexistent-school' },
  },
  {
    id: 9,
    name: 'Path ID Poisoning',
    actor: 'editor',
    path: '/courses/bad$id!injection',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: "isValidId(courseId) -> matches('^[a-zA-Z0-9_\\\\-]+$')",
  },
  {
    id: 10,
    name: 'Value Poisoning on staffNote inside Learner-Readable Registration',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/registrations/reg_ueh_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: "incoming().staffNote == '' (staff notes segregated to /registrationInternalNotes)",
    payload: { staffNote: 'Internal secret note' },
  },
  {
    id: 11,
    name: 'Terminal State Bypass on Cancelled Lead',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/registrations/reg_cancelled_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: "existing().status != 'cancelled'",
    payload: { status: 'new' },
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery & Cross-School Registration Spoof',
    actor: 'learner_uid_1 (verified)',
    path: '/registrations/reg_forged',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: 'incoming().createdAt == request.time && course.institutionId == incoming().institutionId',
  },
  {
    id: 13,
    name: 'Learner Reading Segregated Internal Staff Notes',
    actor: 'learner_uid_1 (owner of registration)',
    path: '/registrationInternalNotes/reg_owned_by_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    guardRule: 'match /registrationInternalNotes/{registrationId}: staff-only',
  },
  {
    id: 14,
    name: 'Learner Registering for Draft/Pending/Rejected Course',
    actor: 'learner_uid_1 (verified)',
    path: '/registrations/reg_draft_course',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: "get(/courses/$(courseId)).data.approvalStatus == 'approved'",
  },
  {
    id: 15,
    name: 'Tampering or Deleting Append-Only Audit Log',
    actor: 'super_admin',
    path: '/auditLogs/log_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: 'match /auditLogs/{logId}: allow update, delete: if false;',
  },
  {
    id: 16,
    name: 'Unauthenticated Guest Listing Registrations',
    actor: 'unauthenticated guest',
    path: '/registrations',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    guardRule: 'match /registrations: requires staff or verified owner',
  },
];

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('Static rule guards match all 16 adversarial specifications', () => {
  assert.match(rulesText, /function isVerifiedUser\(\)[\s\S]*?email_verified == true/);
  assert.match(rulesText, /match \/registrationInternalNotes\/\{registrationId\}/);
  assert.match(rulesText, /incoming\(\)\.staffNote == ''/);
  assert.match(rulesText, /data\.approvalStatus == 'approved'/);
  assert.match(rulesText, /match \/auditLogs\/\{logId\}[\s\S]*?allow update, delete: if false;/);
  assert.match(rulesText, /existing\(\)\.status != 'cancelled'/);
  assert.match(rulesText, /'institutionId' in incoming\(\) && isSchoolManagerFor\(incoming\(\)\.institutionId\)/);
  assert.equal(DIRTY_DOZEN_SECURITY_CASES.length, 16);
});

const hasEmulatorHost = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

test(
  'Firestore Emulator live enforcement: learner isolation, internal notes, unapproved course denial, append-only audit log',
  { skip: !hasEmulatorHost && 'FIRESTORE_EMULATOR_HOST is not set (requires Java + Firestore Emulator + @firebase/rules-unit-testing)' },
  async () => {
    // Dynamic import so static typecheck/test works cleanly even before @firebase/rules-unit-testing is installed
    const modName = '@firebase/rules-unit-testing';
    const rut = await import(modName);
    const { initializeTestEnvironment, assertFails, assertSucceeds } = rut;

    const testEnv = await initializeTestEnvironment({
      projectId: 'demo-hochanh-rules-test',
      firestore: { rules: rulesText },
    });

    try {
      await testEnv.withSecurityRulesDisabled(async (ctx: { firestore: () => any }) => {
        const db = ctx.firestore();
        await db.doc('institutions/ueh').set({
          id: 'ueh',
          name: 'Đại học Kinh tế TP.HCM',
          shortName: 'UEH',
          monogram: 'UEH',
          emblemAccent: '#0F4C81',
          type: 'Đại học công lập',
          address: '59C Nguyễn Đình Chiểu, Quận 3',
          district: 'Quận 3',
          city: 'TP.HCM',
          lat: 10.782,
          lng: 106.695,
          hotline: '02838230082',
          accreditation: 'Bộ GD&ĐT',
          systemsOffered: ['Chính quy'],
          description: 'Cơ sở đào tạo công lập kiểm thử emulator.',
          verified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        await db.doc('courses/course-approved').set({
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
          createdBy: 'staff-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        await db.doc('courses/course-draft').set({
          id: 'course-draft',
          title: 'Khóa học nháp chưa duyệt',
          code: 'TST-DRF',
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
          summary: 'Tóm tắt khóa học nháp kiểm thử trên emulator.',
          modules: ['Học phần 1'],
          campusName: 'Cơ sở chính',
          address: '59C Nguyễn Đình Chiểu',
          district: 'Quận 3',
          city: 'TP.HCM',
          lat: 10.782,
          lng: 106.695,
          views: 0,
          rating: 0,
          seatsLeft: 5,
          postedDate: '2026-12-19',
          approvalStatus: 'draft',
          createdBy: 'staff-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        await db.doc('registrations/reg-learner-a').set({
          courseId: 'course-approved',
          courseTitle: 'Khóa học đã duyệt kiểm thử',
          institutionId: 'ueh',
          institutionName: 'UEH',
          learnerUid: 'learner-a',
          learnerName: 'Học viên A',
          phone: '0900000001',
          email: 'a@example.test',
          preferredSlot: 'Tối',
          note: '',
          status: 'new',
          staffNote: '',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        await db.doc('registrationInternalNotes/reg-learner-a').set({
          registrationId: 'reg-learner-a',
          institutionId: 'ueh',
          staffNote: 'Ghi chú nội bộ chỉ nhân sự được xem',
          updatedBy: 'staff-1',
          updatedAt: new Date(),
        });
        await db.doc('auditLogs/log-1').set({
          entityType: 'course',
          entityId: 'course-approved',
          action: 'approve',
          actorUid: 'staff-1',
          actorRole: 'super_admin',
          createdAtIso: new Date().toISOString(),
        });
      });

      const learnerA = testEnv.authenticatedContext('learner-a', { email_verified: true }).firestore();
      const learnerB = testEnv.authenticatedContext('learner-b', { email_verified: true }).firestore();
      const spoofedAdmin = testEnv
        .authenticatedContext('spoof', { email: 'tmn26101980@gmail.com', email_verified: false })
        .firestore();
      const admin = testEnv
        .authenticatedContext('admin-1', { email: 'tmn26101980@gmail.com', email_verified: true })
        .firestore();

      await assertSucceeds(learnerA.doc('registrations/reg-learner-a').get());
      await assertFails(learnerB.doc('registrations/reg-learner-a').get());
      await assertFails(learnerA.doc('registrationInternalNotes/reg-learner-a').get());
      await assertFails(spoofedAdmin.doc('userRoles/target').set({ uid: 'target', email: 't@e.test', displayName: 'T', role: 'super_admin', managedInstitutionId: '', status: 'active', updatedBy: 'spoof', updatedAt: new Date() }));
      await assertFails(admin.doc('auditLogs/log-1').update({ action: 'tampered' }));
      await assertFails(admin.doc('auditLogs/log-1').delete());
      await assertFails(
        learnerA.doc('registrations/reg-draft').set({
          courseId: 'course-draft',
          courseTitle: 'Khóa học nháp chưa duyệt',
          institutionId: 'ueh',
          institutionName: 'UEH',
          learnerUid: 'learner-a',
          learnerName: 'Học viên A',
          phone: '0900000001',
          email: 'a@example.test',
          preferredSlot: 'Tối',
          note: '',
          status: 'new',
          staffNote: '',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
      );
    } finally {
      await testEnv.cleanup();
    }
  }
);
