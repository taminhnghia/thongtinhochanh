export type MapProviderId = 'osm_leaflet_default' | 'google_maps_configured';

export interface MapProviderStatus {
  provider: MapProviderId;
  label: string;
  requiresExternalKey: boolean;
  keyConfigured: boolean;
  tileAttribution: string;
  note: string;
}

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export function resolveMapProviderStatus(googleMapsApiKey?: string): MapProviderStatus {
  let rawKey = typeof googleMapsApiKey === 'string' ? googleMapsApiKey.trim() : '';
  if (googleMapsApiKey === undefined) {
    try {
      const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
      rawKey = String(metaEnv?.VITE_GOOGLE_MAPS_API_KEY || '').trim();
    } catch {
      rawKey = '';
    }
  }
  if (rawKey.length > 0) {
    return {
      provider: 'google_maps_configured',
      label: 'Google Maps Platform (đã cấu hình key)',
      requiresExternalKey: true,
      keyConfigured: true,
      tileAttribution: '© Google Maps',
      note: 'Key Google Maps đã khai báo — nhớ giới hạn HTTP referrer domain trên Google Cloud Console.',
    };
  }
  return {
    provider: 'osm_leaflet_default',
    label: 'OpenStreetMap + Leaflet (mặc định miễn phí)',
    requiresExternalKey: false,
    keyConfigured: false,
    tileAttribution: '© OpenStreetMap contributors',
    note: 'Chưa cấu hình Google Maps API key; hệ thống dùng Leaflet/OSM trung thực và không giả lập tọa độ.',
  };
}

/** Strict coordinate guard: rejects NaN, (0,0), or out-of-bounds values so fake coordinates are never rendered. */
export function hasValidCoordinates(point: { lat?: number | null; lng?: number | null }): point is GeoCoordinates {
  const lat = Number(point?.lat);
  const lng = Number(point?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/** External directions link generator (returns null if coordinates are missing/invalid). */
export function buildExternalDirectionsUrl(
  point: { lat?: number | null; lng?: number | null },
  provider: MapProviderId = 'osm_leaflet_default'
): string | null {
  if (!hasValidCoordinates(point)) return null;
  if (provider === 'google_maps_configured') {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${point.lat},${point.lng}`)}`;
  }
  return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(String(point.lat))}&mlon=${encodeURIComponent(String(point.lng))}#map=16/${point.lat}/${point.lng}`;
}
