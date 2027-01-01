-- =============================================================================
-- Học Hành Asia V17 RC2 — Final Production Security Hardening (Migration 004)
-- Version: v17.0.0-rc2
--
-- PURPOSE (Idempotent, preserves existing data & legacy Firebase rollback):
-- 1. Anti self-verification & anti self-approval triggers on institutions,
--    courses, partner_applications, education_bookings, driving_practice_bookings,
--    education_requests, education_proposals, profiles, and storage_assets.
-- 2. Anti fake verified-enrollment review trigger & zero-PII public review RPC
--    (list_public_course_reviews) — hides reviewer user_id & registration_id
--    from anonymous Data API callers.
-- 3. Strict registration status workflow enforcement (learners can only cancel).
-- 4. Strict cross-tenant & child-ownership checks (application_shares,
--    resource_locks, course_reviews, registrations, request_private_contacts).
-- 5. Storage path traversal guards ('..') & explicit UPDATE policies across buckets.
-- 6. Least-privilege PostgreSQL Data API GRANT / REVOKE matrix for anon,
--    authenticated, and service_role + RPC EXECUTE lockdown.
-- =============================================================================

-- =============================================================================
-- 1. Hardened Security Helper Functions
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_privileged_backend()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(NULLIF(current_setting('request.jwt.claim.role', TRUE), ''), '') = 'service_role'
    OR COALESCE(NULLIF(current_setting('request.jwt.claims', TRUE), '')::jsonb ->> 'role', '') = 'service_role'
    OR (auth.uid() IS NULL AND current_user NOT IN ('anon', 'authenticated'));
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
    AND inst_id <> ''
    AND (
      public.is_super_admin()
      OR (
        public.current_user_role() = 'school_manager'
        AND public.current_managed_institution_id() <> ''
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
    AND inst_id <> ''
    AND (
      public.is_editor()
      OR (
        public.current_user_role() IN ('school_manager', 'counselor')
        AND public.current_managed_institution_id() <> ''
        AND public.current_managed_institution_id() = inst_id
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.is_child_parent(p_child_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_child_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.child_profiles c
      WHERE c.id = p_child_id
        AND auth.uid() = ANY(c.parent_uids)
    );
$$;

CREATE OR REPLACE FUNCTION public.user_owns_booking(p_booking_id TEXT, p_inst_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_booking_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.education_bookings b
      WHERE b.id = p_booking_id
        AND b.owner_uid = auth.uid()
        AND b.institution_id = p_inst_id
    );
$$;

CREATE OR REPLACE FUNCTION public.is_verified_course_enrollment(
  p_course_id TEXT,
  p_user_id UUID,
  p_registration_id TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_course_id IS NOT NULL
    AND p_user_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.registrations r
      WHERE r.course_id = p_course_id
        AND r.user_id = p_user_id
        AND r.status IN ('confirmed', 'enrolled', 'completed')
        AND (p_registration_id IS NULL OR r.id = p_registration_id)
    );
$$;

-- Safe non-PII public course reviews RPC (never returns user_id or registration_id)
CREATE OR REPLACE FUNCTION public.list_public_course_reviews(p_course_id TEXT)
RETURNS TABLE (
  id TEXT,
  course_id TEXT,
  institution_id TEXT,
  rating INTEGER,
  comment TEXT,
  verified_enrollment BOOLEAN,
  partner_reply TEXT,
  replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.course_id,
    r.institution_id,
    r.rating,
    r.comment,
    r.verified_enrollment,
    r.partner_reply,
    r.replied_at,
    r.created_at,
    r.updated_at
  FROM public.course_reviews r
  WHERE r.course_id = p_course_id
    AND EXISTS (
      SELECT 1
      FROM public.courses c
      WHERE c.id = r.course_id
        AND c.approval_status = 'approved'
        AND c.is_deleted = FALSE
        AND c.is_hidden = FALSE
    )
  ORDER BY r.created_at DESC
  LIMIT 100;
$$;

-- =============================================================================
-- 2. Column-Level Governance & Anti-Tampering Triggers
-- =============================================================================

-- 2a. Profiles: prevent changing identity/email/demo flags
CREATE OR REPLACE FUNCTION public.enforce_profile_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.legacy_firebase_uid IS DISTINCT FROM OLD.legacy_firebase_uid
     OR NEW.is_demo IS DISTINCT FROM OLD.is_demo
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'PROFILE_IMMUTABLE_FIELDS_RESTRICTED';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_immutability ON public.profiles;
CREATE TRIGGER trg_profiles_immutability
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_immutability();

-- 2b. Institutions: block self-verification & deletion flags by school_manager
CREATE OR REPLACE FUNCTION public.enforce_institution_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() OR public.is_editor() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'INSTITUTION_INSERT_EDITOR_ONLY';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.verified IS DISTINCT FROM OLD.verified
     OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
     OR NEW.source_url IS DISTINCT FROM OLD.source_url
     OR NEW.is_demo IS DISTINCT FROM OLD.is_demo
     OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.environment IS DISTINCT FROM OLD.environment
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'INSTITUTION_VERIFICATION_EDITOR_ONLY';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_institutions_governance ON public.institutions;
CREATE TRIGGER trg_institutions_governance
  BEFORE INSERT OR UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_institution_governance();

-- 2c. Courses: block self-approval, self-verification, metric spoofing & cross-tenant moves
CREATE OR REPLACE FUNCTION public.enforce_course_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() OR public.is_editor() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.approval_status NOT IN ('draft', 'pending') THEN
      RAISE EXCEPTION 'COURSE_SELF_APPROVAL_DENIED';
    END IF;
    IF NEW.verification_status <> 'unverified'
       OR NEW.featured = TRUE
       OR NEW.most_viewed = TRUE
       OR NEW.is_sponsored = TRUE
       OR NEW.fee_confirmed = TRUE
       OR NEW.window_confirmed = TRUE
       OR NEW.is_deleted = TRUE
       OR NEW.views <> 0
       OR NEW.rating <> 0
       OR NEW.review_count <> 0
       OR NEW.active_hold_count <> 0
       OR NEW.confirmed_count <> 0 THEN
      RAISE EXCEPTION 'COURSE_PRIVILEGED_FIELDS_DENIED';
    END IF;
    NEW.created_by := auth.uid();
    NEW.source_url := NULL;
    RETURN NEW;
  END IF;

  -- UPDATE: school_manager cannot move course across institutions or tamper with governance/metrics
  IF NEW.institution_id IS DISTINCT FROM OLD.institution_id
     OR NEW.id IS DISTINCT FROM OLD.id
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.data_source IS DISTINCT FROM OLD.data_source
     OR NEW.is_demo IS DISTINCT FROM OLD.is_demo
     OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
     OR NEW.featured IS DISTINCT FROM OLD.featured
     OR NEW.most_viewed IS DISTINCT FROM OLD.most_viewed
     OR NEW.is_sponsored IS DISTINCT FROM OLD.is_sponsored
     OR NEW.fee_confirmed IS DISTINCT FROM OLD.fee_confirmed
     OR NEW.window_confirmed IS DISTINCT FROM OLD.window_confirmed
     OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
     OR NEW.source_url IS DISTINCT FROM OLD.source_url
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.views IS DISTINCT FROM OLD.views
     OR NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.review_count IS DISTINCT FROM OLD.review_count
     OR NEW.active_hold_count IS DISTINCT FROM OLD.active_hold_count
     OR NEW.confirmed_count IS DISTINCT FROM OLD.confirmed_count THEN
    RAISE EXCEPTION 'COURSE_GOVERNANCE_FIELDS_EDITOR_ONLY';
  END IF;

  -- School manager cannot self-approve a course
  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     AND NEW.approval_status NOT IN ('draft', 'pending') THEN
    RAISE EXCEPTION 'COURSE_SELF_APPROVAL_DENIED';
  END IF;

  -- Critical edits on an approved course reset approval & verification for editorial re-review
  IF OLD.approval_status = 'approved' AND (
    NEW.title IS DISTINCT FROM OLD.title
    OR NEW.tuition_vnd IS DISTINCT FROM OLD.tuition_vnd
    OR NEW.summary IS DISTINCT FROM OLD.summary
    OR NEW.duration IS DISTINCT FROM OLD.duration
    OR NEW.certificate_name IS DISTINCT FROM OLD.certificate_name
  ) THEN
    NEW.approval_status := 'pending';
    NEW.verification_status := 'unverified';
    NEW.fee_confirmed := FALSE;
    NEW.window_confirmed := FALSE;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_courses_governance ON public.courses;
CREATE TRIGGER trg_courses_governance
  BEFORE INSERT OR UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.enforce_course_governance();

-- 2d. Registrations: enforce valid course->institution pairing & role-bound status transitions
CREATE OR REPLACE FUNCTION public.enforce_registration_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_inst TEXT;
BEGIN
  IF public.is_privileged_backend() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT c.institution_id INTO v_course_inst
    FROM public.courses c
    WHERE c.id = NEW.course_id
      AND c.approval_status = 'approved'
      AND c.is_deleted = FALSE
      AND c.is_hidden = FALSE;

    IF v_course_inst IS NULL OR v_course_inst IS DISTINCT FROM NEW.institution_id THEN
      RAISE EXCEPTION 'REGISTRATION_COURSE_INSTITUTION_MISMATCH';
    END IF;

    IF NEW.status NOT IN ('submitted', 'waitlisted') THEN
      RAISE EXCEPTION 'REGISTRATION_INVALID_INITIAL_STATUS';
    END IF;

    RETURN NEW;
  END IF;

  -- UPDATE: identity & foreign keys are always immutable
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.course_id IS DISTINCT FROM OLD.course_id
     OR NEW.institution_id IS DISTINCT FROM OLD.institution_id
     OR NEW.managed_child_id IS DISTINCT FROM OLD.managed_child_id THEN
    RAISE EXCEPTION 'REGISTRATION_IDENTITY_IMMUTABLE';
  END IF;

  -- Same-tenant school staff / editor may transition statuses but cannot spoof learner contact info
  IF public.is_school_staff_for(OLD.institution_id) THEN
    IF NEW.learner_name IS DISTINCT FROM OLD.learner_name
       OR NEW.phone IS DISTINCT FROM OLD.phone
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.intent IS DISTINCT FROM OLD.intent
       OR NEW.note IS DISTINCT FROM OLD.note THEN
      RAISE EXCEPTION 'REGISTRATION_LEARNER_DATA_IMMUTABLE';
    END IF;
    RETURN NEW;
  END IF;

  -- Learner owner: can ONLY cancel their own registration (never self-confirm/enroll/complete)
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled' THEN
    RAISE EXCEPTION 'REGISTRATION_STATUS_TRANSITION_DENIED';
  END IF;

  IF OLD.status IN ('completed', 'cancelled', 'expired') AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'REGISTRATION_TERMINAL_STATE_LOCKED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_registrations_governance ON public.registrations;
CREATE TRIGGER trg_registrations_governance
  BEFORE INSERT OR UPDATE ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_registration_governance();

-- 2e. Course Reviews: block fake verified_enrollment, cross-tenant course mismatch & reply spoofing
CREATE OR REPLACE FUNCTION public.enforce_course_review_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_inst TEXT;
  v_is_verified BOOLEAN;
BEGIN
  IF public.is_privileged_backend() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT c.institution_id INTO v_course_inst
    FROM public.courses c
    WHERE c.id = NEW.course_id AND c.is_deleted = FALSE;

    IF v_course_inst IS NULL OR v_course_inst IS DISTINCT FROM NEW.institution_id THEN
      RAISE EXCEPTION 'REVIEW_COURSE_INSTITUTION_MISMATCH';
    END IF;

    IF NEW.partner_reply IS NOT NULL OR NEW.replied_by IS NOT NULL OR NEW.replied_at IS NOT NULL THEN
      RAISE EXCEPTION 'REVIEW_PARTNER_REPLY_ON_INSERT_DENIED';
    END IF;

    v_is_verified := public.is_verified_course_enrollment(NEW.course_id, auth.uid(), NEW.registration_id);

    IF NEW.verified_enrollment = TRUE AND NOT v_is_verified THEN
      RAISE EXCEPTION 'FAKE_VERIFIED_REVIEW_DENIED';
    END IF;

    -- Always derive verified_enrollment server-side from confirmed/enrolled/completed registrations
    NEW.verified_enrollment := v_is_verified;
    IF NOT v_is_verified THEN
      NEW.registration_id := NULL;
    END IF;

    RETURN NEW;
  END IF;

  -- UPDATE: immutable keys
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.course_id IS DISTINCT FROM OLD.course_id
     OR NEW.institution_id IS DISTINCT FROM OLD.institution_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.registration_id IS DISTINCT FROM OLD.registration_id
     OR NEW.verified_enrollment IS DISTINCT FROM OLD.verified_enrollment THEN
    RAISE EXCEPTION 'REVIEW_VERIFICATION_FIELDS_IMMUTABLE';
  END IF;

  -- School staff (not reviewer owner, not editor) may ONLY set partner_reply fields
  IF public.is_school_staff_for(OLD.institution_id) AND NOT public.is_editor() AND auth.uid() <> OLD.user_id THEN
    IF NEW.rating IS DISTINCT FROM OLD.rating OR NEW.comment IS DISTINCT FROM OLD.comment THEN
      RAISE EXCEPTION 'STAFF_CANNOT_EDIT_LEARNER_REVIEW';
    END IF;
    NEW.replied_by := auth.uid();
    NEW.replied_at := NOW();
    RETURN NEW;
  END IF;

  -- Review owner (not staff/editor) cannot forge partner replies
  IF auth.uid() = OLD.user_id AND NOT public.is_school_staff_for(OLD.institution_id) THEN
    IF NEW.partner_reply IS DISTINCT FROM OLD.partner_reply
       OR NEW.replied_by IS DISTINCT FROM OLD.replied_by
       OR NEW.replied_at IS DISTINCT FROM OLD.replied_at THEN
      RAISE EXCEPTION 'REVIEW_PARTNER_REPLY_STAFF_ONLY';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_course_reviews_integrity ON public.course_reviews;
CREATE TRIGGER trg_course_reviews_integrity
  BEFORE INSERT OR UPDATE ON public.course_reviews
  FOR EACH ROW EXECUTE FUNCTION public.enforce_course_review_integrity();

-- 2f. Partner Applications: prevent self-assigning reviewer/plan/verified status
CREATE OR REPLACE FUNCTION public.enforce_partner_app_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() OR public.is_editor() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.verification_status NOT IN ('submitted', 'pending_review')
       OR NEW.sandbox_plan_tier <> 'free'
       OR NEW.assigned_reviewer_uid IS NOT NULL
       OR NEW.reviewer_note IS NOT NULL
       OR NEW.linked_institution_id IS NOT NULL THEN
      RAISE EXCEPTION 'PARTNER_APP_PRIVILEGED_FIELDS_DENIED';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'PARTNER_APP_UPDATE_EDITOR_ONLY';
END;
$$;

DROP TRIGGER IF EXISTS trg_partner_apps_governance ON public.partner_applications;
CREATE TRIGGER trg_partner_apps_governance
  BEFORE INSERT OR UPDATE ON public.partner_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_partner_app_governance();

-- 2g. Education Bookings: prevent self-confirm, self-verify & cross-tenant hijack
CREATE OR REPLACE FUNCTION public.enforce_education_booking_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'requested'
       OR NEW.resource_verified = TRUE
       OR NEW.staff_confirmation_note IS NOT NULL
       OR NEW.handled_by_uid IS NOT NULL
       OR NEW.handled_at IS NOT NULL THEN
      RAISE EXCEPTION 'BOOKING_PRIVILEGED_FIELDS_DENIED';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.booking_code IS DISTINCT FROM OLD.booking_code
     OR NEW.owner_uid IS DISTINCT FROM OLD.owner_uid
     OR NEW.institution_id IS DISTINCT FROM OLD.institution_id THEN
    RAISE EXCEPTION 'BOOKING_IDENTITY_IMMUTABLE';
  END IF;

  IF public.is_school_manager_for(OLD.institution_id) THEN
    NEW.handled_by_uid := auth.uid();
    NEW.handled_at := NOW();
    RETURN NEW;
  END IF;

  -- Learner owner: can ONLY cancel their own booking and cannot touch staff/verification fields
  IF NEW.resource_verified IS DISTINCT FROM OLD.resource_verified
     OR NEW.staff_confirmation_note IS DISTINCT FROM OLD.staff_confirmation_note
     OR NEW.handled_by_uid IS DISTINCT FROM OLD.handled_by_uid
     OR NEW.handled_at IS DISTINCT FROM OLD.handled_at
     OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled') THEN
    RAISE EXCEPTION 'BOOKING_STATUS_TRANSITION_DENIED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_education_bookings_governance ON public.education_bookings;
CREATE TRIGGER trg_education_bookings_governance
  BEFORE INSERT OR UPDATE ON public.education_bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_education_booking_governance();

-- 2h. Driving Practice Bookings: harden INSERT & UPDATE beyond booking_kind
CREATE OR REPLACE FUNCTION public.enforce_driving_booking_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'scheduled'
       OR NEW.handled_by_uid IS NOT NULL
       OR NEW.handled_at IS NOT NULL
       OR NEW.instructor_id IS NOT NULL
       OR NEW.vehicle_id IS NOT NULL THEN
      RAISE EXCEPTION 'DRIVING_BOOKING_INITIAL_FIELDS_DENIED';
    END IF;
    IF NEW.education_booking_id IS NOT NULL
       AND NOT public.user_owns_booking(NEW.education_booking_id, NEW.institution_id) THEN
      RAISE EXCEPTION 'DRIVING_EDUCATION_BOOKING_MISMATCH';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.booking_kind IS DISTINCT FROM OLD.booking_kind
     OR NEW.owner_uid IS DISTINCT FROM OLD.owner_uid THEN
    RAISE EXCEPTION 'BOOKING_KIND_IMMUTABLE';
  END IF;

  IF OLD.institution_id IS NOT NULL AND public.is_school_manager_for(OLD.institution_id) THEN
    IF NEW.institution_id IS DISTINCT FROM OLD.institution_id THEN
      RAISE EXCEPTION 'OFFICIAL_BOOKING_INSTITUTION_IMMUTABLE';
    END IF;
    NEW.handled_by_uid := auth.uid();
    NEW.handled_at := NOW();
    RETURN NEW;
  END IF;

  -- Non-manager (learner): strict field & transition locks
  IF NEW.institution_id IS DISTINCT FROM OLD.institution_id
     OR NEW.education_booking_id IS DISTINCT FROM OLD.education_booking_id
     OR NEW.instructor_id IS DISTINCT FROM OLD.instructor_id
     OR NEW.vehicle_id IS DISTINCT FROM OLD.vehicle_id
     OR NEW.handled_by_uid IS DISTINCT FROM OLD.handled_by_uid
     OR NEW.handled_at IS DISTINCT FROM OLD.handled_at THEN
    RAISE EXCEPTION 'OFFICIAL_BOOKING_FIELDS_RESTRICTED';
  END IF;

  IF OLD.booking_kind = 'booking_request' THEN
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancel_requested' THEN
      RAISE EXCEPTION 'OFFICIAL_DRIVING_STATUS_TRANSITION_DENIED';
    END IF;
  ELSE
    IF NEW.status NOT IN ('scheduled', 'cancelled') THEN
      RAISE EXCEPTION 'PERSONAL_PLAN_STATUS_INVALID';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_driving_booking_immutability ON public.driving_practice_bookings;
CREATE TRIGGER trg_driving_booking_immutability
  BEFORE INSERT OR UPDATE ON public.driving_practice_bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_driving_booking_immutability();

-- 2i. Education Requests: block owner_uid transfer & report_count reset
CREATE OR REPLACE FUNCTION public.enforce_education_request_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_privileged_backend() OR public.is_editor() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'open' OR NEW.report_count <> 0 THEN
      RAISE EXCEPTION 'REQUEST_INITIAL_FIELDS_DENIED';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.owner_uid IS DISTINCT FROM OLD.owner_uid
     OR NEW.report_count IS DISTINCT FROM OLD.report_count
     OR (OLD.status = 'flagged' AND NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'REQUEST_MODERATION_FIELDS_RESTRICTED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_education_requests_governance ON public.education_requests;
CREATE TRIGGER trg_education_requests_governance
  BEFORE INSERT OR UPDATE ON public.education_requests
  FOR EACH ROW EXECUTE FUNCTION public.enforce_education_request_governance();

-- 2j. Education Proposals: verify partner school ownership & server-derived partner_verified
CREATE OR REPLACE FUNCTION public.enforce_education_proposal_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req_owner UUID;
  v_inst_verified BOOLEAN;
BEGIN
  IF public.is_privileged_backend() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_school_staff_for(NEW.partner_id) THEN
      RAISE EXCEPTION 'PROPOSAL_PARTNER_TENANT_REQUIRED';
    END IF;

    SELECT owner_uid INTO v_req_owner
    FROM public.education_requests
    WHERE id = NEW.request_id;

    IF v_req_owner IS NULL OR v_req_owner IS DISTINCT FROM NEW.request_owner_uid THEN
      RAISE EXCEPTION 'PROPOSAL_REQUEST_OWNER_MISMATCH';
    END IF;

    SELECT verified INTO v_inst_verified
    FROM public.institutions
    WHERE id = NEW.partner_id;

    IF NEW.partner_verified = TRUE AND NOT COALESCE(v_inst_verified, FALSE) THEN
      RAISE EXCEPTION 'FAKE_VERIFIED_PARTNER_PROPOSAL_DENIED';
    END IF;

    IF NEW.status <> 'submitted' THEN
      RAISE EXCEPTION 'PROPOSAL_INVALID_INITIAL_STATUS';
    END IF;

    NEW.partner_verified := COALESCE(v_inst_verified, FALSE);
    RETURN NEW;
  END IF;

  -- UPDATE: immutable keys & verification flag
  IF NEW.request_id IS DISTINCT FROM OLD.request_id
     OR NEW.request_owner_uid IS DISTINCT FROM OLD.request_owner_uid
     OR NEW.partner_id IS DISTINCT FROM OLD.partner_id
     OR NEW.partner_uid IS DISTINCT FROM OLD.partner_uid
     OR NEW.partner_verified IS DISTINCT FROM OLD.partner_verified THEN
    RAISE EXCEPTION 'PROPOSAL_IDENTITY_IMMUTABLE';
  END IF;

  IF public.is_editor() THEN
    RETURN NEW;
  END IF;

  IF auth.uid() = OLD.partner_uid THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.learner_feedback_note IS DISTINCT FROM OLD.learner_feedback_note THEN
      RAISE EXCEPTION 'PROPOSAL_PARTNER_STATUS_LOCKED';
    END IF;
    RETURN NEW;
  END IF;

  IF auth.uid() = OLD.request_owner_uid THEN
    IF NEW.tuition_vnd IS DISTINCT FROM OLD.tuition_vnd
       OR NEW.course_title IS DISTINCT FROM OLD.course_title
       OR NEW.terms_note IS DISTINCT FROM OLD.terms_note
       OR NEW.discount_note IS DISTINCT FROM OLD.discount_note
       OR NEW.message IS DISTINCT FROM OLD.message THEN
      RAISE EXCEPTION 'PROPOSAL_OWNER_CANNOT_EDIT_TERMS';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'PROPOSAL_UPDATE_DENIED';
END;
$$;

DROP TRIGGER IF EXISTS trg_education_proposals_governance ON public.education_proposals;
CREATE TRIGGER trg_education_proposals_governance
  BEFORE INSERT OR UPDATE ON public.education_proposals
  FOR EACH ROW EXECUTE FUNCTION public.enforce_education_proposal_governance();

-- =============================================================================
-- 3. Tightened RLS Policies (Close RC1 Gaps)
-- =============================================================================

-- Registrations: learner may only update to cancelled
DROP POLICY IF EXISTS registrations_update ON public.registrations;
CREATE POLICY registrations_update ON public.registrations
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_school_staff_for(institution_id))
  WITH CHECK (
    (auth.uid() = user_id AND status = 'cancelled')
    OR public.is_school_staff_for(institution_id)
  );

-- Course reviews: direct SELECT restricted to owner / same-tenant staff / editor (public uses RPC)
DROP POLICY IF EXISTS reviews_public_read ON public.course_reviews;
DROP POLICY IF EXISTS reviews_select_authorized ON public.course_reviews;
CREATE POLICY reviews_select_authorized ON public.course_reviews
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.is_school_staff_for(institution_id)
    OR public.is_editor()
  );

DROP POLICY IF EXISTS reviews_update_owner_or_staff ON public.course_reviews;
CREATE POLICY reviews_update_owner_or_staff ON public.course_reviews
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_school_staff_for(institution_id))
  WITH CHECK (auth.uid() = user_id OR public.is_school_staff_for(institution_id));

-- Application shares: verify child ownership on writes
DROP POLICY IF EXISTS app_shares_owner_write ON public.application_shares;
CREATE POLICY app_shares_owner_write ON public.application_shares
  FOR ALL
  USING (auth.uid() = owner_uid)
  WITH CHECK (
    auth.uid() = owner_uid
    AND (child_id IS NULL OR public.is_child_parent(child_id))
  );

-- Education bookings: explicit WITH CHECK
DROP POLICY IF EXISTS bookings_update ON public.education_bookings;
CREATE POLICY bookings_update ON public.education_bookings
  FOR UPDATE
  USING (auth.uid() = owner_uid OR public.is_school_manager_for(institution_id))
  WITH CHECK (
    (auth.uid() = owner_uid AND status = 'cancelled')
    OR public.is_school_manager_for(institution_id)
  );

-- Resource locks: verify caller actually owns the referenced booking in that institution
DROP POLICY IF EXISTS resource_locks_insert ON public.resource_locks;
CREATE POLICY resource_locks_insert ON public.resource_locks
  FOR INSERT WITH CHECK (
    public.is_verified_user()
    AND auth.uid() = owner_uid
    AND public.user_owns_booking(booking_id, institution_id)
  );

-- Driving bookings: enforce initial status = 'scheduled'
DROP POLICY IF EXISTS driving_insert ON public.driving_practice_bookings;
CREATE POLICY driving_insert ON public.driving_practice_bookings
  FOR INSERT WITH CHECK (
    public.is_verified_user()
    AND auth.uid() = owner_uid
    AND status = 'scheduled'
    AND handled_by_uid IS NULL
    AND handled_at IS NULL
    AND instructor_id IS NULL
    AND vehicle_id IS NULL
    AND (booking_kind = 'personal_plan' OR institution_id IS NOT NULL)
  );

DROP POLICY IF EXISTS driving_update ON public.driving_practice_bookings;
CREATE POLICY driving_update ON public.driving_practice_bookings
  FOR UPDATE
  USING (
    auth.uid() = owner_uid
    OR (institution_id IS NOT NULL AND public.is_school_manager_for(institution_id))
  )
  WITH CHECK (
    (auth.uid() = owner_uid AND booking_kind = 'personal_plan' AND status IN ('scheduled', 'cancelled'))
    OR (auth.uid() = owner_uid AND booking_kind = 'booking_request' AND status IN ('scheduled', 'cancel_requested'))
    OR (institution_id IS NOT NULL AND public.is_school_manager_for(institution_id))
  );

-- Education requests: explicit WITH CHECK
DROP POLICY IF EXISTS requests_update_own ON public.education_requests;
CREATE POLICY requests_update_own ON public.education_requests
  FOR UPDATE
  USING (auth.uid() = owner_uid OR public.is_editor())
  WITH CHECK (auth.uid() = owner_uid OR public.is_editor());

-- Request private contacts: block empty-string leak & require verified staff role + parent consent
DROP POLICY IF EXISTS private_contacts_select ON public.request_private_contacts;
CREATE POLICY private_contacts_select ON public.request_private_contacts
  FOR SELECT USING (
    auth.uid() = owner_uid
    OR public.is_super_admin()
    OR (
      public.is_verified_user()
      AND public.current_user_role() IN ('school_manager', 'counselor')
      AND public.current_managed_institution_id() <> ''
      AND contact_consent_shared = TRUE
      AND public.current_managed_institution_id() = ANY(consented_partner_ids)
      AND EXISTS (
        SELECT 1
        FROM public.education_requests req
        WHERE req.id = request_id
          AND req.contact_consent_shared = TRUE
      )
    )
  );

-- Education proposals: require partner tenant membership on INSERT & explicit WITH CHECK on UPDATE
DROP POLICY IF EXISTS proposals_insert ON public.education_proposals;
CREATE POLICY proposals_insert ON public.education_proposals
  FOR INSERT WITH CHECK (
    public.is_verified_user()
    AND auth.uid() = partner_uid
    AND public.is_school_staff_for(partner_id)
    AND status = 'submitted'
  );

DROP POLICY IF EXISTS proposals_update ON public.education_proposals;
CREATE POLICY proposals_update ON public.education_proposals
  FOR UPDATE
  USING (auth.uid() = partner_uid OR auth.uid() = request_owner_uid OR public.is_editor())
  WITH CHECK (auth.uid() = partner_uid OR auth.uid() = request_owner_uid OR public.is_editor());

-- Storage asset metadata: verify institution membership & bucket publicity alignment
DROP POLICY IF EXISTS storage_assets_insert ON public.storage_assets;
CREATE POLICY storage_assets_insert ON public.storage_assets
  FOR INSERT WITH CHECK (
    public.is_verified_user()
    AND auth.uid() = owner_uid
    AND object_path NOT LIKE '%..%'
    AND object_path NOT LIKE '/%'
    AND (
      (bucket_id IN ('public-catalog', 'course-media') AND is_public = TRUE AND public.is_editor())
      OR (
        bucket_id = 'learner-private'
        AND is_public = FALSE
        AND split_part(object_path, '/', 1) = auth.uid()::text
      )
      OR (
        bucket_id = 'partner-documents'
        AND is_public = FALSE
        AND (
          public.is_editor()
          OR (institution_id IS NOT NULL AND public.is_school_manager_for(institution_id))
          OR split_part(object_path, '/', 1) = auth.uid()::text
        )
      )
    )
  );

-- =============================================================================
-- 4. Hardened Storage Object Policies (Traversal Guards + UPDATE Policies)
-- =============================================================================
DROP POLICY IF EXISTS storage_public_catalog_write ON storage.objects;
CREATE POLICY storage_public_catalog_write ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('public-catalog', 'course-media')
    AND public.is_editor()
    AND name NOT LIKE '%..%'
    AND name NOT LIKE '/%'
  );

DROP POLICY IF EXISTS storage_public_catalog_update ON storage.objects;
CREATE POLICY storage_public_catalog_update ON storage.objects
  FOR UPDATE
  USING (bucket_id IN ('public-catalog', 'course-media') AND public.is_editor())
  WITH CHECK (
    bucket_id IN ('public-catalog', 'course-media')
    AND public.is_editor()
    AND name NOT LIKE '%..%'
    AND name NOT LIKE '/%'
  );

DROP POLICY IF EXISTS storage_learner_private_insert ON storage.objects;
CREATE POLICY storage_learner_private_insert ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'learner-private'
    AND public.is_verified_user()
    AND name NOT LIKE '%..%'
    AND name NOT LIKE '/%'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS storage_learner_private_update ON storage.objects;
CREATE POLICY storage_learner_private_update ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'learner-private'
    AND public.is_verified_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'learner-private'
    AND public.is_verified_user()
    AND name NOT LIKE '%..%'
    AND name NOT LIKE '/%'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS storage_partner_docs_insert ON storage.objects;
CREATE POLICY storage_partner_docs_insert ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'partner-documents'
    AND public.is_verified_user()
    AND name NOT LIKE '%..%'
    AND name NOT LIKE '/%'
    AND (
      public.is_editor()
      OR public.is_school_manager_for((storage.foldername(name))[1])
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS storage_partner_docs_update ON storage.objects;
CREATE POLICY storage_partner_docs_update ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'partner-documents'
    AND (
      public.is_editor()
      OR public.is_school_manager_for((storage.foldername(name))[1])
      OR owner = auth.uid()
    )
  )
  WITH CHECK (
    bucket_id = 'partner-documents'
    AND name NOT LIKE '%..%'
    AND name NOT LIKE '/%'
    AND (
      public.is_editor()
      OR public.is_school_manager_for((storage.foldername(name))[1])
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- =============================================================================
-- 5. Least-Privilege Data API GRANT / REVOKE Matrix & RPC Lockdown
-- =============================================================================
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Zero anonymous Data API access on ALL PII, tenant, financial, and audit tables
REVOKE ALL ON TABLE
  public.profiles,
  public.user_roles,
  public.super_admin_bootstrap,
  public.registrations,
  public.registration_internal_notes,
  public.course_reviews,
  public.child_profiles,
  public.application_shares,
  public.partner_applications,
  public.partner_subscriptions,
  public.education_bookings,
  public.resource_locks,
  public.driving_practice_bookings,
  public.request_private_contacts,
  public.education_proposals,
  public.learning_passports,
  public.learning_wallet_items,
  public.payment_orders,
  public.payment_webhook_events,
  public.storage_assets,
  public.audit_logs
FROM anon;

-- Anonymous may ONLY read public non-PII catalog tables (filtered further by RLS)
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.education_categories,
  public.institutions,
  public.courses,
  public.editorial_posts,
  public.education_requests,
  public.verification_records,
  public.feature_flags,
  public.education_opportunities
FROM anon;

GRANT SELECT ON TABLE
  public.education_categories,
  public.institutions,
  public.courses,
  public.editorial_posts,
  public.education_requests,
  public.verification_records,
  public.feature_flags,
  public.education_opportunities
TO anon;

-- Server-only / immutable tables: zero client writes even for authenticated users
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.super_admin_bootstrap,
  public.payment_orders,
  public.payment_webhook_events,
  public.audit_logs
FROM authenticated;

REVOKE ALL ON TABLE public.super_admin_bootstrap FROM authenticated;

-- Prevent destructive client DELETE on records requiring audit history
REVOKE DELETE ON TABLE
  public.registrations,
  public.education_bookings,
  public.partner_applications,
  public.institutions,
  public.courses,
  public.course_reviews
FROM authenticated;

-- Explicit RPC execution permissions
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_profile_immutability() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_institution_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_course_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_registration_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_course_review_integrity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_partner_app_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_education_booking_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_driving_booking_immutability() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_education_request_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_education_proposal_governance() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.claim_super_admin_bootstrap() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_super_admin_bootstrap() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.process_payos_webhook_event(TEXT, TEXT, BIGINT, BIGINT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_payos_webhook_event(TEXT, TEXT, BIGINT, BIGINT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.list_public_course_reviews(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_course_reviews(TEXT) TO anon, authenticated, service_role;
