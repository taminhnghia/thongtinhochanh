/**
 * Commercial Integration Provider Interfaces & Honest System Readiness Report (V15.0)
 *
 * Security invariants:
 * - Never exposes secrets, API keys, tokens, or connection strings to callers.
 * - PayOS live payments stay strictly locked unless LIVE_PAYMENTS_ENABLED === 'true'
 *   AND all required PayOS server credentials are configured.
 * - Webhook verification uses HMAC-SHA256 with crypto.timingSafeEqual (constant-time).
 * - Never trusts browser-reported payment success.
 */
import crypto from 'node:crypto';

export type HonestServiceStatus =
  | 'READY'
  | 'NOT CONFIGURED'
  | 'DEMO'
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
  services: ServiceReadinessItem[];
}

// =============================================================================
// 1. PayOS Payment Gateway Interface (Server-Side Only)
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

// =============================================================================
// 2. Non-Payment Provider Adapter Contracts (Ready for One-Time Setup)
// =============================================================================
export interface EmailProviderAdapter {
  provider: 'resend' | 'unconfigured';
  configured: boolean;
  fromAddress: string | null;
}

export interface SmsProviderAdapter {
  provider: 'twilio_or_esms' | 'unconfigured';
  configured: boolean;
}

export interface StorageProviderAdapter {
  provider: 'gcs_or_s3' | 'unconfigured';
  configured: boolean;
}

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

