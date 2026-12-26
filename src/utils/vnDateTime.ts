import { formatLocaleDate } from '../i18n/formatters';
import type { AppLanguage } from '../i18n/types';

/**
 * Vietnam timezone (Asia/Ho_Chi_Minh) date utilities so practice bookings,
 * reminders, and renewal checks never rely on hardcoded past/stale dates.
 */

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function getTodayVnIsoDate(now = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now); // YYYY-MM-DD
}

export function addDaysVnIsoDate(daysFromToday: number, now = new Date()): string {
  const shifted = new Date(now.getTime() + daysFromToday * 86_400_000);
  return getTodayVnIsoDate(shifted);
}

export function isValidFutureOrTodayVnDate(isoDate: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  return isoDate >= getTodayVnIsoDate(now);
}

export function formatVnDisplayDate(isoDate: string, lang: AppLanguage = 'vi'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  return formatLocaleDate(isoDate, lang);
}
