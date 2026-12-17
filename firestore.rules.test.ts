/**
 * Security Rules Specification Verification Matrix (Dirty Dozen Payloads)
 * Covers all 12 adversarial cases documented in security_spec.md against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  guardRule: string;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Assign Super Admin Role',
    actor: 'learner_uid_1 (verified)',
    path: '/userRoles/learner_uid_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    guardRule: 'match /userRoles/{userId}: allow create requires isSuperAdmin()',
    payload: {
      uid: 'learner_uid_1',
      role: 'super_admin',
      status: 'active',
    },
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
    name: 'Value Poisoning on Whitelisted staffNote',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/registrations/reg_ueh_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: 'isValidRegistration(incoming()) checks staffNote.size() <= 400',
    payload: { staffNote: 'x'.repeat(5000) },
  },
  {
    id: 11,
    name: 'Terminal State Bypass on Enrolled Lead',
    actor: 'school_manager (managedInstitutionId: ueh)',
    path: '/registrations/reg_enrolled_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    guardRule: "!(existing().status in ['enrolled', 'cancelled'])",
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
];