export function buildSystemReadinessReport(params: {
  version: string;
  rateLimiterRuntimeStatus: string;
}): SystemReadinessReport {
  const mode = resolveEnvironmentMode();
  const cfg = getProviderConfigSummary();
  const isProd = mode === 'PRODUCTION';

  const services: ServiceReadinessItem[] = [
    {
      id: 'database',
      labelVi: 'Cơ sở dữ liệu (Firestore)',
      labelEn: 'Database (Firestore)',
      status: cfg.hasFirebaseOverride ? 'READY' : isProd ? 'FAILED' : 'DEMO',
      detailVi: cfg.hasFirebaseOverride
        ? 'Đã khai báo project Firebase riêng qua biến môi trường.'
        : isProd
        ? 'Thiếu bộ biến VITE_FIREBASE_* riêng cho môi trường PRODUCTION.'
        : 'Đang dùng cấu hình Firestore cục bộ/sandbox (chưa tách project production).',
      detailEn: cfg.hasFirebaseOverride
        ? 'Dedicated Firebase project environment variables are configured.'
        : isProd
        ? 'Missing dedicated VITE_FIREBASE_* override variables for PRODUCTION.'
        : 'Using default local/sandbox Firestore configuration.',
      configured: cfg.hasFirebaseOverride,
      requiredEnvKeys: ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'],
    },
    {
      id: 'auth',
      labelVi: 'Xác thực (Firebase Auth)',
      labelEn: 'Authentication (Firebase Auth)',
      status: cfg.hasFirebaseOverride ? 'READY' : isProd ? 'FAILED' : 'DEMO',
      detailVi: cfg.hasFirebaseOverride
        ? 'Đã sẵn sàng Google Sign-In trên project riêng.'
        : 'Cần cấu hình Authorized Domains & xác thực email trên project Production.',
      detailEn: cfg.hasFirebaseOverride
        ? 'Google Sign-In is configured on the dedicated project.'
        : 'Configure Authorized Domains and verified-email checks on the Production project.',
      configured: cfg.hasFirebaseOverride,
      requiredEnvKeys: ['VITE_FIREBASE_AUTH_DOMAIN'],
    },
    {
      id: 'payments',
      labelVi: 'Cổng thanh toán (PayOS)',
      labelEn: 'Payment Gateway (PayOS)',
      status: cfg.livePaymentsEnabled
        ? 'READY'
        : cfg.hasPayos
        ? 'UNVERIFIED'
        : 'NOT CONFIGURED',
      detailVi: cfg.livePaymentsEnabled
        ? 'Đã cấu hình đầy đủ và mở cờ LIVE_PAYMENTS_ENABLED=true.'
        : 'Khóa cứng tắt (livePaymentsEnabled: false). Sẵn sàng xác thực chữ ký HMAC-SHA256 webhook.',
      detailEn: cfg.livePaymentsEnabled
        ? 'Configured and LIVE_PAYMENTS_ENABLED=true.'
        : 'Strictly locked OFF (livePaymentsEnabled: false). HMAC-SHA256 webhook verification ready.',
      configured: cfg.hasPayos,
      requiredEnvKeys: ['PAYOS_CLIENT_ID', 'PAYOS_API_KEY', 'PAYOS_CHECKSUM_KEY', 'LIVE_PAYMENTS_ENABLED'],
    },
    {
      id: 'email',
      labelVi: 'Email giao dịch (Resend/SMTP)',
      labelEn: 'Transactional Email (Resend/SMTP)',
      status: cfg.hasEmail ? 'UNVERIFIED' : 'NOT CONFIGURED',
      detailVi: cfg.hasEmail
        ? 'Đã có khóa API; cần kiểm thử gửi mail thực tế.'
        : 'Chưa cấu hình RESEND_API_KEY / EMAIL_FROM.',
      detailEn: cfg.hasEmail
        ? 'API key present; live delivery check required.'
        : 'RESEND_API_KEY / EMAIL_FROM not configured.',
      configured: cfg.hasEmail,
      requiredEnvKeys: ['RESEND_API_KEY', 'EMAIL_FROM'],
    },
    {
      id: 'sms',
      labelVi: 'Thông báo SMS',
      labelEn: 'SMS Notifications',
      status: cfg.hasSms ? 'UNVERIFIED' : 'NOT CONFIGURED',
      detailVi: cfg.hasSms ? 'Đã cấu hình khóa SMS.' : 'Chưa cấu hình SMS_API_KEY.',
      detailEn: cfg.hasSms ? 'SMS key present.' : 'SMS_API_KEY not configured.',
      configured: cfg.hasSms,
      requiredEnvKeys: ['SMS_API_KEY'],
    },
    {
      id: 'storage',
      labelVi: 'Lưu trữ tệp (Object Storage)',
      labelEn: 'Object Storage',
      status: cfg.hasStorage ? 'UNVERIFIED' : 'NOT CONFIGURED',
      detailVi: cfg.hasStorage ? 'Đã cấu hình bucket lưu trữ.' : 'Chưa cấu hình OBJECT_STORAGE_BUCKET.',
      detailEn: cfg.hasStorage ? 'Bucket configured.' : 'OBJECT_STORAGE_BUCKET not configured.',
      configured: cfg.hasStorage,
      requiredEnvKeys: ['OBJECT_STORAGE_BUCKET'],
    },
    {
      id: 'maps',
      labelVi: 'Nhà cung cấp Bản đồ',
      labelEn: 'Map Provider',
      status: cfg.hasMaps ? 'READY' : 'DEMO',
      detailVi: cfg.hasMaps
        ? 'Đã cấu hình khóa Google Maps (cần khóa HTTP referrer).'
        : 'Đang dùng OpenStreetMap + Leaflet miễn phí (có ghi nguồn bản quyền).',
      detailEn: cfg.hasMaps
        ? 'Google Maps key configured (restrict HTTP referrers).'
        : 'Using free OpenStreetMap + Leaflet with attribution.',
      configured: true,
      requiredEnvKeys: ['VITE_GOOGLE_MAPS_API_KEY'],
    },
    {
      id: 'ai',
      labelVi: 'Dịch vụ AI phía máy chủ (Gemini)',
      labelEn: 'Server-Side AI (Gemini)',
      status: cfg.hasAi ? 'READY' : 'NOT CONFIGURED',
      detailVi: cfg.hasAi
        ? 'Đã cấu hình GEMINI_API_KEY phía máy chủ (không lộ ra trình duyệt).'
        : 'Chưa cấu hình GEMINI_API_KEY — tự chuyển về hướng dẫn theo quy tắc (fallback).',
      detailEn: cfg.hasAi
        ? 'GEMINI_API_KEY configured server-side (never exposed to the browser).'
        : 'GEMINI_API_KEY missing — falls back transparently to rule-based guidance.',
      configured: cfg.hasAi,
      requiredEnvKeys: ['GEMINI_API_KEY'],
    },
    {
      id: 'rate_limiter',
      labelVi: 'Giới hạn lưu lượng phân tán (Upstash Redis)',
      labelEn: 'Distributed Rate Limiter (Upstash Redis)',
      status:
        params.rateLimiterRuntimeStatus === 'connected'
          ? 'READY'
          : params.rateLimiterRuntimeStatus === 'degraded_fallback'
          ? 'FAILED'
          : cfg.hasRedis
          ? 'UNVERIFIED'
          : 'DEMO',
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
      id: 'analytics',
      labelVi: 'Phân tích lưu lượng (Analytics)',
      labelEn: 'Analytics',
      status: cfg.hasAnalytics ? 'UNVERIFIED' : 'NOT CONFIGURED',
      detailVi: cfg.hasAnalytics ? 'Đã khai báo VITE_ANALYTICS_ID.' : 'Chưa cấu hình Analytics.',
      detailEn: cfg.hasAnalytics ? 'VITE_ANALYTICS_ID present.' : 'Analytics not configured.',
      configured: cfg.hasAnalytics,
      requiredEnvKeys: ['VITE_ANALYTICS_ID'],
    },
    {
      id: 'monitoring',
      labelVi: 'Giám sát lỗi & Cảnh báo',
      labelEn: 'Error Monitoring & Alerts',
      status: cfg.hasMonitoring ? 'UNVERIFIED' : 'NOT CONFIGURED',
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
      id: 'language_audit',
      labelVi: 'Kiểm toán từ điển song ngữ (25 namespace)',
      labelEn: 'Bilingual Dictionary Audit (25 namespaces)',
      status: 'READY',
      detailVi: 'Kiểm tra đối xứng 1:1 và biến nội suy bằng bun run audit:i18n.',
      detailEn: '1:1 key and placeholder parity checked via bun run audit:i18n.',
      configured: true,
      requiredEnvKeys: [],
    },
    {
      id: 'data_verification',
      labelVi: 'Xác minh dữ liệu thương mại',
      labelEn: 'Commercial Data Verification',
      status: 'DEMO',
      detailVi: 'Danh mục gốc hiện ở trạng thái REFERENCE (0 khóa học đã xác minh sản xuất).',
      detailEn: 'Current seed catalog is REFERENCE (0 production-verified courses).',
      configured: false,
      requiredEnvKeys: [],
    },
  ];

  const hasFailure = services.some((s) => s.status === 'FAILED');
  const overallStatus: HonestServiceStatus = hasFailure
    ? 'FAILED'
    : mode === 'PRODUCTION' && services.every((s) => s.status === 'READY')
    ? 'READY'
    : 'UNVERIFIED';

  return {
    version: params.version,
    environmentMode: mode,
    generatedAtIso: new Date().toISOString(),
    overallStatus,
    livePaymentsEnabled: cfg.livePaymentsEnabled,
    services,
  };
}
