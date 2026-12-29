/**
 * Shared server-side business logic for both Express (`server.ts`)
 * and Vercel Serverless Functions (`api/**`).
 *
 * Security & Honesty Principles:
 * - Zero client exposure of GEMINI_API_KEY (read exclusively from process.env).
 * - In-memory sliding-window rate limiter per client IP + route bucket.
 * - Explicit timeout guard on upstream AI calls (25s default).
 * - Never fabricate fake AI results: when AI is unavailable or unconfigured,
 *   return structured HTTP 503/502/504 with `aiAvailable: false` and optional
 *   transparent rule-based guidance clearly flagged as `mode: 'rule_based_fallback'`.
 */

import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_MONETIZATION_FLAGS,
  EDUCATION_ECOSYSTEM_CATEGORIES,
} from '../data/v6EcosystemData.js';
import type { PartnerPlanTier } from '../types/education.js';
import { sanitizeNaturalSearchResult } from '../utils/naturalSearchParser.js';
import { checkPlanEntitlement } from '../utils/partnerPlans.js';
import {
  buildSystemReadinessReport,
  processHardenedPayosWebhook,
  type PayosWebhookPayload,
} from './providerInterfaces.js';
import {
  extractBearerToken,
  fetchServerRoleForUser,
  getSupabaseServerConfigSummary,
  getSupabaseServerEnv,
  isEligiblePrimarySuperAdmin,
  persistPayosWebhookEventSupabase,
  PRIMARY_SUPER_ADMIN_EMAIL,
  type ServerAppRole,
  verifySupabaseBearerToken,
} from './supabaseServer.js';

export const APP_RELEASE_TAG = 'v17.0.0-rc1';

export type ServerLocale = 'vi' | 'en';

export function normalizeServerLocale(raw: unknown): ServerLocale {
  return String(raw || '').toLowerCase().startsWith('en') ? 'en' : 'vi';
}

export function makeServerRequestId(prefix = 'API'): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).toUpperCase().slice(2, 6)}`;
}

export function logStructuredApiEvent(event: {
  requestId: string;
  route: string;
  method: string;
  status: number;
  durationMs: number;
  source: 'server' | 'vercel_serverless';
}): void {
  try {
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: event.status >= 500 ? 'error' : event.status >= 400 ? 'warn' : 'info',
        ...event,
      })
    );
  } catch {
    // Never break request handling on logging failure
  }
}

export interface SimpleResponseLike {
  statusCode?: number;
  setHeader(name: string, value: string): void;
  status(code: number): {
    json(body: unknown): void;
    send?(body: string): void;
  };
}

export interface SimpleRequestLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
  secure?: boolean;
  protocol?: string;
  get?(name: string): string | undefined;
}

export interface HandlerResult {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
}

// =============================================================================
// 1. Lightweight sliding-window rate limiter (defense-in-depth per instance)
// =============================================================================
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();

export function getClientIpFromReq(req: SimpleRequestLike): string {
  const xf = req.headers?.['x-forwarded-for'];
  const first = Array.isArray(xf) ? xf[0] : typeof xf === 'string' ? xf.split(',')[0] : '';
  return (first || req.ip || 'unknown').trim().slice(0, 64);
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  nowMs = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = nowMs - windowMs;
  const current = rateBuckets.get(bucketKey) || { timestamps: [] };
  const valid = current.timestamps.filter((t) => t > cutoff);
  if (valid.length >= maxRequests) {
    const oldest = valid[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    rateBuckets.set(bucketKey, { timestamps: valid });
    return { allowed: false, retryAfterSec };
  }
  valid.push(nowMs);
  rateBuckets.set(bucketKey, { timestamps: valid });
  if (rateBuckets.size > 4000) {
    const firstKey = rateBuckets.keys().next().value;
    if (firstKey) rateBuckets.delete(firstKey);
  }
  return { allowed: true, retryAfterSec: 0 };
}

export type RedisRuntimeStatus =
  | 'not_configured'
  | 'configured_unverified'
  | 'connected'
  | 'degraded_fallback';

let lastRedisRuntimeStatus: RedisRuntimeStatus | null = null;

export function resetRateLimitsForTest(): void {
  rateBuckets.clear();
  lastRedisRuntimeStatus = null;
}

export function getRateLimiterMode(): 'upstash_redis_configured' | 'in_memory_instance' {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token && /^https:\/\//i.test(url) ? 'upstash_redis_configured' : 'in_memory_instance';
}

export function getRedisRuntimeStatus(): RedisRuntimeStatus {
  if (getRateLimiterMode() !== 'upstash_redis_configured') {
    return 'not_configured';
  }
  return lastRedisRuntimeStatus || 'configured_unverified';
}

/**
 * Atomic Lua rate-limit script ensuring counter increment and expiry are executed
 * together on Redis with zero risk of orphaned keys lacking TTL.
 */
const REDIS_ATOMIC_INCR_EXPIRE_LUA = [
  "local current = redis.call('INCR', KEYS[1])",
  "local ttl = redis.call('TTL', KEYS[1])",
  "if current == 1 or ttl < 0 then",
  "  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))",
  "  ttl = tonumber(ARGV[1])",
  "end",
  "return { current, ttl }",
].join('\n');

export function computeDegradedLimit(maxRequests: number): number {
  return Math.max(1, Math.min(4, Math.floor(maxRequests / 2)));
}

/**
 * Distributed-ready atomic rate limiter (Upstash Redis REST atomic EVAL script via /pipeline).
 * Hardening guarantees:
 * - Inspects EVERY command result in the pipeline response; rejects partial errors.
 * - Handles invalid JSON, missing TTL, expired keys, timeout, and network outages safely.
 * - Applies a stricter degraded-mode AI cost cap when Redis is configured but disconnected.
 * - Never confuses "configured" with "connected", and never logs tokens or secret URLs.
 */
export async function checkDistributedRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
  fetchImpl: typeof fetch = fetch
): Promise<{
  allowed: boolean;
  retryAfterSec: number;
  effectiveLimit: number;
  mode: 'upstash_redis' | 'in_memory_fallback' | 'in_memory_instance';
}> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

  if (url && token && /^https:\/\//i.test(url)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      try {
        const safeKey = `hha:rl:${bucketKey.replace(/[^a-zA-Z0-9:_.-]/g, '_')}`;
        const res = await fetchImpl(`${url.replace(/\/+$/, '')}/pipeline`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify([
            ['EVAL', REDIS_ATOMIC_INCR_EXPIRE_LUA, '1', safeKey, String(windowSec)],
          ]),
          signal: controller.signal,
        });
        if (res.ok) {
          let parsed: unknown;
          try {
            parsed = await res.json();
          } catch {
            parsed = null;
          }
          if (Array.isArray(parsed) && parsed.length > 0) {
            const hasCommandError = parsed.some(
              (item) =>
                !item ||
                typeof item !== 'object' ||
                ('error' in item && Boolean((item as { error?: unknown }).error))
            );
            if (!hasCommandError) {
              const firstResult = (parsed[0] as { result?: unknown }).result;
              // Support either atomic Lua tuple [count, ttl] or numeric count from strict test mocks
              let count = NaN;
              let ttlSec = windowSec;
              if (Array.isArray(firstResult) && firstResult.length >= 2) {
                count = Number(firstResult[0]);
                const rawTtl = Number(firstResult[1]);
                if (Number.isFinite(rawTtl) && rawTtl > 0) ttlSec = Math.ceil(rawTtl);
              }
              if (Number.isFinite(count) && count >= 1 && Number.isFinite(ttlSec) && ttlSec >= 1) {
                lastRedisRuntimeStatus = 'connected';
                return {
                  allowed: count <= maxRequests,
                  retryAfterSec: count <= maxRequests ? 0 : ttlSec,
                  effectiveLimit: maxRequests,
                  mode: 'upstash_redis',
                };
              }
            }
          }
        }
        lastRedisRuntimeStatus = 'degraded_fallback';
      } finally {
        clearTimeout(timer);
      }
    } catch {
      lastRedisRuntimeStatus = 'degraded_fallback';
    }
    // Tighter AI cost cap when Redis is configured but degraded/unavailable
    const degradedCap = computeDegradedLimit(maxRequests);
    const fallbackLocal = checkRateLimit(bucketKey, degradedCap, windowMs);
    return { ...fallbackLocal, effectiveLimit: degradedCap, mode: 'in_memory_fallback' };
  }

  lastRedisRuntimeStatus = null;
  const local = checkRateLimit(bucketKey, maxRequests, windowMs);
  return { ...local, effectiveLimit: maxRequests, mode: 'in_memory_instance' };
}

// =============================================================================
// 2. Shared helpers
// =============================================================================
export function extractInteractionText(interaction: unknown): string {
  const record = interaction as {
    output_text?: string;
    outputs?: Array<{ type?: string; text?: string }>;
  };
  if (typeof record?.output_text === 'string' && record.output_text.trim()) {
    return record.output_text.trim();
  }
  if (Array.isArray(record?.outputs)) {
    const textPart = record.outputs.find(
      (part) => typeof part?.text === 'string' && part.text.trim().length > 0
    );
    if (textPart?.text) return textPart.text.trim();
  }
  return '';
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getBaseUrlFromHeaders(req: SimpleRequestLike): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const rawProto = req.headers?.['x-forwarded-proto'];
  const forwardedProto = (Array.isArray(rawProto) ? rawProto[0] : String(rawProto || ''))
    .split(',')[0]
    .trim();
  const proto = forwardedProto === 'https' || req.secure ? 'https' : req.protocol || 'http';
  const rawHost = req.headers?.['x-forwarded-host'];
  const forwardedHost = (Array.isArray(rawHost) ? rawHost[0] : String(rawHost || ''))
    .split(',')[0]
    .trim();
  const host = forwardedHost || req.get?.('host') || 'hochanh.asia';
  return `${proto}://${host}`;
}

