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

export function formatDistanceKm(km: number, isOnline?: boolean): string {
  if (isOnline) return 'Trực tuyến toàn quốc';
  if (km < 0.3) return '300 m';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km >= 100) return `${Math.round(km)} km`;
  return `${km.toFixed(1)} km`;
}

export function estimateCommuteText(km: number, isOnline?: boolean): string {
  if (isOnline) return 'Học qua lớp trực tuyến';
  if (km <= 0.8) return '~5 phút đi bộ';
  if (km <= 2.5) return '~8 phút đi xe';
  if (km <= 5) return '~15 phút đi xe';
  if (km <= 10) return '~25 phút đi xe';
  if (km <= 25) return '~45 phút đi xe';
  return 'Khác thành phố';
}

export function formatVnd(amount: number): string {
  if (amount <= 0) return 'Miễn phí / Học bổng';
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

export function parseDateParts(isoDate: string): {
  day: string;
  monthYear: string;
  fullDisplay: string;
} {
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) {
    return { day: '--', monthYear: '--/----', fullDisplay: isoDate };
  }
  return {
    day,
    monthYear: `${month}/${year}`,
    fullDisplay: `${day}/${month}/${year}`,
  };
}
