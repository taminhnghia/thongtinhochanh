/**
 * V7.5–V8.0 Pure Utilities: Data Quality Audit, CSV Import Dry-Run,
 * Booking Resource Lock Keys, Trust Center Methodology & Commercial Flags.
 */

import type { CourseProgram, Institution } from '../types/education';
import type {
  BookingResourceType,
  CommercialFeatureFlags,
  CsvImportPreviewRow,
  DataGovernanceStatus,
  SkillGraphLink,
} from '../types/v8Types';

export const DEFAULT_COMMERCIAL_FLAGS: CommercialFeatureFlags = {
  livePaymentsEnabled: false,
  subscriptionBillingEnabled: false,
  commissionEnabled: false,
  leadBillingEnabled: false,
  premiumListingEnabled: false,
  partnerAdsEnabled: false,
  aiPremiumEnabled: false,
  corporateBillingEnabled: false,
  sandboxPricingConfig: {
    partner_basic: { monthlyVndRef: 0, leadFeeVndRef: 0, commissionPctRef: 0 },
    partner_pro: { monthlyVndRef: 499_000, leadFeeVndRef: 35_000, commissionPctRef: 5 },
    partner_enterprise: { monthlyVndRef: 1_990_000, leadFeeVndRef: 25_000, commissionPctRef: 3 },
  },
  updatedAtIso: '2026-12-22T00:00:00.000Z',
  note: 'Sandbox config only. Không phát sinh giao dịch tài chính thật khi livePaymentsEnabled = false.',
};

export function isAnyLiveBillingEnabled(flags: CommercialFeatureFlags): boolean {
  return (
    flags.livePaymentsEnabled ||
    flags.subscriptionBillingEnabled ||
    flags.commissionEnabled ||
    flags.leadBillingEnabled ||
    flags.premiumListingEnabled ||
    flags.partnerAdsEnabled ||
    flags.aiPremiumEnabled ||
    flags.corporateBillingEnabled
  );
}

/** Deterministic resource-slot lock document ID preventing double booking via Firestore transaction. */
export function buildResourceLockId(
  institutionId: string,
  resourceType: BookingResourceType,
  resourceId: string,
  dateIso: string,
  timeSlot: string
): string {
  const safe = (v: string) =>
    v
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32) || 'x';
  return `lock_${safe(institutionId)}_${safe(resourceType)}_${safe(resourceId)}_${safe(dateIso)}_${safe(timeSlot)}`.slice(
    0,
    120
  );
}

/** Determine one of 7 explicit governance statuses for any course record. */
export function classifyCourseGovernanceStatus(
  course: CourseProgram,
  todayIso: string
): DataGovernanceStatus {
  if (course.isDeleted || course.isHidden) return 'archived';
  if (course.approvalStatus === 'draft') return 'draft';
  if (course.approvalStatus === 'expired') return 'expired';
  if (course.closeAt && /^\d{4}-\d{2}-\d{2}/.test(course.closeAt)) {
    const closeDate = course.closeAt.slice(0, 10);
    if (closeDate < todayIso) return 'expired';
  }
  if (course.dataSource === 'editorial_seed' || course.dataSource === 'demo' || course.isDemo) {
    return 'reference';
  }
  if (course.approvalStatus === 'pending') return 'pending_verification';
  if (course.approvalStatus === 'approved' && course.verificationStatus === 'verified') {
    return 'verified';
  }
  if (course.approvalStatus === 'approved') return 'published';
  return 'reference';
}

export interface DataQualityReport {
  totalCourses: number;
  totalInstitutions: number;
  byStatus: Record<DataGovernanceStatus, number>;
  missingTuitionCount: number;
  missingStartDateCount: number;
  missingCertificateCount: number;
  missingVerifiedWindowCount: number;
  unverifiedInstitutionsCount: number;
  completenessPct: number;
}

