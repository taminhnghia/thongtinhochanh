-- =============================================================================
-- Học Hành Asia V17 — Supabase Production Migration 003: Storage Buckets & Policies
-- Free Tier Safe (1 GB total storage limit): enforce file size & MIME allowlists.
-- Version: v17.0.0-rc1
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-catalog',
    'public-catalog',
    TRUE,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
  ),
  (
    'course-media',
    'course-media',
    TRUE,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'partner-documents',
    'partner-documents',
    FALSE,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'learner-private',
    'learner-private',
    FALSE,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public catalog & course media: public read, editor/super_admin write
DROP POLICY IF EXISTS storage_public_catalog_read ON storage.objects;
CREATE POLICY storage_public_catalog_read ON storage.objects
  FOR SELECT USING (bucket_id IN ('public-catalog', 'course-media'));

DROP POLICY IF EXISTS storage_public_catalog_write ON storage.objects;
CREATE POLICY storage_public_catalog_write ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('public-catalog', 'course-media')
    AND public.is_editor()
  );

DROP POLICY IF EXISTS storage_public_catalog_delete ON storage.objects;
CREATE POLICY storage_public_catalog_delete ON storage.objects
  FOR DELETE USING (
    bucket_id IN ('public-catalog', 'course-media')
    AND public.is_editor()
  );

-- Learner private bucket: strictly isolated to `<auth.uid()>/...`
DROP POLICY IF EXISTS storage_learner_private_select ON storage.objects;
CREATE POLICY storage_learner_private_select ON storage.objects
  FOR SELECT USING (
    bucket_id = 'learner-private'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_super_admin()
    )
  );

DROP POLICY IF EXISTS storage_learner_private_insert ON storage.objects;
CREATE POLICY storage_learner_private_insert ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'learner-private'
    AND public.is_verified_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS storage_learner_private_delete ON storage.objects;
CREATE POLICY storage_learner_private_delete ON storage.objects
  FOR DELETE USING (
    bucket_id = 'learner-private'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_super_admin()
    )
  );

-- Partner documents bucket: tenant-scoped `<institution_id>/...` or owner/editor
DROP POLICY IF EXISTS storage_partner_docs_select ON storage.objects;
CREATE POLICY storage_partner_docs_select ON storage.objects
  FOR SELECT USING (
    bucket_id = 'partner-documents'
    AND (
      public.is_editor()
      OR public.is_school_staff_for((storage.foldername(name))[1])
      OR owner = auth.uid()
    )
  );

DROP POLICY IF EXISTS storage_partner_docs_insert ON storage.objects;
CREATE POLICY storage_partner_docs_insert ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'partner-documents'
    AND public.is_verified_user()
    AND (
      public.is_editor()
      OR public.is_school_manager_for((storage.foldername(name))[1])
      OR (storage.foldername(name))[1] = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS storage_partner_docs_delete ON storage.objects;
CREATE POLICY storage_partner_docs_delete ON storage.objects
  FOR DELETE USING (
    bucket_id = 'partner-documents'
    AND (public.is_super_admin() OR owner = auth.uid())
  );
