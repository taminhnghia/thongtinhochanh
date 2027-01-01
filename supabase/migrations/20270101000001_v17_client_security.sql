-- V17 RC2 candidate: harden existing V17 tables without dropping or rewriting data.
-- Apply only after migrations 001-003. No demo data, payment activation or secret.
BEGIN;

-- Reset broad default table grants only for the 29 tables owned by this app.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','user_roles','super_admin_bootstrap','education_categories','institutions','courses','registrations','registration_internal_notes','editorial_posts','course_reviews','child_profiles','application_shares','partner_applications','partner_subscriptions','education_bookings','resource_locks','driving_practice_bookings','education_requests','request_private_contacts','education_proposals','learning_passports','learning_wallet_items','verification_records','feature_flags','education_opportunities','payment_orders','payment_webhook_events','storage_assets','audit_logs'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO service_role',t);
  END LOOP;
END $$;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.education_categories, public.institutions, public.courses,
  public.editorial_posts, public.education_opportunities, public.feature_flags TO anon;
GRANT SELECT ON public.profiles, public.user_roles, public.education_categories,
  public.institutions, public.courses, public.registrations, public.registration_internal_notes,
  public.editorial_posts, public.course_reviews, public.child_profiles, public.application_shares,
  public.partner_applications, public.partner_subscriptions, public.education_bookings,
  public.resource_locks, public.driving_practice_bookings, public.education_requests,
  public.request_private_contacts, public.education_proposals, public.learning_passports,
  public.learning_wallet_items, public.verification_records, public.feature_flags,
  public.education_opportunities, public.payment_orders, public.payment_webhook_events,
  public.storage_assets, public.audit_logs TO authenticated;
GRANT UPDATE (saved_course_ids,preferred_location_id,preferred_locale,display_name,photo_url)
  ON public.profiles TO authenticated;
GRANT INSERT, UPDATE ON public.institutions, public.courses, public.registrations,
  public.course_reviews, public.partner_applications, public.education_bookings,
  public.driving_practice_bookings, public.education_requests, public.education_proposals TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.user_roles, public.education_categories,
  public.registration_internal_notes, public.editorial_posts, public.child_profiles,
  public.application_shares, public.partner_subscriptions, public.request_private_contacts,
  public.learning_passports, public.learning_wallet_items, public.verification_records,
  public.feature_flags, public.education_opportunities TO authenticated;
GRANT INSERT, DELETE ON public.resource_locks, public.storage_assets TO authenticated;
GRANT DELETE ON public.driving_practice_bookings TO authenticated;

-- Suspended accounts cannot perform verified writes or use elevated role helpers.
CREATE OR REPLACE FUNCTION public.is_verified_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(
    SELECT 1 FROM auth.users u JOIN public.user_roles r ON r.user_id=u.id
    WHERE u.id=auth.uid() AND u.email_confirmed_at IS NOT NULL AND r.status='active'
 );