export function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs = 25000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error('AI request timed out');
          err.name = 'AbortError';
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function parseJsonBody(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

// =============================================================================
// 3. Shared Catalog Time & Taxonomy & Partner Entitlement
// =============================================================================
export function handleCatalogTime(source: 'server' | 'vercel_serverless'): HandlerResult {
  return {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
    body: {
      serverNowIso: new Date().toISOString(),
      timezone: 'Asia/Ho_Chi_Minh',
      source,
    },
  };
}

/** Non-sensitive operational health check (never leaks secrets, keys, or user PII). */
export function handleHealthCheck(
  source: 'server' | 'vercel_serverless',
  requestId?: string
): HandlerResult {
  const reqId = requestId || makeServerRequestId('HLTH');
  const supabaseStatus = getSupabaseServerConfigSummary();
  const rawProvider = String(process.env.VITE_BACKEND_PROVIDER || '').trim().toLowerCase();
  const backendProvider = rawProvider === 'firebase' ? 'firebase' : supabaseStatus.configuredClient ? 'supabase' : 'firebase_legacy_fallback';
  return {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Request-Id': reqId,
    },
    body: {
      status: 'ok',
      version: APP_RELEASE_TAG,
      pilotStage: 'supabase_migration_rc',
      environment: process.env.VITE_APP_ENV?.trim() || process.env.NODE_ENV || 'development',
      backendProvider,
      supabaseConfigured: supabaseStatus.configuredClient,
      supabaseServerReady: supabaseStatus.configuredServer,
      supabaseRegionHint: supabaseStatus.regionHint,
      source,
      requestId: reqId,
      serverNowIso: new Date().toISOString(),
      timezone: 'Asia/Ho_Chi_Minh',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      aiOptionalFallback: true,
      livePaymentsEnabled:
        process.env.LIVE_PAYMENTS_ENABLED?.trim().toLowerCase() === 'true' &&
        Boolean(process.env.PAYOS_CLIENT_ID?.trim()) &&
        Boolean(process.env.PAYOS_API_KEY?.trim()) &&
        Boolean(process.env.PAYOS_CHECKSUM_KEY?.trim()),
      rateLimiterMode: getRateLimiterMode(),
      rateLimiterRuntimeStatus: getRedisRuntimeStatus(),
      uptimeSec: typeof process !== 'undefined' && typeof process.uptime === 'function'
        ? Math.floor(process.uptime())
        : 0,
    },
  };
}

/** Honest non-secret system readiness snapshot for Production Control Center. */
export function handleSystemReadiness(
  requestId?: string
): HandlerResult {
  const reqId = requestId || makeServerRequestId('RDY');
  const report = buildSystemReadinessReport({
    version: APP_RELEASE_TAG,
    rateLimiterRuntimeStatus: getRedisRuntimeStatus(),
  });
  return {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Request-Id': reqId,
    },
    body: {
      ...report,
      requestId: reqId,
    },
  };
}

/**
 * Hardened PayOS webhook endpoint (V16.0).
 * Strictly locked OFF (503 PAYMENTS_DISABLED) unless LIVE_PAYMENTS_ENABLED === 'true'
 * AND all 3 PayOS keys exist. Enforces constant-time HMAC-SHA256, idempotency,
 * orderCode/amount validation, monotonic anti out-of-order guards, and non-PII audit log.
 */
export function handlePayosWebhook(rawBody: unknown): HandlerResult {
  const body = parseJsonBody(rawBody) as PayosWebhookPayload;
  const result = processHardenedPayosWebhook(body);
  return {
    status: result.httpStatus,
    headers: { 'Cache-Control': 'no-store' },
    body: result.body,
  };
}

/**
 * V17 persistent PayOS webhook handler used by Express & Vercel serverless routes.
 * Enforces identical HMAC/amount/idempotency/lock checks AND persists verified events
 * atomically into PostgreSQL via `process_payos_webhook_event` when Supabase is configured.
 */
export async function handlePayosWebhookPersistent(
  rawBody: unknown,
  fetchImpl: typeof fetch = fetch
): Promise<HandlerResult> {
  const base = handlePayosWebhook(rawBody);
  const body = base.body as {
    accepted?: boolean;
    eventId?: string;
    orderCode?: number;
    amountVnd?: number;
    state?: 'PENDING' | 'CANCELLED' | 'EXPIRED' | 'PAID';
    outcome?: string;
  };
  if (
    base.status === 200 &&
    body.accepted &&
    body.outcome === 'ACCEPTED' &&
    body.eventId &&
    body.orderCode &&
    typeof body.amountVnd === 'number' &&
    body.state &&
    getSupabaseServerConfigSummary().configuredServer
  ) {
    try {
      const dbResult = await persistPayosWebhookEventSupabase(
        {
          eventId: body.eventId,
          idempotencyKey: `${body.orderCode}:${body.state}:${Math.round(body.amountVnd)}`,
          orderCode: body.orderCode,
          amountVnd: Math.round(body.amountVnd),
          incomingState: body.state,
        },
        fetchImpl
      );
      if (dbResult) {
        if (dbResult.outcome === 'AMOUNT_MISMATCH') {
          return {
            status: 409,
            headers: { 'Cache-Control': 'no-store' },
            body: { accepted: false, errorCode: 'AMOUNT_MISMATCH', orderCode: body.orderCode, persisted: true },
          };
        }
        return {
          status: 200,
          headers: { 'Cache-Control': 'no-store' },
          body: { ...body, ...dbResult, persisted: true },
        };
      }
    } catch {
      return {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
        body: { accepted: false, errorCode: 'WEBHOOK_PERSISTENCE_FAILED' },
      };
    }
  }
  return base;
}

/** Verifies Supabase Bearer JWT and returns server-derived RBAC role. */
export async function handleAuthMe(
  headers?: Record<string, string | string[] | undefined>,
  fetchImpl: typeof fetch = fetch
): Promise<HandlerResult> {
  const token = extractBearerToken(headers);
  if (!token) {
    return { status: 401, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'MISSING_BEARER_TOKEN' } };
  }
  const verified = await verifySupabaseBearerToken(token, fetchImpl);
  if (!verified.ok) {
    return { status: verified.status, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: verified.errorCode } };
  }
  const roleInfo = await fetchServerRoleForUser(verified.user.id, fetchImpl);
  return {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
    body: {
      uid: verified.user.id,
      email: verified.user.email,
      displayName: verified.user.displayName,
      emailVerified: verified.user.emailVerified,
      role: roleInfo.role,
      managedInstitutionId: roleInfo.managedInstitutionId,
      status: roleInfo.status,
      eligibleForPrimaryAdminBootstrap: isEligiblePrimarySuperAdmin(verified.user),
    },
  };
}

