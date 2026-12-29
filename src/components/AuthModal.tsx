import { CheckCircle2, KeyRound, Loader2, LogIn, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  requestPasswordResetSupabase,
  resolveSupabaseConfigStatus,
  signInWithEmail,
  signInWithGoogleSupabase,
  signUpWithEmail,
} from '../supabase';

export type AuthModalMode = 'signin' | 'signup' | 'forgot';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onLegacyGoogleSignIn: () => Promise<void>;
  onAuthSuccess?: () => void;
}

export default function AuthModal({
  open,
  onClose,
  onLegacyGoogleSignIn,
  onAuthSuccess,
}: AuthModalProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const supaStatus = resolveSupabaseConfigStatus();
  const usingSupabase = supaStatus.provider === 'supabase' && supaStatus.configured;

  const [mode, setMode] = useState<AuthModalMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!usingSupabase) {
      setError(
        isEn
          ? 'Email/password auth activates once Supabase Auth is configured. Use Google sign-in below for legacy Firebase fallback.'
          : 'Đăng nhập Email/Mật khẩu sẽ hoạt động khi cấu hình Supabase Auth. Hiện tại bạn có thể dùng Google (dự phòng Firebase cũ) bên dưới.'
      );
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithEmail({ email, password, locale: lang });
        if (!res.ok) setError(res.message);
        else {
          onAuthSuccess?.();
          onClose();
        }
      } else if (mode === 'signup') {
        if (password !== confirmPassword) {
          setError(isEn ? 'Passwords do not match.' : 'Mật khẩu xác nhận không khớp.');
          return;
        }
        const res = await signUpWithEmail({ email, password, displayName, locale: lang });
        if (!res.ok) setError(res.message);
        else {
          setNotice(res.message);
          if (!res.data?.needsEmailVerification) {
            onAuthSuccess?.();
            onClose();
          }
        }
      } else {
        const res = await requestPasswordResetSupabase(email, lang);
        if (!res.ok) setError(res.message);
        else setNotice(res.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (usingSupabase) {
        const res = await signInWithGoogleSupabase(lang);
        if (!res.ok) setError(res.message);
        else setNotice(res.message);
      } else {
        await onLegacyGoogleSignIn();
        onAuthSuccess?.();
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0B3B8C] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              {usingSupabase
                ? isEn
                  ? `Supabase Auth (${supaStatus.regionHint})`
                  : `Supabase Auth (${supaStatus.regionHint})`
                : isEn
                ? 'Legacy Firebase Auth Fallback'
                : 'Dự phòng Firebase Auth cũ'}
            </p>
            <h2 id="auth-modal-title" className="font-serif text-xl font-bold text-[#0F172A] mt-0.5">
              {mode === 'signin'
                ? isEn
                  ? 'Sign in to Hoc Hanh Asia'
                  : 'Đăng nhập Học Hành Asia'
                : mode === 'signup'
                ? isEn
                  ? 'Create Learner Account'
                  : 'Đăng ký tài khoản học viên'
                : isEn
                ? 'Reset Password'
                : 'Quên mật khẩu'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Đóng'}
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#F1F5F9] rounded-lg text-xs font-medium">
            {([
              ['signin', isEn ? 'Sign in' : 'Đăng nhập'],
              ['signup', isEn ? 'Sign up' : 'Đăng ký'],
              ['forgot', isEn ? 'Reset' : 'Quên MK'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setError('');
                  setNotice('');
                }}
                className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                  mode === key
                    ? 'bg-white text-[#0B3B8C] font-semibold shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn ? 'Full name' : 'Họ và tên'}
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={isEn ? 'Nguyen Van A' : 'Nguyễn Văn A'}
                  className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@domain.com"
                  className="w-full h-10 pl-9 pr-3 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn ? 'Password' : 'Mật khẩu'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={mode === 'signup' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? (isEn ? 'At least 8 characters' : 'Tối thiểu 8 ký tự') : '••••••••'}
                    className="w-full h-10 pl-9 pr-3 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                  />
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn ? 'Confirm password' : 'Xác nhận mật khẩu'}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 bg-[#0B3B8C] hover:bg-[#DC2626] disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'signin' ? (
                <LogIn className="w-4 h-4" />
              ) : mode === 'signup' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              {mode === 'signin'
                ? isEn
                  ? 'Sign in'
                  : 'Đăng nhập'
                : mode === 'signup'
                ? isEn
                  ? 'Create account'
                  : 'Tạo tài khoản'
                : isEn
                ? 'Send reset link'
                : 'Gửi liên kết đặt lại'}
            </button>
          </form>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E2E8F0]" />
            </div>
            <div className="relative flex justify-center text-[11px] text-[#64748B]">
              <span className="bg-white px-2">{isEn ? 'or continue with' : 'hoặc tiếp tục với'}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="w-full h-10 border border-[#CBD5E1] hover:border-[#0B3B8C] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isEn ? 'Continue with Google' : 'Tiếp tục với Google'}
          </button>

          <p className="text-[11px] text-[#64748B] leading-relaxed text-center">
            {isEn
              ? 'New accounts default to the Learner role. Admin/Partner privileges require server-side verification.'
              : 'Tài khoản mới mặc định có vai trò Học viên. Quyền Quản trị/Đối tác chỉ cấp sau khi xác minh phía máy chủ.'}
          </p>
        </div>
      </div>
    </div>
  );
}
