import type { EducationLevel, ProgramType } from '../types/education.js';
import { normalizeVietnameseText } from './catalogCounting.js';

export interface ParsedNaturalSearchFilter {
  searchQuery: string;
  selectedProgramType: ProgramType | 'all';
  selectedEducationLevel: EducationLevel | 'all';
  radiusFilter: string; // 'all' | 'online' | '2' | '5' | '10' | '20'
  maxTuitionVnd: number | null;
  onlyRecruiting: boolean;
  explanation: string;
  suggestedCourseIds: string[];
}

const ALLOWED_PROGRAM_TYPES = new Set<ProgramType | 'all'>([
  'all',
  'chung-chi',
  'chuyen-de',
  'he-dao-tao',
  'ky-nang',
]);

const ALLOWED_LEVELS = new Set<EducationLevel | 'all'>([
  'all',
  'mam-non',
  'tieu-hoc',
  'thcs',
  'thpt',
  'gdtx',
  'so-cap',
  'trung-cap',
  'cao-dang',
  'dai-hoc',
  'sau-dai-hoc',
  'ngan-han',
  'chung-chi',
  'du-hoc',
  'doanh-nghiep',
]);

const ALLOWED_RADIUS = new Set(['all', 'online', '2', '5', '10', '20']);

/**
 * Validate and sanitize structured filter JSON returned by the AI search endpoint.
 * Never allows invented course IDs or invalid enum values through to the UI.
 */
export function sanitizeNaturalSearchResult(
  raw: unknown,
  allowedCourseIds: Set<string>,
  fallbackQuery = ''
): ParsedNaturalSearchFilter {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawQuery = typeof obj.searchQuery === 'string' ? obj.searchQuery.trim().slice(0, 120) : fallbackQuery.slice(0, 120);
  const rawProg = typeof obj.selectedProgramType === 'string' ? obj.selectedProgramType : 'all';
  const rawLevel = typeof obj.selectedEducationLevel === 'string' ? obj.selectedEducationLevel : 'all';
  const rawRadius = typeof obj.radiusFilter === 'string' ? obj.radiusFilter : 'all';
  const rawMax =
    typeof obj.maxTuitionVnd === 'number' && Number.isFinite(obj.maxTuitionVnd) && obj.maxTuitionVnd >= 0
      ? Math.round(obj.maxTuitionVnd)
      : null;
  const rawOnlyRecruiting = typeof obj.onlyRecruiting === 'boolean' ? obj.onlyRecruiting : true;
  const rawExplanation =
    typeof obj.explanation === 'string' && obj.explanation.trim()
      ? obj.explanation.trim().slice(0, 280)
      : 'Bộ lọc được đề xuất từ yêu cầu tìm kiếm; bạn có thể chỉnh lại trước khi áp dụng.';

  const suggestedCourseIds = Array.isArray(obj.suggestedCourseIds)
    ? Array.from(
        new Set(
          obj.suggestedCourseIds
            .filter((id): id is string => typeof id === 'string')
            .map((id) => id.trim())
            .filter((id) => allowedCourseIds.has(id))
        )
      ).slice(0, 12)
    : [];

  return {
    searchQuery: rawQuery,
    selectedProgramType: ALLOWED_PROGRAM_TYPES.has(rawProg as ProgramType | 'all')
      ? (rawProg as ProgramType | 'all')
      : 'all',
    selectedEducationLevel: ALLOWED_LEVELS.has(rawLevel as EducationLevel | 'all')
      ? (rawLevel as EducationLevel | 'all')
      : 'all',
    radiusFilter: ALLOWED_RADIUS.has(rawRadius) ? rawRadius : 'all',
    maxTuitionVnd: rawMax,
    onlyRecruiting: rawOnlyRecruiting,
    explanation: rawExplanation,
    suggestedCourseIds,
  };
}

/**
 * Deterministic local parser for Vietnamese natural-language queries (used for unit tests
 * and instant editable filter previews WITHOUT claiming to be Gemini AI).
 */
