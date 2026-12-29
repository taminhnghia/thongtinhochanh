-- =============================================================================
-- Học Hành Asia V17 — Supabase Production Migration 002: RLS & Atomic RPCs
-- Security Model: Default-Deny on ALL tables, Server-Verified RBAC, Zero PII Leak
-- Version: v17.0.0-rc1
-- =============================================================================

-- =============================================================================
-- 1. Security Helper Functions (SECURITY DEFINER with locked search_path)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_verified_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
        AND u.email_confirmed_at IS NOT NULL
    );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT r.role FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.status = 'active'),
    'learner'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_managed_institution_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT r.managed_institution_id FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.status = 'active'),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_verified_user() AND public.current_user_role() = 'super_admin';
$$;

CREATE OR REPLACE FUNCTION public.is_editor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_verified_user() AND public.current_user_role() IN ('super_admin', 'editor');
$$;

CREATE OR REPLACE FUNCTION public.is_school_manager_for(inst_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_verified_user()
    AND inst_id IS NOT NULL
    AND (
      public.is_super_admin()
      OR (
        public.current_user_role() = 'school_manager'
        AND public.current_managed_institution_id() = inst_id
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.is_school_staff_for(inst_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_verified_user()
    AND inst_id IS NOT NULL
    AND (
      public.is_editor()
      OR (
        public.current_user_role() IN ('school_manager', 'counselor')
        AND public.current_managed_institution_id() = inst_id
      )
    );
$$;

-- =============================================================================
-- 2. Auth User Provisioning Trigger (Default 'learner', NEVER self-elevates)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display TEXT;
BEGIN
  v_display := left(
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
      split_part(COALESCE(NEW.email, 'user'), '@', 1)
    ),
    120
  );

  INSERT INTO public.profiles (id, display_name, email, photo_url)
  VALUES (
    NEW.id,
    v_display,
    left(lower(COALESCE(NEW.email, '')), 180),
    NULLIF(left(COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', ''), 500), '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, email, display_name, role, status, updated_by)
  VALUES (
    NEW.id,
    left(lower(COALESCE(NEW.email, '')), 180),
    v_display,
    'learner',
    'active',
    'auth_trigger'
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- =============================================================================
-- 3. Safe One-Time Super Admin Bootstrap RPC (taminhnghia.com@gmail.com)
--    - Requires verified email_confirmed_at IS NOT NULL
--    - Matches pre-registered unclaimed entry in super_admin_bootstrap
--    - Writes immutable audit_logs entry
-- =============================================================================
CREATE OR REPLACE FUNCTION public.claim_super_admin_bootstrap()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_confirmed TIMESTAMPTZ;
  v_claimed_by UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT lower(email), email_confirmed_at
  INTO v_email, v_confirmed
  FROM auth.users
  WHERE id = v_uid;

  IF v_confirmed IS NULL THEN
    RAISE EXCEPTION 'EMAIL_NOT_VERIFIED';
  END IF;

  SELECT claimed_by_user_id
  INTO v_claimed_by
  FROM public.super_admin_bootstrap
  WHERE email = v_email
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_ELIGIBLE_FOR_BOOTSTRAP';
  END IF;

  IF v_claimed_by IS NOT NULL AND v_claimed_by <> v_uid THEN
    RAISE EXCEPTION 'BOOTSTRAP_ALREADY_CLAIMED';
  END IF;

  UPDATE public.super_admin_bootstrap
  SET claimed_by_user_id = v_uid,
      claimed_at = COALESCE(claimed_at, NOW()),
      verification_method = 'verified_email_jwt'
  WHERE email = v_email;

  INSERT INTO public.user_roles (user_id, email, role, status, updated_by)
  VALUES (v_uid, v_email, 'super_admin', 'active', 'verified_bootstrap_rpc')
  ON CONFLICT (user_id) DO UPDATE
    SET role = 'super_admin',
        status = 'active',
        updated_by = 'verified_bootstrap_rpc',
        updated_at = NOW();

  INSERT INTO public.audit_logs (event_type, actor_uid, actor_role, target_table, target_id, metadata)
  VALUES (
    'super_admin_bootstrap_claimed',
    v_uid,
    'super_admin',
    'user_roles',
    v_uid::text,
    jsonb_build_object('verification_method', 'verified_email_jwt')
  );

  RETURN jsonb_build_object('ok', TRUE, 'role', 'super_admin', 'user_id', v_uid);
END;
$$;

-- =============================================================================
-- 4. Atomic Persistent PayOS Webhook RPC (Service Role ONLY)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.process_payos_webhook_event(
  p_event_id TEXT,
  p_idempotency_key TEXT,
  p_order_code BIGINT,
  p_amount_vnd BIGINT,
  p_incoming_state TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_event TEXT;
  v_order public.payment_orders%ROWTYPE;
  v_cur_rank INT;
  v_new_rank INT;
BEGIN
  -- 1. Check duplicate webhook event
  SELECT event_id INTO v_existing_event
  FROM public.payment_webhook_events
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object('outcome', 'DUPLICATE_IGNORED', 'duplicate', TRUE, 'orderCode', p_order_code);
  END IF;

  -- 2. Lock order row for amount reconciliation & monotonic transition
  SELECT * INTO v_order
  FROM public.payment_orders
  WHERE order_code = p_order_code
  FOR UPDATE;

  IF FOUND AND p_amount_vnd <> v_order.expected_amount_vnd THEN
    INSERT INTO public.payment_webhook_events (event_id, idempotency_key, order_code, outcome, next_state, amount_vnd)
    VALUES (p_event_id, p_idempotency_key, p_order_code, 'AMOUNT_MISMATCH', v_order.state, p_amount_vnd);
    RETURN jsonb_build_object('outcome', 'AMOUNT_MISMATCH', 'orderCode', p_order_code);
  END IF;

  v_new_rank := CASE p_incoming_state WHEN 'PAID' THEN 2 WHEN 'CANCELLED' THEN 1 WHEN 'EXPIRED' THEN 1 ELSE 0 END;
  v_cur_rank := CASE COALESCE(v_order.state, 'PENDING') WHEN 'PAID' THEN 2 WHEN 'CANCELLED' THEN 1 WHEN 'EXPIRED' THEN 1 ELSE 0 END;

  IF FOUND AND v_new_rank < v_cur_rank THEN
    INSERT INTO public.payment_webhook_events (event_id, idempotency_key, order_code, outcome, next_state, amount_vnd)
    VALUES (p_event_id, p_idempotency_key, p_order_code, 'OUT_OF_ORDER_IGNORED', v_order.state, p_amount_vnd);
    RETURN jsonb_build_object(
      'outcome', 'OUT_OF_ORDER_IGNORED',
      'outOfOrder', TRUE,
      'orderCode', p_order_code,
      'state', v_order.state
    );
  END IF;

  INSERT INTO public.payment_webhook_events (event_id, idempotency_key, order_code, outcome, next_state, amount_vnd)
  VALUES (p_event_id, p_idempotency_key, p_order_code, 'ACCEPTED', p_incoming_state, p_amount_vnd);

  IF FOUND THEN
    UPDATE public.payment_orders
    SET state = p_incoming_state,
        received_amount_vnd = p_amount_vnd,
        reconciliation_pending = (p_incoming_state = 'PAID'),
        updated_at = NOW()
    WHERE order_code = p_order_code;
  END IF;

  RETURN jsonb_build_object(
    'outcome', 'ACCEPTED',
    'orderCode', p_order_code,
    'state', p_incoming_state,
    'reconciliationPending', (p_incoming_state = 'PAID')
  );
END;
$$;

-- Restrict privileged webhook RPC exclusively to service_role
REVOKE ALL ON FUNCTION public.process_payos_webhook_event(TEXT, TEXT, BIGINT, BIGINT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_payos_webhook_event(TEXT, TEXT, BIGINT, BIGINT, TEXT) TO service_role;

-- =============================================================================
-- 5. Enable Row Level Security (Default-Deny) on ALL Tables
-- =============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'profiles', 'user_roles', 'super_admin_bootstrap', 'education_categories',
      'institutions', 'courses', 'registrations', 'registration_internal_notes',
      'editorial_posts', 'course_reviews', 'child_profiles', 'application_shares',
      'partner_applications', 'partner_subscriptions', 'education_bookings',
      'resource_locks', 'driving_practice_bookings', 'education_requests',
      'request_private_contacts', 'education_proposals', 'learning_passports',
      'learning_wallet_items', 'verification_records', 'feature_flags',
      'education_opportunities', 'payment_orders', 'payment_webhook_events',
      'storage_assets', 'audit_logs'
    ])
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END;
$$;

-- Profiles: owner reads/updates own preferences; super_admin reads all
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_super_admin());
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- User roles: user reads own role; ONLY super_admin manages roles
DROP POLICY IF EXISTS user_roles_select_own ON public.user_roles;
CREATE POLICY user_roles_select_own ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_super_admin());
DROP POLICY IF EXISTS user_roles_admin_all ON public.user_roles;
CREATE POLICY user_roles_admin_all ON public.user_roles
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Super admin bootstrap table: NO direct client access (RPC / service_role only)
DROP POLICY IF EXISTS bootstrap_deny_clients ON public.super_admin_bootstrap;
CREATE POLICY bootstrap_deny_clients ON public.super_admin_bootstrap
  FOR ALL USING (FALSE) WITH CHECK (FALSE);

-- Public Catalog: categories, institutions, approved non-hidden courses, published editorial posts
DROP POLICY IF EXISTS categories_public_read ON public.education_categories;
CREATE POLICY categories_public_read ON public.education_categories
  FOR SELECT USING (is_active = TRUE OR public.is_editor());
DROP POLICY IF EXISTS categories_editor_write ON public.education_categories;
CREATE POLICY categories_editor_write ON public.education_categories
  FOR ALL USING (public.is_editor()) WITH CHECK (public.is_editor());

DROP POLICY IF EXISTS institutions_public_read ON public.institutions;
CREATE POLICY institutions_public_read ON public.institutions
  FOR SELECT USING ((is_deleted = FALSE AND is_active = TRUE) OR public.is_school_staff_for(id));
DROP POLICY IF EXISTS institutions_admin_write ON public.institutions;
CREATE POLICY institutions_admin_write ON public.institutions
  FOR INSERT WITH CHECK (public.is_editor());
DROP POLICY IF EXISTS institutions_manager_update ON public.institutions;
CREATE POLICY institutions_manager_update ON public.institutions
  FOR UPDATE USING (public.is_editor() OR public.is_school_manager_for(id))
  WITH CHECK (public.is_editor() OR public.is_school_manager_for(id));

DROP POLICY IF EXISTS courses_public_read ON public.courses;
CREATE POLICY courses_public_read ON public.courses
  FOR SELECT USING (
    (approval_status = 'approved' AND is_deleted = FALSE AND is_hidden = FALSE)
    OR public.is_school_staff_for(institution_id)
  );
DROP POLICY IF EXISTS courses_staff_insert ON public.courses;
CREATE POLICY courses_staff_insert ON public.courses
  FOR INSERT WITH CHECK (public.is_editor() OR public.is_school_manager_for(institution_id));
DROP POLICY IF EXISTS courses_staff_update ON public.courses;
CREATE POLICY courses_staff_update ON public.courses
  FOR UPDATE USING (public.is_editor() OR public.is_school_manager_for(institution_id))
  WITH CHECK (public.is_editor() OR public.is_school_manager_for(institution_id));

DROP POLICY IF EXISTS editorial_public_read ON public.editorial_posts;
CREATE POLICY editorial_public_read ON public.editorial_posts
  FOR SELECT USING (status = 'published' OR public.is_editor());
DROP POLICY IF EXISTS editorial_editor_write ON public.editorial_posts;
CREATE POLICY editorial_editor_write ON public.editorial_posts
  FOR ALL USING (public.is_editor()) WITH CHECK (public.is_editor());

-- Registrations & internal notes
DROP POLICY IF EXISTS registrations_select ON public.registrations;
CREATE POLICY registrations_select ON public.registrations
  FOR SELECT USING (auth.uid() = user_id OR public.is_school_staff_for(institution_id));
DROP POLICY IF EXISTS registrations_insert ON public.registrations;
CREATE POLICY registrations_insert ON public.registrations
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = user_id);
DROP POLICY IF EXISTS registrations_update ON public.registrations;
CREATE POLICY registrations_update ON public.registrations
  FOR UPDATE USING (auth.uid() = user_id OR public.is_school_staff_for(institution_id))
  WITH CHECK (auth.uid() = user_id OR public.is_school_staff_for(institution_id));

DROP POLICY IF EXISTS reg_notes_staff_only ON public.registration_internal_notes;
CREATE POLICY reg_notes_staff_only ON public.registration_internal_notes
  FOR ALL USING (public.is_school_staff_for(institution_id))
  WITH CHECK (public.is_school_staff_for(institution_id));

-- Course reviews
DROP POLICY IF EXISTS reviews_public_read ON public.course_reviews;
CREATE POLICY reviews_public_read ON public.course_reviews FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS reviews_insert_own ON public.course_reviews;
CREATE POLICY reviews_insert_own ON public.course_reviews
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = user_id);
DROP POLICY IF EXISTS reviews_update_owner_or_staff ON public.course_reviews;
CREATE POLICY reviews_update_owner_or_staff ON public.course_reviews
  FOR UPDATE USING (auth.uid() = user_id OR public.is_school_staff_for(institution_id));

-- Family profiles & shares
DROP POLICY IF EXISTS child_profiles_parent ON public.child_profiles;
CREATE POLICY child_profiles_parent ON public.child_profiles
  FOR ALL USING (auth.uid() = ANY(parent_uids) OR public.is_super_admin())
  WITH CHECK (auth.uid() = ANY(parent_uids) OR public.is_super_admin());

DROP POLICY IF EXISTS app_shares_owner_or_inst ON public.application_shares;
CREATE POLICY app_shares_owner_or_inst ON public.application_shares
  FOR SELECT USING (
    auth.uid() = owner_uid
    OR (revoked_at IS NULL AND public.is_school_staff_for(institution_id))
  );
DROP POLICY IF EXISTS app_shares_owner_write ON public.application_shares;
CREATE POLICY app_shares_owner_write ON public.application_shares
  FOR ALL USING (auth.uid() = owner_uid) WITH CHECK (auth.uid() = owner_uid);

-- Partner applications & subscriptions
DROP POLICY IF EXISTS partner_apps_select ON public.partner_applications;
CREATE POLICY partner_apps_select ON public.partner_applications
  FOR SELECT USING (auth.uid() = owner_uid OR public.is_editor());
DROP POLICY IF EXISTS partner_apps_insert ON public.partner_applications;
CREATE POLICY partner_apps_insert ON public.partner_applications
  FOR INSERT WITH CHECK (
    public.is_verified_user()
    AND auth.uid() = owner_uid
    AND verification_status IN ('submitted', 'pending_review')
  );
DROP POLICY IF EXISTS partner_apps_admin_update ON public.partner_applications;
CREATE POLICY partner_apps_admin_update ON public.partner_applications
  FOR UPDATE USING (public.is_editor()) WITH CHECK (public.is_editor());

DROP POLICY IF EXISTS partner_subs_read ON public.partner_subscriptions;
CREATE POLICY partner_subs_read ON public.partner_subscriptions
  FOR SELECT USING (public.is_school_manager_for(institution_id));
DROP POLICY IF EXISTS partner_subs_admin_write ON public.partner_subscriptions;
CREATE POLICY partner_subs_admin_write ON public.partner_subscriptions
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Unified Booking Engine & Locks
DROP POLICY IF EXISTS bookings_select ON public.education_bookings;
CREATE POLICY bookings_select ON public.education_bookings
  FOR SELECT USING (auth.uid() = owner_uid OR public.is_school_staff_for(institution_id));
DROP POLICY IF EXISTS bookings_insert ON public.education_bookings;
CREATE POLICY bookings_insert ON public.education_bookings
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = owner_uid AND status = 'requested');
DROP POLICY IF EXISTS bookings_update ON public.education_bookings;
CREATE POLICY bookings_update ON public.education_bookings
  FOR UPDATE USING (auth.uid() = owner_uid OR public.is_school_manager_for(institution_id));

DROP POLICY IF EXISTS resource_locks_select ON public.resource_locks;
CREATE POLICY resource_locks_select ON public.resource_locks
  FOR SELECT USING (auth.uid() = owner_uid OR public.is_school_staff_for(institution_id));
DROP POLICY IF EXISTS resource_locks_insert ON public.resource_locks;
CREATE POLICY resource_locks_insert ON public.resource_locks
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = owner_uid);
DROP POLICY IF EXISTS resource_locks_delete ON public.resource_locks;
CREATE POLICY resource_locks_delete ON public.resource_locks
  FOR DELETE USING (public.is_school_manager_for(institution_id) OR public.is_super_admin());

