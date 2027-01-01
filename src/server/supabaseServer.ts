/**
 * Zero-dependency Server-Side Supabase Helper (Vercel ESM + Express compatible)
 * ---------------------------------------------------------------------------
 * - Supports modern Publishable/Secret API Keys (`sb_publishable_*` / `sb_secret_*`)
 *   AND legacy JWT keys (`anon` / `service_role`).
 * - Verifies Supabase Bearer JWT via `/auth/v1/user` (never trusts client claims).
 * - Resolves RBAC roles exclusively server-side via secret/service_role key.
 * - Handles safe one-time Super Admin bootstrap for `taminhnghia.com@gmail.com`
 *   ONLY when `email_confirmed_at` is verified on the server.
 * - Persists PayOS webhook events via atomic PostgreSQL RPC when configured.
 * - NEVER logs or returns secret keys, tokens, or emails in readiness summaries.
 */

export const PRIMARY_SUPER_ADMIN_EMAIL = 'taminhnghia.com@gmail.com';
export const SUPABASE_DEFAULT_REGION = 'ap-southeast-1';

export type ServerAppRole =
  | 'super_admin'
  | 'editor'
  | 'school_manager'
  | 'counselor'
  | 'parent'
  | 'learner';

export type SupabaseServerKeyMode =
  | 'modern_publishable_secret'
  | 'legacy_jwt'
  | 'mixed'
  | 'not_configured';

export interface SupabaseServerConfigStatus {
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  configuredClient: boolean;
  configuredServer: boolean;
  keyMode: SupabaseServerKeyMode;
  regionHint: string;
}

export interface VerifiedSupabaseUser {
  id: string;
  email: string;
  emailConfirmedAt: string | null;
  emailVerified: boolean;
  displayName: string;
}

export function isOpaqueModernSupabaseKey(key: string): boolean {
  const trimmed = key.trim();
  return trimmed.startsWith('sb_publishable_') || trimmed.startsWith('sb_secret_');
}

/**
 * Builds Supabase REST/Auth headers compatible with BOTH modern API keys
 * (`sb_publishable_*` / `sb_secret_*`) and legacy JWT keys (`anon` / `service_role`).
 * Opaque modern keys MUST NOT be sent as `Authorization: Bearer sb_secret_...`
 * because Auth/PostgREST expects a JWT inside `Authorization`.
 */
export function buildSupabaseApiHeaders(
  apiKey: string,
  userBearerToken?: string,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: apiKey,
    ...extra,
  };
  if (userBearerToken) {
    headers.Authorization = `Bearer ${userBearerToken}`;
  } else if (apiKey && !isOpaqueModernSupabaseKey(apiKey)) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