export function buildDataQualityReport(
  courses: CourseProgram[],
  institutions: Institution[],
  todayIso: string
): DataQualityReport {
  const byStatus: Record<DataGovernanceStatus, number> = {
    reference: 0,
    draft: 0,
    pending_verification: 0,
    verified: 0,
    published: 0,
    expired: 0,
    archived: 0,
  };
  let missingTuitionCount = 0;
  let missingStartDateCount = 0;
  let missingCertificateCount = 0;
  let missingVerifiedWindowCount = 0;
  let completeFieldsSum = 0;

  for (const c of courses) {
    const st = classifyCourseGovernanceStatus(c, todayIso);
    byStatus[st] += 1;
    let score = 0;
    if (c.title?.trim()) score += 1;
    if (c.tuitionKnown !== false && Number(c.tuitionVnd) > 0) {
      score += 1;
    } else {
      missingTuitionCount += 1;
    }
    if (c.startDate?.trim()) {
      score += 1;
    } else {
      missingStartDateCount += 1;
    }
    if (c.certificateName?.trim()) {
      score += 1;
    } else {
      missingCertificateCount += 1;
    }
    if (c.windowConfirmed && c.closeAt) {
      score += 1;
    } else {
      missingVerifiedWindowCount += 1;
    }
    completeFieldsSum += score / 5;
  }

  const unverifiedInstitutionsCount = institutions.filter((i) => !i.verified).length;
  const completenessPct =
    courses.length > 0 ? Math.round((completeFieldsSum / courses.length) * 100) : 0;

  return {
    totalCourses: courses.length,
    totalInstitutions: institutions.length,
    byStatus,
    missingTuitionCount,
    missingStartDateCount,
    missingCertificateCount,
    missingVerifiedWindowCount,
    unverifiedInstitutionsCount,
    completenessPct,
  };
}

/** Parse CSV/TSV text safely into row dictionaries (never executes or writes to production). */
export function parseDelimitedImportText(text: string): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [], rows: [] };
  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };
  const headers = splitLine(lines[0]).map((h, idx) => h || `col_${idx + 1}`);
  const rows = lines.slice(1, 201).map((line) => {
    const vals = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] || '';
    });
    return obj;
  });
  return { headers, rows };
}

export function validateAndDetectCsvDuplicates(
  rows: Record<string, string>[],
  mapping: { titleCol: string; institutionCol: string; tuitionCol: string; startDateCol: string },
  existingCourses: Pick<CourseProgram, 'id' | 'title' | 'institutionId'>[]
): CsvImportPreviewRow[] {
  const existingKeys = new Map<string, string>();
  for (const c of existingCourses) {
    existingKeys.set(`${c.title.trim().toLowerCase()}__${c.institutionId.trim().toLowerCase()}`, c.id);
  }
  const seenInBatch = new Set<string>();

  return rows.map((raw, idx) => {
    const mappedTitle = (raw[mapping.titleCol] || '').trim();
    const mappedInstitution = (raw[mapping.institutionCol] || '').trim();
    const mappedTuition = (raw[mapping.tuitionCol] || '').trim();
    const mappedStartDate = (raw[mapping.startDateCol] || '').trim();
    const issues: string[] = [];

    if (mappedTitle.length < 5) issues.push('Tên khóa học quá ngắn (< 5 ký tự)');
    if (!mappedInstitution) issues.push('Thiếu mã/tên cơ sở đào tạo');
    if (mappedTuition && (Number.isNaN(Number(mappedTuition.replace(/[.,\s]/g, ''))) || Number(mappedTuition.replace(/[.,\s]/g, '')) < 0)) {
      issues.push('Học phí không hợp lệ');
    }
    if (mappedStartDate && !/^\d{4}-\d{2}-\d{2}$/.test(mappedStartDate) && !/^\d{2}\/\d{2}\/\d{4}$/.test(mappedStartDate)) {
      issues.push('Ngày khai giảng chưa đúng định dạng YYYY-MM-DD hoặc DD/MM/YYYY');
    }

    const dupKey = `${mappedTitle.toLowerCase()}__${mappedInstitution.toLowerCase()}`;
    let duplicateOfId = existingKeys.get(dupKey);
    if (!duplicateOfId && seenInBatch.has(dupKey) && mappedTitle) {
      duplicateOfId = 'batch-duplicate';
      issues.push('Trùng lặp ngay trong tệp CSV');
    } else if (duplicateOfId) {
      issues.push(`Có khả năng trùng bản ghi hiện có (${duplicateOfId})`);
    }
    if (mappedTitle) seenInBatch.add(dupKey);

    return {
      rowIndex: idx + 1,
      raw,
      mappedTitle,
      mappedInstitution,
      mappedTuition,
      mappedStartDate,
      issues,
      duplicateOfId,
    };
  });
}