export function parseNaturalQueryLocally(rawQuery: string): ParsedNaturalSearchFilter {
  const normalized = normalizeVietnameseText(rawQuery);

  let selectedEducationLevel: EducationLevel | 'all' = 'all';
  if (/\b(gdtx|giao duc thuong xuyen|bo tuc)\b/.test(normalized)) selectedEducationLevel = 'gdtx';
  else if (/\b(so cap|hoc nghe ngan)\b/.test(normalized)) selectedEducationLevel = 'so-cap';
  else if (/\b(thac si|tien si|sau dai hoc|mba)\b/.test(normalized)) selectedEducationLevel = 'sau-dai-hoc';
  else if (/\b(dai hoc|cu nhan|ky su)\b/.test(normalized)) selectedEducationLevel = 'dai-hoc';
  else if (/\b(cao dang)\b/.test(normalized)) selectedEducationLevel = 'cao-dang';
  else if (/\b(trung cap)\b/.test(normalized)) selectedEducationLevel = 'trung-cap';
  else if (/\b(thpt|cap 3)\b/.test(normalized)) selectedEducationLevel = 'thpt';
  else if (/\b(thcs|cap 2)\b/.test(normalized)) selectedEducationLevel = 'thcs';
  else if (/\b(tieu hoc|cap 1)\b/.test(normalized)) selectedEducationLevel = 'tieu-hoc';
  else if (/\b(mam non|mau giao)\b/.test(normalized)) selectedEducationLevel = 'mam-non';
  else if (/\b(du hoc)\b/.test(normalized)) selectedEducationLevel = 'du-hoc';
  else if (/\b(doanh nghiep|inhouse|in-house)\b/.test(normalized)) selectedEducationLevel = 'doanh-nghiep';
  else if (/\b(chung chi|ielts|toeic|hsk|jlpt|mos)\b/.test(normalized)) selectedEducationLevel = 'chung-chi';

  let selectedProgramType: ProgramType | 'all' = 'all';
  if (
    selectedEducationLevel === 'dai-hoc' ||
    selectedEducationLevel === 'sau-dai-hoc' ||
    selectedEducationLevel === 'cao-dang' ||
    selectedEducationLevel === 'trung-cap'
  ) {
    selectedProgramType = 'he-dao-tao';
  } else if (selectedEducationLevel === 'chung-chi') {
    selectedProgramType = 'chung-chi';
  } else if (/\b(ngan han|workshop|cap toc|chuyen de)\b/.test(normalized)) {
    selectedProgramType = 'chuyen-de';
  } else if (/\b(ky nang|giao tiep|thuyet trinh|lanh dao)\b/.test(normalized)) {
    selectedProgramType = 'ky-nang';
  }

  let radiusFilter = 'all';
  if (/\b(online|truc tuyen|tu xa|e-learning)\b/.test(normalized)) {
    radiusFilter = 'online';
  } else {
    const kmMatch = normalized.match(/\b(?:duoi|trong|ban kinh|gan)\s*(\d{1,2})\s*km\b/);
    if (kmMatch) {
      const km = Number(kmMatch[1]);
      if (km <= 2) radiusFilter = '2';
      else if (km <= 5) radiusFilter = '5';
      else if (km <= 10) radiusFilter = '10';
      else radiusFilter = '20';
    }
  }

  let maxTuitionVnd: number | null = null;
  const millionMatch = normalized.match(/(?:duoi|toi da|<=|khong qua)\s*(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b/);
  if (millionMatch) {
    const val = Number(millionMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) {
      maxTuitionVnd = Math.round(val * 1_000_000);
    }
  }

  const onlyRecruiting = !/\b(tat ca|ke ca het han|tham khao)\b/.test(normalized);

  // Extract topical keywords without filter stop-words
  const cleanedKeywords = rawQuery
    .replace(/\b(dưới|tối đa|không quá|trong vòng|bán kính|gần|đang mở|còn tuyển)\b/gi, ' ')
    .replace(/\d+(?:[.,]\d+)?\s*(?:triệu|tr|km)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    searchQuery: cleanedKeywords || rawQuery.trim().slice(0, 100),
    selectedProgramType,
    selectedEducationLevel,
    radiusFilter,
    maxTuitionVnd,
    onlyRecruiting,
    explanation: 'Phân tích nhanh từ từ khóa trên trình duyệt (chưa gọi AI). Vui lòng kiểm tra lại bộ lọc.',
    suggestedCourseIds: [],
  };
}
