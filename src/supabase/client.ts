import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthProviderKind } from '../types/auth';
import { resolveAppEnvironment } from '../utils/envConfig';

export const SUPABASE_DEFAULT_REGION = 'ap-southeast-1'; // Singapore (Free Tier optimal for Vietnam)

export type SupabasePublicKeyKind =
  | 'publishable'
  | 'legacy_anon'
  | 'secret_rejected'
  | 'custom'
  | 'missing';

export interface SupabaseClientConfigStatus {
  provider: AuthProviderKind;
  configured: boolean;
  partialConfig: boolean;
  regionHint: string;
  keyFormat: SupabasePublicKeyKind;
  writesLocked: boolean;
  lockReason: string | null;
}

function readClientEnv(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[key] === 'string') {
      return metaEnv[key]!.trim();
    }
  } catch {
    // Non-Vite runtime (Node/tsx tests)
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    return process.env[key]!.trim();
  }
  return '';
}

function decodeJwtRoleSafe(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const jsonStr =
      typeof atob === 'function'
        ? atob(padded)
        : typeof Buffer !== 'undefined'
        ? Buffer.from(padded, 'base64').toString('utf8')
        : '';
    if (!jsonStr) return null;
    const parsed = JSON.parse(jsonStr) as { role?: unknown };
    return typeof parsed.role === 'string' ? parsed.role.toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Classifies Supabase API keys and blocks server-only secret/service_role keys
 * from ever being initialized inside browser code.
 */
export function classifySupabasePublicKey(rawKey: string): SupabasePublicKeyKind {
  const key = rawKey.trim();
  if (!key) return 'missing';
  if (key.startsWith('sb_secret_')) return 'secret_rejected';
  if (key.startsWith('sb_publishable_')) return key.length >= 20 ? 'publishable' : 'missing';

  const jwtRole = decodeJwtRoleSafe(key);
  if (jwtRole === 'service_role') return 'secret_rejected';
  if (jwtRole === 'anon') return 'legacy_anon';

  return key.length >= 20 ? 'custom' : 'missing';
}

export function isValidSupabaseUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    );
  } catch {
    return false;
  }
}

function readPublicKeyFromGetter(get: (k: string) => string): string {
  return get('VITE_SUPABASE_PUBLISHABLE_KEY') || get('VITE_SUPABASE_ANON_KEY');
}

export function resolveSupabaseConfigStatus(
  overrides?: Partial<Record<string, string | undefined>>
): SupabaseClientConfigStatus {
  const get = (k: string) =>
    overrides && k in overrides ? String(overrides[k] || '').trim() : readClientEnv(k);

  const rawProvider = get('VITE_BACKEND_PROVIDER').toLowerCase();
  const env = resolveAppEnvironment(get('VITE_APP_ENV'));
  const url = get('VITE_SUPABASE_URL');
  const publicKey = readPublicKeyFromGetter(get);
  const regionHint = get('VITE_SUPABASE_REGION') || SUPABASE_DEFAULT_REGION;

  const hasUrl = isValidSupabaseUrl(url);
  const keyFormat = classifySupabasePublicKey(publicKey);

  // Hard security block: refuse to expose a secret/service_role key in browser runtime
  if (keyFormat === 'secret_rejected') {
    return {
      provider: 'supabase',
      configured: false,
      partialConfig: true,
      regionHint,
      keyFormat,
      writesLocked: true,
      lockReason:
        'SECRET_KEY_MUST_NOT_BE_IN_CLIENT_ENV: Không được đặt sb_secret_* hoặc service_role key vào biến VITE_. Hãy dùng VITE_SUPABASE_PUBLISHABLE_KEY (sb_publishable_*) hoặc VITE_SUPABASE_ANON_KEY.',
    };
  }

  const hasValidPublicKey = keyFormat !== 'missing';
  const configured = hasUrl && hasValidPublicKey;
  const partialConfig = (Boolean(url) || Boolean(publicKey)) && !configured;

  // Explicit rollback switch to untouched legacy Firebase
  if (rawProvider === 'firebase') {
    return {
      provider: 'firebase',
      configured: false,
      partialConfig,
      regionHint,
      keyFormat,
      writesLocked: false,
      lockReason: null,
    };
  }

  // Production with supabase (or default) missing env vars MUST lock writes (never fall back to demo/sandbox DB)
  if ((rawProvider === 'supabase' || env === 'production') && !configured) {
    return {
      provider: 'supabase',
      configured: false,
      partialConfig,
      regionHint,
      keyFormat,
      writesLocked: env === 'production',
      lockReason:
        env === 'production'
          ? 'PRODUCTION_SUPABASE_CONFIG_REQUIRED: Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY. Đã khóa ghi dữ liệu thật để tránh ghi nhầm sang sandbox.'
          : null,
    };
  }

  if (configured) {
    return {
      provider: 'supabase',
      configured: true,
      partialConfig: false,
      regionHint,
      keyFormat,
      writesLocked: false,
      lockReason: null,
    };
  }

  // Dev/sandbox with neither Supabase configured nor explicit supabase lock: allow legacy Firebase fallback cleanly
  return {
    provider: 'firebase',
    configured: false,
    partialConfig,
    regionHint,
    keyFormat,
    writesLocked: false,
    lockReason: null,
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const url = readClientEnv('VITE_SUPABASE_URL');
  const publicKey = readPublicKeyFromGetter(readClientEnv);
  const keyFormat = classifySupabasePublicKey(publicKey);
  if (!isValidSupabaseUrl(url) || keyFormat === 'missing' || keyFormat === 'secret_rejected') {
    return null;
  }

  const nextKey = `${url}::${publicKey.slice(0, 16)}`;
  if (cachedClient && cachedKey === nextKey) return cachedClient;

  cachedClient = createClient(url, publicKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  });
  cachedKey = nextKey;
  return cachedClient;
}

export function getActiveBackendProvider(): AuthProviderKind {
  return resolveSupabaseConfigStatus().provider;
}