export interface TrustCriterionResult {
  key: string;
  label: string;
  passed: boolean;
  weight: number;
  note: string;
}

/**
 * Transparent 8-criteria Trust Center evaluation.
 * STRICT RULE: Paid partner plans NEVER influence verification status or trust score.
 */
export function evaluateInstitutionTrust(
  institution: Institution,
  instCourses: CourseProgram[],
  verifiedReviewsCount: number
): { scorePct: number; criteria: TrustCriterionResult[] } {
  const hasCompleteCourses =
    instCourses.length > 0 && instCourses.every((c) => c.summary?.trim() && c.duration?.trim());
  const hasTransparentFees =
    instCourses.length > 0 &&
    instCourses.every((c) => c.tuitionKnown !== false && (Number(c.tuitionVnd) > 0 || Boolean(c.tuitionNote?.trim())));
  const hasCertSource = instCourses.some((c) => Boolean(c.certificateName?.trim()));
  const hasRecentUpdate = instCourses.some((c) => Boolean(c.dataUpdatedAtIso || c.postedDate));

  const criteria: TrustCriterionResult[] = [
    {
      key: 'legal_verified',
      label: 'Hồ sơ pháp lý đã xác minh',
      passed: Boolean(institution.verified),
      weight: 20,
      note: institution.verified ? 'Đã đối chiếu từ CMS' : 'Chưa xác minh — cần kiểm tra giấy phép',
    },
    {
      key: 'contact_verified',
      label: 'Thông tin liên hệ đã xác minh',
      passed: Boolean(institution.hotline?.trim() && institution.address?.trim()),
      weight: 10,
      note: institution.hotline ? 'Có hotline & địa chỉ cơ sở' : 'Thiếu thông tin liên hệ đầy đủ',
    },
    {
      key: 'course_completeness',
      label: 'Thông tin khóa học đầy đủ',
      passed: hasCompleteCourses,
      weight: 15,
      note: `${instCourses.length} khóa học trong danh mục`,
    },
    {
      key: 'fee_transparency',
      label: 'Học phí minh bạch',
      passed: hasTransparentFees,
      weight: 15,
      note: hasTransparentFees ? 'Có học phí/ghi chú rõ ràng' : 'Cần bổ sung học phí/phí phát sinh',
    },
    {
      key: 'certificate_reference',
      label: 'Chứng chỉ có nguồn tham chiếu',
      passed: hasCertSource,
      weight: 10,
      note: hasCertSource ? 'Có tên chứng chỉ/loại văn bằng' : 'Chưa ghi rõ nguồn chứng chỉ',
    },
    {
      key: 'verified_reviews',
      label: 'Đánh giá từ học viên đã xác minh',
      passed: verifiedReviewsCount > 0,
      weight: 10,
      note: verifiedReviewsCount > 0 ? `${verifiedReviewsCount} đánh giá hợp lệ` : 'Chưa có đánh giá xác minh',
    },
    {
      key: 'response_sla',
      label: 'Tốc độ phản hồi (đang theo dõi)',
      passed: false,
      weight: 10,
      note: 'Chỉ chấm điểm khi có dữ liệu CRM thực trên production',
    },
    {
      key: 'update_history',
      label: 'Lịch sử cập nhật dữ liệu',
      passed: hasRecentUpdate,
      weight: 10,
      note: hasRecentUpdate ? 'Có mốc ngày cập nhật' : 'Chưa ghi nhận mốc cập nhật',
    },
  ];

  const earned = criteria.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  return { scorePct: earned, criteria };
}

