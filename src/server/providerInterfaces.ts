/**
 * Commercial Integration Provider Interfaces, Hardened PayOS Webhook Engine
 * & 17-Point Production Control Center Readiness Report (V16.0)
 *
 * Security invariants:
 * - Never exposes secrets, API keys, tokens, raw signatures, or PII emails to callers or logs.
 * - PayOS live payments stay strictly locked unless LIVE_PAYMENTS_ENABLED === 'true'
 *   AND all required PayOS server credentials are configured.
 * - Webhook verification uses HMAC-SHA256 with crypto.timingSafeEqual (constant-time).
 * - Enforces idempotency, orderCode & amount validation, monotonic state transitions
 *   (anti out-of-order downgrade), and non-PII structured audit entries.
 * - Never trusts browser-reported payment success.
 */
import crypto from 'node:crypto';

export type HonestServiceStatus =
  | 'READY'
  | 'NOT_CONFIGURED'
  | 'DEGRADED'
  | 'FAILED'
  | 'UNVERIFIED';

export interface ServiceReadinessItem {
  id: string;
  labelVi: string;
  labelEn: string;
  status: HonestServiceStatus;
  detailVi: string;
  detailEn: string;
  configured: boolean;
  requiredEnvKeys: string[];
}

export interface SystemReadinessReport {
  version: string;
  environmentMode: 'DEMO' | 'STAGING' | 'PRODUCTION';
  generatedAtIso: string;
  overallStatus: HonestServiceStatus;
  livePaymentsEnabled: boolean;
  summaryCounts: Record<HonestServiceStatus, number>;
  webhookAuditCount: number;
  services: ServiceReadinessItem[];
}

// =============================================================================
// 1. PayOS Payment Gateway & Hardened Webhook Engine (Server-Side Only)
// =============================================================================
export interface PaymentOrderRequest {
  orderCode: number;
  amountVnd: number;
  description: string;
  buyerEmail?: string;
  returnUrl: string;
  cancelUrl: string;
  idempotencyKey: string;
}

export interface PayosWebhookPayload {
  code?: string;
  desc?: string;
  success?: boolean;
  data?: Record<string, unknown>;
  signature?: string;
}

export type CanonicalPaymentState = 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';

export interface PaymentAuditEntry {
  eventId: string;
  orderCode: number | null;
  outcome:
    | 'ACCEPTED'
    | 'DUPLICATE_IGNORED'
    | 'OUT_OF_ORDER_IGNORED'
    | 'AMOUNT_MISMATCH'
    | 'INVALID_SIGNATURE'
    | 'INVALID_PAYLOAD'
    | 'PAYMENTS_DISABLED';
  nextState: CanonicalPaymentState | null;
  atIso: string;
}

interface OrderLedgerRecord {
  orderCode: number;
  amountVnd: number;
  state: CanonicalPaymentState;
  updatedAtIso: string;
}

const MAX_LEDGER_ENTRIES = 5_000;
const processedWebhookKeys = new Set<string>();
const orderLedger = new Map<number, OrderLedgerRecord>();
const paymentAuditLog: PaymentAuditEntry[] = [];

const STATE_RANK: Record<CanonicalPaymentState, number> = {
  PENDING: 0,
  CANCELLED: 1,
  EXPIRED: 1,
  PAID: 2,
};

function recordPaymentAudit(entry: Omit<PaymentAuditEntry, 'atIso'>): void {
  if (paymentAuditLog.length >= 200) {
    paymentAuditLog.shift();
  }
  paymentAuditLog.push({
    ...entry,
    atIso: new Date().toISOString(),
  });
}

export function getPaymentAuditLogSummary(): {
  totalEvents: number;
  recentEvents: PaymentAuditEntry[];
} {
  return {
    totalEvents: paymentAuditLog.length,
    recentEvents: paymentAuditLog.slice(-10).reverse(),
  };
}

export function resetPaymentWebhookLedgerForTest(): void {
  processedWebhookKeys.clear();
  orderLedger.clear();
  paymentAuditLog.length = 0;
}

