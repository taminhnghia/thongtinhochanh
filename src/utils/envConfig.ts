export type AppEnvironment = 'demo' | 'sandbox' | 'staging' | 'production';

export interface EnvValidationReport {
  environment: AppEnvironment;
  firebaseOverrideActive: boolean;
  firebasePartialOverride: boolean;
  writesLocked: boolean;
  writeLockReason: string | null;
  mapsProvider: 'google_maps_configured' | 'osm_leaflet_default';
  warnings: string[];
  missingRequiredKeys: string[];
  missingOptionalKeys: string[];
  hasErrors: boolean;
}

export const REQUIRED_FIREBASE_OVERRIDE_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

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
  if (value === 'demo') return 'demo';
  return 'sandbox';
}

/**
 * Validates client environment configuration safely without ever throwing at build time
 * or exposing secret values.
 *
 * Security invariants:
 * - Never mixes keys from two different Firebase projects (all 6 override keys required together).
 * - In `production`, missing separate `VITE_FIREBASE_*` locks real writes so production traffic
 *   cannot silently write into the default sandbox/applet database.
 */
export function validateEnvironmentConfig(
  overrides?: Partial<Record<string, string | undefined>>
): EnvValidationReport {
  const get = (k: string) =>
    overrides && k in overrides ? String(overrides[k] || '').trim() : readEnvValue(k);

  const environment = resolveAppEnvironment(get('VITE_APP_ENV'));
  const presentKeys = REQUIRED_FIREBASE_OVERRIDE_KEYS.filter((k) => get(k).length > 0);
  const missingKeys = REQUIRED_FIREBASE_OVERRIDE_KEYS.filter((k) => get(k).length === 0);
  const firebaseOverrideActive = presentKeys.length === REQUIRED_FIREBASE_OVERRIDE_KEYS.length;
  const firebasePartialOverride = presentKeys.length > 0 && !firebaseOverrideActive;

  const warnings: string[] = [];
  const missingRequiredKeys: string[] = [];
  const missingOptionalKeys: string[] = [];
  let writesLocked = false;
  let writeLockReason: string | null = null;
  let hasErrors = false;

  if (firebasePartialOverride) {
    hasErrors = true;
    warnings.push(
      `Cấu hình VITE_FIREBASE_* mới điền ${presentKeys.length}/${REQUIRED_FIREBASE_OVERRIDE_KEYS.length} biến (thiếu: ${missingKeys.join(', ')}). Hệ thống KHÔNG trộn 2 project Firebase khác nhau.`
    );
    if (environment === 'production') {
      writesLocked = true;
      writeLockReason =
        'PRODUCTION_FIREBASE_CONFIG_INCOMPLETE: Thiếu biến VITE_FIREBASE_* đầy đủ nên đã khóa ghi dữ liệu thật để tránh ghi nhầm sang DB sandbox.';
      missingRequiredKeys.push(...missingKeys);
    }
  }

  if (environment === 'production' && !firebaseOverrideActive) {
    hasErrors = true;
    writesLocked = true;
    if (!writeLockReason) {
      writeLockReason =
        'PRODUCTION_FIREBASE_CONFIG_REQUIRED: Môi trường production bắt buộc cấu hình project Firebase riêng bằng đầy đủ 6 biến VITE_FIREBASE_*. Đã khóa ghi dữ liệu thật để bảo vệ môi trường sandbox.';
    }
    if (missingRequiredKeys.length === 0) {
      missingRequiredKeys.push(...missingKeys);
    }
    warnings.push(writeLockReason);
  }

  if (environment === 'staging' && !firebaseOverrideActive) {
    warnings.push(
      'Môi trường staging đang dùng firebase-applet-config.json mặc định. Khuyến nghị tách project staging riêng trước khi pilot rộng.'
    );
  }

  const mapsKey = get('VITE_GOOGLE_MAPS_API_KEY');
  const mapsProvider = mapsKey.length > 0 ? 'google_maps_configured' : 'osm_leaflet_default';
  if (!mapsKey) missingOptionalKeys.push('VITE_GOOGLE_MAPS_API_KEY');
  if (!get('VITE_PUBLIC_SITE_URL')) missingOptionalKeys.push('VITE_PUBLIC_SITE_URL');
  if (!get('VITE_FIREBASE_DATABASE_ID') && firebaseOverrideActive) {
    missingOptionalKeys.push('VITE_FIREBASE_DATABASE_ID');
  }

  return {
    environment,
    firebaseOverrideActive,
    firebasePartialOverride,
    writesLocked,
    writeLockReason,
    mapsProvider,
    warnings,
    missingRequiredKeys,
    missingOptionalKeys,
    hasErrors,
  };
}
