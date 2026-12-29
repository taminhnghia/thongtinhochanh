-- =============================================================================
-- Học Hành Asia V17 — Emergency Rollback Script (Supabase → Legacy Firebase)
--
-- BEFORE RUNNING:
-- 1. Export a full pg_dump snapshot of production data first!
-- 2. In Vercel (existing hochanh.asia project), switch VITE_BACKEND_PROVIDER=firebase
--    so live traffic immediately rolls back to untouched Firebase Auth/Firestore.
-- 3. Only execute DROP statements below if you intentionally want to wipe schema.
-- =============================================================================

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

DROP FUNCTION IF EXISTS public.process_payos_webhook_event(TEXT, TEXT, BIGINT, BIGINT, TEXT);
DROP FUNCTION IF EXISTS public.claim_super_admin_bootstrap();
DROP FUNCTION IF EXISTS public.handle_new_auth_user();
DROP FUNCTION IF EXISTS public.is_school_staff_for(TEXT);
DROP FUNCTION IF EXISTS public.is_school_manager_for(TEXT);
DROP FUNCTION IF EXISTS public.is_editor();
DROP FUNCTION IF EXISTS public.is_super_admin();
DROP FUNCTION IF EXISTS public.current_managed_institution_id();
DROP FUNCTION IF EXISTS public.current_user_role();
DROP FUNCTION IF EXISTS public.is_verified_user();

DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.storage_assets CASCADE;
DROP TABLE IF EXISTS public.payment_webhook_events CASCADE;
DROP TABLE IF EXISTS public.payment_orders CASCADE;
DROP TABLE IF EXISTS public.education_opportunities CASCADE;
DROP TABLE IF EXISTS public.feature_flags CASCADE;
DROP TABLE IF EXISTS public.verification_records CASCADE;
DROP TABLE IF EXISTS public.learning_wallet_items CASCADE;
DROP TABLE IF EXISTS public.learning_passports CASCADE;
DROP TABLE IF EXISTS public.education_proposals CASCADE;
DROP TABLE IF EXISTS public.request_private_contacts CASCADE;
DROP TABLE IF EXISTS public.education_requests CASCADE;
DROP TABLE IF EXISTS public.driving_practice_bookings CASCADE;
DROP TABLE IF EXISTS public.resource_locks CASCADE;
DROP TABLE IF EXISTS public.education_bookings CASCADE;
DROP TABLE IF EXISTS public.partner_subscriptions CASCADE;
DROP TABLE IF EXISTS public.partner_applications CASCADE;
DROP TABLE IF EXISTS public.application_shares CASCADE;
DROP TABLE IF EXISTS public.child_profiles CASCADE;
DROP TABLE IF EXISTS public.course_reviews CASCADE;
DROP TABLE IF EXISTS public.editorial_posts CASCADE;
DROP TABLE IF EXISTS public.registration_internal_notes CASCADE;
DROP TABLE IF EXISTS public.registrations CASCADE;
DROP TABLE IF EXISTS public.courses CASCADE;
DROP TABLE IF EXISTS public.institutions CASCADE;
DROP TABLE IF EXISTS public.education_categories CASCADE;
DROP TABLE IF EXISTS public.super_admin_bootstrap CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP FUNCTION IF EXISTS public.set_updated_at();
