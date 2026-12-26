import type { AppLanguage } from '../i18n/types';
import {
  formatCurrencyVnd,
  formatLocaleCommute,
  formatLocaleDate,
  formatLocaleDistance,
} from '../i18n/formatters';

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function formatDistanceKm(
  km: number,
  isOnline?: boolean,
  lang: AppLanguage = 'vi'
): string {
  return formatLocaleDistance(km, lang, isOnline);
}

export function estimateCommuteText(
  km: number,
  isOnline?: boolean,
  lang: AppLanguage = 'vi'
): string {
  return formatLocaleCommute(km, lang, isOnline);
}

export function formatVnd(amount: number, lang: AppLanguage = 'vi'): string {
  return formatCurrencyVnd(amount, lang);
}

export function parseDateParts(
  isoDate: string,
  lang: AppLanguage = 'vi'
): {
  day: string;
  monthYear: string;
  fullDisplay: string;
} {
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) {
    return { day: '--', monthYear: '--/----', fullDisplay: isoDate };
  }
  if (lang === 'en') {
    const dt = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12, 0, 0));
    const shortMonth = new Intl.DateTimeFormat('en-GB', {
      month: 'short',
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(dt);
    return {
      day,
      monthYear: `${shortMonth} ${year}`,
      fullDisplay: formatLocaleDate(isoDate, 'en'),
    };
  }
  return {
    day,
    monthYear: `${month}/${year}`,
    fullDisplay: `${day}/${month}/${year}`,
  };
}
