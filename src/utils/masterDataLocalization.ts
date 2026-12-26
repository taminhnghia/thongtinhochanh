/**
 * Master Data Localization, Classification & Completeness Utilities (V15.0)
 *
 * Principles:
 * - Preserve stable IDs and relationships across all 229 courses, 70 institutions, HH01–HH16.
 * - Never fabricate accreditation, tuition fees, licenses, qualifications, or translations.
 * - Explicitly distinguish DEMO, REFERENCE, VERIFIED, and ARCHIVED records.
 */
import type {
  CourseProgram,
  EducationCategoryRecord,
  Institution,
} from '../types/education';

export type MasterDataTier = 'DEMO' | 'REFERENCE' | 'VERIFIED' | 'ARCHIVED';

export interface LocalizedCourseMetadata {
  id: string;
  institutionId: string;
  categoryId: string;
  titleVi: string;
  titleEn: string | null;
  summaryVi: string;
  summaryEn: string | null;
  descriptionVi: string;
  descriptionEn: string | null;
  sourceUrl: string | null;
  verificationStatus: MasterDataTier;
  lastVerifiedAt: string | null;
  hasEnglishTranslation: boolean;
}

export interface LocalizedInstitutionMetadata {
  id: string;
  nameVi: string;
  nameEn: string | null;
  descriptionVi: string;
  descriptionEn: string | null;
  sourceUrl: string | null;
  verificationStatus: MasterDataTier;
  lastVerifiedAt: string | null;
  hasEnglishTranslation: boolean;
}

export interface DuplicateGroup {
  key: string;
  courseIds: string[];
  title: string;
  institutionId: string;
  startDate: string;
}

export interface MasterDataCompletenessReport {
  totalCourses: number;
  totalInstitutions: number;
  totalCategories: number;
  courseTiers: Record<MasterDataTier, number>;
  institutionTiers: Record<MasterDataTier, number>;
  missingSourceUrlCourses: number;
  missingSourceUrlInstitutions: number;
  missingEnTitleCourses: number;
  missingEnDescriptionInstitutions: number;
  missingTuitionCourses: number;
  missingCertificateCourses: number;
  duplicateGroups: DuplicateGroup[];
  overallCompletenessPct: number;
  englishCoveragePct: number;
  productionEligibleCourses: number;
  productionEligibleInstitutions: number;
}

export function classifyCourseTier(course: CourseProgram): MasterDataTier {
  if (course.isDeleted || course.isHidden || course.approvalStatus === 'expired') {
    return 'ARCHIVED';
  }
  if (course.isDemo || course.dataSource === 'demo') {
    return 'DEMO';
  }
  const hasRealSource =
    Boolean((course.sourceUrl || course.officialSourceUrl || '').trim()) &&
    /^https:\/\//i.test((course.sourceUrl || course.officialSourceUrl || '').trim());
  if (
    course.verificationStatus === 'verified' &&
    course.approvalStatus === 'approved' &&
    course.dataSource !== 'editorial_seed' &&
    hasRealSource
  ) {
    return 'VERIFIED';
  }
  return 'REFERENCE';
}

export function classifyInstitutionTier(inst: Institution): MasterDataTier {
  if (inst.isDeleted || inst.isActive === false) {
    return 'ARCHIVED';
  }
  if (inst.isDemo || inst.dataSource === 'demo') {
    return 'DEMO';
  }
  const hasRealSource =
    Boolean((inst.sourceUrl || inst.website || '').trim()) &&
    /^https?:\/\//i.test((inst.sourceUrl || inst.website || '').trim());
  if (
    inst.verified === true &&
    inst.verificationStatus === 'verified' &&
    inst.dataSource !== 'editorial_seed' &&
    hasRealSource
  ) {
    return 'VERIFIED';
  }
  return 'REFERENCE';
}

export function normalizeCourseMetadata(course: CourseProgram): LocalizedCourseMetadata {
  const sourceUrl = (course.sourceUrl || course.officialSourceUrl || '').trim() || null;
  const titleVi = (course.titleVi || course.title || '').trim();
  const titleEn = course.titleEn?.trim() || null;
  const summaryVi = (course.summaryVi || course.summary || '').trim();
  const summaryEn = course.summaryEn?.trim() || null;
  const descriptionVi = (course.descriptionVi || course.summary || '').trim();
  const descriptionEn = course.descriptionEn?.trim() || null;

  return {
    id: course.id,
    institutionId: course.institutionId,
    categoryId: course.categoryId,
    titleVi,
    titleEn,
    summaryVi,
    summaryEn,
    descriptionVi,
    descriptionEn,
    sourceUrl,
    verificationStatus: classifyCourseTier(course),
    lastVerifiedAt: course.lastVerifiedAt || course.windowVerifiedAtIso || null,
    hasEnglishTranslation: Boolean(titleEn && summaryEn),
  };
}

export function normalizeInstitutionMetadata(inst: Institution): LocalizedInstitutionMetadata {
  const sourceUrl = (inst.sourceUrl || inst.website || '').trim() || null;
  const nameVi = (inst.nameVi || inst.name || '').trim();
  const nameEn = inst.nameEn?.trim() || null;
  const descriptionVi = (inst.descriptionVi || inst.description || '').trim();
  const descriptionEn = inst.descriptionEn?.trim() || null;

  return {
    id: inst.id,
    nameVi,
    nameEn,
    descriptionVi,
    descriptionEn,
    sourceUrl,
    verificationStatus: classifyInstitutionTier(inst),
    lastVerifiedAt: inst.lastVerifiedAt || null,
    hasEnglishTranslation: Boolean(nameEn && descriptionEn),
  };
}

