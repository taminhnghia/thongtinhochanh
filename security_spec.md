# Security Specification & Payload-First TDD (`ThôngTinHọcHành`)

## 1. Data Invariants & Relationship Mapping

1. **Master RBAC Authority (`/userRoles/{uid}`)**:
   - Roles are strictly stored in `/userRoles/{uid}` (never inside `/users/{uid}` and never trusted from client claims).
   - Bootstrapped Super Admin is `tmn26101980@gmail.com` with `request.auth.token.email_verified == true`.
   - Only `super_admin` may create, update, or delete documents in `/userRoles/{uid}`.
2. **PII Isolation (`/users/{uid}` and `/registrations/{id}`)**:
   - `/users/{uid}` is readable/writable ONLY by `uid == request.auth.uid` or `super_admin`.
   - `/registrations/{id}` contains learner phone/email PII and is readable ONLY by the owning `learnerUid`, the `school_manager` explicitly assigned to `resource.data.institutionId`, `editor`, or `super_admin`.
3. **Institution Ownership & Moderation Workflow (`/institutions/{id}` & `/courses/{id}`)**:
   - A `school_manager` can only edit their assigned `managedInstitutionId` and can only submit courses for that exact `institutionId` starting in `approvalStatus == 'pending'`.
   - Public visitors can only read courses where `approvalStatus == 'approved'`.
   - Every course creation verifies parent institution existence via `exists(/databases/$(database)/documents/institutions/$(incoming().institutionId))`.
4. **Terminal State Locking & Immutability**:
   - Registration status `'enrolled'` and `'cancelled'` are terminal; once reached, only `super_admin` may modify the record.
   - `createdAt`, `createdBy`, `learnerUid`, `courseId`, and `institutionId` are immutable after creation.
   - All `createdAt` / `updatedAt` timestamps must strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Privilege Escalation (Self-Assign Admin)**: Learner attempts `setDoc('/userRoles/learner1', { role: 'super_admin', ... })` -> MUST return `PERMISSION_DENIED`.
2. **Email Spoofing**: Unverified token (`email: 'tmn26101980@gmail.com', email_verified: false`) attempts admin write -> MUST return `PERMISSION_DENIED`.
3. **Shadow Field Injection on User Profile**: Owner updates `/users/u1` adding `isAdmin: true` -> MUST return `PERMISSION_DENIED`.
4. **PII Snooping Across Learners**: Authenticated `learner2` calls `get('/registrations/reg1')` owned by `learner1` -> MUST return `PERMISSION_DENIED`.
5. **Cross-School Lead Snooping**: `school_manager` for `ueh` calls `list('/registrations')` with `where('institutionId', '==', 'vus-q1')` -> MUST return `PERMISSION_DENIED`.
6. **Self-Approving Course by School Manager**: `school_manager` for `ueh` creates `/courses/c1` with `approvalStatus: 'approved'` -> MUST return `PERMISSION_DENIED`.
7. **Cross-School Course Hijacking**: `school_manager` for `ueh` attempts to update `/courses/c_vus` belonging to `vus-q1` -> MUST return `PERMISSION_DENIED`.
8. **Orphaned Course Injection**: `school_manager` creates `/courses/c_bad` referencing non-existent `institutionId: 'fake-school'` -> MUST return `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Attacker creates `/courses/bad$id!with*invalid#chars` or 200-char ID -> MUST return `PERMISSION_DENIED`.
10. **Value Poisoning on Whitelisted Update Field**: `school_manager` updates `staffNote` on registration with a 5,000-character string or numeric type -> MUST return `PERMISSION_DENIED`.
11. **Terminal State Bypass**: `school_manager` attempts to change a registration whose `status` is already `'enrolled'` back to `'new'` -> MUST return `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Authenticated user creates `/registrations/r9` with a forged past `createdAt` instead of `serverTimestamp()` -> MUST return `PERMISSION_DENIED`.