-- Driving Practice Bookings (strict bookingKind & delete separation)
DROP POLICY IF EXISTS driving_select ON public.driving_practice_bookings;
CREATE POLICY driving_select ON public.driving_practice_bookings
  FOR SELECT USING (
    auth.uid() = owner_uid
    OR (institution_id IS NOT NULL AND public.is_school_staff_for(institution_id))
  );
DROP POLICY IF EXISTS driving_insert ON public.driving_practice_bookings;
CREATE POLICY driving_insert ON public.driving_practice_bookings
  FOR INSERT WITH CHECK (
    public.is_verified_user()
    AND auth.uid() = owner_uid
    AND handled_by_uid IS NULL
    AND handled_at IS NULL
    AND (booking_kind = 'personal_plan' OR institution_id IS NOT NULL)
  );
DROP POLICY IF EXISTS driving_update ON public.driving_practice_bookings;
CREATE POLICY driving_update ON public.driving_practice_bookings
  FOR UPDATE USING (
    auth.uid() = owner_uid
    OR (institution_id IS NOT NULL AND public.is_school_manager_for(institution_id))
  )
  WITH CHECK (
    (auth.uid() = owner_uid AND status IN ('scheduled', 'cancel_requested'))
    OR (institution_id IS NOT NULL AND public.is_school_manager_for(institution_id))
  );