export function getSupabaseServerEnv(): {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
  regionHint: string;
} {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = String(
    process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      ''
  ).trim();
  const serviceRoleKey = String(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim();
  const regionHint = String(
    process.env.SUPABASE_REGION || process.env.VITE_SUPABASE_REGION || SUPABASE_DEFAULT_REGION
  ).trim();
  return { url, anonKey, serviceRoleKey, regionHint };
}

export function getSupabaseServerConfigSummary(): SupabaseServerConfigStatus {
  const { url, anonKey, serviceRoleKey, regionHint } = getSupabaseServerEnv();
  const validUrl =
    /^https:\/\//i.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url);
  const hasUrl = validUrl;
  const hasAnonKey = anonKey.length >= 20 && !anonKey.startsWith('sb_secret_');
  const hasServiceRoleKey = serviceRoleKey.length >= 20 && !serviceRoleKey.startsWith('sb_publishable_');

  let keyMode: SupabaseServerKeyMode = 'not_configured';
  if (hasAnonKey || hasServiceRoleKey) {
    const pubModern = hasAnonKey ? anonKey.startsWith('sb_publishable_') : null;
    const secModern = hasServiceRoleKey ? serviceRoleKey.startsWith('sb_secret_') : null;
    if (pubModern === true && secModern !== false) keyMode = 'modern_publishable_secret';
    else if (secModern === true && pubModern !== false) keyMode = 'modern_publishable_secret';
    else if (pubModern === false && secModern !== true) keyMode = 'legacy_jwt';
    else if (secModern === false && pubModern !== true) keyMode = 'legacy_jwt';
    else keyMode = 'mixed';
  }

  return {
    hasUrl,
    hasAnonKey,
    hasServiceRoleKey,
    configuredClient: hasUrl && hasAnonKey,
    configuredServer: hasUrl && hasServiceRoleKey,
    keyMode,
    regionHint,
  };
}

export function extractBearerToken(
  headers?: Record<string, string | string[] | undefined>
): string | null {
  if (!headers) return null;
  const raw = headers.authorization || headers.Authorization;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') return null;
  const match = value.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token && token.length >= 16 ? token : null;
}

export async function verifySupabaseBearerToken(
  token: string,
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: true; user: VerifiedSupabaseUser } | { ok: false; status: number; errorCode: string }> {
  const env = getSupabaseServerEnv();
  const summary = getSupabaseServerConfigSummary();
  if (!summary.hasUrl || (!summary.hasAnonKey && !summary.hasServiceRoleKey)) {
    return { ok: false, status: 503, errorCode: 'SUPABASE_NOT_CONFIGURED' };
  }
  const apiKey = summary.hasAnonKey ? env.anonKey : env.serviceRoleKey;
  try {
    const res = await fetchImpl(`${env.url}/auth/v1/user`, {
      method: 'GET',
      headers: buildSupabaseApiHeaders(apiKey, token),
    });
    if (!res.ok) {
      return { ok: false, status: 401, errorCode: 'INVALID_ACCESS_TOKEN' };
    }
    const data = (await res.json()) as {
      id?: string;
      email?: string;
      email_confirmed_at?: string | null;
      user_metadata?: Record<string, unknown>;
    };
    if (!data?.id) {
      return { ok: false, status: 401, errorCode: 'INVALID_ACCESS_TOKEN' };
    }
    const email = String(data.email || '').trim().toLowerCase();
    const meta = data.user_metadata || {};
    return {
      ok: true,
      user: {
        id: data.id,
        email,
        emailConfirmedAt: data.email_confirmed_at || null,
        emailVerified: Boolean(data.email_confirmed_at),
        displayName: String(meta.full_name || meta.display_name || email.split('@')[0] || 'User').slice(0, 120),
      },
    };
  } catch {
    return { ok: false, status: 502, errorCode: 'SUPABASE_AUTH_UNREACHABLE' };
  }
}

export async function fetchServerRoleForUser(
  userId: string,
  fetchImpl: typeof fetch = fetch
): Promise<{
  role: ServerAppRole;
  managedInstitutionId: string;
  status: 'active' | 'suspended';
}> {
  const env = getSupabaseServerEnv();
  const summary = getSupabaseServerConfigSummary();
  if (!summary.configuredServer) {
    return { role: 'learner', managedInstitutionId: '', status: 'active' };
  }
  try {
    const url = `${env.url}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(userId)}&select=role,managed_institution_id,status&limit=1`;
    const res = await fetchImpl(url, {
      headers: buildSupabaseApiHeaders(env.serviceRoleKey),
    });
    if (!res.ok) return { role: 'learner', managedInstitutionId: '', status: 'active' };
    const rows = (await res.json()) as Array<{
      role?: ServerAppRole;
      managed_institution_id?: string;
      status?: 'active' | 'suspended';
    }>;
    const row = rows?.[0];
    if (!row) return { role: 'learner', managedInstitutionId: '', status: 'active' };
    return {
      role: row.status === 'active' && row.role ? row.role : 'learner',
      managedInstitutionId: String(row.managed_institution_id || ''),
      status: row.status === 'suspended' ? 'suspended' : 'active',
    };
  } catch {
    return { role: 'learner', managedInstitutionId: '', status: 'active' };
  }
}

export function isEligiblePrimarySuperAdmin(user: VerifiedSupabaseUser): boolean {
  return (
    user.emailVerified &&
    user.email.trim().toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()
  );
}

/**
 * Persists a verified PayOS webhook event atomically via PostgreSQL RPC when Supabase
 * server credentials are configured. Returns null when running without Supabase server env.
 */
export async function persistPayosWebhookEventSupabase(
  params: {
    eventId: string;
    idempotencyKey: string;
    orderCode: number;
    amountVnd: number;
    incomingState: 'PENDING' | 'CANCELLED' | 'EXPIRED' | 'PAID';
  },
  fetchImpl: typeof fetch = fetch
): Promise<{
  outcome: 'ACCEPTED' | 'DUPLICATE_IGNORED' | 'OUT_OF_ORDER_IGNORED' | 'AMOUNT_MISMATCH';
  state?: string;
  duplicate?: boolean;
  outOfOrder?: boolean;
  reconciliationPending?: boolean;
} | null> {
  const env = getSupabaseServerEnv();
  if (!getSupabaseServerConfigSummary().configuredServer) return null;
  const res = await fetchImpl(`${env.url}/rest/v1/rpc/process_payos_webhook_event`, {
    method: 'POST',
    headers: buildSupabaseApiHeaders(env.serviceRoleKey, undefined, {
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({
      p_event_id: params.eventId,
      p_idempotency_key: params.idempotencyKey,
      p_order_code: params.orderCode,
      p_amount_vnd: params.amountVnd,
      p_incoming_state: params.incomingState,
    }),
  });
  if (!res.ok) {
    throw new Error(`SUPABASE_RPC_FAILED_${res.status}`);
  }
  return (await res.json()) as {
    outcome: 'ACCEPTED' | 'DUPLICATE_IGNORED' | 'OUT_OF_ORDER_IGNORED' | 'AMOUNT_MISMATCH';
    state?: string;
    duplicate?: boolean;
    outOfOrder?: boolean;
    reconciliationPending?: boolean;
  };
}
