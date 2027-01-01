import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const SUPABASE_DIR = join(process.cwd(), 'supabase');
const MIGRATIONS = [
  'migrations/20261229000001_v17_core_schema.sql',
  'migrations/20261229000002_v17_rls_and_functions.sql',
  'migrations/20261229000003_v17_storage_buckets_policies.sql',
  'migrations/20261231000001_v17_rc2_security_hardening.sql',
];
const ROLLBACK = 'rollback/20261229000000_v17_rollback_down.sql';

// Minimal Supabase auth/storage/roles shim so real PostgreSQL 16 (PGlite) runs the exact migrations unmodified.
const SUPABASE_SHIM_SQL = `
  CREATE SCHEMA IF NOT EXISTS auth;
  CREATE SCHEMA IF NOT EXISTS storage;

  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
  END $$;

  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
  GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;

  CREATE TABLE IF NOT EXISTS auth.users (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE,
    email_confirmed_at TIMESTAMPTZ,
    raw_user_meta_data JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID
  LANGUAGE sql STABLE AS $$
    SELECT NULLIF(
      COALESCE(
        NULLIF(current_setting('request.jwt.claim.sub', TRUE), ''),
        NULLIF(current_setting('request.jwt.claims', TRUE), '')::jsonb ->> 'sub'
      ),
      ''
    )::uuid;
  $$;

  CREATE OR REPLACE FUNCTION auth.role() RETURNS TEXT
  LANGUAGE sql STABLE AS $$
    SELECT COALESCE(
      NULLIF(current_setting('request.jwt.claim.role', TRUE), ''),
      NULLIF(current_setting('request.jwt.claims', TRUE), '')::jsonb ->> 'role',
      current_user
    );
  $$;

  CREATE TABLE IF NOT EXISTS storage.buckets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    public BOOLEAN DEFAULT FALSE,
    file_size_limit BIGINT,
    allowed_mime_types TEXT[]
  );

  CREATE TABLE IF NOT EXISTS storage.objects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bucket_id TEXT NOT NULL REFERENCES storage.buckets(id),
    name TEXT NOT NULL,
    owner UUID,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

  CREATE OR REPLACE FUNCTION storage.foldername(name TEXT) RETURNS TEXT[]
  LANGUAGE sql IMMUTABLE AS $$
    SELECT string_to_array(name, '/');
  $$;

  -- Simulate Supabase default broad grants BEFORE our RC2 hardening migration runs
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE storage.objects TO authenticated;
  GRANT SELECT ON TABLE storage.objects TO anon;
`;

const USERS = {
  unverifiedOwner: '00000000-0000-4000-8000-000000000001',
  learnerA: '00000000-0000-4000-8000-000000000002',
  learnerB: '00000000-0000-4000-8000-000000000003',
  managerA: '00000000-0000-4000-8000-000000000004',
  managerB: '00000000-0000-4000-8000-000000000005',
  editor: '00000000-0000-4000-8000-000000000006',
  superAdmin: '00000000-0000-4000-8000-000000000007',
};