/**
 * One-time safe Super Admin bootstrap for `taminhnghia.com@gmail.com`.
 * Requires valid Supabase Bearer JWT + confirmed email_confirmed_at + service role DB update.
 */
export async function handleBootstrapPrimarySuperAdmin(
  headers?: Record<string, string | string[] | undefined>,
  fetchImpl: typeof fetch = fetch
): Promise<HandlerResult> {
  const token = extractBearerToken(headers);
  if (!token) {
    return { status: 401, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, errorCode: 'MISSING_BEARER_TOKEN' } };
  }
  const verified = await verifySupabaseBearerToken(token, fetchImpl);
  if (!verified.ok) {
    return { status: verified.status, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, errorCode: verified.errorCode } };
  }
  if (!verified.user.emailVerified) {
    return {
      status: 403,
      headers: { 'Cache-Control': 'no-store' },
      body: { ok: false, errorCode: 'EMAIL_NOT_VERIFIED', error: 'Email verification is required before claiming Super Admin.' },
    };
  }
  if (!isEligiblePrimarySuperAdmin(verified.user)) {
    return {
      status: 403,
      headers: { 'Cache-Control': 'no-store' },
      body: { ok: false, errorCode: 'NOT_ELIGIBLE', error: `Only verified ${PRIMARY_SUPER_ADMIN_EMAIL} may claim primary bootstrap.` },
    };
  }

  const env = getSupabaseServerEnv();
  if (!getSupabaseServerConfigSummary().configuredServer) {
    return { status: 503, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, errorCode: 'SUPABASE_SERVER_NOT_CONFIGURED' } };
  }

  try {
    const rpcRes = await fetchImpl(`${env.url}/rest/v1/rpc/claim_super_admin_bootstrap`, {
      method: 'POST',
      headers: {
        apikey: env.anonKey || env.serviceRoleKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!rpcRes.ok) {
      await rpcRes.text().catch(() => '');
      return {
        status: 409,
        headers: { 'Cache-Control': 'no-store' },
        body: { ok: false, errorCode: 'BOOTSTRAP_REJECTED', error: 'Primary Super Admin bootstrap was rejected or already claimed.' },
      };
    }
    return { status: 200, headers: { 'Cache-Control': 'no-store' }, body: { ok: true, role: 'super_admin' } };
  } catch {
    return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { ok: false, errorCode: 'SUPABASE_RPC_UNREACHABLE' } };
  }
}

const ALLOWED_SERVER_ROLES: ServerAppRole[] = [
  'super_admin',
  'editor',
  'school_manager',
  'counselor',
  'parent',
  'learner',
];