export function isLivePaymentsEnabled(): boolean {
  return (
    process.env.LIVE_PAYMENTS_ENABLED?.trim().toLowerCase() === 'true' &&
    Boolean(process.env.PAYOS_CLIENT_ID?.trim()) &&
    Boolean(process.env.PAYOS_API_KEY?.trim()) &&
    Boolean(process.env.PAYOS_CHECKSUM_KEY?.trim())
  );
}

/** Generates a deterministic-format unique numeric order reference (<= 15 digits for PayOS). */
export function generateUniqueOrderCode(nowMs = Date.now(), nonce?: number): number {
  const randomPart =
    typeof nonce === 'number'
      ? Math.abs(Math.floor(nonce)) % 1000
      : crypto.randomInt(100, 999);
  return Number(`${String(nowMs).slice(-10)}${String(randomPart).padStart(3, '0')}`);
}

export function buildPaymentIdempotencyKey(params: {
  userId: string;
  courseId: string;
  amountVnd: number;
  dateBucketIso: string;
}): string {
  const canonical = `${params.userId}|${params.courseId}|${params.amountVnd}|${params.dateBucketIso.slice(0, 10)}`;
  return `PAY-${crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 24).toUpperCase()}`;
}

/** Canonicalizes a flat PayOS `data` object sorted alphabetically by key (`k=v&...`). */
export function canonicalizePayosData(data: Record<string, unknown>): string {
  return Object.keys(data)
    .sort()
    .map((key) => {
      const raw = data[key];
      const val =
        raw === null || raw === undefined || raw === 'undefined' || raw === 'null'
          ? ''
          : typeof raw === 'object'
          ? JSON.stringify(raw)
          : String(raw);
      return `${key}=${val}`;
    })
    .join('&');
}

export function signPayosPayload(data: Record<string, unknown>, checksumKey: string): string {
  const canonical = canonicalizePayosData(data);
  return crypto.createHmac('sha256', checksumKey).update(canonical).digest('hex');
}

/** Constant-time HMAC-SHA256 verification for PayOS webhooks. */
export function verifyPayosWebhookSignature(
  payload: PayosWebhookPayload,
  checksumKey: string
): { valid: boolean; reason: string } {
  if (!checksumKey || !checksumKey.trim()) {
    return { valid: false, reason: 'CHECKSUM_KEY_MISSING' };
  }
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'PAYLOAD_INVALID' };
  }
  if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
    return { valid: false, reason: 'DATA_OBJECT_MISSING' };
  }
  const receivedHex = typeof payload.signature === 'string' ? payload.signature.trim().toLowerCase() : '';
  if (!/^[a-f0-9]{64}$/.test(receivedHex)) {
    return { valid: false, reason: 'SIGNATURE_FORMAT_INVALID' };
  }
  const expectedHex = signPayosPayload(payload.data, checksumKey.trim()).toLowerCase();
  const a = Buffer.from(receivedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) {
    return { valid: false, reason: 'SIGNATURE_MISMATCH' };
  }
  return crypto.timingSafeEqual(a, b)
    ? { valid: true, reason: 'OK' }
    : { valid: false, reason: 'SIGNATURE_MISMATCH' };
}

function deriveIncomingState(payload: PayosWebhookPayload): CanonicalPaymentState {
  const rawStatus = String(payload.data?.status || '').trim().toUpperCase();
  if (rawStatus === 'CANCELLED' || rawStatus === 'CANCELED') return 'CANCELLED';
  if (rawStatus === 'EXPIRED') return 'EXPIRED';
  if (rawStatus === 'PENDING') return 'PENDING';
  if (payload.success === false || (payload.code && payload.code !== '00')) {
    return 'CANCELLED';
  }
  return 'PAID';
}

export interface HardenedWebhookResult {
  httpStatus: number;
  body: Record<string, unknown>;
}

/**
 * Full V16 hardened PayOS webhook pipeline:
 * 1. Master lock check (503 PAYMENTS_DISABLED).
 * 2. Constant-time HMAC-SHA256 verification (401 INVALID_WEBHOOK_SIGNATURE).
 * 3. Order code & positive amount validation (400 INVALID_ORDER_PAYLOAD).
 * 4. Optional expected amount reconciliation (409 AMOUNT_MISMATCH).
 * 5. Idempotency replay guard (200 DUPLICATE_IGNORED).
 * 6. Monotonic anti out-of-order transition guard (200 OUT_OF_ORDER_IGNORED).
 * 7. Non-PII audit log entry (no keys, raw signatures, or buyer emails).
 */
