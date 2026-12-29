/**
 * Học Hành Asia V17 — Safe Firebase Firestore → Supabase PostgreSQL Migration Script
 * ---------------------------------------------------------------------------------
 * - Default mode is `--dry-run` (reads and validates without writing).
 * - Preserves original Firestore document IDs for lossless mapping & rollback.
 * - Strictly refuses `--seed-demo` when `VITE_APP_ENV=production`.
 * - Never deletes or modifies Firebase data.
 *
 * Usage:
 *   bun run migrate:supabase:dry-run
 *   tsx scripts/migrateFirebaseToSupabase.ts --input ./exports/firestore-export.json --dry-run
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... tsx scripts/migrateFirebaseToSupabase.ts --input ./exports/firestore-export.json --apply
 */

import fs from 'node:fs';
import path from 'node:path';
import { INSTITUTIONS, INITIAL_COURSES } from '../src/data/educationData.js';

interface ExportBundle {
  institutions?: Array<Record<string, unknown>>;
  courses?: Array<Record<string, unknown>>;
  registrations?: Array<Record<string, unknown>>;
  partnerApplications?: Array<Record<string, unknown>>;
  drivingPracticeBookings?: Array<Record<string, unknown>>;
}

const args = process.argv.slice(2);
const applyMode = args.includes('--apply');
const seedDemo = args.includes('--seed-demo');
const inputIdx = args.indexOf('--input');
const inputPath = inputIdx >= 0 ? args[inputIdx + 1] : '';
const appEnv = String(process.env.VITE_APP_ENV || 'sandbox').trim().toLowerCase();

if (seedDemo && appEnv === 'production') {
  console.error('BLOCKED: Refusing --seed-demo when VITE_APP_ENV=production.');
  process.exit(1);
}

