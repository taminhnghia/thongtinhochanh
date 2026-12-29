-- =============================================================================
-- Học Hành Asia V17 — Supabase Production Migration 001: Core Schema
-- Target Region: Singapore (ap-southeast-1) · PostgreSQL 15+ (Free Tier safe)
-- Version: v17.0.0-rc1
--
-- SAFETY NOTES:
-- - Idempotent DDL (CREATE TABLE IF NOT EXISTS, safe re-runs).
-- - Strictly separates DEMO / REFERENCE / VERIFIED / ARCHIVED tiers.
-- - ZERO demo rows seeded in migrations (see supabase/seed.demo.sql).
-- - Preserves Firebase IDs in TEXT primary keys for lossless migration/rollback.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- 1. Identity, Profiles & Server-Managed RBAC
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  legacy_firebase_uid TEXT UNIQUE,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 120),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 180),
  photo_url TEXT CHECK (photo_url IS NULL OR char_length(photo_url) <= 500),
  saved_course_ids TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(saved_course_ids) <= 100),
  preferred_location_id TEXT NOT NULL DEFAULT '' CHECK (char_length(preferred_location_id) <= 60),
  preferred_locale TEXT NOT NULL DEFAULT 'vi' CHECK (preferred_locale IN ('vi', 'en')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 180),
  display_name TEXT NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 120),
  role TEXT NOT NULL DEFAULT 'learner' CHECK (
    role IN ('super_admin', 'editor', 'school_manager', 'counselor', 'parent', 'learner')
  ),
  managed_institution_id TEXT NOT NULL DEFAULT '' CHECK (char_length(managed_institution_id) <= 128),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  updated_by TEXT NOT NULL DEFAULT 'system_bootstrap' CHECK (char_length(updated_by) BETWEEN 1 AND 128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tracks verified one-time Super Admin bootstrap claim (prevents re-use or spoofing)
CREATE TABLE IF NOT EXISTS public.super_admin_bootstrap (
  email TEXT PRIMARY KEY CHECK (email = lower(email)),
  claimed_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ,
  verification_method TEXT CHECK (verification_method IN ('verified_email_jwt', 'server_cli')),
  notes TEXT NOT NULL DEFAULT ''
);

-- Pre-register the designated owner email as UNCLAIMED (never auto-grants until email is verified!)
INSERT INTO public.super_admin_bootstrap (email, notes)
VALUES (
  'taminhnghia.com@gmail.com',
  'Primary Super Admin initialized unclaimed; requires verified email JWT or server bootstrap.'
)
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- 2. Taxonomy & Institutions (Tenant Root)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.education_categories (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,40}$'),
  slug TEXT UNIQUE NOT NULL,
  name_vi TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  group_key TEXT NOT NULL DEFAULT 'academic',
  description_vi TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.institutions (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 180),
  short_name TEXT NOT NULL CHECK (char_length(short_name) BETWEEN 2 AND 80),
  monogram TEXT NOT NULL CHECK (char_length(monogram) BETWEEN 1 AND 8),
  emblem_accent TEXT NOT NULL DEFAULT '#0B3B8C' CHECK (char_length(emblem_accent) BETWEEN 4 AND 20),
  type TEXT NOT NULL CHECK (
    type IN ('Đại học công lập', 'Cao đẳng chuyên ngành', 'Trung tâm đào tạo', 'Học viện nghề')
  ),
  address TEXT NOT NULL CHECK (char_length(address) BETWEEN 4 AND 240),
  district TEXT NOT NULL CHECK (char_length(district) BETWEEN 2 AND 80),
  city TEXT NOT NULL CHECK (char_length(city) BETWEEN 2 AND 80),
  lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
  hotline TEXT NOT NULL CHECK (char_length(hotline) BETWEEN 6 AND 40),
  accreditation TEXT NOT NULL DEFAULT '' CHECK (char_length(accreditation) <= 180),
  systems_offered TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
  admission_banner TEXT CHECK (admission_banner IS NULL OR char_length(admission_banner) <= 300),
  scholarship_note TEXT CHECK (scholarship_note IS NULL OR char_length(scholarship_note) <= 500),
  website TEXT CHECK (website IS NULL OR (char_length(website) <= 240 AND website ~ '^https?://')),
  source_url TEXT CHECK (source_url IS NULL OR source_url ~ '^https://'),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'pending_review', 'verified', 'rejected', 'expired')
  ),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  environment TEXT NOT NULL DEFAULT 'production' CHECK (environment IN ('demo', 'sandbox', 'staging', 'production')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 3. Courses Catalog (4-Tier Governance: DEMO / REFERENCE / VERIFIED / ARCHIVED)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  code TEXT NOT NULL CHECK (char_length(code) BETWEEN 2 AND 32),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  category_id TEXT NOT NULL,
  subcategory TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 5 AND 200),
  title_en TEXT CHECK (title_en IS NULL OR char_length(title_en) <= 200),
  program_type TEXT NOT NULL CHECK (program_type IN ('chung-chi', 'chuyen-de', 'he-dao-tao', 'ky-nang')),
  training_system TEXT NOT NULL CHECK (
    training_system IN (
      'Sau Đại học', 'Đại học - Cao đẳng', 'Trung cấp',
      'Chứng chỉ quốc tế', 'Chứng chỉ nghề', 'Khóa chuyên đề', 'Bồi dưỡng kỹ năng'
    )
  ),
  certificate_name TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL CHECK (char_length(start_date) BETWEEN 8 AND 20),
  schedule_text TEXT NOT NULL CHECK (char_length(schedule_text) BETWEEN 2 AND 140),
  time_slot TEXT NOT NULL CHECK (time_slot IN ('Sáng', 'Chiều', 'Tối', 'Cuối tuần', 'Linh hoạt')),
  duration TEXT NOT NULL CHECK (char_length(duration) BETWEEN 2 AND 80),
  tuition_vnd BIGINT NOT NULL DEFAULT 0 CHECK (tuition_vnd BETWEEN 0 AND 500000000),
  tuition_note TEXT NOT NULL DEFAULT '',
  tuition_known BOOLEAN NOT NULL DEFAULT FALSE,
  fee_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  target_audience TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL CHECK (char_length(summary) BETWEEN 10 AND 1200),
  summary_en TEXT CHECK (summary_en IS NULL OR char_length(summary_en) <= 1200),
  modules TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(modules) <= 20),
  campus_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  most_viewed BOOLEAN NOT NULL DEFAULT FALSE,
  is_sponsored BOOLEAN NOT NULL DEFAULT FALSE,
  is_continuous BOOLEAN NOT NULL DEFAULT FALSE,
  window_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  waitlist_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  capacity INTEGER CHECK (capacity IS NULL OR capacity BETWEEN 0 AND 10000),
  active_hold_count INTEGER NOT NULL DEFAULT 0 CHECK (active_hold_count >= 0),
  confirmed_count INTEGER NOT NULL DEFAULT 0 CHECK (confirmed_count >= 0),
  seats_left INTEGER NOT NULL DEFAULT 0 CHECK (seats_left >= 0),
  open_at TIMESTAMPTZ,
  close_at TIMESTAMPTZ,
  views BIGINT NOT NULL DEFAULT 0 CHECK (views >= 0),
  rating NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  posted_date TEXT NOT NULL DEFAULT '',
  data_source TEXT NOT NULL DEFAULT 'editorial_seed' CHECK (
    data_source IN ('editorial_seed', 'supabase', 'firestore', 'partner_import', 'demo')
  ),
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    approval_status IN ('draft', 'pending', 'approved', 'rejected', 'archived')
  ),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'pending_review', 'verified', 'rejected', 'expired')
  ),
  source_url TEXT CHECK (source_url IS NULL OR source_url ~ '^https://'),
  rejection_reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  extra_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Business honesty invariant: VERIFIED status requires https:// source_url
  CONSTRAINT courses_verified_requires_https_source CHECK (
    verification_status <> 'verified' OR (source_url IS NOT NULL AND source_url ~ '^https://')
  )
);

