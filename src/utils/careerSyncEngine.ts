import {
  CareerRoadmap,
  CareerRoadmapStage,
  CourseProgram,
  LiveJobOpening,
  MarketSalaryRole,
} from '../types/education';
import type { CourseWithDistance } from '../components/CourseBoard';

export type MarketCityKey = 'Tất cả' | 'TP.HCM' | 'Hà Nội' | 'Đà Nẵng' | 'Cần Thơ' | 'Remote';

export const CITY_SALARY_MULTIPLIERS: Record<MarketCityKey, { factor: number; label: string; note: string }> = {
  'Tất cả': { factor: 1.0, label: 'Toàn quốc (chuẩn TP.HCM)', note: 'Mặt bằng tuyển dụng trung vị toàn quốc' },
  'TP.HCM': { factor: 1.0, label: 'TP.HCM', note: 'Thị trường chuẩn 100% — mật độ doanh nghiệp lớn nhất' },
  'Hà Nội': { factor: 0.97, label: 'Hà Nội', note: '97% mặt bằng TP.HCM — mạnh khối CNTT, Ngân hàng, Công' },
  'Đà Nẵng': { factor: 0.84, label: 'Đà Nẵng', note: '84% mặt bằng TP.HCM — tăng nhanh ngành CNTT, Du lịch, Logistics' },
  'Cần Thơ': { factor: 0.78, label: 'Cần Thơ', note: '78% mặt bằng TP.HCM — trọng điểm ĐBSCL, chi phí sinh hoạt thấp hơn' },
  Remote: { factor: 1.08, label: 'Remote / Toàn cầu', note: '108% mặt bằng — áp dụng cho vị trí song ngữ & công nghệ làm việc từ xa' },
};

export const ENGLISH_CERT_SALARY_BOOST = 1.18;

export function normalizeMarketCity(city?: string): MarketCityKey {
  if (!city) return 'TP.HCM';
  const c = city.toLowerCase();
  if (c.includes('hồ chí minh') || c.includes('tp.hcm') || c.includes('hcm')) return 'TP.HCM';
  if (c.includes('hà nội') || c.includes('ha noi')) return 'Hà Nội';
  if (c.includes('đà nẵng') || c.includes('da nang')) return 'Đà Nẵng';
  if (c.includes('cần thơ') || c.includes('can tho')) return 'Cần Thơ';
  if (c.includes('remote') || c.includes('trực tuyến') || c.includes('online')) return 'Remote';
  return 'Tất cả';
}

export function parseSalaryRangeM(text: string): [number, number] {
  const nums = text.match(/\d+(?:[.,]\d+)?/g);
  if (!nums || nums.length === 0) return [12, 20];
  const parsed = nums.map((n) => parseFloat(n.replace(',', '.'))).filter((n) => Number.isFinite(n));
  if (parsed.length === 1) return [parsed[0], Math.round(parsed[0] * 1.4)];
  return [parsed[0], parsed[1]];
}

export function estimateCourseMonths(duration: string): number {
  const lower = duration.toLowerCase();
  const numMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
  const value = numMatch ? parseFloat(numMatch[1].replace(',', '.')) : 2;
  if (lower.includes('năm')) return Math.max(6, Math.round(value * 12));
  if (lower.includes('tháng')) return Math.max(1, value);
  if (lower.includes('tuần')) return Math.max(0.5, Math.round((value / 4) * 10) / 10);
  if (lower.includes('buổi')) return Math.max(0.5, Math.round((value / 12) * 10) / 10);
  if (lower.includes('giờ') || lower.includes('tiết')) return Math.max(0.5, Math.round((value / 36) * 10) / 10);
  return 2;
}

export function formatSalaryRangeM(minM: number, maxM: number, suffix = 'tr'): string {
  const lo = Math.max(6, Math.round(minM));
  const hi = Math.max(lo + 3, Math.round(maxM));
  return `${lo} – ${hi} ${suffix}`;
}

function tokenizeCourseText(course: CourseProgram): string {
  return [
    course.title,
    course.subcategory,
    course.certificateName,
    course.summary,
    course.targetAudience,
    ...(course.modules || []),
  ]
    .join(' ')
    .toLowerCase();
}

