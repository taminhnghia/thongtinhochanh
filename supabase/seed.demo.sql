-- =============================================================================
-- Học Hành Asia V17 — DEMO / SANDBOX ONLY Seed Script
-- WARNING: DO NOT RUN THIS FILE ON PRODUCTION (hochanh.asia)!
-- Contains zero verified badges and strictly marks rows is_demo = TRUE.
-- =============================================================================

INSERT INTO public.institutions (
  id, name, short_name, monogram, emblem_accent, type, address, district, city,
  lat, lng, hotline, accreditation, systems_offered, description,
  verified, verification_status, is_demo, environment
) VALUES (
  'demo-inst-hcm-01',
  '[DEMO] Học viện Mẫu TP.HCM',
  '[DEMO] Học viện Mẫu',
  'DM',
  '#0B3B8C',
  'Trung tâm đào tạo',
  '01 Đường Mẫu, Phường Bến Nghé',
  'Quận 1',
  'TP. Hồ Chí Minh',
  10.7769,
  106.7009,
  '028-0000-0000',
  'Không dùng để xác minh chính thức (DEMO)',
  ARRAY['Chứng chỉ nghề', 'Bồi dưỡng kỹ năng'],
  'Bản ghi minh họa dành riêng cho môi trường demo/sandbox. Tuyệt đối không seed vào môi trường production.',
  FALSE,
  'unverified',
  TRUE,
  'demo'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.courses (
  id, code, institution_id, category_id, subcategory, title, title_en,
  program_type, training_system, certificate_name, start_date, schedule_text,
  time_slot, duration, tuition_vnd, tuition_known, fee_confirmed,
  summary, summary_en, lat, lng, data_source, approval_status,
  verification_status, is_demo
) VALUES (
  'demo-course-01',
  'DEMO-01',
  'demo-inst-hcm-01',
  'HH08',
  'Kỹ năng số',
  '[DEMO] Khóa học Trải nghiệm Dữ liệu Cơ bản',
  '[DEMO] Foundational Data Literacy Sample',
  'ky-nang',
  'Bồi dưỡng kỹ năng',
  'Giấy chứng nhận nội bộ (DEMO)',
  '2027-02-01',
  'Tối Thứ 3 - 5 (18:30–20:30)',
  'Tối',
  '4 tuần',
  0,
  FALSE,
  FALSE,
  'Dữ liệu mẫu kiểm thử bộ lọc tìm kiếm và song ngữ trên môi trường sandbox.',
  'Sample record used to verify filtering and bilingual UI in sandbox only.',
  10.7769,
  106.7009,
  'demo',
  'approved',
  'unverified',
  TRUE
) ON CONFLICT (id) DO NOTHING;