-- =============================================================================
-- 4. Registrations, Notes, Editorial & Verified Reviews
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.registrations (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  idempotency_key TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  learner_name TEXT NOT NULL CHECK (char_length(learner_name) BETWEEN 2 AND 120),
  phone TEXT NOT NULL CHECK (char_length(phone) BETWEEN 6 AND 30),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 180),
  intent TEXT NOT NULL DEFAULT 'reserve_seat' CHECK (
    intent IN ('reserve_seat', 'consultation', 'waitlist', 'trial_class')
  ),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'hold_active', 'waitlisted', 'confirmed', 'enrolled', 'cancelled', 'completed', 'expired')
  ),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 800),
  managed_child_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.registration_internal_notes (
  registration_id TEXT PRIMARY KEY REFERENCES public.registrations(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.editorial_posts (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 4 AND 220),
  summary TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'news',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  author_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  source_url TEXT CHECK (source_url IS NULL OR source_url ~ '^https://'),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.course_reviews (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  registration_id TEXT REFERENCES public.registrations(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (char_length(comment) BETWEEN 5 AND 1000),
  verified_enrollment BOOLEAN NOT NULL DEFAULT FALSE,
  partner_reply TEXT,
  replied_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, user_id)
);

-- =============================================================================
-- 5. Family Profiles, Partner Applications & Subscriptions
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.child_profiles (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  parent_uids UUID[] NOT NULL CHECK (cardinality(parent_uids) >= 1 AND cardinality(parent_uids) <= 4),
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 120),
  birth_year INTEGER CHECK (birth_year IS NULL OR birth_year BETWEEN 1995 AND 2030),
  grade_level TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.application_shares (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  child_id TEXT REFERENCES public.child_profiles(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  shared_fields TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(shared_fields) <= 20),
  revoked_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.partner_applications (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  application_code TEXT UNIQUE NOT NULL,
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL CHECK (char_length(organization_name) BETWEEN 2 AND 180),
  partner_type TEXT NOT NULL,
  tax_code_or_license TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  ward_or_area TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL CHECK (char_length(contact_email) BETWEEN 3 AND 180),
  contact_phone TEXT NOT NULL CHECK (char_length(contact_phone) BETWEEN 6 AND 40),
  website TEXT,
  description TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (
    verification_status IN ('submitted', 'pending_review', 'docs_requested', 'approved', 'verified', 'rejected', 'workspace_active')
  ),
  sandbox_plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (
    sandbox_plan_tier IN ('free', 'partner_basic', 'partner_pro', 'partner_enterprise')
  ),
  assigned_reviewer_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_note TEXT,
  linked_institution_id TEXT REFERENCES public.institutions(id) ON DELETE SET NULL,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.partner_subscriptions (
  institution_id TEXT PRIMARY KEY REFERENCES public.institutions(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (
    plan_tier IN ('free', 'partner_basic', 'partner_pro', 'partner_enterprise')
  ),
  status TEXT NOT NULL DEFAULT 'sandbox' CHECK (status IN ('sandbox', 'active', 'past_due', 'cancelled')),
  billing_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  valid_until TIMESTAMPTZ,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 6. Unified Education Booking Engine, Atomic Locks & Driving Bookings
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.education_bookings (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  booking_code TEXT UNIQUE NOT NULL,
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  institution_name TEXT NOT NULL,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  booking_type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  resource_label TEXT NOT NULL DEFAULT '',
  booking_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  seats_requested INTEGER NOT NULL DEFAULT 1 CHECK (seats_requested BETWEEN 1 AND 200),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'confirmed', 'rescheduled', 'cancelled', 'completed')
  ),
  note TEXT NOT NULL DEFAULT '',
  staff_confirmation_note TEXT,
  handled_by_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  handled_at TIMESTAMPTZ,
  resource_verified BOOLEAN NOT NULL DEFAULT FALSE,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Atomic double-booking prevention: deterministic lock_id PK per 30-min resource bucket
CREATE TABLE IF NOT EXISTS public.resource_locks (
  lock_id TEXT PRIMARY KEY CHECK (char_length(lock_id) BETWEEN 4 AND 220),
  booking_id TEXT NOT NULL REFERENCES public.education_bookings(id) ON DELETE CASCADE,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  booking_date DATE NOT NULL,
  bucket_minute INTEGER NOT NULL CHECK (bucket_minute BETWEEN 0 AND 1440),
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.driving_practice_bookings (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_kind TEXT NOT NULL CHECK (booking_kind IN ('personal_plan', 'booking_request')),
  institution_id TEXT REFERENCES public.institutions(id) ON DELETE RESTRICT,
  education_booking_id TEXT REFERENCES public.education_bookings(id) ON DELETE SET NULL,
  license_class TEXT NOT NULL DEFAULT 'B',
  booking_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  instructor_id TEXT,
  vehicle_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (
    status IN ('scheduled', 'cancel_requested', 'confirmed', 'rescheduled', 'rejected', 'cancelled', 'completed')
  ),
  note TEXT NOT NULL DEFAULT '',
  handled_by_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  handled_at TIMESTAMPTZ,
  history JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_array_length(history) <= 25),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Business invariant: official booking_request MUST specify a valid institution_id
  CONSTRAINT driving_official_requires_institution CHECK (
    booking_kind <> 'booking_request' OR institution_id IS NOT NULL
  )
);

-- =============================================================================
-- 7. RFQ Marketplace (Public Metadata vs Strictly Segregated Private Contact)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.education_requests (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  request_code TEXT UNIQUE NOT NULL,
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_kind TEXT NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 4 AND 180),
  goal TEXT NOT NULL DEFAULT '',
  category_id TEXT NOT NULL,
  location_city TEXT NOT NULL,
  ward_or_area TEXT,
  delivery_format TEXT NOT NULL,
  budget_max_vnd BIGINT NOT NULL DEFAULT 0 CHECK (budget_max_vnd >= 0),
  preferred_schedule TEXT NOT NULL DEFAULT '',
  learner_count INTEGER NOT NULL DEFAULT 1 CHECK (learner_count >= 1),
  certificate_requirement TEXT,
  description TEXT NOT NULL DEFAULT '',
  contact_consent_shared BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'proposals_received', 'closed', 'flagged')),
  report_count INTEGER NOT NULL DEFAULT 0 CHECK (report_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.request_private_contacts (
  request_id TEXT PRIMARY KEY REFERENCES public.education_requests(id) ON DELETE CASCADE,
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contact_consent_shared BOOLEAN NOT NULL DEFAULT FALSE,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  consented_partner_ids TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.education_proposals (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  request_id TEXT NOT NULL REFERENCES public.education_requests(id) ON DELETE CASCADE,
  request_owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  partner_name TEXT NOT NULL,
  partner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  partner_verified BOOLEAN NOT NULL DEFAULT FALSE,
  course_title TEXT NOT NULL,
  tuition_vnd BIGINT NOT NULL CHECK (tuition_vnd >= 0),
  extra_fees_note TEXT NOT NULL DEFAULT '',
  schedule_text TEXT NOT NULL DEFAULT '',
  duration_text TEXT NOT NULL DEFAULT '',
  discount_note TEXT,
  terms_note TEXT,
  valid_until TIMESTAMPTZ,
  certificate_note TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  learner_feedback_note TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'shortlisted', 'revision_requested', 'accepted', 'declined', 'reported')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 8. Lifelong Learning Passport, Wallet, Governance & Opportunities
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.learning_passports (
  owner_uid UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  credentials JSONB NOT NULL DEFAULT '[]'::jsonb,
  goals JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learning_wallet_items (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  owner_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  amount_vnd BIGINT NOT NULL CHECK (amount_vnd >= 0),
  due_date DATE,
  course_ref TEXT,
  paid_status TEXT NOT NULL DEFAULT 'planned' CHECK (paid_status IN ('planned', 'scheduled', 'recorded_paid')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.verification_records (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('institution', 'course', 'partner_application')),
  entity_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
  source_url TEXT CHECK (source_url IS NULL OR source_url ~ '^https://'),
  evidence_note TEXT NOT NULL DEFAULT '',
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  flag_id TEXT PRIMARY KEY CHECK (flag_id ~ '^[a-z0-9_]{2,64}$'),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL DEFAULT '',
  environment TEXT NOT NULL DEFAULT 'production',
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed ALL commercial flags strictly FALSE (safe non-demo governance defaults)
INSERT INTO public.feature_flags (flag_id, enabled, description) VALUES
  ('live_payments_enabled', FALSE, 'Master lock for PayOS live transactions'),
  ('subscription_billing_enabled', FALSE, 'Partner subscription recurring billing'),
  ('commission_enabled', FALSE, 'Enrollment commission settlements'),
  ('lead_billing_enabled', FALSE, 'Verified lead billing'),
  ('premium_listing_enabled', FALSE, 'Sponsored/promoted listings'),
  ('partner_ads_enabled', FALSE, 'Partner advertisement placements'),
  ('ai_premium_enabled', FALSE, 'Paid AI tier features'),
  ('corporate_billing_enabled', FALSE, 'B2B corporate training invoicing')
ON CONFLICT (flag_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.education_opportunities (
  id TEXT PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  deadline_iso TIMESTAMPTZ,
  eligibility TEXT NOT NULL DEFAULT '',
  source_label TEXT NOT NULL DEFAULT '',
  trust_tier TEXT NOT NULL DEFAULT 'reference' CHECK (trust_tier IN ('verified', 'reference')),
  link_url TEXT CHECK (link_url IS NULL OR link_url ~ '^https?://'),
  owner_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 9. Persistent PayOS Payment Orders & Webhook Idempotency Ledger
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.payment_orders (
  order_code BIGINT PRIMARY KEY CHECK (order_code > 0),
  idempotency_key TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  institution_id TEXT REFERENCES public.institutions(id) ON DELETE SET NULL,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  plan_tier TEXT,
  expected_amount_vnd BIGINT NOT NULL CHECK (expected_amount_vnd >= 0),
  received_amount_vnd BIGINT CHECK (received_amount_vnd IS NULL OR received_amount_vnd >= 0),
  state TEXT NOT NULL DEFAULT 'PENDING' CHECK (state IN ('PENDING', 'CANCELLED', 'EXPIRED', 'PAID')),
  provider TEXT NOT NULL DEFAULT 'payos' CHECK (provider IN ('payos', 'manual_bank')),
  reconciliation_pending BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  event_id TEXT PRIMARY KEY,
  idempotency_key TEXT UNIQUE NOT NULL,
  order_code BIGINT CHECK (order_code IS NULL OR order_code > 0),
  outcome TEXT NOT NULL CHECK (
    outcome IN (
      'PAYMENTS_DISABLED', 'INVALID_SIGNATURE', 'INVALID_PAYLOAD',
      'AMOUNT_MISMATCH', 'DUPLICATE_IGNORED', 'OUT_OF_ORDER_IGNORED', 'ACCEPTED'
    )
  ),
  next_state TEXT CHECK (next_state IS NULL OR next_state IN ('PENDING', 'CANCELLED', 'EXPIRED', 'PAID')),
  amount_vnd BIGINT,
  -- Strictly non-PII: NEVER store raw signatures, checksum keys, or buyer emails
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 10. Storage Asset Registry & Immutable Audit Logs
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.storage_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id TEXT NOT NULL CHECK (bucket_id IN ('public-catalog', 'course-media', 'partner-documents', 'learner-private')),
  object_path TEXT NOT NULL,
  owner_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  institution_id TEXT REFERENCES public.institutions(id) ON DELETE SET NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 20971520),
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (bucket_id, object_path)
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  actor_uid UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT,
  target_table TEXT,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 11. Performance & Governance Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_courses_institution ON public.courses (institution_id);
CREATE INDEX IF NOT EXISTS idx_courses_category_active ON public.courses (category_id, approval_status, is_deleted, is_hidden);
CREATE INDEX IF NOT EXISTS idx_courses_verified_tier ON public.courses (verification_status, data_source) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_courses_city_startdate ON public.courses (city, start_date);
CREATE INDEX IF NOT EXISTS idx_courses_search_tsv ON public.courses USING gin (
  to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(title_en, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(city, ''))
);

CREATE INDEX IF NOT EXISTS idx_institutions_city_verified ON public.institutions (city, verified, is_deleted);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.registrations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_registrations_inst ON public.registrations (institution_id, status);
CREATE INDEX IF NOT EXISTS idx_partner_apps_owner ON public.partner_applications (owner_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_apps_status ON public.partner_applications (verification_status);
CREATE INDEX IF NOT EXISTS idx_bookings_owner ON public.education_bookings (owner_uid, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_inst_date ON public.education_bookings (institution_id, booking_date);
CREATE INDEX IF NOT EXISTS idx_resource_locks_lookup ON public.resource_locks (institution_id, resource_id, booking_date);
CREATE INDEX IF NOT EXISTS idx_driving_owner ON public.driving_practice_bookings (owner_uid, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_driving_inst ON public.driving_practice_bookings (institution_id, status);
CREATE INDEX IF NOT EXISTS idx_requests_status ON public.education_requests (status, category_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_proposals_request ON public.education_proposals (request_id, status);
CREATE INDEX IF NOT EXISTS idx_proposals_partner ON public.education_proposals (partner_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_user ON public.payment_orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_events_order ON public.payment_webhook_events (order_code, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- =============================================================================
-- 12. Updated-at Triggers
-- =============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'profiles', 'user_roles', 'education_categories', 'institutions', 'courses',
      'registrations', 'registration_internal_notes', 'editorial_posts', 'course_reviews',
      'child_profiles', 'application_shares', 'partner_applications', 'partner_subscriptions',
      'education_bookings', 'driving_practice_bookings', 'education_requests',
      'request_private_contacts', 'education_proposals', 'learning_passports',
      'learning_wallet_items', 'feature_flags', 'education_opportunities', 'payment_orders'
    ])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;
