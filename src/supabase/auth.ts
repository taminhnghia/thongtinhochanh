import type { User as SupabaseUser } from '@supabase/supabase-js';
import type { AppAuthUser } from '../types/auth';
import { getSupabaseClient } from './client';

export interface AuthActionResult<T = unknown> {
  ok: boolean;
  data?: T;
  errorCode?: string;
  message: string;
}

export function mapSupabaseUser(user: SupabaseUser | null): AppAuthUser | null {
  if (!user) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  return {
    uid: user.id,
    email: String(user.email || '').toLowerCase(),
    displayName: String(
      meta.full_name || meta.display_name || user.email?.split('@')[0] || 'Học viên'
    ).slice(0, 120),
    photoURL: typeof meta.avatar_url === 'string' ? meta.avatar_url : undefined,
    emailVerified: Boolean(user.email_confirmed_at),
    provider: 'supabase',
    isAnonymous: Boolean(user.is_anonymous),
  };
}

function getSafeRedirectUrl(path = '/'): string {
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  displayName: string;
  locale?: 'vi' | 'en';
}): Promise<AuthActionResult<{ user: AppAuthUser | null; needsEmailVerification: boolean }>> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      message:
        params.locale === 'en'
          ? 'Supabase Auth is not configured yet.'
          : 'Supabase Auth chưa được cấu hình biến môi trường.',
    };
  }
  const email = params.email.trim().toLowerCase();
  const displayName = params.displayName.trim().slice(0, 120);
  if (!email || !email.includes('@')) {
    return {
      ok: false,
      errorCode: 'INVALID_EMAIL',
      message: params.locale === 'en' ? 'Please enter a valid email address.' : 'Vui lòng nhập email hợp lệ.',
    };
  }
  if (params.password.length < 8) {
    return {
      ok: false,
      errorCode: 'WEAK_PASSWORD',
      message:
        params.locale === 'en'
          ? 'Password must be at least 8 characters.'
          : 'Mật khẩu cần ít nhất 8 ký tự.',
    };
  }

  const { data, error } = await client.auth.signUp({
    email,
    password: params.password,
    options: {
      data: { full_name: displayName || email.split('@')[0] },
      emailRedirectTo: getSafeRedirectUrl('/'),
    },
  });
  if (error) {
    return { ok: false, errorCode: error.name || 'SIGNUP_FAILED', message: error.message };
  }
  return {
    ok: true,
    data: {
      user: mapSupabaseUser(data.user),
      needsEmailVerification: !data.session,
    },
    message:
      params.locale === 'en'
        ? 'Account created. Please verify your email before accessing protected features.'
        : 'Đã tạo tài khoản. Vui lòng xác minh email trước khi dùng các quyền bảo vệ.',
  };
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
  locale?: 'vi' | 'en';
}): Promise<AuthActionResult<{ user: AppAuthUser | null }>> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      message:
        params.locale === 'en'
          ? 'Supabase Auth is not configured yet.'
          : 'Supabase Auth chưa được cấu hình biến môi trường.',
    };
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: params.email.trim().toLowerCase(),
    password: params.password,
  });
  if (error) {
    return { ok: false, errorCode: error.name || 'SIGNIN_FAILED', message: error.message };
  }
  return {
    ok: true,
    data: { user: mapSupabaseUser(data.user) },
    message: params.locale === 'en' ? 'Signed in successfully.' : 'Đăng nhập thành công.',
  };
}

export async function signInWithGoogleSupabase(locale: 'vi' | 'en' = 'vi'): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      message: locale === 'en' ? 'Supabase Auth is not configured yet.' : 'Supabase Auth chưa được cấu hình.',
    };
  }
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: getSafeRedirectUrl('/') },
  });
  if (error) {
    return { ok: false, errorCode: error.name || 'OAUTH_FAILED', message: error.message };
  }
  return {
    ok: true,
    message: locale === 'en' ? 'Redirecting to Google sign-in...' : 'Đang chuyển tới đăng nhập Google...',
  };
}

export async function requestPasswordResetSupabase(
  email: string,
  locale: 'vi' | 'en' = 'vi'
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      message: locale === 'en' ? 'Supabase Auth is not configured yet.' : 'Supabase Auth chưa được cấu hình.',
    };
  }
  const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: getSafeRedirectUrl('/?reset=1'),
  });
  if (error) {
    return { ok: false, errorCode: error.name || 'RESET_FAILED', message: error.message };
  }
  return {
    ok: true,
    message:
      locale === 'en'
        ? 'If this email exists, a password reset link has been sent.'
        : 'Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi.',
  };
}

export async function updatePasswordSupabase(
  newPassword: string,
  locale: 'vi' | 'en' = 'vi'
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      message: locale === 'en' ? 'Supabase Auth is not configured yet.' : 'Supabase Auth chưa được cấu hình.',
    };
  }
  if (newPassword.length < 8) {
    return {
      ok: false,
      errorCode: 'WEAK_PASSWORD',
      message: locale === 'en' ? 'Password must be at least 8 characters.' : 'Mật khẩu cần ít nhất 8 ký tự.',
    };
  }
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, errorCode: error.name || 'UPDATE_PASSWORD_FAILED', message: error.message };
  }
  return {
    ok: true,
    message: locale === 'en' ? 'Password updated successfully.' : 'Đã cập nhật mật khẩu thành công.',
  };
}

export async function signOutSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}

export function onSupabaseAuthChange(
  cb: (user: AppAuthUser | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    cb(null);
    return () => {};
  }
  let active = true;
  client.auth.getUser().then(({ data }) => {
    if (active) cb(mapSupabaseUser(data.user));
  });
  const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
    if (active) cb(mapSupabaseUser(session?.user || null));
  });
  return () => {
    active = false;
    sub.subscription.unsubscribe();
  };
}
