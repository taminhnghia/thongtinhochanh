import type { AppLanguage } from './types';

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

function getIntlLocale(lang: AppLanguage): string {
  return lang === 'en' ? 'en-GB' : 'vi-VN';
}

/**
 * Formats VND strictly without currency conversion.
 * - VI: 1.500.000 ₫
 * - EN: VND 1,500,000
 */
export function formatCurrencyVnd(amount: number, lang: AppLanguage = 'vi'): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return lang === 'en' ? 'Free / Scholarship' : 'Miễn phí / Học bổng';
  }
  const rounded = Math.round(amount);
  if (lang === 'en') {
    return `VND ${new Intl.NumberFormat('en-US').format(rounded)}`;
  }
  return `${new Intl.NumberFormat('vi-VN').format(rounded)} ₫`;
}

/** Alias kept for concise component imports; formats VND strictly without currency conversion. */
export const formatVndByLocale = formatCurrencyVnd;

/**
 * Formats integer/decimal numbers using locale-appropriate grouping.
 */
export function formatLocaleNumber(value: number, lang: AppLanguage = 'vi'): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'vi-VN').format(value);
}

/**
 * Formats an ISO date (`YYYY-MM-DD` or full ISO string) in Asia/Ho_Chi_Minh:
 * - VI: dd/mm/yyyy
 * - EN: 26 Dec 2026
 */
export function formatLocaleDate(isoOrDate: string | Date, lang: AppLanguage = 'vi'): string {
  if (typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    const [y, m, d] = isoOrDate.split('-').map(Number);
    if (lang === 'vi') {
      return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    }
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: VN_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(dt);
  }
  const dateObj = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(dateObj.getTime())) return String(isoOrDate);
  if (lang === 'vi') {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: VN_TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(dateObj);
  }
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

/**
 * Formats time strictly in 24-hour format in Asia/Ho_Chi_Minh.
 */
export function formatLocaleTime24(isoOrDate: string | Date, lang: AppLanguage = 'vi'): string {
  const dateObj = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(dateObj.getTime())) return String(isoOrDate);
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    timeZone: VN_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dateObj);
}

/**
 * Formats date + 24h time in Asia/Ho_Chi_Minh.
 */
export function formatLocaleDateTime(isoOrDate: string | Date, lang: AppLanguage = 'vi'): string {
  const datePart = formatLocaleDate(isoOrDate, lang);
  const timePart = formatLocaleTime24(isoOrDate, lang);
  return lang === 'en' ? `${datePart}, ${timePart} (ICT)` : `${datePart} ${timePart} (GMT+7)`;
}

export function formatLocaleDistance(
  km: number,
  lang: AppLanguage = 'vi',
  isOnline?: boolean
): string {
  if (isOnline) {
    return lang === 'en' ? 'Online nationwide' : 'Trực tuyến toàn quốc';
  }
  if (km < 0.3) return '300 m';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km >= 100) return `${Math.round(km)} km`;
  return `${km.toFixed(1)} km`;
}

export function formatLocaleCommute(
  km: number,
  lang: AppLanguage = 'vi',
  isOnline?: boolean
): string {
  if (isOnline) {
    return lang === 'en' ? 'Attended online' : 'Học qua lớp trực tuyến';
  }
  if (lang === 'en') {
    if (km <= 0.8) return '~5 min walk';
    if (km <= 2.5) return '~8 min drive';
    if (km <= 5) return '~15 min drive';
    if (km <= 10) return '~25 min drive';
    if (km <= 25) return '~45 min drive';
    return 'Different city';
  }
  if (km <= 0.8) return '~5 phút đi bộ';
  if (km <= 2.5) return '~8 phút đi xe';
  if (km <= 5) return '~15 phút đi xe';
  if (km <= 10) return '~25 phút đi xe';
  if (km <= 25) return '~45 phút đi xe';
  return 'Khác thành phố';
}