/** Server-verified Super Admin RBAC endpoint (`GET`/`POST /api/admin/roles`). */
export async function handleAdminRoles(
  method: string,
  headers: Record<string, string | string[] | undefined> | undefined,
  rawBody: unknown,
  fetchImpl: typeof fetch = fetch
): Promise<HandlerResult> {
  const token = extractBearerToken(headers);
  if (!token) {
    return { status: 401, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'MISSING_BEARER_TOKEN' } };
  }
  const verified = await verifySupabaseBearerToken(token, fetchImpl);
  if (!verified.ok) {
    return { status: verified.status, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: verified.errorCode } };
  }
  const callerRole = await fetchServerRoleForUser(verified.user.id, fetchImpl);
  if (!verified.user.emailVerified || callerRole.role !== 'super_admin' || callerRole.status !== 'active') {
    return { status: 403, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'SUPER_ADMIN_REQUIRED' } };
  }
  const env = getSupabaseServerEnv();
  if (!getSupabaseServerConfigSummary().configuredServer) {
    return { status: 503, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'SUPABASE_SERVER_NOT_CONFIGURED' } };
  }

  if (method.toUpperCase() === 'GET') {
    const res = await fetchImpl(`${env.url}/rest/v1/user_roles?select=user_id,email,display_name,role,managed_institution_id,status,updated_by,updated_at&order=updated_at.desc&limit=100`, {
      headers: {
        apikey: env.serviceRoleKey,
        Authorization: `Bearer ${env.serviceRoleKey}`,
      },
    });
    if (!res.ok) return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'ROLES_FETCH_FAILED' } };
    return { status: 200, headers: { 'Cache-Control': 'no-store' }, body: { roles: await res.json() } };
  }

  const body = parseJsonBody(rawBody) as {
    userId?: string;
    role?: string;
    managedInstitutionId?: string;
    status?: string;
  };
  const targetUserId = String(body.userId || '').trim();
  const nextRole = String(body.role || '').trim() as ServerAppRole;
  const nextStatus = body.status === 'suspended' ? 'suspended' : 'active';
  const managedInstitutionId = String(body.managedInstitutionId || '').trim().slice(0, 128);

  if (!/^[0-9a-f-]{36}$/i.test(targetUserId) || !ALLOWED_SERVER_ROLES.includes(nextRole)) {
    return { status: 400, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'INVALID_ROLE_PAYLOAD' } };
  }

  const updateRes = await fetchImpl(`${env.url}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(targetUserId)}`, {
    method: 'PATCH',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      role: nextRole,
      managed_institution_id: managedInstitutionId,
      status: nextStatus,
      updated_by: verified.user.id,
    }),
  });
  if (!updateRes.ok) {
    return { status: 502, headers: { 'Cache-Control': 'no-store' }, body: { errorCode: 'ROLE_UPDATE_FAILED' } };
  }
  await fetchImpl(`${env.url}/rest/v1/audit_logs`, {
    method: 'POST',
    headers: {
      apikey: env.serviceRoleKey,
      Authorization: `Bearer ${env.serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      event_type: 'user_role_updated',
      actor_uid: verified.user.id,
      actor_role: 'super_admin',
      target_table: 'user_roles',
      target_id: targetUserId,
      metadata: { role: nextRole, status: nextStatus, managed_institution_id: managedInstitutionId },
    }),
  }).catch(() => {});

  return { status: 200, headers: { 'Cache-Control': 'no-store' }, body: { ok: true, updated: await updateRes.json() } };
}

export function handleTaxonomy(): HandlerResult {
  return {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=300' },
    body: {
      version: APP_RELEASE_TAG,
      categories: EDUCATION_ECOSYSTEM_CATEGORIES,
      monetizationFlags: DEFAULT_MONETIZATION_FLAGS,
      livePaymentsEnabled: false,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    },
  };
}

export function handlePartnerEntitlement(rawBody: unknown): HandlerResult {
  const body = parseJsonBody(rawBody) as {
    locale?: string;
    tier?: string;
    resource?: string;
    metric?: string;
    currentUsage?: number;
    usage?: { programsCount?: number; branchesCount?: number; counselorsCount?: number };
  };
  const locale = normalizeServerLocale(body.locale);
  const validTiers = new Set(['free', 'pro', 'business', 'enterprise']);
  const validResources = new Set(['program', 'branch', 'counselor', 'analytics', 'qr', 'campaigns', 'api']);
  const resourceAlias: Record<string, string> = {
    programs: 'program',
    branches: 'branch',
    counselors: 'counselor',
  };
  const rawResource = String(body.resource || body.metric || '');
  const resource = resourceAlias[rawResource] || rawResource;
  if (!body.tier || !validTiers.has(body.tier)) {
    return {
      status: 400,
      body: {
        errorCode: 'INVALID_PARTNER_TIER',
        error: locale === 'en' ? 'Invalid partner plan tier.' : 'Gói đối tác không hợp lệ.',
      },
    };
  }
  if (!validResources.has(resource)) {
    return {
      status: 400,
      body: {
        errorCode: 'INVALID_ENTITLEMENT_RESOURCE',
        error: locale === 'en' ? 'Invalid entitlement resource.' : 'Chỉ số quyền hạn không hợp lệ.',
      },
    };
  }
  const usage = {
    programsCount: Math.max(0, Number(body.usage?.programsCount ?? (resource === 'program' ? body.currentUsage : 0)) || 0),
    branchesCount: Math.max(0, Number(body.usage?.branchesCount ?? (resource === 'branch' ? body.currentUsage : 0)) || 0),
    counselorsCount: Math.max(0, Number(body.usage?.counselorsCount ?? (resource === 'counselor' ? body.currentUsage : 0)) || 0),
  };
  const result = checkPlanEntitlement(
    body.tier as PartnerPlanTier,
    usage,
    resource as 'program' | 'branch' | 'counselor' | 'analytics' | 'qr' | 'campaigns' | 'api'
  );
  return { status: 200, body: { ...result, billingActive: false } };
}

// =============================================================================
// 4. Transparent Rule-Based Planner Fallback (never claims to be AI)
// =============================================================================
export interface RuleBasedCourseCandidate {
  id: string;
  title: string;
  institution?: string;
  tuitionVnd?: number;
  city?: string;
  isOnline?: boolean;
  verified?: boolean;
}

export function buildRuleBasedLearningPlan(input: {
  goal: string;
  locale?: ServerLocale;
  mode?: string;
  budgetVnd?: number;
  timeAvailable?: string;
  location?: string;
  catalog: RuleBasedCourseCandidate[];
}) {
  const locale = normalizeServerLocale(input.locale);
  const isEn = locale === 'en';
  const goalLower = input.goal.toLowerCase();
  const tokens = goalLower
    .split(/[^a-z0-9àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]+/i)
    .filter((t) => t.length >= 2);
  const scored = input.catalog
    .map((c) => {
      const hay = `${c.title} ${c.institution || ''} ${c.city || ''}`.toLowerCase();
      let score = 0;
      for (const tk of tokens) {
        if (hay.includes(tk)) score += 2;
      }
      if (input.location && c.city && c.city.toLowerCase().includes(input.location.toLowerCase())) {
        score += 2;
      }
      if (input.budgetVnd && input.budgetVnd > 0 && (c.tuitionVnd || 0) > 0) {
        if ((c.tuitionVnd || 0) <= input.budgetVnd) score += 1;
      }
      if (c.verified) score += 1;
      return { course: c, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const matched = scored.map((s) => s.course);
  const estMinTuition = matched.length
    ? Math.min(...matched.map((m) => m.tuitionVnd || 0).filter((v) => v > 0), input.budgetVnd || 0)
    : input.budgetVnd || 0;

  const formatBudget = (v: number) =>
    isEn ? `VND ${v.toLocaleString('en-US')}` : `${v.toLocaleString('vi-VN')} VNĐ`;

  return {
    mode: 'rule_based_fallback' as const,
    locale,
    aiAvailable: false,
    summary: isEn
      ? `Rule-based outline (without AI) for goal: "${input.goal}". Guidance mode: ${input.mode || 'Choose the right pathway'}.`
      : `Kế hoạch khung theo quy tắc (không dùng AI) cho mục tiêu: "${input.goal}". Chế độ định hướng: ${input.mode || 'Chọn lộ trình phù hợp'}.`,
    dataBasisNote: isEn
      ? 'This outline is generated by deterministic keyword and budget matching because the AI service is currently unavailable. No speculative scores, placement rates, or salary guarantees are included.'
      : 'Kết quả này được tạo bằng quy tắc đối chiếu từ khóa và ngân sách do dịch vụ AI hiện chưa khả dụng. Không có đánh giá suy đoán, tỷ lệ có việc làm hay mức lương cam kết.',
    estimatedCostNote:
      estMinTuition > 0
        ? isEn
          ? `Reference budget around ${formatBudget(estMinTuition)} (confirm directly with the training provider).`
          : `Ngân sách tham khảo khoảng ${formatBudget(estMinTuition)} (cần đối soát trực tiếp với cơ sở đào tạo).`
        : isEn
        ? 'Contact the training provider directly to confirm tuition and additional fees.'
        : 'Liên hệ trực tiếp cơ sở đào tạo để xác nhận học phí và chi phí phát sinh.',
    steps: [
      {
        order: 1,
        stage: 'goal',
        stageLabel: isEn ? 'Define goal' : 'Xác định mục tiêu',
        title: input.goal.slice(0, 90),
        detail: isEn
          ? `Clarify target outcomes, budget${input.budgetVnd ? ` (${formatBudget(input.budgetVnd)})` : ''}, and available time (${input.timeAvailable || 'not specified'}).`
          : `Làm rõ đầu ra mong muốn, ngân sách${input.budgetVnd ? ` (${formatBudget(input.budgetVnd)})` : ''} và quỹ thời gian (${input.timeAvailable || 'chưa khai báo'}).`,
        estimatedDuration: isEn ? 'Week 1' : 'Tuần 1',
        verificationStatus: 'reference' as const,
      },
      {
        order: 2,
        stage: 'course',
        stageLabel: isEn ? 'Shortlist courses' : 'Sàng lọc khóa học',
        title: matched.length
          ? isEn
            ? `Review ${matched.length} matching courses`
            : `Đối chiếu ${matched.length} khóa học gần nhu cầu`
          : isEn
          ? 'Browse catalog by sector and location'
          : 'Duyệt danh mục theo ngành và khu vực',
        detail: matched.length
          ? matched
              .map(
                (m) =>
                  `${m.title}${
                    m.verified
                      ? isEn
                        ? ' [Verified]'
                        : ' [Đã xác minh]'
                      : isEn
                      ? ' [Reference]'
                      : ' [Tham khảo]'
                  }`
              )
              .join('; ')
          : isEn
          ? 'No keyword match found yet — you can post a learning request to receive proposals from partners.'
          : 'Chưa tìm thấy khóa học trùng khớp từ khóa — bạn có thể đăng nhu cầu học để đối tác gửi đề xuất.',
        estimatedDuration: isEn ? 'Weeks 1–2' : 'Tuần 1–2',
        verificationStatus: matched.some((m) => m.verified) ? ('verified' as const) : ('reference' as const),
      },
      {
        order: 3,
        stage: 'skill',
        stageLabel: isEn ? 'Map core skills' : 'Xác định kỹ năng cốt lõi',
        title: isEn ? 'List entry and target competencies' : 'Lập danh sách kỹ năng đầu vào và đầu ra',
        detail: isEn
          ? 'Compare syllabi from at least 2–4 courses in the comparison tray before formally enrolling.'
          : 'So sánh đề cương tối thiểu 2–4 khóa học trong khay so sánh trước khi đăng ký chính thức.',
        estimatedDuration: isEn ? 'Week 2' : 'Tuần 2',
        verificationStatus: 'reference' as const,
      },
      {
        order: 4,
        stage: 'certification',
        stageLabel: isEn ? 'Verify certificate type' : 'Kiểm tra loại chứng chỉ',
        title: isEn
          ? 'Distinguish skills, completion notes, and statutory licenses'
          : 'Phân biệt kỹ năng, chứng nhận và chứng chỉ hành nghề',
        detail: isEn
          ? 'Check the Certification Center (/chung-chi) to verify issuing authority, validity window, and legal basis.'
          : 'Tra cứu mục Trung tâm Chứng chỉ (/chung-chi) để xác minh đơn vị cấp, thời hạn và căn cứ pháp lý nếu có.',
        estimatedDuration: isEn ? 'In parallel' : 'Song song',
        verificationStatus: 'reference' as const,
      },
      {
        order: 5,
        stage: 'practice',
        stageLabel: isEn ? 'Practice & log hours' : 'Thực hành và tích lũy giờ',
        title: isEn ? 'Record practice sessions and personal projects' : 'Ghi nhận buổi thực hành và dự án cá nhân',
        detail: isEn
          ? 'Save personal practice schedules (or driving/trade bookings) and update your Learning Passport (/ho-so-hoc-tap).'
          : 'Lưu lịch thực hành cá nhân (hoặc đặt lịch lái xe/nghề) và cập nhật vào Hồ sơ Học tập 360 (/ho-so-hoc-tap).',
        estimatedDuration: isEn ? 'Months 1–3' : 'Tháng 1–3',
        verificationStatus: 'reference' as const,
      },
      {
        order: 6,
        stage: 'career',
        stageLabel: isEn ? 'Prepare career profile' : 'Chuẩn bị hồ sơ nghề nghiệp',
        title: isEn ? 'Complete CV and evidence portfolio' : 'Hoàn thiện hồ sơ và minh chứng năng lực',
        detail: isEn
          ? 'Combine verified certificates and real project outputs (do not present self-declared records as verified).'
          : 'Tổng hợp chứng chỉ đã xác minh và sản phẩm học tập thực tế (không đưa chứng chỉ tự khai như đã xác minh).',
        estimatedDuration: isEn ? 'Months 3–4' : 'Tháng 3–4',
        verificationStatus: 'reference' as const,
      },
      {
        order: 7,
        stage: 'advancement',
        stageLabel: isEn ? 'Review & renew periodically' : 'Ôn tập và nâng cấp định kỳ',
        title: isEn ? 'Set renewal reminders and next learning milestones' : 'Đặt lịch nhắc gia hạn chứng chỉ và học tiếp',
        detail: isEn
          ? 'Export an .ics calendar reminder and reassess new skills every 6–12 months.'
          : 'Xuất tệp nhắc lịch .ics và rà soát kỹ năng mới mỗi 6–12 tháng.',
        estimatedDuration: isEn ? 'Ongoing' : 'Liên tục',
        verificationStatus: 'outdated_or_unverified' as const,
      },
    ],
    suggestedCourseIds: matched.map((m) => m.id),
  };
}

// =============================================================================
// 5. Shared AI Endpoint Handlers (Gemini Interactions API, server-only)
// =============================================================================
function buildSkillGapSchema(locale: ServerLocale) {
  return {
    type: 'object',
    properties: {
      readinessScore: { type: 'number' },
      roleSummary: { type: 'string' },
      missingSkills: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            skill: { type: 'string' },
            priority: { type: 'string', enum: locale === 'en' ? ['High', 'Medium'] : ['Cao', 'Trung bình'] },
            reason: { type: 'string' },
          },
          required: ['skill', 'priority', 'reason'],
        },
      },
      recommendedCourseIds: { type: 'array', items: { type: 'string' } },
      recommendedExam: { type: 'string' },
      actionPlan: { type: 'array', items: { type: 'string' } },
      estimatedSalaryImpact: { type: 'string' },
    },
    required: [
      'readinessScore',
      'roleSummary',
      'missingSkills',
      'recommendedCourseIds',
      'recommendedExam',
      'actionPlan',
      'estimatedSalaryImpact',
    ],
  };
}

export interface AiHandlerDeps {
  fetchImpl?: typeof fetch;
  aiClient?: GoogleGenAI | null;
}

export async function handleAiSkillGap(
  rawBody: unknown,
  clientKey: string,
  deps?: AiHandlerDeps
): Promise<HandlerResult> {
  const body = parseJsonBody(rawBody) as {
    locale?: string;
    profileText?: string;
    targetRole?: string;
    city?: string;
    budgetVnd?: number;
    consentGiven?: boolean;
    catalogSummary?: Array<Record<string, unknown>>;
  };
  const locale = normalizeServerLocale(body.locale);
  const isEn = locale === 'en';
  const rl = await checkDistributedRateLimit(`skill-gap:${clientKey}`, 10, 60_000, deps?.fetchImpl);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: {
        'Retry-After': String(rl.retryAfterSec),
        'X-RateLimit-Mode': rl.mode,
        'X-RateLimit-Limit': String(rl.effectiveLimit),
      },
      body: {
        errorCode: 'RATE_LIMITED',
        error: isEn
          ? `Too many requests. Please try again in ${rl.retryAfterSec} seconds.`
          : `Quá giới hạn yêu cầu. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
      },
    };
  }
  if (body.consentGiven !== true) {
    return {
      status: 400,
      body: {
        errorCode: 'CONSENT_REQUIRED',
        error: isEn
          ? 'Please confirm your consent before sending CV or job description content to the AI service.'
          : 'Vui lòng xác nhận đồng ý trước khi gửi nội dung hồ sơ hoặc mô tả công việc đến dịch vụ AI để phân tích.',
      },
    };
  }
  const profileText = String(body.profileText || '').trim().slice(0, 4000);
  if (profileText.length < 20) {
    return {
      status: 400,
      body: {
        errorCode: 'VALIDATION_ERROR',
        error: isEn
          ? 'Please enter at least 20 characters describing your current profile or target job description.'
          : 'Vui lòng nhập ít nhất 20 ký tự mô tả hồ sơ hiện tại hoặc vị trí mục tiêu.',
      },
    };
  }
  const ai = deps && 'aiClient' in deps ? deps.aiClient ?? null : createAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        aiAvailable: false,
        locale,
        errorCode: 'AI_NOT_CONFIGURED',
        error: isEn
          ? 'The AI skill-gap service is not configured with GEMINI_API_KEY on the server.'
          : 'Dịch vụ AI phân tích khoảng trống kỹ năng chưa được cấu hình GEMINI_API_KEY trên máy chủ.',
      },
    };
  }
  const targetRole = String(body.targetRole || '').trim().slice(0, 160);
  const city = String(body.city || 'TP.HCM').trim().slice(0, 80);
  const budgetVnd = Number.isFinite(Number(body.budgetVnd)) ? Math.max(0, Number(body.budgetVnd)) : 10_000_000;
  const catalogSummary = Array.isArray(body.catalogSummary)
    ? body.catalogSummary.slice(0, 45).map((c) => ({
        id: String(c?.id || '').slice(0, 64),
        title: String(c?.title || '').slice(0, 140),
        institution: String(c?.institution || '').slice(0, 80),
        category: String(c?.category || '').slice(0, 60),
        tuitionVnd: Number(c?.tuitionVnd) || 0,
        city: String(c?.city || '').slice(0, 40),
        isOnline: Boolean(c?.isOnline),
        certificate: String(c?.certificate || '').slice(0, 100),
      }))
    : [];
  const validIds = new Set(catalogSummary.map((item) => item.id));

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: isEn
          ? 'You are a Career & Admissions Specialist for Vietnam. Respond strictly in English. Identify 3 missingSkills (priority: "High" or "Medium"), readinessScore 0-100, a 3-step 90-day actionPlan, 1 suitable recommendedExam, and pick up to 3 recommendedCourseIds EXACTLY from catalogSummary. Do not fabricate institutions or guarantee salary or employment outcomes; clearly mark any salary estimate as a market reference only. Return valid JSON.'
          : 'Bạn là Chuyên gia Định vị Nghề nghiệp và Tuyển sinh tại Việt Nam. Trả lời thuần tiếng Việt. Xác định 3 kỹ năng còn thiếu (missingSkills), readinessScore 0-100, lộ trình 3 bước trong 90 ngày, 1 chứng chỉ phù hợp, và chọn tối đa 3 recommendedCourseIds chính xác từ catalogSummary. Không bịa cơ sở đào tạo hoặc cam kết thu nhập/tuyển dụng; ghi rõ nếu ước tính thu nhập chỉ mang tính tham khảo thị trường. Trả về đúng JSON hợp lệ.',
        input: JSON.stringify({
          targetRole: targetRole || (isEn ? 'Not specified' : 'Chưa chỉ định cụ thể'),
          learnerCity: city,
          maxBudgetVnd: budgetVnd,
          profileOrJobDescription: profileText,
          availableCourses: catalogSummary,
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: buildSkillGapSchema(locale),
        },
      } as Parameters<typeof ai.interactions.create>[0])
    );
    const rawText = extractInteractionText(interaction);
    if (!rawText) {
      return {
        status: 502,
        body: {
          aiAvailable: false,
          errorCode: 'AI_EMPTY_RESPONSE',
          error: isEn ? 'AI returned no analysis data.' : 'AI không trả về dữ liệu phân tích.',
        },
      };
    }
    const parsed = JSON.parse(rawText);
    return {
      status: 200,
      body: {
        mode: 'ai_live',
        locale,
        aiAvailable: true,
        readinessScore: Math.max(10, Math.min(98, Math.round(Number(parsed.readinessScore) || 60))),
        roleSummary: String(parsed.roleSummary || ''),
        missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills.slice(0, 3) : [],
        recommendedCourseIds: Array.isArray(parsed.recommendedCourseIds)
          ? parsed.recommendedCourseIds.filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id)).slice(0, 3)
          : [],
        recommendedExam: String(parsed.recommendedExam || ''),
        actionPlan: Array.isArray(parsed.actionPlan) ? parsed.actionPlan.slice(0, 3) : [],
        estimatedSalaryImpact: String(parsed.estimatedSalaryImpact || ''),
      },
    };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'AbortError';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        aiAvailable: false,
        errorCode: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
        error: isTimeout
          ? isEn ? 'The AI analysis request timed out.' : 'Yêu cầu phân tích AI quá thời gian chờ.'
          : isEn ? 'The AI analysis service is temporarily unavailable.' : 'Dịch vụ phân tích AI tạm thời không phản hồi.',
      },
    };
  }
}