export function scoreCourseKeywordMatch(
  course: CourseProgram,
  keywords: string[],
  preferredCategoryIds: string[] = []
): number {
  const haystack = tokenizeCourseText(course);
  let score = 0;

  if (preferredCategoryIds.includes(course.categoryId)) {
    score += 3.5;
  }

  for (const kw of keywords) {
    const clean = kw.trim().toLowerCase();
    if (!clean) continue;
    if (haystack.includes(clean)) {
      // Title/subcategory matches weigh more heavily
      if (course.title.toLowerCase().includes(clean) || course.subcategory.toLowerCase().includes(clean)) {
        score += 4.5;
      } else {
        score += 2.2;
      }
    }
  }

  return score;
}

export function matchCoursesDynamically(
  allCourses: CourseWithDistance[],
  options: {
    explicitIds?: string[];
    keywords?: string[];
    categoryIds?: string[];
    city?: MarketCityKey;
    limit?: number;
  }
): CourseWithDistance[] {
  const {
    explicitIds = [],
    keywords = [],
    categoryIds = [],
    city = 'Tất cả',
    limit = 4,
  } = options;

  const explicitSet = new Set(explicitIds);

  const scored = allCourses
    .map((course) => {
      let score = scoreCourseKeywordMatch(course, keywords, categoryIds);
      if (explicitSet.has(course.id)) {
        score += 6;
      }
      // Slight city/online proximity affinity without hiding great nationwide courses
      if (city !== 'Tất cả') {
        if (city === 'Remote' && course.isOnline) {
          score += 2.5;
        } else if (normalizeMarketCity(course.city) === city) {
          score += 1.8;
        } else if (course.isOnline) {
          score += 1.0;
        }
      }
      // Reward nearby courses slightly
      if (!course.isOnline && Number.isFinite(course.distanceKm)) {
        score += Math.max(0, 1.2 - course.distanceKm / 25);
      }
      // Reward courses with active seats & strong rating
      if (course.seatsLeft > 0) score += 0.4;
      score += (course.rating - 4.5) * 0.5;

      return { course, score };
    })
    .filter((entry) => entry.score >= 3.2)
    .sort((a, b) => b.score - a.score || a.course.distanceKm - b.course.distanceKm);

  const results = scored.slice(0, limit).map((s) => s.course);
  if (results.length > 0) return results;

  // Fallback to category if no keyword score passed threshold
  return allCourses
    .filter((c) => categoryIds.includes(c.categoryId))
    .slice(0, limit);
}

export function matchCoursesForStage(
  stage: CareerRoadmapStage,
  allCourses: CourseWithDistance[],
  city: MarketCityKey,
  limit = 4
): CourseWithDistance[] {
  const derivedKeywords = [
    ...(stage.matchKeywords || []),
    ...stage.skillsGained,
  ];
  return matchCoursesDynamically(allCourses, {
    explicitIds: stage.courseIds,
    keywords: derivedKeywords,
    categoryIds: [stage.fallbackCategoryId],
    city,
    limit,
  });
}

export function adjustSalaryRange(
  range: [number, number],
  options: {
    city: MarketCityKey;
    hasEnglishCert?: boolean;
    extraBoostFactor?: number;
  }
): [number, number] {
  const cityFactor = CITY_SALARY_MULTIPLIERS[options.city]?.factor ?? 1;
  const langFactor = options.hasEnglishCert ? ENGLISH_CERT_SALARY_BOOST : 1;
  const extraFactor = options.extraBoostFactor ?? 1;
  const combined = cityFactor * langFactor * extraFactor;
  return [
    Math.max(7, Math.round(range[0] * combined)),
    Math.max(10, Math.round(range[1] * combined)),
  ];
}

export interface DynamicRoadmapSummary {
  totalTuitionVnd: number;
  totalMonths: number;
  selectedCourseCount: number;
  totalAvailableCourseCount: number;
  currentMinM: number;
  currentMaxM: number;
  targetMinM: number;
  targetMaxM: number;
  salaryJumpPercent: number;
  paybackMonths: number;
  skillCoveragePercent: number;
  matchingJobs: LiveJobOpening[];
  totalOpenSlots: number;
}

