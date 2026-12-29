import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthProviderKind } from '../types/auth';
import { resolveAppEnvironment } from '../utils/envConfig';

export const SUPABASE_DEFAULT_REGION = 'ap-southeast-1'; // Singapore (Free Tier optimal for Vietnam)

export interface SupabaseClientConfigStatus {
  provider: AuthProviderKind;
  configured: boolean;
  partialConfig: boolean;
  regionHint: string;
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

export function isValidSupabaseUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'));
  } catch {
    return false;
  }
}

export function resolveSupabaseConfigStatus(
  overrides?: Partial<Record<string, string | undefined>>
): SupabaseClientConfigStatus {
  const get = (k: string) =>
    overrides && k in overrides ? String(overrides[k] || '').trim() : readClientEnv(k);

  const rawProvider = get('VITE_BACKEND_PROVIDER').toLowerCase();
  const env = resolveAppEnvironment(get('VITE_APP_ENV'));
  const url = get('VITE_SUPABASE_URL');
  const anonKey = get('VITE_SUPABASE_ANON_KEY');
  const regionHint = get('VITE_SUPABASE_REGION') || SUPABASE_DEFAULT_REGION;

  const hasUrl = isValidSupabaseUrl(url);
  const hasAnon = anonKey.length >= 20;
  const configured = hasUrl && hasAnon;
  const partialConfig = (Boolean(url) || Boolean(anonKey)) && !configured;

  // Explicit rollback switch to untouched legacy Firebase
  if (rawProvider === 'firebase') {
    return {
      provider: 'firebase',
      configured: false,
      partialConfig,
      regionHint,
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
      writesLocked: env === 'production',
      lockReason:
        env === 'production'
          ? 'PRODUCTION_SUPABASE_CONFIG_REQUIRED: Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY. Đã khóa ghi dữ liệu thật để tránh ghi nhầm sang sandbox.'
          : null,
    };
  }

  if (configured) {
    return {
      provider: 'supabase',
      configured: true,
      partialConfig: false,
      regionHint,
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
    writesLocked: false,
    lockReason: null,
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const url = readClientEnv('VITE_SUPABASE_URL');
  const anonKey = readClientEnv('VITE_SUPABASE_ANON_KEY');
  if (!isValidSupabaseUrl(url) || anonKey.length < 20) return null;

  const nextKey = `${url}::${anonKey.slice(0, 12)}`;
  if (cachedClient && cachedKey === nextKey) return cachedClient;

  cachedClient = createClient(url, anonKey, {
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