-- ONLY personal self-study plans may be deleted directly by learner
DROP POLICY IF EXISTS driving_delete_personal ON public.driving_practice_bookings;
CREATE POLICY driving_delete_personal ON public.driving_practice_bookings
  FOR DELETE USING (auth.uid() = owner_uid AND booking_kind = 'personal_plan');

-- Column-level immutability guard: learners cannot alter booking_kind, institution_id, or handler fields
CREATE OR REPLACE FUNCTION public.enforce_driving_booking_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.booking_kind IS DISTINCT FROM OLD.booking_kind THEN
    RAISE EXCEPTION 'BOOKING_KIND_IMMUTABLE';
  END IF;
  IF NOT (OLD.institution_id IS NOT NULL AND public.is_school_manager_for(OLD.institution_id)) THEN
    IF NEW.institution_id IS DISTINCT FROM OLD.institution_id
       OR NEW.handled_by_uid IS DISTINCT FROM OLD.handled_by_uid
       OR NEW.handled_at IS DISTINCT FROM OLD.handled_at THEN
      RAISE EXCEPTION 'OFFICIAL_BOOKING_FIELDS_RESTRICTED';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_driving_booking_immutability ON public.driving_practice_bookings;
CREATE TRIGGER trg_driving_booking_immutability
  BEFORE UPDATE ON public.driving_practice_bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_driving_booking_immutability();