export function computeDynamicRoadmapSummary(
  roadmap: CareerRoadmap,
  selectedCourses: CourseWithDistance[],
  allStageCandidateCourses: CourseWithDistance[],
  allJobs: LiveJobOpening[],
  options: {
    city: MarketCityKey;
    userCurrentSalaryM: number;
    hasEnglishCert: boolean;
  }
): DynamicRoadmapSummary {
  const { city, userCurrentSalaryM, hasEnglishCert } = options;

  const baseCurrent: [number, number] =
    roadmap.baseCurrentMinM && roadmap.baseCurrentMaxM
      ? [roadmap.baseCurrentMinM, roadmap.baseCurrentMaxM]
      : parseSalaryRangeM(roadmap.currentSalaryM);

  const baseTarget: [number, number] =
    roadmap.baseTargetMinM && roadmap.baseTargetMaxM
      ? [roadmap.baseTargetMinM, roadmap.baseTargetMaxM]
      : parseSalaryRangeM(roadmap.targetSalaryM);

  // Selected courses dynamically drive tuition, duration, and target salary readiness
  const totalTuitionVnd = selectedCourses.reduce((sum, c) => sum + c.tuitionVnd, 0);
  const rawMonths = selectedCourses.reduce((sum, c) => sum + estimateCourseMonths(c.duration), 0);
  // Courses can partially overlap in evening/weekend slots (~0.8x sequential time)
  const totalMonths =
    selectedCourses.length === 0
      ? 0
      : Math.max(1, Math.round(rawMonths * (selectedCourses.length > 2 ? 0.78 : 0.9) * 10) / 10);

  // Check if any selected course already grants English/international qualification
  const hasIntlCourseSelected = selectedCourses.some(
    (c) =>
      c.categoryId === 'tieng-anh' ||
      c.trainingSystem === 'Chứng chỉ quốc tế' ||
      c.title.toLowerCase().includes('ielts') ||
      c.title.toLowerCase().includes('mba') ||
      c.title.toLowerCase().includes('rmit')
  );

  // Skill coverage ratio based on selected courses vs stages count
  const recommendedMinCourses = Math.max(2, roadmap.stages.length);
  const completionRatio = Math.min(1.15, selectedCourses.length / recommendedMinCourses);
  const skillCoveragePercent = Math.min(
    100,
    Math.round(
      selectedCourses.length === 0
        ? 18
        : 38 + Math.min(1, selectedCourses.length / recommendedMinCourses) * 54 + (hasIntlCourseSelected || hasEnglishCert ? 8 : 0)
    )
  );

  // Target salary adjusts dynamically with city, English cert, and selected course readiness
  const readinessSalaryFactor =
    selectedCourses.length === 0
      ? 0.78
      : 0.88 + Math.min(0.2, completionRatio * 0.14) + (hasIntlCourseSelected ? 0.05 : 0);

  const [targetMinM, targetMaxM] = adjustSalaryRange(baseTarget, {
    city,
    hasEnglishCert,
    extraBoostFactor: readinessSalaryFactor,
  });

  const currentMinM = userCurrentSalaryM > 0 ? Math.max(5, Math.round(userCurrentSalaryM * 0.9)) : adjustSalaryRange(baseCurrent, { city })[0];
  const currentMaxM = userCurrentSalaryM > 0 ? Math.round(userCurrentSalaryM * 1.1) : adjustSalaryRange(baseCurrent, { city })[1];
  const currentMid = userCurrentSalaryM > 0 ? userCurrentSalaryM : (currentMinM + currentMaxM) / 2;
  const targetMid = (targetMinM + targetMaxM) / 2;

  const monthlyGainM = Math.max(1, targetMid - currentMid);
  const salaryJumpPercent = Math.max(
    0,
    Math.round(((targetMid - currentMid) / Math.max(1, currentMid)) * 100)
  );

  const tuitionInM = totalTuitionVnd / 1_000_000;
  const paybackMonths =
    tuitionInM <= 0
      ? 0
      : Math.max(0.5, Math.round((tuitionInM / monthlyGainM) * 10) / 10);

  // Match live hiring openings dynamically for this roadmap & city
  const roadmapKeywords = [
    ...(roadmap.matchKeywords || []),
    ...roadmap.stages.flatMap((s) => [...(s.matchKeywords || []), ...s.skillsGained]),
  ].map((k) => k.toLowerCase());

  const matchingJobs = allJobs
    .filter((job) => {
      const cityMatches =
        city === 'Tất cả' || job.city === city || job.city === 'Remote';
      if (!cityMatches) return false;
      if (job.relatedRoadmapId === roadmap.id) return true;
      const catMatch = (roadmap.recommendedCategoryIds || []).some((cat) =>
        job.recommendedCategoryIds.includes(cat)
      );
      const kwMatch = job.matchKeywords.some((jk) =>
        roadmapKeywords.some((rk) => rk.includes(jk.toLowerCase()) || jk.toLowerCase().includes(rk))
      );
      return catMatch && kwMatch;
    })
    .sort((a, b) => (b.relatedRoadmapId === roadmap.id ? 1 : 0) - (a.relatedRoadmapId === roadmap.id ? 1 : 0) || b.openSlots - a.openSlots);

  const totalOpenSlots = matchingJobs.reduce((sum, j) => sum + j.openSlots, 0);

  return {
    totalTuitionVnd,
    totalMonths,
    selectedCourseCount: selectedCourses.length,
    totalAvailableCourseCount: allStageCandidateCourses.length,
    currentMinM,
    currentMaxM,
    targetMinM,
    targetMaxM,
    salaryJumpPercent,
    paybackMonths,
    skillCoveragePercent,
    matchingJobs,
    totalOpenSlots,
  };
}