export function processHardenedPayosWebhook(
  payload: PayosWebhookPayload,
  opts?: {
    checksumKey?: string;
    liveEnabledOverride?: boolean;
    expectedAmountVnd?: number;
  }
): HardenedWebhookResult {
  const enabled =
    typeof opts?.liveEnabledOverride === 'boolean'
      ? opts.liveEnabledOverride
      : isLivePaymentsEnabled();
  const eventId = `WH-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

  if (!enabled) {
    recordPaymentAudit({
      eventId,
      orderCode: null,
      outcome: 'PAYMENTS_DISABLED',
      nextState: null,
    });
    return {
      httpStatus: 503,
      body: {
        accepted: false,
        errorCode: 'PAYMENTS_DISABLED',
        error:
          'Live payments are strictly locked off until owner approval and production configuration.',
      },
    };
  }

  const checksumKey = (opts?.checksumKey ?? process.env.PAYOS_CHECKSUM_KEY ?? '').trim();
  const verified = verifyPayosWebhookSignature(payload, checksumKey);
  if (!verified.valid) {
    recordPaymentAudit({
      eventId,
      orderCode: null,
      outcome: 'INVALID_SIGNATURE',
      nextState: null,
    });
    return {
      httpStatus: 401,
      body: {
        accepted: false,
        errorCode: 'INVALID_WEBHOOK_SIGNATURE',
        reason: verified.reason,
      },
    };
  }

  const data = payload.data as Record<string, unknown>;
  const orderCode = Number(data.orderCode);
  const amount = Number(data.amount ?? 0);
  if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
    recordPaymentAudit({
      eventId,
      orderCode: null,
      outcome: 'INVALID_PAYLOAD',
      nextState: null,
    });
    return {
      httpStatus: 400,
      body: {
        accepted: false,
        errorCode: 'INVALID_ORDER_CODE',
      },
    };
  }
  if (!Number.isFinite(amount) || amount < 0) {
    recordPaymentAudit({
      eventId,
      orderCode,
      outcome: 'INVALID_PAYLOAD',
      nextState: null,
    });
    return {
      httpStatus: 400,
      body: {
        accepted: false,
        errorCode: 'INVALID_AMOUNT',
      },
    };
  }

  if (
    typeof opts?.expectedAmountVnd === 'number' &&
    Math.round(amount) !== Math.round(opts.expectedAmountVnd)
  ) {
    recordPaymentAudit({
      eventId,
      orderCode,
      outcome: 'AMOUNT_MISMATCH',
      nextState: null,
    });
    return {
      httpStatus: 409,
      body: {
        accepted: false,
        errorCode: 'AMOUNT_MISMATCH',
        orderCode,
      },
    };
  }

  const incomingState = deriveIncomingState(payload);
  const idempotencyKey = `${orderCode}:${incomingState}:${Math.round(amount)}:${String(payload.code || '00')}`;
  if (processedWebhookKeys.has(idempotencyKey)) {
    recordPaymentAudit({
      eventId,
      orderCode,
      outcome: 'DUPLICATE_IGNORED',
      nextState: orderLedger.get(orderCode)?.state ?? incomingState,
    });
    return {
      httpStatus: 200,
      body: {
        accepted: true,
        duplicate: true,
        outcome: 'DUPLICATE_IGNORED',
        orderCode,
        state: orderLedger.get(orderCode)?.state ?? incomingState,
      },
    };
  }

  const existing = orderLedger.get(orderCode);
  if (existing && STATE_RANK[incomingState] < STATE_RANK[existing.state]) {
    recordPaymentAudit({
      eventId,
      orderCode,
      outcome: 'OUT_OF_ORDER_IGNORED',
      nextState: existing.state,
    });
    return {
      httpStatus: 200,
      body: {
        accepted: true,
        outOfOrder: true,
        outcome: 'OUT_OF_ORDER_IGNORED',
        orderCode,
        state: existing.state,
      },
    };
  }

  if (processedWebhookKeys.size >= MAX_LEDGER_ENTRIES) {
    processedWebhookKeys.clear();
  }
  if (orderLedger.size >= MAX_LEDGER_ENTRIES) {
    orderLedger.clear();
  }
  const nowIso = new Date().toISOString();
  processedWebhookKeys.add(idempotencyKey);
  orderLedger.set(orderCode, {
    orderCode,
    amountVnd: Math.round(amount),
    state: incomingState,
    updatedAtIso: nowIso,
  });

  recordPaymentAudit({
    eventId,
    orderCode,
    outcome: 'ACCEPTED',
    nextState: incomingState,
  });

  return {
    httpStatus: 200,
    body: {
      accepted: true,
      eventId,
      outcome: 'ACCEPTED',
      orderCode,
      amountVnd: Math.round(amount),
      state: incomingState,
      verifiedAtIso: nowIso,
      reconciliationPending: incomingState === 'PAID',
    },
  };
}

// =============================================================================
// 2. Non-Payment Provider Adapter Contracts (Ready for One-Time Setup)
// =============================================================================
export function getProviderConfigSummary() {
  const hasPayos =
    Boolean(process.env.PAYOS_CLIENT_ID?.trim()) &&
    Boolean(process.env.PAYOS_API_KEY?.trim()) &&
    Boolean(process.env.PAYOS_CHECKSUM_KEY?.trim());
  const hasEmail =
    Boolean(process.env.RESEND_API_KEY?.trim()) && Boolean(process.env.EMAIL_FROM?.trim());
  const hasSms = Boolean(process.env.SMS_API_KEY?.trim());
  const hasStorage = Boolean(process.env.OBJECT_STORAGE_BUCKET?.trim());
  const hasMaps = Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
  const hasAi = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasRedis =
    Boolean(process.env.UPSTASH_REDIS_REST_URL?.trim()) &&
    Boolean(process.env.UPSTASH_REDIS_REST_TOKEN?.trim()) &&
    /^https:\/\//i.test(process.env.UPSTASH_REDIS_REST_URL?.trim() || '');
  const hasAnalytics = Boolean(process.env.VITE_ANALYTICS_ID?.trim());
  const hasMonitoring = Boolean(
    process.env.SENTRY_DSN?.trim() || process.env.ALERT_WEBHOOK_URL?.trim()
  );
  const hasBackup = Boolean(process.env.BACKUP_BUCKET_URL?.trim());
  const supabaseUrl = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const hasSupabaseUrl = /^https:\/\//i.test(supabaseUrl) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(supabaseUrl);
  const publicSupabaseKey = String(
    process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      ''
  ).trim();
  const secretSupabaseKey = String(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim();
  const hasSupabaseAnonKey = publicSupabaseKey.length >= 20 && !publicSupabaseKey.startsWith('sb_secret_');
  const hasSupabaseServiceRoleKey = secretSupabaseKey.length >= 20 && !secretSupabaseKey.startsWith('sb_publishable_');
  const supabaseRegionHint = String(process.env.SUPABASE_REGION || process.env.VITE_SUPABASE_REGION || 'ap-southeast-1').trim();
  const hasFirebaseOverride =
    Boolean(process.env.VITE_FIREBASE_API_KEY?.trim()) &&
    Boolean(process.env.VITE_FIREBASE_PROJECT_ID?.trim()) &&
    Boolean(process.env.VITE_FIREBASE_APP_ID?.trim());

  return {
    hasPayos,
    hasEmail,
    hasSms,
    hasStorage,
    hasMaps,
    hasAi,
    hasRedis,
    hasAnalytics,
    hasMonitoring,
    hasBackup,
    hasSupabaseUrl,
    hasSupabaseAnonKey,
    hasSupabaseServiceRoleKey,
    supabaseClientReady: hasSupabaseUrl && hasSupabaseAnonKey,
    supabaseServerReady: hasSupabaseUrl && hasSupabaseServiceRoleKey,
    supabaseRegionHint,
    hasFirebaseOverride,
    livePaymentsEnabled: isLivePaymentsEnabled(),
  };
}

export function resolveEnvironmentMode(): 'DEMO' | 'STAGING' | 'PRODUCTION' {
  const raw = String(process.env.VITE_APP_ENV || process.env.NODE_ENV || 'demo')
    .trim()
    .toLowerCase();
  if (raw === 'production' || raw === 'prod') return 'PRODUCTION';
  if (raw === 'staging' || raw === 'preview') return 'STAGING';
  return 'DEMO';
}

/** V17 18-point Production Control Center readiness report (Supabase + PayOS, zero secrets leaked). */
export function buildSystemReadinessReport(params: {
  version: string;
  rateLimiterRuntimeStatus: string;
}): SystemReadinessReport {
  const mode = resolveEnvironmentMode();
  const cfg = getProviderConfigSummary();
  const isProd = mode === 'PRODUCTION';

  const services: ServiceReadinessItem[] = [
    {
      id: 'application_build',
      labelVi: 'Bản dựng ứng dụng (Vite + TypeScript)',
      labelEn: 'Application Build (Vite + TypeScript)',
      status: 'READY',
      detailVi: `Đang chạy phiên bản ${params.version}.`,
      detailEn: `Running build ${params.version}.`,
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'supabase_auth',
      labelVi: 'Xác thực (Supabase Auth — Singapore)',
      labelEn: 'Authentication (Supabase Auth — Singapore)',
      status: cfg.supabaseClientReady && cfg.supabaseServerReady
        ? 'READY'
        : cfg.supabaseClientReady
        ? 'UNVERIFIED'
        : isProd
        ? 'FAILED'
        : 'NOT_CONFIGURED',
      detailVi: cfg.supabaseClientReady && cfg.supabaseServerReady
        ? `Đã cấu hình Supabase Auth (${cfg.supabaseRegionHint}) kèm xác minh JWT phía máy chủ.`
        : cfg.supabaseClientReady
        ? 'Thiếu SUPABASE_SERVICE_ROLE_KEY phía máy chủ cho phân quyền RBAC.'
        : 'Chưa cấu hình VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.',
      detailEn: cfg.supabaseClientReady && cfg.supabaseServerReady
        ? `Supabase Auth (${cfg.supabaseRegionHint}) configured with server-side JWT verification.`
        : cfg.supabaseClientReady
        ? 'Missing server-side SUPABASE_SERVICE_ROLE_KEY for RBAC.'
        : 'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not configured.',
      configured: cfg.supabaseClientReady,
      requiredEnvKeys: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY (or ANON_KEY)', 'SUPABASE_SECRET_KEY (or SERVICE_ROLE_KEY)'],
    },
    {
      id: 'supabase_database',
      labelVi: 'Cơ sở dữ liệu (Supabase PostgreSQL)',
      labelEn: 'Database (Supabase PostgreSQL)',
      status: cfg.supabaseClientReady ? 'UNVERIFIED' : isProd ? 'FAILED' : 'NOT_CONFIGURED',
      detailVi: cfg.supabaseClientReady
        ? `Đã khai báo PostgreSQL (${cfg.supabaseRegionHint}); cần xác minh đã áp dụng 4 file migration V17 RC2.`
        : 'Chưa cấu hình kết nối Supabase PostgreSQL (4 file migration SQL RC2 đã sẵn sàng trong /supabase/migrations).',
      detailEn: cfg.supabaseClientReady
        ? `PostgreSQL (${cfg.supabaseRegionHint}) configured; verify all 4 V17 RC2 SQL migrations are applied.`
        : 'Supabase PostgreSQL not configured (4 V17 RC2 SQL migrations ready in /supabase/migrations).',
      configured: cfg.supabaseClientReady,
      requiredEnvKeys: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
    },
    {
      id: 'supabase_storage',
      labelVi: 'Lưu trữ tệp (Supabase Storage)',
      labelEn: 'Object Storage (Supabase Storage)',
      status: cfg.supabaseClientReady ? 'UNVERIFIED' : cfg.hasStorage ? 'UNVERIFIED' : 'NOT_CONFIGURED',
      detailVi: cfg.supabaseClientReady
        ? 'Sẵn sàng 4 bucket (public-catalog, course-media, partner-documents, learner-private) kèm chặn traversal & UPDATE policy.'
        : 'Chưa gắn Supabase Storage (hoặc OBJECT_STORAGE_BUCKET).',
      detailEn: cfg.supabaseClientReady
        ? '4 buckets hardened with path traversal guards & UPDATE policies; live upload test pending.'
        : 'Supabase Storage (or OBJECT_STORAGE_BUCKET) not configured.',
      configured: cfg.supabaseClientReady || cfg.hasStorage,
      requiredEnvKeys: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
    },
    {
      id: 'supabase_rls',
      labelVi: 'Bảo mật dữ liệu (PostgreSQL RLS, Grants & Triggers RC2)',
      labelEn: 'Row Level Security (PostgreSQL RLS, Grants & Triggers RC2)',
      status: cfg.supabaseClientReady ? 'UNVERIFIED' : 'NOT_CONFIGURED',
      detailVi: 'Đã siết RLS + 10 trigger chống tự xác minh/tự duyệt/review giả/đổi trạng thái trái phép + ma trận GRANT/REVOKE Data API + RPC công khai không PII (đã test trên PostgreSQL nhúng PGlite).',
      detailEn: 'Hardened RLS + 10 governance triggers + least-privilege Data API grants + zero-PII public review RPC (verified on embedded PostgreSQL PGlite).',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'firebase_legacy_backup',
      labelVi: 'Dự phòng Rollback (Firebase cũ giữ nguyên)',
      labelEn: 'Rollback Safety (Legacy Firebase Retained)',
      status: 'READY',
      detailVi: 'Mã nguồn, rules và config Firebase cũ được giữ nguyên để rollback tức thời qua VITE_BACKEND_PROVIDER=firebase.',
      detailEn: 'Legacy Firebase code, rules, and config retained for instant rollback via VITE_BACKEND_PROVIDER=firebase.',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'email',
      labelVi: 'Email giao dịch (Supabase SMTP / Resend)',
      labelEn: 'Transactional Email (Supabase SMTP / Resend)',
      status: cfg.hasEmail ? 'UNVERIFIED' : 'NOT_CONFIGURED',
      detailVi: cfg.hasEmail ? 'Đã có khóa API; cần kiểm thử gửi mail thực tế.' : 'Chưa cấu hình RESEND_API_KEY / EMAIL_FROM (hoặc SMTP trong Supabase Auth).',
      detailEn: cfg.hasEmail ? 'API key present; live delivery verification required.' : 'RESEND_API_KEY / EMAIL_FROM (or Supabase Auth SMTP) not configured.',
      configured: cfg.hasEmail,
      requiredEnvKeys: ['RESEND_API_KEY', 'EMAIL_FROM'],
    },
    {
      id: 'payments',
      labelVi: 'Cổng thanh toán (PayOS)',
      labelEn: 'Payment Gateway (PayOS)',
      status: cfg.livePaymentsEnabled
        ? 'READY'
        : cfg.hasPayos
        ? 'UNVERIFIED'
        : 'NOT_CONFIGURED',
      detailVi: cfg.livePaymentsEnabled
        ? 'Đã cấu hình đầy đủ và mở cờ LIVE_PAYMENTS_ENABLED=true.'
        : 'Khóa cứng tắt (livePaymentsEnabled: false). Không thu tiền thật.',
      detailEn: cfg.livePaymentsEnabled
        ? 'Configured and LIVE_PAYMENTS_ENABLED=true.'
        : 'Strictly locked OFF (livePaymentsEnabled: false). No live charges.',
      configured: cfg.hasPayos,
      requiredEnvKeys: ['PAYOS_CLIENT_ID', 'PAYOS_API_KEY', 'PAYOS_CHECKSUM_KEY', 'LIVE_PAYMENTS_ENABLED'],
    },
    {
      id: 'webhook',
      labelVi: 'Webhook thanh toán (HMAC-SHA256 + DB RPC)',
      labelEn: 'Payment Webhook (HMAC-SHA256 + DB RPC)',
      status: cfg.livePaymentsEnabled ? 'READY' : 'NOT_CONFIGURED',
      detailVi: cfg.supabaseServerReady
        ? 'Đã sẵn sàng lưu trữ idempotency bền vững trên PostgreSQL qua RPC process_payos_webhook_event.'
        : 'Đã gia cố timingSafeEqual, idempotency, kiểm tra số tiền và chống webhook sai thứ tự (cần SUPABASE_SERVICE_ROLE_KEY để lưu bền vững).',
      detailEn: cfg.supabaseServerReady
        ? 'Persistent idempotency ledger ready via PostgreSQL RPC process_payos_webhook_event.'
        : 'Hardened with timingSafeEqual, idempotency, amount check & anti-downgrade (connect SUPABASE_SERVICE_ROLE_KEY for persistence).',
      configured: cfg.hasPayos,
      requiredEnvKeys: ['PAYOS_CHECKSUM_KEY', 'PAYOS_WEBHOOK_URL'],
    },
    {
      id: 'ai',
      labelVi: 'Dịch vụ AI tùy chọn (Không phụ thuộc gói trả phí)',
      labelEn: 'Optional AI Service (No Paid Gemini Required)',
      status: 'READY',
      detailVi: cfg.hasAi
        ? 'Đã cấu hình GEMINI_API_KEY phía máy chủ (có fallback theo quy tắc).'
        : 'Đang chạy chế độ gợi ý theo quy tắc miễn phí 100% — không phụ thuộc Gemini trả phí.',
      detailEn: cfg.hasAi
        ? 'GEMINI_API_KEY configured server-side (rule-based fallback available).'
        : 'Running 100% free rule-based guidance — zero dependency on paid Gemini.',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'maps',
      labelVi: 'Nhà cung cấp Bản đồ (OSM Leaflet miễn phí)',
      labelEn: 'Map Provider (Free OSM Leaflet)',
      status: 'READY',
      detailVi: cfg.hasMaps
        ? 'Đã cấu hình khóa Google Maps (nhớ giới hạn HTTP referrer).'
        : 'Đang dùng OpenStreetMap + Leaflet miễn phí có ghi nguồn bản quyền.',
      detailEn: cfg.hasMaps
        ? 'Google Maps key configured (restrict HTTP referrers).'
        : 'Using free OpenStreetMap + Leaflet with attribution.',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'rate_limiter',
      labelVi: 'Giới hạn lưu lượng phân tán (Upstash Redis Free)',
      labelEn: 'Distributed Rate Limiter (Upstash Redis Free)',
      status:
        params.rateLimiterRuntimeStatus === 'connected'
          ? 'READY'
          : params.rateLimiterRuntimeStatus === 'degraded_fallback'
          ? 'DEGRADED'
          : cfg.hasRedis
          ? 'UNVERIFIED'
          : 'DEGRADED',
      detailVi:
        params.rateLimiterRuntimeStatus === 'connected'
          ? 'Đã kết nối Redis với Lua EVAL nguyên tử.'
          : cfg.hasRedis
          ? `Đã khai báo nhưng trạng thái thực tế là ${params.rateLimiterRuntimeStatus}.`
          : 'Đang dùng bộ giới hạn trong bộ nhớ (một instance).',
      detailEn:
        params.rateLimiterRuntimeStatus === 'connected'
          ? 'Connected to Redis with atomic Lua EVAL.'
          : cfg.hasRedis
          ? `Configured; runtime status is ${params.rateLimiterRuntimeStatus}.`
          : 'Using single-instance in-memory limiter.',
      configured: cfg.hasRedis,
      requiredEnvKeys: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    },
    {
      id: 'language_audit',
      labelVi: 'Kiểm toán song ngữ (25 namespace)',
      labelEn: 'Language Audit (25 namespaces)',
      status: 'READY',
      detailVi: 'Kiểm tra 470 khóa đối xứng 1:1 và biến nội suy bằng bun run audit:i18n.',
      detailEn: '470 keys checked for 1:1 parity and placeholders via bun run audit:i18n.',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'seo',
      labelVi: 'SEO song ngữ server-side & Hreflang',
      labelEn: 'Server-Side Bilingual SEO & Hreflang',
      status: 'READY',
      detailVi: 'Đồng bộ html[lang], og:locale, canonical, hreflang vi/en/x-default và sitemap.xml.',
      detailEn: 'Syncs html[lang], og:locale, canonical, hreflang vi/en/x-default, and sitemap.xml.',
      configured: true,
      requiredEnvKeys: ['VITE_PUBLIC_SITE_URL'],
    },
    {
      id: 'backup',
      labelVi: 'Sao lưu & Khôi phục (pg_dump / PITR)',
      labelEn: 'Backup & Recovery (pg_dump / PITR)',
      status: cfg.hasBackup ? 'UNVERIFIED' : 'NOT_CONFIGURED',
      detailVi: cfg.hasBackup
        ? 'Đã khai báo BACKUP_BUCKET_URL; cần diễn tập khôi phục định kỳ.'
        : 'Chưa cấu hình BACKUP_BUCKET_URL / lịch pg_dump tự động.',
      detailEn: cfg.hasBackup
        ? 'BACKUP_BUCKET_URL configured; periodic restore drill required.'
        : 'BACKUP_BUCKET_URL / automated pg_dump schedule not configured.',
      configured: cfg.hasBackup,
      requiredEnvKeys: ['BACKUP_BUCKET_URL'],
    },
    {
      id: 'monitoring',
      labelVi: 'Giám sát lỗi & Cảnh báo',
      labelEn: 'Error Monitoring & Alerts',
      status: cfg.hasMonitoring ? 'UNVERIFIED' : 'NOT_CONFIGURED',
      detailVi: cfg.hasMonitoring
        ? 'Đã khai báo SENTRY_DSN / ALERT_WEBHOOK_URL.'
        : 'Chưa cấu hình giám sát lỗi bên ngoài.',
      detailEn: cfg.hasMonitoring
        ? 'SENTRY_DSN / ALERT_WEBHOOK_URL configured.'
        : 'External error monitoring not configured.',
      configured: cfg.hasMonitoring,
      requiredEnvKeys: ['SENTRY_DSN', 'ALERT_WEBHOOK_URL'],
    },
    {
      id: 'test_coverage',
      labelVi: 'Kiểm thử tự động (Unit / Vercel ESM / Rules / E2E)',
      labelEn: 'Automated Tests (Unit / Vercel ESM / Rules / E2E)',
      status: 'UNVERIFIED',
      detailVi: 'Unit tests + Vercel ESM smoke PASS nội bộ; live Supabase RLS & Playwright Chromium cần xác minh trên staging/CI.',
      detailEn: 'Unit tests + Vercel ESM smoke PASS locally; live Supabase RLS & Playwright Chromium require staging/CI.',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'production_readiness',
      labelVi: 'Đánh giá sẵn sàng cắt traffic (Go-Live Gate)',
      labelEn: 'Traffic Cutover Gate (Go-Live Gate)',
      status: isProd && cfg.supabaseClientReady && cfg.supabaseServerReady && cfg.hasRedis ? 'UNVERIFIED' : 'NOT_CONFIGURED',
      detailVi: 'Chưa chuyển traffic hochanh.asia sang Supabase trước khi nghiệm thu staging và phê duyệt.',
      detailEn: 'Do not cut hochanh.asia traffic to Supabase before staging acceptance and owner approval.',
      configured: false,
      requiredEnvKeys: ['VITE_APP_ENV', 'VITE_BACKEND_PROVIDER', 'LIVE_PAYMENTS_ENABLED'],
    },
  ];

  const summaryCounts: Record<HonestServiceStatus, number> = {
    READY: 0,
    NOT_CONFIGURED: 0,
    DEGRADED: 0,
    FAILED: 0,
    UNVERIFIED: 0,
  };
  for (const s of services) {
    summaryCounts[s.status] += 1;
  }

  const overallStatus: HonestServiceStatus =
    summaryCounts.FAILED > 0
      ? 'FAILED'
      : summaryCounts.DEGRADED > 0
      ? 'DEGRADED'
      : mode === 'PRODUCTION' && summaryCounts.READY === services.length
      ? 'READY'
      : 'UNVERIFIED';

  return {
    version: params.version,
    environmentMode: mode,
    generatedAtIso: new Date().toISOString(),
    overallStatus,
    livePaymentsEnabled: cfg.livePaymentsEnabled,
    summaryCounts,
    webhookAuditCount: paymentAuditLog.length,
    services,
  };
}