-- RFQ Marketplace & Segregated Private Contact
DROP POLICY IF EXISTS requests_public_read ON public.education_requests;
CREATE POLICY requests_public_read ON public.education_requests FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS requests_insert_own ON public.education_requests;
CREATE POLICY requests_insert_own ON public.education_requests
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = owner_uid);
DROP POLICY IF EXISTS requests_update_own ON public.education_requests;
CREATE POLICY requests_update_own ON public.education_requests
  FOR UPDATE USING (auth.uid() = owner_uid OR public.is_editor());

DROP POLICY IF EXISTS private_contacts_select ON public.request_private_contacts;
CREATE POLICY private_contacts_select ON public.request_private_contacts
  FOR SELECT USING (
    auth.uid() = owner_uid
    OR public.is_super_admin()
    OR (
      contact_consent_shared = TRUE
      AND public.current_managed_institution_id() = ANY(consented_partner_ids)
    )
  );
DROP POLICY IF EXISTS private_contacts_owner_write ON public.request_private_contacts;
CREATE POLICY private_contacts_owner_write ON public.request_private_contacts
  FOR ALL USING (auth.uid() = owner_uid) WITH CHECK (auth.uid() = owner_uid);

DROP POLICY IF EXISTS proposals_select ON public.education_proposals;
CREATE POLICY proposals_select ON public.education_proposals
  FOR SELECT USING (auth.uid() = partner_uid OR auth.uid() = request_owner_uid OR public.is_editor());
