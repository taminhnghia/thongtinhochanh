export type AppEnvironment = 'sandbox' | 'staging' | 'production';

export interface EnvValidationReport {
  environment: AppEnvironment;
  firebaseOverrideActive: boolean;
  mapsProvider: 'google_maps_configured' | 'osm_leaflet_default';
  warnings: string[];
  missingOptionalKeys: string[];
  hasErrors: boolean;
}

function readEnvValue(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[key] === 'string') {
      return metaEnv[key]!.trim();
    }
  } catch {
    // Node/test runtime fallback
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    return process.env[key]!.trim();
  }
  return '';
}

export function resolveAppEnvironment(rawEnv?: string): AppEnvironment {
  const value = String(rawEnv ?? readEnvValue('VITE_APP_ENV')).trim().toLowerCase();
  if (value === 'production' || value === 'prod') return 'production';
  if (value === 'staging' || value === 'preview') return 'staging';
  return 'sandbox';
}

/**
 * Validates client environment configuration safely without ever throwing at build time
 * or exposing secret values.
 */
export function validateEnvironmentConfig(
  overrides?: Partial<Record<string, string | undefined>>
): EnvValidationReport {
  const get = (k: string) =>
    overrides && k in overrides ? String(overrides[k] || '').trim() : readEnvValue(k);

  const environment = resolveAppEnvironment(get('VITE_APP_ENV'));
  const firebaseKeys = [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_APP_ID',
  ];
  const presentFirebaseKeys = firebaseKeys.filter((k) => get(k).length > 0);
  const firebaseOverrideActive = presentFirebaseKeys.length === firebaseKeys.length;
  const warnings: string[] = [];
  const missingOptionalKeys: string[] = [];

  if (presentFirebaseKeys.length > 0 && !firebaseOverrideActive) {
    warnings.push(
      'Cấu hình VITE_FIREBASE_* mới điền một phần — hệ thống sẽ fallback về firebase-applet-config.json để tránh lỗi khởi tạo.'
    );
  }
  if (environment === 'production' && !firebaseOverrideActive) {
    warnings.push(
      'Môi trường production đang dùng firebase-applet-config.json mặc định. Khuyến nghị tách project bằng biến VITE_FIREBASE_* riêng.'
    );
  }

  const mapsKey = get('VITE_GOOGLE_MAPS_API_KEY');
  const mapsProvider = mapsKey.length > 0 ? 'google_maps_configured' : 'osm_leaflet_default';
  if (!mapsKey) missingOptionalKeys.push('VITE_GOOGLE_MAPS_API_KEY');
  if (!get('VITE_PUBLIC_SITE_URL')) missingOptionalKeys.push('VITE_PUBLIC_SITE_URL');

  return {
    environment,
    firebaseOverrideActive,
    mapsProvider,
    warnings,
    missingOptionalKeys,
    hasErrors: false,
  };
}