function loadExportBundle(): { sourceLabel: string; bundle: ExportBundle } {
  if (inputPath) {
    const resolved = path.resolve(process.cwd(), inputPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Export file not found: ${resolved}`);
    }
    const raw = JSON.parse(fs.readFileSync(resolved, 'utf8')) as ExportBundle;
    return { sourceLabel: resolved, bundle: raw };
  }
  return {
    sourceLabel: 'local-catalog-reference (no --input export file provided)',
    bundle: {
      institutions: INSTITUTIONS as unknown as Array<Record<string, unknown>>,
      courses: INITIAL_COURSES as unknown as Array<Record<string, unknown>>,
    },
  };
}

function isHttpsUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https:\/\//i.test(value.trim());
}

function mapInstitutionRow(raw: Record<string, unknown>) {
  const sourceUrl = isHttpsUrl(raw.sourceUrl) ? raw.sourceUrl.trim() : null;
  const verified = raw.verified === true && Boolean(sourceUrl);
  return {
    id: String(raw.id || '').trim(),
    name: String(raw.name || '').slice(0, 180),
    short_name: String(raw.shortName || raw.name || '').slice(0, 80),
    monogram: String(raw.monogram || 'HH').slice(0, 8),
    emblem_accent: String(raw.emblemAccent || '#0B3B8C').slice(0, 20),
    type: String(raw.type || 'Trung tâm đào tạo'),
    address: String(raw.address || 'Đang cập nhật').slice(0, 240),
    district: String(raw.district || 'Đang cập nhật').slice(0, 80),
    city: String(raw.city || 'TP. Hồ Chí Minh').slice(0, 80),
    lat: Number(raw.lat) || 10.7769,
    lng: Number(raw.lng) || 106.7009,
    hotline: String(raw.hotline || '000000').slice(0, 40),
    accreditation: String(raw.accreditation || '').slice(0, 180),
    systems_offered: Array.isArray(raw.systemsOffered) ? raw.systemsOffered : [],
    description: String(raw.description || 'Thông tin cơ sở đào tạo tham khảo.').slice(0, 2000),
    website: typeof raw.website === 'string' && /^https?:\/\//i.test(raw.website) ? raw.website.slice(0, 240) : null,
    source_url: sourceUrl,
    verified,
    verification_status: verified ? 'verified' : 'unverified',
    is_demo: Boolean(raw.isDemo),
    is_deleted: Boolean(raw.isDeleted),
    is_active: raw.isActive !== false,
    environment: appEnv === 'production' ? 'production' : appEnv === 'staging' ? 'staging' : 'sandbox',
  };
}

function mapCourseRow(raw: Record<string, unknown>) {
  const sourceUrl = isHttpsUrl(raw.officialSourceUrl || raw.sourceUrl)
    ? String(raw.officialSourceUrl || raw.sourceUrl).trim()
    : null;
  const isVerified =
    raw.verificationStatus === 'verified' &&
    raw.approvalStatus === 'approved' &&
    Boolean(sourceUrl);
  const dataSource =
    raw.dataSource === 'firestore' || raw.dataSource === 'supabase' || raw.dataSource === 'partner_import' || raw.dataSource === 'demo'
      ? raw.dataSource
      : 'editorial_seed';

  return {
    id: String(raw.id || '').trim(),
    code: String(raw.code || 'HH').slice(0, 32),
    institution_id: String(raw.institutionId || '').trim(),
    category_id: String(raw.categoryId || 'HH01').slice(0, 40),
    subcategory: String(raw.subcategory || '').slice(0, 80),
    title: String(raw.title || '').slice(0, 200),
    title_en: typeof raw.titleEn === 'string' ? raw.titleEn.slice(0, 200) : null,
    program_type: String(raw.programType || 'ky-nang'),
    training_system: String(raw.trainingSystem || 'Bồi dưỡng kỹ năng'),
    certificate_name: String(raw.certificateName || '').slice(0, 200),
    start_date: String(raw.startDate || '2027-01-01').slice(0, 20),
    schedule_text: String(raw.scheduleText || 'Linh hoạt').slice(0, 140),
    time_slot: String(raw.timeSlot || 'Linh hoạt'),
    duration: String(raw.duration || 'Liên hệ').slice(0, 80),
    tuition_vnd: Math.max(0, Math.round(Number(raw.tuitionVnd) || 0)),
    tuition_known: Boolean(raw.tuitionKnown),
    fee_confirmed: Boolean(raw.feeConfirmed),
    summary: String(raw.summary || 'Thông tin khóa học tham khảo.').slice(0, 1200),
    summary_en: typeof raw.summaryEn === 'string' ? raw.summaryEn.slice(0, 1200) : null,
    lat: Number(raw.lat) || 10.7769,
    lng: Number(raw.lng) || 106.7009,
    data_source: dataSource,
    approval_status: raw.approvalStatus === 'approved' ? 'approved' : 'pending',
    verification_status: isVerified ? 'verified' : 'unverified',
    source_url: sourceUrl,
    is_demo: Boolean(raw.isDemo),
    is_hidden: Boolean(raw.isHidden),
    is_deleted: Boolean(raw.isDeleted),
  };
}

async function upsertBatch(table: string, rows: Array<Record<string, unknown>>, url: string, serviceKey: string) {
  const chunkSize = 100;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const res = await fetch(`${url}/rest/v1/${table}?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(chunk),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Upsert ${table} failed (${res.status}): ${txt.slice(0, 300)}`);
    }
  }
}

async function main() {
  const { sourceLabel, bundle } = loadExportBundle();
  const institutions = (bundle.institutions || []).map(mapInstitutionRow).filter((r) => r.id);
  const instIds = new Set(institutions.map((i) => i.id));
  const courses = (bundle.courses || []).map(mapCourseRow).filter((c) => c.id && instIds.has(c.institution_id));
  const orphanCourses = (bundle.courses || []).length - courses.length;

  const verifiedInst = institutions.filter((i) => i.verified).length;
  const verifiedCourses = courses.filter((c) => c.verification_status === 'verified').length;
  const demoCourses = courses.filter((c) => c.is_demo).length;

  console.log('=== Học Hành Asia V17 — Firebase → Supabase Migration Report ===');
  console.log(`Mode:                ${applyMode ? 'APPLY (writes enabled)' : 'DRY-RUN (read-only)'}`);
  console.log(`Environment:         ${appEnv}`);
  console.log(`Source:              ${sourceLabel}`);
  console.log(`Institutions ready:  ${institutions.length} (verified w/ https source: ${verifiedInst})`);
  console.log(`Courses ready:       ${courses.length} (verified w/ https source: ${verifiedCourses}, demo: ${demoCourses})`);
  console.log(`Orphan courses skip: ${orphanCourses}`);

  if (appEnv === 'production' && demoCourses > 0) {
    console.warn(`Filtering out ${demoCourses} demo courses from production migration batch.`);
  }

  if (!applyMode) {
    console.log('DRY-RUN complete. No database writes were performed and Firebase remains untouched.');
    return;
  }

  const supabaseUrl = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for --apply mode.');
  }

  const safeInst = appEnv === 'production' ? institutions.filter((i) => !i.is_demo) : institutions;
  const safeCourses = appEnv === 'production' ? courses.filter((c) => !c.is_demo) : courses;

  await upsertBatch('institutions', safeInst, supabaseUrl, serviceKey);
  await upsertBatch('courses', safeCourses, supabaseUrl, serviceKey);
  console.log(`APPLY complete: upserted ${safeInst.length} institutions and ${safeCourses.length} courses.`);
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