DROP POLICY IF EXISTS proposals_insert ON public.education_proposals;
CREATE POLICY proposals_insert ON public.education_proposals
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = partner_uid);
DROP POLICY IF EXISTS proposals_update ON public.education_proposals;
CREATE POLICY proposals_update ON public.education_proposals
  FOR UPDATE USING (auth.uid() = partner_uid OR auth.uid() = request_owner_uid OR public.is_editor());

-- Personal Passport, Wallet, Verification, Flags, Opportunities
DROP POLICY IF EXISTS passport_owner ON public.learning_passports;
CREATE POLICY passport_owner ON public.learning_passports
  FOR ALL USING (auth.uid() = owner_uid OR public.is_super_admin())
  WITH CHECK (auth.uid() = owner_uid);

DROP POLICY IF EXISTS wallet_owner ON public.learning_wallet_items;
CREATE POLICY wallet_owner ON public.learning_wallet_items
  FOR ALL USING (auth.uid() = owner_uid) WITH CHECK (auth.uid() = owner_uid);

DROP POLICY IF EXISTS verifications_read ON public.verification_records;
CREATE POLICY verifications_read ON public.verification_records FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS verifications_admin_write ON public.verification_records;
CREATE POLICY verifications_admin_write ON public.verification_records
  FOR ALL USING (public.is_editor()) WITH CHECK (public.is_editor());