export interface CourseCareerImpact {
  matchedRole: MarketSalaryRole;
  matchedRoadmap?: CareerRoadmap;
  cityKey: MarketCityKey;
  juniorRangeM: [number, number];
  midRangeM: [number, number];
  managerRangeM: [number, number];
  matchingJobs: LiveJobOpening[];
  totalOpenSlots: number;
  estimatedPaybackMonths: number;
}

export function computeCourseCareerImpact(
  course: CourseProgram,
  salaryRoles: MarketSalaryRole[],
  allJobs: LiveJobOpening[],
  roadmaps: CareerRoadmap[]
): CourseCareerImpact {
  const cityKey = course.isOnline ? 'Remote' : normalizeMarketCity(course.city);

  // Find best-matching salary benchmark for this course
  let bestRole = salaryRoles[0];
  let bestRoleScore = -1;
  for (const role of salaryRoles) {
    const score = scoreCourseKeywordMatch(
      course,
      [...(role.matchKeywords || []), ...role.topSkills],
      [role.recommendedCategoryId]
    );
    if (score > bestRoleScore) {
      bestRoleScore = score;
      bestRole = role;
    }
  }

  // Find best-matching career roadmap
  let bestRoadmap: CareerRoadmap | undefined;
  let bestRoadmapScore = 0;
  for (const rm of roadmaps) {
    const explicitHit = rm.stages.some((s) => s.courseIds.includes(course.id)) ? 8 : 0;
    const kwScore = scoreCourseKeywordMatch(
      course,
      [...(rm.matchKeywords || []), ...rm.stages.flatMap((s) => s.skillsGained)],
      rm.recommendedCategoryIds || rm.stages.map((s) => s.fallbackCategoryId)
    );
    const total = explicitHit + kwScore;
    if (total > bestRoadmapScore) {
      bestRoadmapScore = total;
      bestRoadmap = rm;
    }
  }

  const baseJunior = bestRole.juniorRangeM || parseSalaryRangeM(bestRole.juniorSalaryM);
  const baseMid = bestRole.midRangeM || parseSalaryRangeM(bestRole.midSalaryM);
  const baseMgr = bestRole.managerRangeM || parseSalaryRangeM(bestRole.managerSalaryM);

  const hasIntlBoost =
    course.categoryId === 'tieng-anh' || course.trainingSystem === 'Chứng chỉ quốc tế';

  const juniorRangeM = adjustSalaryRange(baseJunior, { city: cityKey, hasEnglishCert: hasIntlBoost });
  const midRangeM = adjustSalaryRange(baseMid, { city: cityKey, hasEnglishCert: hasIntlBoost });
  const managerRangeM = adjustSalaryRange(baseMgr, { city: cityKey, hasEnglishCert: hasIntlBoost });

  // Match live hiring openings for this course
  const matchingJobs = allJobs
    .map((job) => {
      let score = scoreCourseKeywordMatch(course, job.matchKeywords, job.recommendedCategoryIds);
      if (job.city === cityKey || job.city === 'Remote') score += 1.5;
      return { job, score };
    })
    .filter((entry) => entry.score >= 3.0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.job);

  const totalOpenSlots = matchingJobs.reduce((sum, j) => sum + j.openSlots, 0);
  // Conservative salary uplift assumption: +30% of mid-level spread (~4–10M/month)
  const expectedMonthlyUpliftM = Math.max(3, Math.round((midRangeM[0] - juniorRangeM[0]) * 0.65));
  const estimatedPaybackMonths = Math.max(
    0.5,
    Math.round((course.tuitionVnd / 1_000_000 / expectedMonthlyUpliftM) * 10) / 10
  );

  return {
    matchedRole: bestRole,
    matchedRoadmap: bestRoadmap,
    cityKey,
    juniorRangeM,
    midRangeM,
    managerRangeM,
    matchingJobs,
    totalOpenSlots,
    estimatedPaybackMonths,
  };
}