export function detectDuplicateCourses(courses: CourseProgram[]): DuplicateGroup[] {
  const buckets = new Map<string, DuplicateGroup>();
  for (const c of courses) {
    if (c.isDeleted) continue;
    const normTitle = (c.title || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    const normInst = (c.institutionId || '').trim().toLowerCase();
    const normStart = (c.startDate || '').trim();
    const key = `${normInst}::${normTitle}::${normStart}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.courseIds.push(c.id);
    } else {
      buckets.set(key, {
        key,
        courseIds: [c.id],
        title: c.title,
        institutionId: c.institutionId,
        startDate: c.startDate,
      });
    }
  }
  return Array.from(buckets.values()).filter((g) => g.courseIds.length > 1);
}

export function buildMasterDataCompletenessReport(
  courses: CourseProgram[],
  institutions: Institution[],
  categories: EducationCategoryRecord[] = []
): MasterDataCompletenessReport {
  const courseTiers: Record<MasterDataTier, number> = {
    DEMO: 0,
    REFERENCE: 0,
    VERIFIED: 0,
    ARCHIVED: 0,
  };
  const institutionTiers: Record<MasterDataTier, number> = {
    DEMO: 0,
    REFERENCE: 0,
    VERIFIED: 0,
    ARCHIVED: 0,
  };

  let missingSourceUrlCourses = 0;
  let missingEnTitleCourses = 0;
  let missingTuitionCourses = 0;
  let missingCertificateCourses = 0;

  let filledSlots = 0;
  let totalSlots = 0;

  for (const c of courses) {
    const meta = normalizeCourseMetadata(c);
    courseTiers[meta.verificationStatus] += 1;
    if (!meta.sourceUrl) missingSourceUrlCourses += 1;
    if (!meta.titleEn) missingEnTitleCourses += 1;
    if (!(c.tuitionVnd > 0) && c.tuitionKnown !== true) missingTuitionCourses += 1;
    if (!c.certificateName?.trim()) missingCertificateCourses += 1;

    totalSlots += 6;
    if (meta.titleVi) filledSlots += 1;
    if (meta.summaryVi) filledSlots += 1;
    if (meta.sourceUrl) filledSlots += 1;
    if (meta.titleEn) filledSlots += 1;
    if (c.tuitionVnd > 0 || c.tuitionKnown === true) filledSlots += 1;
    if (c.certificateName?.trim()) filledSlots += 1;
  }

  let missingSourceUrlInstitutions = 0;
  let missingEnDescriptionInstitutions = 0;
  for (const inst of institutions) {
    const meta = normalizeInstitutionMetadata(inst);
    institutionTiers[meta.verificationStatus] += 1;
    if (!meta.sourceUrl) missingSourceUrlInstitutions += 1;
    if (!meta.descriptionEn) missingEnDescriptionInstitutions += 1;
  }

  const duplicateGroups = detectDuplicateCourses(courses);
  const overallCompletenessPct =
    totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;
  const englishCoveragePct =
    courses.length > 0
      ? Math.round(((courses.length - missingEnTitleCourses) / courses.length) * 100)
      : 0;

  return {
    totalCourses: courses.length,
    totalInstitutions: institutions.length,
    totalCategories: categories.length,
    courseTiers,
    institutionTiers,
    missingSourceUrlCourses,
    missingSourceUrlInstitutions,
    missingEnTitleCourses,
    missingEnDescriptionInstitutions,
    missingTuitionCourses,
    missingCertificateCourses,
    duplicateGroups,
    overallCompletenessPct,
    englishCoveragePct,
    productionEligibleCourses: courseTiers.VERIFIED,
    productionEligibleInstitutions: institutionTiers.VERIFIED,
  };
}

/** Neutralizes spreadsheet formula injection before exporting CSV files. */
export function csvSafeCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.trimStart();
  const safe =
    trimmed.startsWith('=') ||
    trimmed.startsWith('+') ||
    trimmed.startsWith('-') ||
    trimmed.startsWith('@') ||
    trimmed.startsWith('\t') ||
    trimmed.startsWith('\r')
      ? `'${str}`
      : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportMasterDataCsv(
  courses: CourseProgram[],
  institutions: Institution[]
): string {
  const instMap = new Map(institutions.map((i) => [i.id, i]));
  const header = [
    'id',
    'institutionId',
    'institutionName',
    'categoryId',
    'titleVi',
    'titleEn',
    'summaryVi',
    'summaryEn',
    'sourceUrl',
    'verificationStatus',
    'lastVerifiedAt',
    'tuitionVnd',
  ];
  const rows = courses.map((c) => {
    const meta = normalizeCourseMetadata(c);
    const inst = instMap.get(c.institutionId);
    return [
      meta.id,
      meta.institutionId,
      inst?.shortName || inst?.name || '',
      meta.categoryId,
      meta.titleVi,
      meta.titleEn || '',
      meta.summaryVi,
      meta.summaryEn || '',
      meta.sourceUrl || '',
      meta.verificationStatus,
      meta.lastVerifiedAt || '',
      c.tuitionVnd || 0,
    ]
      .map(csvSafeCell)
      .join(',');
  });
  return [header.join(','), ...rows].join('\n');
}