$$;
-- Only explicitly authorized RPCs callable; helpers remain callable for RLS.
REVOKE ALL ON FUNCTION public.claim_super_admin_bootstrap() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_super_admin_bootstrap() TO authenticated;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_driving_booking_immutability() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.process_payos_webhook_event(text,text,bigint,bigint,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_payos_webhook_event(text,text,bigint,bigint,text) TO service_role;

-- Public catalog cannot accidentally publish demo data. Private evidence and
-- learner details are owner/staff only; a future sanitized public projection
-- can deliberately expose non-identifying review/request fields.
DROP POLICY IF EXISTS institutions_public_read ON public.institutions;
CREATE POLICY institutions_public_read ON public.institutions FOR SELECT USING (
  (is_deleted=false AND is_active=true AND is_demo=false AND environment='production')
  OR public.is_school_staff_for(id)
);
DROP POLICY IF EXISTS courses_public_read ON public.courses;
CREATE POLICY courses_public_read ON public.courses FOR SELECT USING (
  (approval_status='approved' AND is_deleted=false AND is_hidden=false AND is_demo=false)
  OR public.is_school_staff_for(institution_id)
);
DROP POLICY IF EXISTS reviews_public_read ON public.course_reviews;
DROP POLICY IF EXISTS reviews_private_read ON public.course_reviews;
CREATE POLICY reviews_private_read ON public.course_reviews FOR SELECT TO authenticated
  USING (user_id=auth.uid() OR public.is_school_staff_for(institution_id));
DROP POLICY IF EXISTS requests_public_read ON public.education_requests;
DROP POLICY IF EXISTS requests_private_read ON public.education_requests;
CREATE POLICY requests_private_read ON public.education_requests FOR SELECT TO authenticated
  USING (owner_uid=auth.uid() OR public.is_editor() OR
    (public.is_verified_user() AND public.current_user_role() IN ('school_manager','counselor')
      AND public.current_managed_institution_id()<>'' AND status IN ('open','proposals_received')));
DROP POLICY IF EXISTS verifications_read ON public.verification_records;
DROP POLICY IF EXISTS verifications_staff_read ON public.verification_records;
CREATE POLICY verifications_staff_read ON public.verification_records FOR SELECT TO authenticated
  USING (public.is_editor());

-- Sensitive field/transition validation runs in addition to existing tenant RLS.
-- Invoker context preserves authenticated/anon identity; privileged database
-- migrations and trusted service-role paths are not blocked by client guards.
CREATE OR REPLACE FUNCTION public.guard_v17_client_write()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE editor boolean := public.is_editor();
BEGIN
  IF current_user NOT IN ('authenticated','anon') THEN RETURN NEW; END IF;
  IF NOT public.is_verified_user() THEN
    RAISE EXCEPTION 'VERIFIED_ACTIVE_ACCOUNT_REQUIRED' USING ERRCODE='42501';
  END IF;

  IF TG_TABLE_NAME='institutions' AND NOT editor THEN
    IF TG_OP='UPDATE' AND (
      NEW.id IS DISTINCT FROM OLD.id OR NEW.verified IS DISTINCT FROM OLD.verified
      OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
      OR NEW.is_demo IS DISTINCT FROM OLD.is_demo OR NEW.environment IS DISTINCT FROM OLD.environment
      OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
      OR NEW.source_url IS DISTINCT FROM OLD.source_url OR NEW.accreditation IS DISTINCT FROM OLD.accreditation
    ) THEN RAISE EXCEPTION 'INSTITUTION_TRUST_RESTRICTED' USING ERRCODE='42501'; END IF;
  ELSIF TG_TABLE_NAME='courses' THEN
    IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.institution_id IS DISTINCT FROM OLD.institution_id) THEN
      RAISE EXCEPTION 'COURSE_IDENTITY_IMMUTABLE' USING ERRCODE='42501';
    END IF;
    IF NOT editor AND (
      NEW.approval_status NOT IN ('draft','pending') OR NEW.verification_status NOT IN ('unverified','pending_review')
      OR NEW.is_demo OR NEW.featured OR NEW.is_sponsored OR NEW.fee_confirmed OR NEW.window_confirmed
    ) THEN RAISE EXCEPTION 'COURSE_REQUIRES_EDITORIAL_APPROVAL' USING ERRCODE='42501'; END IF;
    IF NOT editor THEN
      IF TG_OP='INSERT' AND (NEW.rating<>0 OR NEW.review_count<>0 OR NEW.views<>0 OR NEW.active_hold_count<>0 OR NEW.confirmed_count<>0) THEN
        RAISE EXCEPTION 'COURSE_COUNTERS_SERVER_ONLY' USING ERRCODE='42501';
      ELSIF TG_OP='UPDATE' AND (NEW.rating,NEW.review_count,NEW.views,NEW.active_hold_count,NEW.confirmed_count)
        IS DISTINCT FROM (OLD.rating,OLD.review_count,OLD.views,OLD.active_hold_count,OLD.confirmed_count) THEN
        RAISE EXCEPTION 'COURSE_COUNTERS_SERVER_ONLY' USING ERRCODE='42501';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME='registrations' THEN
    IF TG_OP='INSERT' THEN
      IF NEW.status<>'submitted' OR NOT EXISTS(
        SELECT 1 FROM public.courses c WHERE c.id=NEW.course_id AND c.institution_id=NEW.institution_id
        AND c.approval_status='approved' AND NOT c.is_demo AND NOT c.is_hidden AND NOT c.is_deleted
      ) THEN RAISE EXCEPTION 'INVALID_NEW_REGISTRATION' USING ERRCODE='42501'; END IF;
      IF NEW.managed_child_id IS NOT NULL AND NOT EXISTS(
        SELECT 1 FROM public.child_profiles p WHERE p.id=NEW.managed_child_id AND auth.uid()=ANY(p.parent_uids)
      ) THEN RAISE EXCEPTION 'CHILD_NOT_OWNED' USING ERRCODE='42501'; END IF;
    ELSE
      IF (NEW.id,NEW.user_id,NEW.course_id,NEW.institution_id,NEW.idempotency_key,NEW.managed_child_id)
        IS DISTINCT FROM (OLD.id,OLD.user_id,OLD.course_id,OLD.institution_id,OLD.idempotency_key,OLD.managed_child_id)
      THEN RAISE EXCEPTION 'REGISTRATION_IDENTITY_IMMUTABLE' USING ERRCODE='42501'; END IF;
      IF NOT public.is_school_staff_for(OLD.institution_id) AND NEW.status IS DISTINCT FROM OLD.status
        AND NOT (NEW.status='cancelled' AND OLD.status IN ('submitted','hold_active','waitlisted'))
      THEN RAISE EXCEPTION 'REGISTRATION_STATUS_RESTRICTED' USING ERRCODE='42501'; END IF;
    END IF;
  ELSIF TG_TABLE_NAME='course_reviews' THEN
    IF TG_OP='INSERT' THEN
      IF NEW.verified_enrollment OR NEW.partner_reply IS NOT NULL OR NEW.replied_by IS NOT NULL OR NEW.replied_at IS NOT NULL
        OR NOT EXISTS(SELECT 1 FROM public.courses c WHERE c.id=NEW.course_id AND c.institution_id=NEW.institution_id
          AND c.approval_status='approved' AND NOT c.is_demo AND NOT c.is_hidden AND NOT c.is_deleted)
        OR (NEW.registration_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.registrations r
          WHERE r.id=NEW.registration_id AND r.user_id=NEW.user_id AND r.course_id=NEW.course_id
            AND r.institution_id=NEW.institution_id))
      THEN RAISE EXCEPTION 'INVALID_REVIEW' USING ERRCODE='42501'; END IF;
    ELSE
      IF (NEW.id,NEW.user_id,NEW.course_id,NEW.institution_id,NEW.registration_id)
        IS DISTINCT FROM (OLD.id,OLD.user_id,OLD.course_id,OLD.institution_id,OLD.registration_id)
      THEN RAISE EXCEPTION 'REVIEW_IDENTITY_IMMUTABLE' USING ERRCODE='42501'; END IF;
      IF NEW.verified_enrollment IS DISTINCT FROM OLD.verified_enrollment AND
        (NOT editor OR (NEW.verified_enrollment AND NOT EXISTS(SELECT 1 FROM public.registrations r
          WHERE r.id=NEW.registration_id AND r.user_id=NEW.user_id AND r.course_id=NEW.course_id
            AND r.institution_id=NEW.institution_id AND r.status IN ('enrolled','completed'))))
      THEN RAISE EXCEPTION 'REVIEW_VERIFICATION_RESTRICTED' USING ERRCODE='42501'; END IF;
      IF auth.uid()<>OLD.user_id AND (NEW.rating,NEW.comment) IS DISTINCT FROM (OLD.rating,OLD.comment)
      THEN RAISE EXCEPTION 'REVIEW_AUTHOR_ONLY' USING ERRCODE='42501'; END IF;
      IF NOT public.is_school_staff_for(OLD.institution_id) AND
        (NEW.partner_reply,NEW.replied_by,NEW.replied_at) IS DISTINCT FROM (OLD.partner_reply,OLD.replied_by,OLD.replied_at)
      THEN RAISE EXCEPTION 'REVIEW_REPLY_STAFF_ONLY' USING ERRCODE='42501'; END IF;
    END IF;
  ELSIF TG_TABLE_NAME='education_bookings' THEN
    IF TG_OP='INSERT' THEN
      IF NEW.status<>'requested' OR NEW.resource_verified OR NEW.handled_by_uid IS NOT NULL
        OR NEW.handled_at IS NOT NULL OR NEW.staff_confirmation_note IS NOT NULL OR NEW.history<>'[]'::jsonb
        OR (NEW.course_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.courses c
          WHERE c.id=NEW.course_id AND c.institution_id=NEW.institution_id AND c.approval_status='approved' AND NOT c.is_demo AND NOT c.is_deleted AND NOT c.is_hidden))
      THEN RAISE EXCEPTION 'INVALID_NEW_BOOKING' USING ERRCODE='42501'; END IF;
    ELSE
      IF (NEW.id,NEW.owner_uid,NEW.institution_id,NEW.course_id,NEW.booking_code)
        IS DISTINCT FROM (OLD.id,OLD.owner_uid,OLD.institution_id,OLD.course_id,OLD.booking_code)
      THEN RAISE EXCEPTION 'BOOKING_IDENTITY_IMMUTABLE' USING ERRCODE='42501'; END IF;
      IF NOT public.is_school_manager_for(OLD.institution_id) AND (
        (NEW.resource_verified,NEW.handled_by_uid,NEW.handled_at,NEW.staff_confirmation_note,NEW.history)
          IS DISTINCT FROM (OLD.resource_verified,OLD.handled_by_uid,OLD.handled_at,OLD.staff_confirmation_note,OLD.history)
        OR (NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status='requested' AND NEW.status='cancelled'))
        OR (OLD.status<>'requested' AND (NEW.resource_id,NEW.resource_type,NEW.booking_date,NEW.time_slot,NEW.seats_requested)
          IS DISTINCT FROM (OLD.resource_id,OLD.resource_type,OLD.booking_date,OLD.time_slot,OLD.seats_requested))
      ) THEN RAISE EXCEPTION 'BOOKING_STAFF_FIELDS_RESTRICTED' USING ERRCODE='42501'; END IF;
    END IF;
  ELSIF TG_TABLE_NAME='driving_practice_bookings' THEN
    IF TG_OP='INSERT' THEN
      IF NEW.status<>'scheduled' OR NEW.history<>'[]'::jsonb OR NEW.handled_by_uid IS NOT NULL OR NEW.handled_at IS NOT NULL
      THEN RAISE EXCEPTION 'INVALID_NEW_DRIVING_BOOKING' USING ERRCODE='42501'; END IF;
    ELSE
      IF (NEW.id,NEW.owner_uid,NEW.booking_kind,NEW.institution_id,NEW.education_booking_id)
        IS DISTINCT FROM (OLD.id,OLD.owner_uid,OLD.booking_kind,OLD.institution_id,OLD.education_booking_id)
      THEN RAISE EXCEPTION 'DRIVING_IDENTITY_IMMUTABLE' USING ERRCODE='42501'; END IF;
      IF NOT public.is_school_manager_for(OLD.institution_id) AND (
        (NEW.handled_by_uid,NEW.handled_at,NEW.history) IS DISTINCT FROM (OLD.handled_by_uid,OLD.handled_at,OLD.history)
        OR (NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status='scheduled' AND NEW.status='cancel_requested'))
      ) THEN RAISE EXCEPTION 'DRIVING_STATUS_RESTRICTED' USING ERRCODE='42501'; END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_v17_client_write() FROM PUBLIC, anon, authenticated;