DROP POLICY IF EXISTS feature_flags_read ON public.feature_flags;
CREATE POLICY feature_flags_read ON public.feature_flags FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS feature_flags_admin_write ON public.feature_flags;
CREATE POLICY feature_flags_admin_write ON public.feature_flags
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS opps_public_read ON public.education_opportunities;
CREATE POLICY opps_public_read ON public.education_opportunities FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS opps_admin_write ON public.education_opportunities;
CREATE POLICY opps_admin_write ON public.education_opportunities
  FOR ALL USING (public.is_editor()) WITH CHECK (public.is_editor());

-- Payments & Webhooks: users view own orders; ONLY service_role writes webhook ledger
DROP POLICY IF EXISTS payment_orders_select_own ON public.payment_orders;
CREATE POLICY payment_orders_select_own ON public.payment_orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_super_admin());
DROP POLICY IF EXISTS payment_events_admin_read ON public.payment_webhook_events;
CREATE POLICY payment_events_admin_read ON public.payment_webhook_events
  FOR SELECT USING (public.is_super_admin());

-- Storage assets metadata
DROP POLICY IF EXISTS storage_assets_select ON public.storage_assets;
CREATE POLICY storage_assets_select ON public.storage_assets
  FOR SELECT USING (
    is_public = TRUE
    OR auth.uid() = owner_uid
    OR (institution_id IS NOT NULL AND public.is_school_staff_for(institution_id))
  );
DROP POLICY IF EXISTS storage_assets_insert ON public.storage_assets;
CREATE POLICY storage_assets_insert ON public.storage_assets
  FOR INSERT WITH CHECK (public.is_verified_user() AND auth.uid() = owner_uid);
DROP POLICY IF EXISTS storage_assets_delete ON public.storage_assets;
CREATE POLICY storage_assets_delete ON public.storage_assets
  FOR DELETE USING (auth.uid() = owner_uid OR public.is_super_admin());

-- Audit logs: append-only (server/admin read only, zero client delete/update)
DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT USING (public.is_super_admin());