async function createSeededDb(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_SHIM_SQL);
  for (const rel of MIGRATIONS) {
    const rawSql = readFileSync(join(SUPABASE_DIR, rel), 'utf8');
    // PostgreSQL 14+ has built-in gen_random_uuid(); embedded PGlite does not ship optional pgcrypto.
    const sql = rawSql.replace(/CREATE\s+EXTENSION\s+IF\s+NOT\s+EXISTS\s+"pgcrypto";/gi, '');
    await db.exec(sql);
  }
  // Ensure default roles get granted table privileges that RLS & RC2 REVOKE matrix then govern
  await db.exec(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
      public.profiles, public.user_roles, public.education_categories, public.institutions,
      public.courses, public.registrations, public.registration_internal_notes,
      public.editorial_posts, public.course_reviews, public.child_profiles,
      public.application_shares, public.partner_applications, public.partner_subscriptions,
      public.education_bookings, public.resource_locks, public.driving_practice_bookings,
      public.education_requests, public.request_private_contacts, public.education_proposals,
      public.learning_passports, public.learning_wallet_items, public.verification_records,
      public.feature_flags, public.education_opportunities, public.payment_orders,
      public.payment_webhook_events, public.storage_assets, public.audit_logs
    TO authenticated;
  `);
  // Re-run Migration 004 AFTER default authenticated grants to test exact least-privilege state
  await db.exec(readFileSync(join(SUPABASE_DIR, MIGRATIONS[3]), 'utf8'));

  // Insert test users into auth.users (triggers handle_new_auth_user -> default 'learner')
  await db.exec(`
    INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data) VALUES
      ('${USERS.unverifiedOwner}', 'taminhnghia.com@gmail.com', NULL, '{"full_name":"Unverified Owner"}'),
      ('${USERS.learnerA}', 'learner.a@example.com', NOW(), '{"full_name":"Learner A"}'),
      ('${USERS.learnerB}', 'learner.b@example.com', NOW(), '{"full_name":"Learner B"}'),
      ('${USERS.managerA}', 'manager.a@example.com', NOW(), '{"full_name":"Manager A"}'),
      ('${USERS.managerB}', 'manager.b@example.com', NOW(), '{"full_name":"Manager B"}'),
      ('${USERS.editor}', 'editor@example.com', NOW(), '{"full_name":"Editor"}');
  `);

  // Promote managerA, managerB, editor via privileged SQL (simulating server admin)
  await db.exec(`
    INSERT INTO public.institutions (id, name, short_name, monogram, type, address, district, city, lat, lng, hotline, description, verified, verification_status, source_url)
    VALUES
      ('inst-a', 'Học viện Alpha', 'Alpha', 'AL', 'Trung tâm đào tạo', '01 Đường A', 'Quận 1', 'TP.HCM', 10.77, 106.70, '0281111111', 'Cơ sở đào tạo kiểm thử A', FALSE, 'unverified', NULL),
      ('inst-b', 'Học viện Beta', 'Beta', 'BT', 'Trung tâm đào tạo', '02 Đường B', 'Quận 3', 'TP.HCM', 10.78, 106.69, '0282222222', 'Cơ sở đào tạo kiểm thử B', TRUE, 'verified', 'https://beta.example.com');

    UPDATE public.user_roles SET role = 'school_manager', managed_institution_id = 'inst-a' WHERE user_id = '${USERS.managerA}';
    UPDATE public.user_roles SET role = 'school_manager', managed_institution_id = 'inst-b' WHERE user_id = '${USERS.managerB}';
    UPDATE public.user_roles SET role = 'editor' WHERE user_id = '${USERS.editor}';

    INSERT INTO public.courses (
      id, code, institution_id, category_id, title, program_type, training_system,
      start_date, schedule_text, time_slot, duration, summary, lat, lng,
      approval_status, verification_status, source_url, is_hidden, is_deleted
    ) VALUES
      ('course-a-approved', 'CA01', 'inst-a', 'HH08', 'Khóa học Alpha đã duyệt', 'ky-nang', 'Bồi dưỡng kỹ năng', '2027-02-01', 'Tối T2-T4', 'Tối', '4 tuần', 'Mô tả khóa học Alpha đã duyệt đầy đủ', 10.77, 106.70, 'approved', 'verified', 'https://alpha.example.com/c1', FALSE, FALSE),
      ('course-a-pending', 'CA02', 'inst-a', 'HH08', 'Khóa học Alpha chờ duyệt', 'ky-nang', 'Bồi dưỡng kỹ năng', '2027-02-15', 'Sáng T7', 'Cuối tuần', '4 tuần', 'Mô tả khóa học Alpha đang chờ kiểm duyệt', 10.77, 106.70, 'pending', 'unverified', NULL, FALSE, FALSE),
      ('course-b-approved', 'CB01', 'inst-b', 'HH08', 'Khóa học Beta đã duyệt', 'ky-nang', 'Bồi dưỡng kỹ năng', '2027-03-01', 'Tối T3-T5', 'Tối', '6 tuần', 'Mô tả khóa học Beta đã duyệt đầy đủ', 10.78, 106.69, 'approved', 'verified', 'https://beta.example.com/c1', FALSE, FALSE);

    INSERT INTO public.registrations (id, idempotency_key, user_id, course_id, institution_id, learner_name, phone, email, status)
    VALUES
      ('reg-a-confirmed', 'idem-a-1', '${USERS.learnerA}', 'course-a-approved', 'inst-a', 'Learner A', '0901000001', 'learner.a@example.com', 'confirmed'),
      ('reg-b-submitted', 'idem-b-1', '${USERS.learnerB}', 'course-b-approved', 'inst-b', 'Learner B', '0901000002', 'learner.b@example.com', 'submitted');

    INSERT INTO public.education_requests (id, request_code, owner_uid, request_kind, title, category_id, location_city, delivery_format, contact_consent_shared)
    VALUES
      ('req-private-no-consent', 'RFQ-01', '${USERS.learnerA}', 'group', 'Cần lớp tiếng Anh nội bộ', 'HH05', 'TP.HCM', 'offline', FALSE),
      ('req-private-consent-a', 'RFQ-02', '${USERS.learnerA}', 'group', 'Cần lớp Excel nâng cao', 'HH08', 'TP.HCM', 'online', TRUE);

    INSERT INTO public.request_private_contacts (request_id, owner_uid, contact_consent_shared, contact_name, contact_phone, contact_email, consented_partner_ids)
    VALUES
      ('req-private-no-consent', '${USERS.learnerA}', FALSE, 'Learner A', '0909999991', 'secret.a1@example.com', ARRAY['', 'inst-a']),
      ('req-private-consent-a', '${USERS.learnerA}', TRUE, 'Learner A', '0909999992', 'secret.a2@example.com', ARRAY['inst-a']);

    INSERT INTO public.child_profiles (id, parent_uids, display_name, birth_year)
    VALUES ('child-b-1', ARRAY['${USERS.learnerB}'::uuid], 'Bé B', 2015);

    INSERT INTO public.education_bookings (id, booking_code, owner_uid, institution_id, institution_name, booking_type, resource_type, resource_id, booking_date, time_slot, status)
    VALUES ('bk-b-1', 'BK-B1', '${USERS.learnerB}', 'inst-b', 'Học viện Beta', 'practice', 'vehicle', 'car-1', '2027-02-10', '08:00-09:00', 'requested');

    INSERT INTO public.payment_orders (order_code, idempotency_key, user_id, expected_amount_vnd, state)
    VALUES (9017009, 'pay-idem-9', '${USERS.learnerA}', 500000, 'PENDING');
  `);

  return db;
}

async function asRole<T>(
  db: PGlite,
  role: 'anon' | 'authenticated' | 'service_role',
  uid: string | null,
  fn: () => Promise<T>
): Promise<T> {
  await db.exec('BEGIN;');
  try {
    await db.exec(`SET LOCAL ROLE ${role};`);
    if (uid) {
      await db.exec(`
        SELECT set_config('request.jwt.claim.sub', '${uid}', TRUE);
        SELECT set_config('request.jwt.claim.role', '${role}', TRUE);
        SELECT set_config('request.jwt.claims', '{"sub":"${uid}","role":"${role}"}', TRUE);
      `);
    } else {
      await db.exec(`
        SELECT set_config('request.jwt.claim.sub', '', TRUE);
        SELECT set_config('request.jwt.claim.role', '${role}', TRUE);
        SELECT set_config('request.jwt.claims', '{"role":"${role}"}', TRUE);
      `);
    }
    const result = await fn();
    await db.exec('COMMIT;');
    return result;
  } catch (err) {
    await db.exec('ROLLBACK;');
    throw err;
  }
}

test('Supabase PostgreSQL V17 RC2 real RLS, triggers, Storage, Data API grants & RPC enforcement for all 5 roles', async () => {
  const db = await createSeededDb();
  try {
    // =========================================================================
    // 1. ANONYMOUS ROLE — Zero PII leak, public catalog only, zero privileged RPC
    // =========================================================================
    const anonCourses = await asRole(db, 'anon', null, () =>
      db.query<{ id: string }>(`SELECT id FROM public.courses ORDER BY id`)
    );
    assert.deepEqual(
      anonCourses.rows.map((r) => r.id),
      ['course-a-approved', 'course-b-approved'],
      'anon must only see approved non-hidden courses'
    );

    const piiTables = [
      'profiles',
      'user_roles',
      'super_admin_bootstrap',
      'registrations',
      'registration_internal_notes',
      'course_reviews',
      'request_private_contacts',
      'partner_applications',
      'education_bookings',
      'driving_practice_bookings',
      'child_profiles',
      'application_shares',
      'payment_orders',
      'payment_webhook_events',
      'audit_logs',
    ];
    for (const tbl of piiTables) {
      await assert.rejects(
        () => asRole(db, 'anon', null, () => db.query(`SELECT 1 FROM public.${tbl} LIMIT 1`)),
        /permission denied/i,
        `anon must be revoked from ${tbl}`
      );
    }

    await assert.rejects(
      () => asRole(db, 'anon', null, () => db.query(`SELECT public.claim_super_admin_bootstrap()`)),
      /permission denied/i
    );
    await assert.rejects(
      () =>
        asRole(db, 'anon', null, () =>
          db.query(`SELECT public.process_payos_webhook_event('e1','k1',9017009,500000,'PAID')`)
        ),
      /permission denied/i
    );

    // =========================================================================
    // 2. SUPER ADMIN BOOTSTRAP — Rejects unverified & wrong email; accepts verified once
    // =========================================================================
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.unverifiedOwner, () =>
          db.query(`SELECT public.claim_super_admin_bootstrap()`)
        ),
      /EMAIL_NOT_VERIFIED/
    );
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`SELECT public.claim_super_admin_bootstrap()`)
        ),
      /NOT_ELIGIBLE_FOR_BOOTSTRAP/
    );

    // Now verify the owner email and claim successfully
    await db.exec(
      `UPDATE auth.users SET email_confirmed_at = NOW() WHERE id = '${USERS.unverifiedOwner}'`
    );
    const bootRes = await asRole(db, 'authenticated', USERS.unverifiedOwner, () =>
      db.query<{ res: { ok: boolean; role: string } }>(
        `SELECT public.claim_super_admin_bootstrap() AS res`
      )
    );
    assert.equal(bootRes.rows[0].res.ok, true);
    assert.equal(bootRes.rows[0].res.role, 'super_admin');

    // Learner cannot self-elevate role (RLS USING filters out update -> 0 rows changed) or read audit logs
    const selfElevate = await asRole(db, 'authenticated', USERS.learnerA, () =>
      db.query(`UPDATE public.user_roles SET role = 'super_admin' WHERE user_id = '${USERS.learnerA}' RETURNING user_id`)
    );
    assert.equal(selfElevate.rows.length, 0);
    const roleCheck = await db.query<{ role: string }>(
      `SELECT role FROM public.user_roles WHERE user_id = '${USERS.learnerA}'`
    );
    assert.equal(roleCheck.rows[0].role, 'learner');
    const learnerAudit = await asRole(db, 'authenticated', USERS.learnerA, () =>
      db.query(`SELECT * FROM public.audit_logs`)
    );
    assert.equal(learnerAudit.rows.length, 0);

    // Super Admin can read audit_logs (contains bootstrap event)
    const adminAudit = await asRole(db, 'authenticated', USERS.unverifiedOwner, () =>
      db.query<{ event_type: string }>(`SELECT event_type FROM public.audit_logs`)
    );
    assert.equal(adminAudit.rows[0]?.event_type, 'super_admin_bootstrap_claimed');

    // =========================================================================
    // 3. SCHOOL MANAGER (TENANT A) — Anti self-verification, self-approval & cross-tenant blocks
    // =========================================================================
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`UPDATE public.institutions SET verified = TRUE, verification_status = 'verified', source_url = 'https://alpha.example.com' WHERE id = 'inst-a'`)
        ),
      /INSTITUTION_VERIFICATION_EDITOR_ONLY/
    );

    // Cross-tenant institution update affects 0 rows
    const crossInst = await asRole(db, 'authenticated', USERS.managerA, () =>
      db.query(`UPDATE public.institutions SET hotline = '0999999999' WHERE id = 'inst-b' RETURNING id`)
    );
    assert.equal(crossInst.rows.length, 0);

    // Self-approve new course rejected
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`
            INSERT INTO public.courses (
              id, code, institution_id, category_id, title, program_type, training_system,
              start_date, schedule_text, time_slot, duration, summary, lat, lng,
              approval_status, verification_status
            ) VALUES (
              'course-a-sneaky', 'CAS', 'inst-a', 'HH08', 'Khóa học tự duyệt trái phép', 'ky-nang', 'Bồi dưỡng kỹ năng',
              '2027-04-01', 'Tối', 'Tối', '4 tuần', 'Cố tình tự đặt approved', 10.77, 106.70,
              'approved', 'unverified'
            )
          `)
        ),
      /COURSE_SELF_APPROVAL_DENIED/
    );

    // Self-approve existing pending course rejected
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`UPDATE public.courses SET approval_status = 'approved' WHERE id = 'course-a-pending'`)
        ),
      /COURSE_SELF_APPROVAL_DENIED/
    );

    // Moving course across tenants rejected
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`UPDATE public.courses SET institution_id = 'inst-b' WHERE id = 'course-a-pending'`)
        ),
      /COURSE_GOVERNANCE_FIELDS_EDITOR_ONLY/
    );

    // Editing critical field on approved course resets it to pending/unverified for re-review
    const resetCourse = await asRole(db, 'authenticated', USERS.managerA, () =>
      db.query<{ approval_status: string; verification_status: string }>(
        `UPDATE public.courses SET tuition_vnd = 9900000 WHERE id = 'course-a-approved' RETURNING approval_status, verification_status`
      )
    );
    assert.equal(resetCourse.rows[0].approval_status, 'pending');
    assert.equal(resetCourse.rows[0].verification_status, 'unverified');

    // Editor re-approves & verifies course and inst-a cleanly
    const editorCourse = await asRole(db, 'authenticated', USERS.editor, () =>
      db.query<{ approval_status: string; verification_status: string }>(
        `UPDATE public.courses SET approval_status = 'approved', verification_status = 'verified', source_url = 'https://alpha.example.com/c1' WHERE id = 'course-a-approved' RETURNING approval_status, verification_status`
      )
    );
    assert.equal(editorCourse.rows[0].approval_status, 'approved');
    assert.equal(editorCourse.rows[0].verification_status, 'verified');

    // =========================================================================
    // 4. ANTI FAKE VERIFIED REVIEWS + ZERO-PII PUBLIC RPC
    // =========================================================================
    // Learner B has NO confirmed registration -> fake verified review rejected
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerB, () =>
          db.query(`
            INSERT INTO public.course_reviews (id, course_id, institution_id, user_id, rating, comment, verified_enrollment)
            VALUES ('rev-b-fake', 'course-a-approved', 'inst-a', '${USERS.learnerB}', 5, 'Giả mạo đã học để tăng uy tín', TRUE)
          `)
        ),
      /FAKE_VERIFIED_REVIEW_DENIED/
    );

    // Learner A HAS confirmed registration -> verified_enrollment auto-set TRUE server-side
    const realRev = await asRole(db, 'authenticated', USERS.learnerA, () =>
      db.query<{ verified_enrollment: boolean }>(`
        INSERT INTO public.course_reviews (id, course_id, institution_id, user_id, registration_id, rating, comment)
        VALUES ('rev-a-real', 'course-a-approved', 'inst-a', '${USERS.learnerA}', 'reg-a-confirmed', 5, 'Giảng viên hướng dẫn rất tận tâm')
        RETURNING verified_enrollment
      `)
    );
    assert.equal(realRev.rows[0].verified_enrollment, true);

    // School manager A cannot alter learner rating/comment, CAN reply
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`UPDATE public.course_reviews SET rating = 1 WHERE id = 'rev-a-real'`)
        ),
      /STAFF_CANNOT_EDIT_LEARNER_REVIEW/
    );
    const replyRes = await asRole(db, 'authenticated', USERS.managerA, () =>
      db.query<{ partner_reply: string }>(
        `UPDATE public.course_reviews SET partner_reply = 'Cảm ơn học viên!' WHERE id = 'rev-a-real' RETURNING partner_reply`
      )
    );
    assert.equal(replyRes.rows[0].partner_reply, 'Cảm ơn học viên!');

    // Anonymous reads public review via RPC with ZERO user_id / registration_id exposure
    const pubReviews = await asRole(db, 'anon', null, () =>
      db.query<Record<string, unknown>>(`SELECT * FROM public.list_public_course_reviews('course-a-approved')`)
    );
    assert.equal(pubReviews.rows.length, 1);
    assert.equal('user_id' in pubReviews.rows[0], false);
    assert.equal('registration_id' in pubReviews.rows[0], false);
    assert.equal(pubReviews.rows[0].verified_enrollment, true);
    assert.equal(pubReviews.rows[0].partner_reply, 'Cảm ơn học viên!');

    // =========================================================================
    // 5. REGISTRATIONS, PRIVATE CONTACTS, PROFILES & CROSS-TENANT ISOLATION
    // =========================================================================
    // Learner cannot self-confirm registration
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerB, () =>
          db.query(`UPDATE public.registrations SET status = 'confirmed' WHERE id = 'reg-b-submitted'`)
        ),
      /REGISTRATION_STATUS_TRANSITION_DENIED/
    );
    // Learner cannot spoof institution mismatch on registration insert
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerB, () =>
          db.query(`
            INSERT INTO public.registrations (id, idempotency_key, user_id, course_id, institution_id, learner_name, phone, email)
            VALUES ('reg-spoof', 'idem-spoof', '${USERS.learnerB}', 'course-a-approved', 'inst-b', 'Learner B', '0901000002', 'learner.b@example.com')
          `)
        ),
      /REGISTRATION_COURSE_INSTITUTION_MISMATCH/
    );
    // Learner B CAN cancel own registration
    const cancelReg = await asRole(db, 'authenticated', USERS.learnerB, () =>
      db.query<{ status: string }>(
        `UPDATE public.registrations SET status = 'cancelled' WHERE id = 'reg-b-submitted' RETURNING status`
      )
    );
    assert.equal(cancelReg.rows[0].status, 'cancelled');

    // School manager A cannot spoof learner phone or read Unit B registrations
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`UPDATE public.registrations SET phone = '0999000000' WHERE id = 'reg-a-confirmed'`)
        ),
      /REGISTRATION_LEARNER_DATA_IMMUTABLE/
    );
    const mgrACrossRegs = await asRole(db, 'authenticated', USERS.managerA, () =>
      db.query(`SELECT id FROM public.registrations WHERE institution_id = 'inst-b'`)
    );
    assert.equal(mgrACrossRegs.rows.length, 0);

    // Private RFQ contacts: empty managed_institution_id '' MUST NOT match array containing ''
    const learnerBLeak = await asRole(db, 'authenticated', USERS.learnerB, () =>
      db.query(`SELECT * FROM public.request_private_contacts`)
    );
    assert.equal(learnerBLeak.rows.length, 0);

    // Manager A ONLY sees contact for req-private-consent-a (both flags TRUE + consented)
    const mgrAContacts = await asRole(db, 'authenticated', USERS.managerA, () =>
      db.query<{ request_id: string }>(`SELECT request_id FROM public.request_private_contacts`)
    );
    assert.deepEqual(mgrAContacts.rows.map((r) => r.request_id), ['req-private-consent-a']);

    // Manager B sees ZERO private contacts (not in consented_partner_ids)
    const mgrBContacts = await asRole(db, 'authenticated', USERS.managerB, () =>
      db.query(`SELECT request_id FROM public.request_private_contacts`)
    );
    assert.equal(mgrBContacts.rows.length, 0);

    // Profile immutability: learner cannot change email
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`UPDATE public.profiles SET email = 'hacked@example.com' WHERE id = '${USERS.learnerA}'`)
        ),
      /PROFILE_IMMUTABLE_FIELDS_RESTRICTED/
    );

    // =========================================================================
    // 6. CHILD SHARES, BOOKINGS, DRIVING, PROPOSALS & PARTNER APPLICATIONS
    // =========================================================================
    // Learner A cannot share Learner B's child
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`
            INSERT INTO public.application_shares (id, owner_uid, child_id, institution_id, shared_fields)
            VALUES ('share-evil', '${USERS.learnerA}', 'child-b-1', 'inst-a', ARRAY['grade'])
          `)
        ),
      /row-level security/i
    );

    // Learner A cannot attach resource_lock to Learner B's booking
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`
            INSERT INTO public.resource_locks (lock_id, booking_id, institution_id, resource_type, resource_id, booking_date, bucket_minute, owner_uid)
            VALUES ('lock-evil', 'bk-b-1', 'inst-b', 'vehicle', 'car-1', '2027-02-10', 480, '${USERS.learnerA}')
          `)
        ),
      /row-level security/i
    );

    // Driving bookings: official booking cannot be self-confirmed or deleted by learner
    await asRole(db, 'authenticated', USERS.learnerA, () =>
      db.query(`
        INSERT INTO public.driving_practice_bookings (id, owner_uid, booking_kind, institution_id, booking_date, time_slot, status)
        VALUES ('drv-off-1', '${USERS.learnerA}', 'booking_request', 'inst-a', '2027-03-01', '08:00-10:00', 'scheduled')
      `)
    );
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`UPDATE public.driving_practice_bookings SET status = 'confirmed' WHERE id = 'drv-off-1'`)
        ),
      /OFFICIAL_DRIVING_STATUS_TRANSITION_DENIED/
    );
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`UPDATE public.driving_practice_bookings SET booking_kind = 'personal_plan' WHERE id = 'drv-off-1'`)
        ),
      /BOOKING_KIND_IMMUTABLE/
    );
    const delOfficial = await asRole(db, 'authenticated', USERS.learnerA, () =>
      db.query(`DELETE FROM public.driving_practice_bookings WHERE id = 'drv-off-1' RETURNING id`)
    );
    assert.equal(delOfficial.rows.length, 0);

    // Learner cannot self-verify or claim enterprise tier in partner_applications
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`
            INSERT INTO public.partner_applications (id, application_code, owner_uid, organization_name, partner_type, city, contact_email, contact_phone, sandbox_plan_tier)
            VALUES ('pa-evil', 'PA-EVIL', '${USERS.learnerA}', 'Fake Org', 'center', 'TP.HCM', 'a@b.com', '0901234567', 'partner_enterprise')
          `)
        ),
      /PARTNER_APP_PRIVILEGED_FIELDS_DENIED/
    );

    // Proposal spoofing by non-staff learner rejected
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerB, () =>
          db.query(`
            INSERT INTO public.education_proposals (id, request_id, request_owner_uid, partner_id, partner_name, partner_uid, course_title, tuition_vnd)
            VALUES ('prop-evil', 'req-private-consent-a', '${USERS.learnerA}', 'inst-b', 'Học viện Beta', '${USERS.learnerB}', 'Fake quote', 100000)
          `)
        ),
      /row-level security|PROPOSAL_PARTNER_TENANT_REQUIRED/i
    );

    // =========================================================================
    // 7. STORAGE POLICIES — Traversal guard & tenant/owner isolation
    // =========================================================================
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('learner-private', '${USERS.learnerA}/../evil.pdf', '${USERS.learnerA}')`)
        ),
      /row-level security/i
    );
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('learner-private', '${USERS.learnerB}/secret.pdf', '${USERS.learnerA}')`)
        ),
      /row-level security/i
    );
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.learnerA, () =>
          db.query(`INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('public-catalog', 'logos/hack.png', '${USERS.learnerA}')`)
        ),
      /row-level security/i
    );
    await asRole(db, 'authenticated', USERS.learnerA, () =>
      db.query(`INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('learner-private', '${USERS.learnerA}/cv.pdf', '${USERS.learnerA}')`)
    );
    await asRole(db, 'authenticated', USERS.managerA, () =>
      db.query(`INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('partner-documents', 'inst-a/license.pdf', '${USERS.managerA}')`)
    );
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.managerA, () =>
          db.query(`INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('partner-documents', 'inst-b/steal.pdf', '${USERS.managerA}')`)
        ),
      /row-level security/i
    );
    const mgrBCanReadA = await asRole(db, 'authenticated', USERS.managerB, () =>
      db.query(`SELECT name FROM storage.objects WHERE bucket_id = 'partner-documents' AND name = 'inst-a/license.pdf'`)
    );
    assert.equal(mgrBCanReadA.rows.length, 0);

    // =========================================================================
    // 8. PAYOS WEBHOOK RPC — Service Role ONLY, Idempotent, Amount & Anti-Downgrade
    // =========================================================================
    await assert.rejects(
      () =>
        asRole(db, 'authenticated', USERS.unverifiedOwner, () =>
          db.query(`SELECT public.process_payos_webhook_event('e-bad','k-bad',9017009,500000,'PAID')`)
        ),
      /permission denied/i
    );

    const whMismatch = await asRole(db, 'service_role', null, () =>
      db.query<{ res: { outcome: string } }>(
        `SELECT public.process_payos_webhook_event('e-mm','k-mm',9017009,1000,'PAID') AS res`
      )
    );
    assert.equal(whMismatch.rows[0].res.outcome, 'AMOUNT_MISMATCH');

    const whAccept = await asRole(db, 'service_role', null, () =>
      db.query<{ res: { outcome: string; state: string } }>(
        `SELECT public.process_payos_webhook_event('e-ok','k-ok',9017009,500000,'PAID') AS res`
      )
    );
    assert.equal(whAccept.rows[0].res.outcome, 'ACCEPTED');
    assert.equal(whAccept.rows[0].res.state, 'PAID');

    const whDup = await asRole(db, 'service_role', null, () =>
      db.query<{ res: { outcome: string; duplicate: boolean } }>(
        `SELECT public.process_payos_webhook_event('e-ok-2','k-ok',9017009,500000,'PAID') AS res`
      )
    );
    assert.equal(whDup.rows[0].res.outcome, 'DUPLICATE_IGNORED');
    assert.equal(whDup.rows[0].res.duplicate, true);

    const whLateCancel = await asRole(db, 'service_role', null, () =>
      db.query<{ res: { outcome: string; state: string } }>(
        `SELECT public.process_payos_webhook_event('e-late','k-late',9017009,500000,'CANCELLED') AS res`
      )
    );
    assert.equal(whLateCancel.rows[0].res.outcome, 'OUT_OF_ORDER_IGNORED');
    assert.equal(whLateCancel.rows[0].res.state, 'PAID');

    // =========================================================================
    // 9. ROLLBACK SQL CLEANLY DROPS ALL V17 RC2 OBJECTS
    // =========================================================================
    await db.exec(readFileSync(join(SUPABASE_DIR, ROLLBACK), 'utf8'));
    const remaining = await db.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM information_schema.tables WHERE table_schema = 'public'`
    );
    assert.equal(Number(remaining.rows[0].count), 0);
  } finally {
    await db.close();
  }
});
