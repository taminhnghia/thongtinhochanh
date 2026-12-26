import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import defaultFirebaseConfig from '../firebase-applet-config.json';
import { resolveAppEnvironment, validateEnvironmentConfig } from './utils/envConfig';

const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env || {};
export const APP_ENV = resolveAppEnvironment(metaEnv.VITE_APP_ENV);
export const ENV_VALIDATION_REPORT = validateEnvironmentConfig(metaEnv);

const hasFullFirebaseEnvOverride = ENV_VALIDATION_REPORT.firebaseOverrideActive;
export const IS_REAL_WRITE_LOCKED = ENV_VALIDATION_REPORT.writesLocked;
export const REAL_WRITE_LOCK_REASON = ENV_VALIDATION_REPORT.writeLockReason;

export const FIREBASE_CONFIG_SOURCE: 'env_override' | 'applet_config_json' | 'locked_missing_prod_env' =
  hasFullFirebaseEnvOverride
    ? 'env_override'
    : IS_REAL_WRITE_LOCKED
    ? 'locked_missing_prod_env'
    : 'applet_config_json';

// Strict project isolation: NEVER mix storageBucket/messagingSenderId across two Firebase projects.
const resolvedFirebaseConfig = hasFullFirebaseEnvOverride
  ? {
      apiKey: String(metaEnv.VITE_FIREBASE_API_KEY || '').trim(),
      authDomain: String(metaEnv.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
      projectId: String(metaEnv.VITE_FIREBASE_PROJECT_ID || '').trim(),
      storageBucket: String(metaEnv.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
      messagingSenderId: String(metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
      appId: String(metaEnv.VITE_FIREBASE_APP_ID || '').trim(),
      firestoreDatabaseId:
        String(metaEnv.VITE_FIREBASE_DATABASE_ID || '').trim() || '(default)',
    }
  : defaultFirebaseConfig;

export function assertRealWritesAllowed(): { ok: true } | { ok: false; code: string; message: string } {
  if (IS_REAL_WRITE_LOCKED) {
    return {
      ok: false,
      code: 'PRODUCTION_FIREBASE_CONFIG_REQUIRED',
      message:
        REAL_WRITE_LOCK_REASON ||
        'Môi trường production chưa cấu hình Firebase riêng — đã tạm khóa ghi dữ liệu thật để bảo vệ dữ liệu sandbox.',
    };
  }
  return { ok: true };
}

export const PRIMARY_SUPER_ADMIN_EMAIL = 'taminhnghia.com@gmail.com';
export const BOOTSTRAPPED_SUPER_ADMIN_EMAILS = [
  'taminhnghia.com@gmail.com',
  'tmn26101980@gmail.com',
];

export function isBootstrappedSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return BOOTSTRAPPED_SUPER_ADMIN_EMAILS.includes(email.toLowerCase());
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  return (
    code === 'unavailable' ||
    lower.includes('the client is offline') ||
    lower.includes('could not reach cloud firestore backend') ||
    lower.includes('failed to get document because the client is offline')
  );
}

const app = initializeApp(resolvedFirebaseConfig);

function createFirestoreInstance(): Firestore {
  const databaseId = resolvedFirebaseConfig.firestoreDatabaseId || '(default)';
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      databaseId
    );
  } catch {
    return getFirestore(app, databaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    authenticated: boolean;
    uidSuffix?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerIds?: string[];
  };
}

function maskUidSuffix(uid?: string | null): string | null {
  if (!uid) return null;
  return uid.length <= 6 ? '***' : `***${uid.slice(-6)}`;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const safeMessage = rawMessage.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted-email]');
  const errInfo: FirestoreErrorInfo = {
    error: safeMessage,
    authInfo: {
      authenticated: Boolean(auth.currentUser?.uid),
      uidSuffix: maskUidSuffix(auth.currentUser?.uid),
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerIds:
        auth.currentUser?.providerData?.map((provider) => provider.providerId).filter(Boolean) || [],
    },
    operationType,
    path,
  };
  // Never log email or full PII to browser console logs.
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (IS_REAL_WRITE_LOCKED) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
