import type { AppLanguage } from './types';

/**
 * Controlled bilingual master-data field.
 * Preserves stable IDs/enums/records — never duplicate records per language.
 */
export interface LocalizedField {
  vi: string;
  en?: string;
  translationStatus?: 'approved' | 'pending_review' | 'missing';
}

export interface LocalizedTextResult {
  text: string;
  isTranslated: boolean;
  notice?: string;
}

const EN_MISSING_NOTICE = 'English translation is not yet available.';
const VI_MISSING_NOTICE = 'Nội dung tiếng Việt chưa được cập nhật.';

/**
 * Resolves a controlled bilingual text field WITHOUT silently leaking
 * Vietnamese text into EN when a translation is missing.
 */
export function resolveLocalizedField(
  field: LocalizedField | string | null | undefined,
  lang: AppLanguage,
  options?: { preserveOriginalUserInput?: boolean; missingFallbackLabel?: string }
): LocalizedTextResult {
  if (!field) {
    return {
      text: options?.missingFallbackLabel || (lang === 'en' ? EN_MISSING_NOTICE : VI_MISSING_NOTICE),
      isTranslated: false,
      notice: lang === 'en' ? EN_MISSING_NOTICE : VI_MISSING_NOTICE,
    };
  }

  // Raw user-entered string: preserve original content when explicitly requested
  if (typeof field === 'string') {
    if (lang === 'vi' || options?.preserveOriginalUserInput) {
      return { text: field, isTranslated: true };
    }
    const msg = options?.missingFallbackLabel || EN_MISSING_NOTICE;
    return { text: msg, isTranslated: false, notice: EN_MISSING_NOTICE };
  }

  if (lang === 'vi') {
    const val = field.vi?.trim();
    if (val) return { text: val, isTranslated: true };
    return {
      text: options?.missingFallbackLabel || VI_MISSING_NOTICE,
      isTranslated: false,
      notice: VI_MISSING_NOTICE,
    };
  }

  // EN mode: only serve approved/present EN translation; never silently emit VI
  const enVal = field.en?.trim();
  if (enVal && field.translationStatus !== 'missing') {
    return { text: enVal, isTranslated: true };
  }

  return {
    text: options?.missingFallbackLabel || EN_MISSING_NOTICE,
    isTranslated: false,
    notice: EN_MISSING_NOTICE,
  };
}

/**
 * Helper for explicit VI/EN inline pairs in controlled data registries.
 */
export function pickLocalePair(lang: AppLanguage, vi: string, en: string): string {
  return lang === 'en' ? en : vi;
}

/**
 * Maps canonical Vietnamese program-type labels to EN cleanly without mutating DB enums.
 */
export function localizeProgramTypeLabel(programType: string, lang: AppLanguage): string {
  if (lang === 'vi') {
    if (programType === 'chung-chi') return 'Chứng chỉ';
    if (programType === 'chuyen-de') return 'Khóa chuyên đề';
    if (programType === 'he-dao-tao') return 'Hệ đào tạo dài hạn';
    if (programType === 'ky-nang') return 'Kỹ năng & Thi cử';
    return programType;
  }
  if (programType === 'chung-chi') return 'Certificate';
  if (programType === 'chuyen-de') return 'Specialization';
  if (programType === 'he-dao-tao') return 'Degree Program';
  if (programType === 'ky-nang') return 'Skills & Exam Prep';
  return programType;
}

/**
 * Maps canonical booking/application status enums cleanly into active locale.
 */
export function localizeBusinessStatus(status: string, lang: AppLanguage): string {
  const MAP: Record<string, { vi: string; en: string }> = {
    pending: { vi: 'Đang chờ xử lý', en: 'Pending' },
    requested: { vi: 'Đã gửi yêu cầu', en: 'Requested' },
    scheduled: { vi: 'Đã xếp lịch', en: 'Scheduled' },
    confirmed: { vi: 'Đã xác nhận', en: 'Confirmed' },
    rescheduled: { vi: 'Đã đổi lịch', en: 'Rescheduled' },
    cancel_requested: { vi: 'Đang yêu cầu hủy', en: 'Cancellation requested' },
    cancelled: { vi: 'Đã hủy', en: 'Cancelled' },
    completed: { vi: 'Đã hoàn thành', en: 'Completed' },
    approved: { vi: 'Đã phê duyệt', en: 'Approved' },
    rejected: { vi: 'Đã từ chối', en: 'Rejected' },
    verified: { vi: 'Đã xác minh', en: 'Verified' },
    reference: { vi: 'Tham khảo', en: 'Reference' },
    draft: { vi: 'Bản nháp', en: 'Draft' },
    new: { vi: 'Mới tiếp nhận', en: 'New' },
    contacted: { vi: 'Đã liên hệ', en: 'Contacted' },
    qualified: { vi: 'Đủ điều kiện', en: 'Qualified' },
    enrolled: { vi: 'Đã nhập học', en: 'Enrolled' },
  };
  const entry = MAP[status];
  if (entry) return lang === 'en' ? entry.en : entry.vi;
  return status;
}