export async function handleAiMockInterview(
  rawBody: unknown,
  clientKey: string,
  deps?: AiHandlerDeps
): Promise<HandlerResult> {
  const body = parseJsonBody(rawBody) as {
    locale?: string;
    action?: 'generate' | 'evaluate';
    roleOrCourse?: string;
    certificateName?: string;
    level?: string;
    qaPairs?: Array<{ question: string; answer: string }>;
  };
  const locale = normalizeServerLocale(body.locale);
  const isEn = locale === 'en';
  const rl = await checkDistributedRateLimit(`mock-interview:${clientKey}`, 10, 60_000, deps?.fetchImpl);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: {
        'Retry-After': String(rl.retryAfterSec),
        'X-RateLimit-Mode': rl.mode,
        'X-RateLimit-Limit': String(rl.effectiveLimit),
      },
      body: {
        errorCode: 'RATE_LIMITED',
        error: isEn
          ? `Too many requests. Please try again in ${rl.retryAfterSec} seconds.`
          : `Quá giới hạn yêu cầu. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
      },
    };
  }
  const roleOrCourse = String(body.roleOrCourse || '').trim().slice(0, 200);
  if (roleOrCourse.length < 3) {
    return {
      status: 400,
      body: {
        errorCode: 'VALIDATION_ERROR',
        error: isEn
          ? 'Please select a course or enter a target interview role.'
          : 'Vui lòng chọn khóa học hoặc nhập vị trí phỏng vấn mục tiêu.',
      },
    };
  }
  const ai = deps && 'aiClient' in deps ? deps.aiClient ?? null : createAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        aiAvailable: false,
        locale,
        errorCode: 'AI_NOT_CONFIGURED',
        error: isEn
          ? 'The AI mock interview service is not configured with GEMINI_API_KEY on the server.'
          : 'Dịch vụ AI phỏng vấn thử chưa được cấu hình GEMINI_API_KEY trên máy chủ.',
      },
    };
  }
  const action = body.action === 'evaluate' ? 'evaluate' : 'generate';
  const certificateName = String(body.certificateName || '').trim().slice(0, 200);
  const level = String(body.level || (isEn ? 'Intermediate / Career Switch' : 'Trung cấp / Chuyển nghề')).trim().slice(0, 80);

  if (action === 'generate') {
    const QUESTION_SCHEMA = {
      type: 'object',
      properties: {
        interviewTitle: { type: 'string' },
        briefing: { type: 'string' },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              topic: { type: 'string' },
              question: { type: 'string' },
              hint: { type: 'string' },
            },
            required: ['id', 'topic', 'question', 'hint'],
          },
        },
      },
      required: ['interviewTitle', 'briefing', 'questions'],
    };
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction: isEn
            ? 'You are a Hiring Director & Assessment Specialist. Generate exactly 5 practical interview questions strictly in English with evaluation hints. Return valid JSON matching the schema.'
            : 'Bạn là Giám đốc Tuyển dụng và Chuyên gia Khảo thí tại Việt Nam. Tạo đúng 5 câu hỏi phỏng vấn thực tế thuần tiếng Việt kèm gợi ý tiêu chí đánh giá (hint). Trả về đúng JSON theo schema.',
          input: JSON.stringify({ targetCourseOrRole: roleOrCourse, certificate: certificateName, candidateLevel: level }),
          store: false,
          response_format: { type: 'text', mime_type: 'application/json', schema: QUESTION_SCHEMA },
        } as Parameters<typeof ai.interactions.create>[0])
      );
      const rawText = extractInteractionText(interaction);
      if (!rawText) {
        return {
          status: 502,
          body: {
            errorCode: 'AI_EMPTY_RESPONSE',
            error: isEn ? 'AI could not generate the interview questions.' : 'AI không tạo được bộ câu hỏi.',
          },
        };
      }
      const parsed = JSON.parse(rawText);
      return {
        status: 200,
        body: {
          locale,
          interviewTitle: String(parsed.interviewTitle || roleOrCourse),
          briefing: String(parsed.briefing || ''),
          questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 5) : [],
        },
      };
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'AbortError';
      return {
        status: isTimeout ? 504 : 502,
        body: {
          errorCode: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
          error: isTimeout
            ? isEn ? 'Generating interview questions timed out.' : 'AI tạo câu hỏi quá thời gian chờ.'
            : isEn ? 'Unable to generate interview questions right now.' : 'Không thể tạo bộ câu hỏi phỏng vấn lúc này.',
        },
      };
    }
  }

  const qaPairs = Array.isArray(body.qaPairs)
    ? body.qaPairs.slice(0, 5).map((item) => ({
        question: String(item?.question || '').slice(0, 500),
        answer: String(item?.answer || '').slice(0, 1500),
      }))
    : [];
  if (qaPairs.filter((q) => q.answer.trim().length >= 5).length === 0) {
    return {
      status: 400,
      body: {
        errorCode: 'VALIDATION_ERROR',
        error: isEn
          ? 'Please answer at least 1 question before requesting evaluation.'
          : 'Vui lòng trả lời ít nhất 1 câu hỏi trước khi gửi chấm điểm.',
      },
    };
  }
  const EVAL_SCHEMA = {
    type: 'object',
    properties: {
      overallScore: { type: 'number' },
      verdict: { type: 'string' },
      strengths: { type: 'array', items: { type: 'string' } },
      improvements: { type: 'array', items: { type: 'string' } },
      perQuestion: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            questionIndex: { type: 'number' },
            score: { type: 'number' },
            feedback: { type: 'string' },
            betterAnswerTip: { type: 'string' },
          },
          required: ['questionIndex', 'score', 'feedback', 'betterAnswerTip'],
        },
      },
    },
    required: ['overallScore', 'verdict', 'strengths', 'improvements', 'perQuestion'],
  };
  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: isEn
          ? 'You are an Interview Evaluation Panel. Score each answer (0-20 per question, overallScore 0-100) concisely, constructively, and practically strictly in English. Return valid JSON matching the schema.'
          : 'Bạn là Hội đồng Phỏng vấn tại Việt Nam. Chấm điểm từng câu (0-20 mỗi câu, overallScore 0-100) ngắn gọn, xây dựng, thực tế thuần tiếng Việt. Trả về đúng JSON theo schema.',
        input: JSON.stringify({ targetCourseOrRole: roleOrCourse, certificate: certificateName, candidateLevel: level, qaPairs }),
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: EVAL_SCHEMA },
      } as Parameters<typeof ai.interactions.create>[0])
    );
    const rawText = extractInteractionText(interaction);
    if (!rawText) {
      return {
        status: 502,
        body: {
          errorCode: 'AI_EMPTY_RESPONSE',
          error: isEn ? 'AI returned no evaluation results.' : 'AI không trả về kết quả chấm điểm.',
        },
      };
    }
    const parsed = JSON.parse(rawText);
    return {
      status: 200,
      body: {
        locale,
        overallScore: Math.max(0, Math.min(100, Math.round(Number(parsed.overallScore) || 0))),
        verdict: String(parsed.verdict || ''),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3) : [],
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 3) : [],
        perQuestion: Array.isArray(parsed.perQuestion) ? parsed.perQuestion.slice(0, 5) : [],
      },
    };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'AbortError';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        errorCode: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
        error: isTimeout
          ? isEn ? 'Scoring the mock interview timed out.' : 'AI chấm điểm quá thời gian chờ.'
          : isEn ? 'Unable to score the interview right now.' : 'Không thể chấm điểm bài phỏng vấn lúc này.',
      },
    };
  }
}

const NATURAL_SEARCH_SCHEMA = {
  type: 'object',
  properties: {
    searchQuery: { type: 'string' },
    selectedProgramType: {
      type: 'string',
      enum: ['all', 'chung-chi', 'chuyen-de', 'he-dao-tao', 'ky-nang'],
    },
    selectedEducationLevel: {
      type: 'string',
      enum: [
        'all', 'mam-non', 'tieu-hoc', 'thcs', 'thpt', 'gdtx', 'so-cap',
        'trung-cap', 'cao-dang', 'dai-hoc', 'sau-dai-hoc', 'ngan-han',
        'chung-chi', 'du-hoc', 'doanh-nghiep',
      ],
    },
    radiusFilter: { type: 'string', enum: ['all', 'online', '2', '5', '10', '20'] },
    maxTuitionVnd: { type: 'number' },
    onlyRecruiting: { type: 'boolean' },
    explanation: { type: 'string' },
    suggestedCourseIds: { type: 'array', items: { type: 'string' } },
  },
  required: ['searchQuery', 'selectedProgramType', 'selectedEducationLevel', 'radiusFilter', 'onlyRecruiting', 'explanation', 'suggestedCourseIds'],
};

export async function handleAiNaturalSearch(
  rawBody: unknown,
  clientKey: string,
  deps?: AiHandlerDeps
): Promise<HandlerResult> {
  const body = parseJsonBody(rawBody) as {
    locale?: string;
    query?: string;
    consentGiven?: boolean;
    catalogSummary?: Array<{ id: string; title: string; institution?: string; tuitionVnd?: number; city?: string; isOnline?: boolean }>;
  };
  const locale = normalizeServerLocale(body.locale);
  const isEn = locale === 'en';
  const rl = await checkDistributedRateLimit(`natural-search:${clientKey}`, 20, 60_000, deps?.fetchImpl);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: {
        'Retry-After': String(rl.retryAfterSec),
        'X-RateLimit-Mode': rl.mode,
        'X-RateLimit-Limit': String(rl.effectiveLimit),
      },
      body: {
        errorCode: 'RATE_LIMITED',
        error: isEn
          ? `Too many requests. Please try again in ${rl.retryAfterSec} seconds.`
          : `Quá giới hạn yêu cầu. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
      },
    };
  }
  if (body.consentGiven !== true) {
    return {
      status: 400,
      body: {
        errorCode: 'CONSENT_REQUIRED',
        error: isEn
          ? 'Please confirm your consent before sending this search query to the AI service.'
          : 'Cần xác nhận đồng ý gửi câu truy vấn tìm kiếm tới dịch vụ AI.',
      },
    };
  }
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (query.length < 3 || query.length > 300) {
    return {
      status: 400,
      body: {
        errorCode: 'VALIDATION_ERROR',
        error: isEn
          ? 'Search query must be between 3 and 300 characters.'
          : 'Câu hỏi tìm kiếm cần từ 3 đến 300 ký tự.',
      },
    };
  }
  const ai = deps && 'aiClient' in deps ? deps.aiClient ?? null : createAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        aiAvailable: false,
        locale,
        errorCode: 'AI_NOT_CONFIGURED',
        error: isEn
          ? 'GEMINI_API_KEY is not configured on the server. You can still use direct keyword filters.'
          : 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Bạn vẫn có thể dùng bộ lọc từ khóa trực tiếp.',
      },
    };
  }
  const safeCatalog = Array.isArray(body.catalogSummary)
    ? body.catalogSummary
        .filter((item) => item && typeof item.id === 'string' && typeof item.title === 'string')
        .slice(0, 60)
        .map((item) => ({
          id: item.id.slice(0, 80),
          title: item.title.slice(0, 120),
          institution: typeof item.institution === 'string' ? item.institution.slice(0, 80) : '',
          tuitionVnd: typeof item.tuitionVnd === 'number' ? item.tuitionVnd : -1,
          city: typeof item.city === 'string' ? item.city.slice(0, 40) : '',
          isOnline: Boolean(item.isOnline),
        }))
    : [];
  const allowedIds = new Set(safeCatalog.map((c) => c.id));
  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: isEn
          ? 'You are a course search query parser for Hoc Hanh Asia. Return valid JSON matching the schema and write explanation strictly in English. Only select suggestedCourseIds that actually exist in catalogSummary. Never fabricate courses or tuition.'
          : 'Bạn là bộ phân tích câu tìm kiếm khóa học tiếng Việt cho Học Hành Asia. Chỉ trả về JSON đúng schema và viết giải thích thuần tiếng Việt. Chỉ được chọn suggestedCourseIds có thật trong catalogSummary. Không tự bịa khóa học hoặc học phí.',
        input: JSON.stringify({ query, catalogSummary: safeCatalog }),
        response_format: { type: 'text', mime_type: 'application/json', schema: NATURAL_SEARCH_SCHEMA },
      })
    );
    const text = extractInteractionText(interaction);
    if (!text) {
      return {
        status: 502,
        body: {
          errorCode: 'AI_EMPTY_RESPONSE',
          error: isEn ? 'AI returned no search interpretation.' : 'Dịch vụ AI không trả về dữ liệu phân tích.',
        },
      };
    }
    const parsed = JSON.parse(text);
    return { status: 200, body: { ...sanitizeNaturalSearchResult(parsed, allowedIds, query), locale, mode: 'ai_live' } };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'AbortError';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        errorCode: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
        error: isTimeout
          ? isEn ? 'Search query analysis timed out.' : 'Phân tích câu tìm kiếm quá thời gian chờ.'
          : isEn ? 'Unable to analyze this search query right now.' : 'Không thể phân tích câu tìm kiếm lúc này.',
      },
    };
  }
}