export const SKILL_GRAPH_CATALOG: SkillGraphLink[] = [
  {
    id: 'sg-barista',
    occupation: 'Barista / Quản lý quầy pha chế',
    competencies: ['Pha chế espresso & đồ uống', 'Vận hành quầy & an toàn thực phẩm', 'Tính giá vốn F&B'],
    skills: ['Chiết xuất cà phê', 'Latte art', 'Quản lý nguyên liệu', 'Phục vụ khách hàng'],
    courseKeywords: ['barista', 'pha chế', 'cà phê', 'bánh'],
    certificateHints: ['Chứng nhận hoàn thành khóa nghề pha chế', 'Kiến thức VSATTP theo quy định'],
    careerOpportunities: ['Barista tại chuỗi cà phê / ROAR Coffee (adapter sandbox)', 'Trưởng ca quầy', 'Tự mở quán nhỏ'],
    assumptionsNote: 'Gợi ý khung nghề nghiệp tham khảo — không cam kết tuyển dụng hoặc mức lương.',
    trustTier: 'reference',
  },
  {
    id: 'sg-data',
    occupation: 'Chuyên viên Phân tích Dữ liệu (Data Analyst)',
    competencies: ['Xử lý & làm sạch dữ liệu', 'Trực quan hóa KPI', 'Tư duy bài toán kinh doanh'],
    skills: ['SQL', 'Excel nâng cao', 'Power BI / Looker Studio', 'Thống kê ứng dụng'],
    courseKeywords: ['dữ liệu', 'power bi', 'sql', 'data'],
    certificateHints: ['Chứng chỉ chuyên môn phân tích dữ liệu', 'Portfolio dự án thực tế'],
    careerOpportunities: ['Junior Data Analyst', 'BI Specialist', 'Business Operations Analyst'],
    assumptionsNote: 'Dự báo kỹ năng dựa trên nhu cầu phổ biến 2026; cần đối chiếu JD thực tế qua ViecAI khi bật live.',
    trustTier: 'estimated',
  },
  {
    id: 'sg-driving',
    occupation: 'Lái xe dịch vụ / Vận tải thương mại',
    competencies: ['Nắm vững luật giao thông', 'Xử lý tình huống an toàn', 'Bảo dưỡng xe cơ bản'],
    skills: ['Lý thuyết GPLX', 'Thực hành sa hình & đường trường', 'Lái xe phòng thủ'],
    courseKeywords: ['lái xe', 'gplx', 'ô tô', 'hạng b', 'hạng c'],
    certificateHints: ['Giấy phép lái xe do cơ quan có thẩm quyền cấp sau sát hạch'],
    careerOpportunities: ['Lái xe cá nhân / doanh nghiệp', 'Vận tải hành khách & hàng hóa'],
    assumptionsNote: 'Học Hành Asia chỉ hỗ trợ tra cứu & ôn luyện tham khảo; sát hạch do cơ quan chức năng thực hiện.',
    trustTier: 'reference',
  },
  {
    id: 'sg-hvac',
    occupation: 'Kỹ thuật viên Điện lạnh / Điện dân dụng',
    competencies: ['Đọc sơ đồ mạch', 'Lắp đặt & bảo trì thiết bị', 'An toàn điện bắt buộc'],
    skills: ['Sửa máy lạnh/tủ lạnh', 'Hàn ống đồng', 'Chẩn đoán lỗi inverter', 'An toàn lao động'],
    courseKeywords: ['điện lạnh', 'điện tử', 'cơ khí', 'an toàn'],
    certificateHints: ['Chứng chỉ nghề kỹ thuật', 'Huấn luyện an toàn điện theo nhóm'],
    careerOpportunities: ['Kỹ thuật viên bảo trì tòa nhà', 'Dịch vụ sửa chữa độc lập', 'Đội kỹ thuật doanh nghiệp'],
    assumptionsNote: 'Một số vị trí bắt buộc thẻ an toàn lao động theo quy định pháp luật hiện hành.',
    trustTier: 'reference',
  },
];