DO $$ DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['institutions','courses','registrations','course_reviews','education_bookings','driving_practice_bookings'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_v17_client_write ON public.%I',t);
    EXECUTE format('CREATE TRIGGER trg_v17_client_write BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.guard_v17_client_write()',t);
  END LOOP;
END $$;

-- Verified manager may only propose for their actual tenant and request owner.
DROP POLICY IF EXISTS proposals_insert ON public.education_proposals;
CREATE POLICY proposals_insert ON public.education_proposals FOR INSERT TO authenticated WITH CHECK (
  public.is_verified_user() AND partner_uid=auth.uid() AND public.is_school_manager_for(partner_id)
  AND NOT partner_verified AND status='submitted'
  AND EXISTS(SELECT 1 FROM public.education_requests req WHERE req.id=request_id AND req.owner_uid=request_owner_uid
    AND req.status IN ('open','proposals_received'))
);
-- Keep existing proposals immutable for direct clients until server-side
-- transition workflow can enforce participant-specific actions.
REVOKE UPDATE ON public.education_proposals FROM authenticated;

DROP POLICY IF EXISTS resource_locks_insert ON public.resource_locks;
CREATE POLICY resource_locks_insert ON public.resource_locks FOR INSERT TO authenticated WITH CHECK (
  public.is_verified_user() AND public.is_school_manager_for(institution_id)
  AND EXISTS(SELECT 1 FROM public.education_bookings b WHERE b.id=booking_id AND b.owner_uid=resource_locks.owner_uid
    AND b.institution_id=resource_locks.institution_id AND b.resource_type=resource_locks.resource_type
    AND b.resource_id=resource_locks.resource_id AND b.booking_date=resource_locks.booking_date)
);

DROP POLICY IF EXISTS private_contacts_owner_write ON public.request_private_contacts;
CREATE POLICY private_contacts_owner_write ON public.request_private_contacts FOR ALL TO authenticated
  USING (owner_uid=auth.uid())
  WITH CHECK (public.is_verified_user() AND owner_uid=auth.uid() AND EXISTS(
    SELECT 1 FROM public.education_requests r WHERE r.id=request_id AND r.owner_uid=auth.uid()));
DROP POLICY IF EXISTS private_contacts_select ON public.request_private_contacts;
CREATE POLICY private_contacts_select ON public.request_private_contacts FOR SELECT TO authenticated USING (
  owner_uid=auth.uid() OR public.is_super_admin() OR (
    public.is_verified_user() AND public.current_user_role() IN ('school_manager','counselor')
    AND contact_consent_shared AND public.current_managed_institution_id()<>'' 
    AND public.current_managed_institution_id()=ANY(consented_partner_ids)
  )
);

DROP POLICY IF EXISTS app_shares_owner_or_inst ON public.application_shares;
CREATE POLICY app_shares_owner_or_inst ON public.application_shares FOR SELECT TO authenticated USING (
  auth.uid()=owner_uid OR (revoked_at IS NULL AND (expires_at IS NULL OR expires_at>now())
    AND public.is_school_staff_for(institution_id))
);
DROP POLICY IF EXISTS app_shares_owner_write ON public.application_shares;
-- Split writes so the former FOR ALL policy does not bypass expiry-based read.
DROP POLICY IF EXISTS app_shares_owner_insert ON public.application_shares;
CREATE POLICY app_shares_owner_insert ON public.application_shares FOR INSERT TO authenticated WITH CHECK (
  public.is_verified_user() AND auth.uid()=owner_uid AND (child_id IS NULL OR EXISTS(
    SELECT 1 FROM public.child_profiles c WHERE c.id=child_id AND auth.uid()=ANY(c.parent_uids)))
);
DROP POLICY IF EXISTS app_shares_owner_update ON public.application_shares;
CREATE POLICY app_shares_owner_update ON public.application_shares FOR UPDATE TO authenticated USING (auth.uid()=owner_uid)
  WITH CHECK (public.is_verified_user() AND auth.uid()=owner_uid AND (child_id IS NULL OR EXISTS(
    SELECT 1 FROM public.child_profiles c WHERE c.id=child_id AND auth.uid()=ANY(c.parent_uids))));
DROP POLICY IF EXISTS app_shares_owner_delete ON public.application_shares;
CREATE POLICY app_shares_owner_delete ON public.application_shares FOR DELETE TO authenticated USING (auth.uid()=owner_uid);

DROP POLICY IF EXISTS storage_assets_insert ON public.storage_assets;
CREATE POLICY storage_assets_insert ON public.storage_assets FOR INSERT TO authenticated WITH CHECK (
  public.is_verified_user() AND auth.uid()=owner_uid AND (
    (bucket_id='learner-private' AND NOT is_public AND institution_id IS NULL AND split_part(object_path,'/',1)=auth.uid()::text)
    OR (bucket_id='partner-documents' AND NOT is_public AND (
      (institution_id IS NULL AND split_part(object_path,'/',1)=auth.uid()::text)
      OR (public.is_school_manager_for(institution_id) AND split_part(object_path,'/',1)=institution_id)))
    OR (bucket_id IN ('public-catalog','course-media') AND is_public AND public.is_editor())
  )
);
-- Bucket policies already enforce owner/tenant isolation; require verified active
-- accounts for private reads and deletes too (public catalog remains readable).
DROP POLICY IF EXISTS storage_learner_private_select ON storage.objects;
CREATE POLICY storage_learner_private_select ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id='learner-private' AND public.is_verified_user()
  AND ((storage.foldername(name))[1]=auth.uid()::text OR public.is_super_admin()));
DROP POLICY IF EXISTS storage_learner_private_delete ON storage.objects;
CREATE POLICY storage_learner_private_delete ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id='learner-private' AND public.is_verified_user()
  AND ((storage.foldername(name))[1]=auth.uid()::text OR public.is_super_admin()));
DROP POLICY IF EXISTS storage_partner_docs_select ON storage.objects;
CREATE POLICY storage_partner_docs_select ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id='partner-documents' AND public.is_verified_user() AND (
    public.is_editor() OR public.is_school_staff_for((storage.foldername(name))[1]) OR owner=auth.uid()));
DROP POLICY IF EXISTS storage_partner_docs_delete ON storage.objects;
CREATE POLICY storage_partner_docs_delete ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id='partner-documents' AND public.is_verified_user() AND (public.is_super_admin() OR owner=auth.uid()));

COMMIT;