const LEARNING_NAVIGATOR_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    dataBasisNote: { type: 'string' },
    estimatedCostNote: { type: 'string' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          order: { type: 'integer' },
          stage: {
            type: 'string',
            enum: ['goal', 'course', 'skill', 'certification', 'practice', 'career', 'advancement'],
          },
          stageLabel: { type: 'string' },
          title: { type: 'string' },
          detail: { type: 'string' },
          estimatedDuration: { type: 'string' },
          verificationStatus: {
            type: 'string',
            enum: ['verified', 'reference', 'outdated_or_unverified'],
          },
        },
        required: ['order', 'stage', 'stageLabel', 'title', 'detail', 'estimatedDuration', 'verificationStatus'],
      },
    },
    suggestedCourseIds: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary', 'dataBasisNote', 'steps', 'suggestedCourseIds'],
};

export async function handleAiLearningNavigator(
  rawBody: unknown,
  clientKey: string,
  deps?: AiHandlerDeps
): Promise<HandlerResult> {
  const body = parseJsonBody(rawBody) as {
    locale?: string;
    consentGiven?: boolean;
    goal?: string;
    mode?: string;
    currentLevel?: string;
    budgetVnd?: number;
    timeAvailable?: string;
    location?: string;
    targetCareer?: string;
    catalogSummary?: RuleBasedCourseCandidate[];
  };
  const locale = normalizeServerLocale(body.locale);
  const isEn = locale === 'en';
  const rl = await checkDistributedRateLimit(`learning-navigator:${clientKey}`, 12, 60_000, deps?.fetchImpl);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: {
        'Retry-After': String(rl.retryAfterSec),
        'X-RateLimit-Mode': rl.mode,
        'X-RateLimit-Limit': String(rl.effectiveLimit),
      },
      body: {
        errorCode: 'RATE_LIMITED',
        error: isEn
          ? `Too many requests. Please try again in ${rl.retryAfterSec} seconds.`
          : `Quá giới hạn yêu cầu. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
      },
    };
  }
  if (body.consentGiven !== true) {
    return {
      status: 400,
      body: {
        errorCode: 'CONSENT_REQUIRED',
        error: isEn
          ? 'Please confirm your consent before sending your learning goal to the server-side AI service.'
          : 'Cần xác nhận đồng ý gửi mục tiêu học tập tới dịch vụ AI phía máy chủ.',
      },
    };
  }
  const goal = typeof body.goal === 'string' ? body.goal.trim() : '';
  if (goal.length < 5 || goal.length > 600) {
    return {
      status: 400,
      body: {
        errorCode: 'VALIDATION_ERROR',
        error: isEn
          ? 'Learning goal must be between 5 and 600 characters.'
          : 'Mục tiêu học tập cần từ 5 đến 600 ký tự.',
      },
    };
  }
  const safeCatalog = Array.isArray(body.catalogSummary)
    ? body.catalogSummary
        .filter((i) => i && typeof i.id === 'string' && typeof i.title === 'string')
        .slice(0, 40)
        .map((i) => ({
          id: i.id.slice(0, 80),
          title: i.title.slice(0, 120),
          institution: typeof i.institution === 'string' ? i.institution.slice(0, 80) : '',
          tuitionVnd: typeof i.tuitionVnd === 'number' ? i.tuitionVnd : 0,
          city: typeof i.city === 'string' ? i.city.slice(0, 40) : '',
          isOnline: Boolean(i.isOnline),
          verified: Boolean(i.verified),
        }))
    : [];
  const allowedIds = new Set(safeCatalog.map((c) => c.id));

  const ai = deps && 'aiClient' in deps ? deps.aiClient ?? null : createAiClient();
  if (!ai) {
    return {
      status: 200,
      body: buildRuleBasedLearningPlan({
        goal,
        locale,
        mode: typeof body.mode === 'string' ? body.mode.slice(0, 80) : undefined,
        budgetVnd: Number(body.budgetVnd) || 0,
        timeAvailable: typeof body.timeAvailable === 'string' ? body.timeAvailable.slice(0, 120) : '',
        location: typeof body.location === 'string' ? body.location.slice(0, 80) : '',
        catalog: safeCatalog,
      }),
    };
  }

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: isEn
          ? 'You are a learning and career pathway advisor for Hoc Hanh Asia (Vietnam). Respond strictly in English. Return valid JSON with a 7-step sequential roadmap: goal, course, skill, certification, practice, career, advancement. MANDATORY RULES: Never fabricate providers, placement rates, guaranteed salaries, or claim official government exams/certificates. Select suggestedCourseIds only from the provided catalog. Set verificationStatus to "verified" only when verified:true in catalog; use "reference" for editorial guidance and "outdated_or_unverified" for unconfirmed items.'
          : 'Bạn là chuyên gia tư vấn lộ trình học tập và nghề nghiệp của Học Hành Asia (Việt Nam). Trả lời thuần tiếng Việt. Hãy trả về đúng JSON gồm lộ trình 7 bước tuần tự: goal, course, skill, certification, practice, career, advancement. Quy tắc bắt buộc: Không bịa đặt trung tâm, tỷ lệ có việc làm, lương cam kết, hay tuyên bố đề thi/chứng chỉ chính thức của nhà nước. Chỉ chọn suggestedCourseIds từ catalog cung cấp. Đánh dấu verificationStatus là "verified" chỉ khi khóa có verified:true trong catalog; dùng "reference" cho gợi ý tham khảo và "outdated_or_unverified" cho dữ liệu chưa xác nhận.',
        input: JSON.stringify({
          mode: String(body.mode || (isEn ? 'Choose the right pathway' : 'Chọn lộ trình phù hợp')).slice(0, 80),
          goal,
          currentLevel: String(body.currentLevel || '').slice(0, 120),
          budgetVnd: Number(body.budgetVnd) || 0,
          timeAvailable: String(body.timeAvailable || '').slice(0, 120),
          location: String(body.location || '').slice(0, 80),
          targetCareer: String(body.targetCareer || '').slice(0, 120),
          catalog: safeCatalog,
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LEARNING_NAVIGATOR_SCHEMA,
        },
      })
    );

    const raw = extractInteractionText(interaction) || '{}';
    const parsed = JSON.parse(raw) as {
      summary?: string;
      dataBasisNote?: string;
      estimatedCostNote?: string;
      steps?: Array<Record<string, unknown>>;
      suggestedCourseIds?: string[];
    };
    const groundedIds = Array.isArray(parsed.suggestedCourseIds)
      ? parsed.suggestedCourseIds.filter((id): id is string => typeof id === 'string' && allowedIds.has(id))
      : [];
    return {
      status: 200,
      body: {
        mode: 'ai_live',
        locale,
        aiAvailable: true,
        summary: String(
          parsed.summary || (isEn ? 'Recommended 7-step learning roadmap.' : 'Lộ trình học tập 7 bước đề xuất.')
        ),
        dataBasisNote: String(
          parsed.dataBasisNote ||
            (isEn
              ? 'Suggested steps clearly separate verified, reference, and unconfirmed data.'
              : 'Các bước gợi ý phân tách rõ thông tin đã xác minh, tham khảo và dữ liệu chưa cập nhật.')
        ),
        estimatedCostNote: String(parsed.estimatedCostNote || ''),
        steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 7) : [],
        suggestedCourseIds: groundedIds,
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        aiAvailable: false,
        locale,
        errorCode: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
        error: isTimeout
          ? isEn
            ? 'The AI roadmap request timed out. You can review the rule-based outline below.'
            : 'Yêu cầu lộ trình AI quá thời gian chờ. Bạn có thể tham khảo gợi ý theo quy tắc bên dưới.'
          : isEn
          ? 'Unable to reach the AI service right now.'
          : 'Không gọi được dịch vụ AI lúc này.',
        fallbackPlan: buildRuleBasedLearningPlan({
          goal,
          locale,
          mode: typeof body.mode === 'string' ? body.mode.slice(0, 80) : undefined,
          budgetVnd: Number(body.budgetVnd) || 0,
          timeAvailable: typeof body.timeAvailable === 'string' ? body.timeAvailable.slice(0, 120) : '',
          location: typeof body.location === 'string' ? body.location.slice(0, 80) : '',
          catalog: safeCatalog,
        }),
      },
    };
  }
}

// =============================================================================
// 6. Shared SEO Builders (robots.txt & sitemap.xml)
// =============================================================================
export const PUBLIC_STATIC_SITEMAP_PATHS: Array<{
  path: string;
  changefreq: string;
  priority: string;
}> = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/lai-xe', changefreq: 'weekly', priority: '0.9' },
  { path: '/hoc-nghe', changefreq: 'weekly', priority: '0.9' },
  { path: '/nghiep-vu', changefreq: 'weekly', priority: '0.9' },
  { path: '/ngoai-ngu', changefreq: 'weekly', priority: '0.9' },
  { path: '/cong-nghe', changefreq: 'weekly', priority: '0.9' },
  { path: '/dao-tao-doanh-nghiep', changefreq: 'weekly', priority: '0.8' },
  { path: '/chung-chi', changefreq: 'weekly', priority: '0.9' },
  { path: '/lo-trinh-ai', changefreq: 'weekly', priority: '0.8' },
  { path: '/dang-nhu-cau', changefreq: 'weekly', priority: '0.8' },
  { path: '/doi-tac', changefreq: 'weekly', priority: '0.7' },
  { path: '/cong-truong', changefreq: 'weekly', priority: '0.6' },
];

export function buildRobotsTxt(baseUrl: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /cms',
    'Disallow: /api/',
    'Disallow: /ho-so-hoc-tap',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(
  baseUrl: string,
  institutions: Array<{ id: string }> = [],
  courses: Array<{ id: string; postedDate?: string }> = []
): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  const entries = [
    ...PUBLIC_STATIC_SITEMAP_PATHS.map((item) => ({
      loc: `${baseUrl}${item.path}`,
      lastmod: todayIso,
      changefreq: item.changefreq,
      priority: item.priority,
    })),
    ...institutions.map((i) => ({
      loc: `${baseUrl}/truong/${encodeURIComponent(i.id)}`,
      lastmod: todayIso,
      changefreq: 'weekly',
      priority: '0.8',
    })),
    ...courses.map((c) => ({
      loc: `${baseUrl}/chuong-trinh/${encodeURIComponent(c.id)}`,
      lastmod:
        typeof c.postedDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(c.postedDate)
          ? c.postedDate.slice(0, 10)
          : todayIso,
      changefreq: 'weekly',
      priority: '0.7',
    })),
  ];

  const buildHreflang = (loc: string) => {
    const sep = loc.includes('?') ? '&' : '?';
    return [
      `    <xhtml:link rel="alternate" hreflang="vi" href="${escapeXml(loc)}" />`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${loc}${sep}lang=en`)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />`,
    ].join('\n');
  };

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n${buildHreflang(
          e.loc
        )}\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n    <changefreq>${
          e.changefreq
        }</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    )
    .join('\n')}\n</urlset>`;
}

export function applyHandlerResult(res: SimpleResponseLike, result: HandlerResult): void {
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }
  res.status(result.status).json(result.body);
}
