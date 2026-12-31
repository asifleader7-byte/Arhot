import {
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import { BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';
import { NeonSpinner } from '../LoadingScreen';

interface AdminLoginProps {
  user: User | null;
  authLoading: boolean;
  isAuthorizedAdmin: boolean;
  loginError: string;
  onGoogleSignIn: () => void;
  onEmailPasswordAuth: (
    email: string,
    password: string,
    mode: 'login' | 'register'
  ) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshAuth: () => Promise<void>;
  onSignOut: () => void;
  onReturnPublic: () => void;
}

export function AdminLogin({
  user,
  authLoading,
  isAuthorizedAdmin,
  loginError,
  onGoogleSignIn,
  onEmailPasswordAuth,
  onResetPassword,
  onResendVerification,
  onRefreshAuth,
  onSignOut,
  onReturnPublic,
}: AdminLoginProps) {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(BOOTSTRAP_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [formError, setFormError] = useState('');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center p-6">
        <NeonSpinner label="অ্যাডমিন সেশন যাচাই হচ্ছে..." />
      </div>
    );
  }

  const isUnverifiedAdminEmail =
    Boolean(user) &&
    !user?.emailVerified &&
    user?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setInfoMsg('');
    const normalized = email.trim().toLowerCase();
    if (normalized !== BOOTSTRAP_ADMIN_EMAIL) {
      setFormError('শুধুমাত্র নির্ধারিত অ্যাডমিন জিমেইল দিয়ে এখানে প্রবেশ করা যাবে।');
      return;
    }
    if (password.length < 6) {
      setFormError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    setBusy(true);
    try {
      await onEmailPasswordAuth(normalized, password, mode);
      if (mode === 'register') {
        setInfoMsg(
          'অ্যাডমিন অ্যাকাউন্ট তৈরি হয়েছে! আপনার জিমেইলে ভেরিফিকেশন লিঙ্ক পাঠানো হয়েছে—ভেরিফাই করে রিফ্রেশ দিন।'
        );
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'লগইন সম্পন্ন হয়নি।');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setFormError('');
    setInfoMsg('');
    setBusy(true);
    try {
      await onResetPassword(email.trim().toLowerCase());
      setInfoMsg('আপনার জিমেইলে পাসওয়ার্ড রিসেট লিঙ্ক পাঠানো হয়েছে।');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'রিসেট লিঙ্ক পাঠানো যায়নি।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative z-10 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full glass-panel rounded-2xl p-7 sm:p-9 six-neon-border six-neon-glow-active space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-white/8 border border-white/14 mb-4">
            {isUnverifiedAdminEmail ? (
              <MailCheck className="w-6 h-6 text-[#F5C451]" />
            ) : user && !isAuthorizedAdmin ? (
              <ShieldAlert className="w-6 h-6 text-[#E11D48]" />
            ) : (
              <Lock className="w-6 h-6 text-[#00F5FF]" />
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold six-neon-text">
            A.R.HOT🫦 অ্যাডমিন
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {isUnverifiedAdminEmail
              ? 'অ্যাডমিন প্যানেল আনলক করতে আপনার জিমেইলে পাঠানো ভেরিফিকেশন লিঙ্কে ক্লিক করুন।'
              : user && !isAuthorizedAdmin
              ? 'এই অ্যাকাউন্টটির অ্যাডমিন অনুমতি নেই। সাধারণ ইউজাররা এখান থেকে লগইন করতে পারবেন না।'
              : 'শুধুমাত্র নির্ধারিত অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।'}
          </p>
        </div>

        {(loginError || formError) && (
          <div className="rounded-xl bg-[#E11D48]/14 border border-[#E11D48]/40 p-3.5 text-xs sm:text-sm text-rose-200">
            {formError || loginError}
          </div>
        )}

        {infoMsg && (
          <div className="rounded-xl bg-[#00F5FF]/12 border border-[#00F5FF]/40 p-3.5 text-xs sm:text-sm text-cyan-100">
            {infoMsg}
          </div>
        )}

        {isUnverifiedAdminEmail ? (
          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setFormError('');
                try {
                  await onRefreshAuth();
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full h-12 neon-btn rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              আমি ভেরিফাই করেছি, রিফ্রেশ করুন
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onResendVerification();
                  setInfoMsg('আবার ভেরিফিকেশন ইমেইল পাঠানো হয়েছে। ইনবক্স/স্প্যাম চেক করুন।');
                } catch (err) {
                  setFormError(err instanceof Error ? err.message : 'পাঠানো যায়নি।');
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/16 border border-white/14 text-sm text-white cursor-pointer"
            >
              আবার ভেরিফিকেশন ইমেইল পাঠান
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-10 rounded-xl text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              লগআউট
            </button>
          </div>
        ) : user && !isAuthorizedAdmin ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-xs text-zinc-300 space-y-1">
              <div className="text-zinc-500">বর্তমান অ্যাকাউন্ট</div>
              <div className="font-medium text-white truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/14 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              লগআউট করুন
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="w-full h-12 neon-btn rounded-xl text-sm inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              Google দিয়ে অ্যাডমিন লগইন (প্রস্তাবিত)
            </button>

            <button
              type="button"
              onClick={() => {
                setShowPasswordForm((prev) => !prev);
                setFormError('');
                setInfoMsg('');
              }}
              className="w-full h-11 rounded-xl bg-white/8 hover:bg-white/14 border border-white/14 text-sm text-zinc-200 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#F5C451]" />
              {showPasswordForm ? 'পাসওয়ার্ড ফর্ম বন্ধ করুন' : 'ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ'}
            </button>

            {showPasswordForm && (
              <form
                onSubmit={handlePasswordSubmit}
                className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3"
              >
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                      mode === 'login' ? 'neon-btn' : 'text-zinc-300'
                    }`}
                  >
                    লগইন
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                      mode === 'register' ? 'neon-btn' : 'text-zinc-300'
                    }`}
                  >
                    পাসওয়ার্ড সেট করুন
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">অ্যাডমিন জিমেইল</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">পাসওয়ার্ড</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="কমপক্ষে ৬ অক্ষর"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/6 border border-white/14 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00F5FF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#00F5FF]/20 hover:bg-[#00F5FF]/32 border border-[#00F5FF]/50 text-sm font-semibold text-[#00F5FF] cursor-pointer disabled:opacity-60"
                >
                  {busy
                    ? 'অপেক্ষা করুন...'
                    : mode === 'register'
                    ? 'অ্যাডমিন পাসওয়ার্ড তৈরি করুন'
                    : 'লগইন করুন'}
                </button>

                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleReset()}
                    className="w-full text-center text-xs text-zinc-400 hover:text-[#F5C451] pt-1 cursor-pointer"
                  >
                    পাসওয়ার্ড ভুলে গেছেন? রিসেট লিঙ্ক পাঠান
                  </button>
                )}

                <p className="text-[11px] text-zinc-500 leading-relaxed pt-1">
                  * পাসওয়ার্ড লগইন ব্যবহার করতে Firebase Console → Authentication → Sign-in method →{' '}
                  <span className="text-zinc-300">Email/Password</span> চালু থাকতে হবে।
                </p>
              </form>
            )}
          </div>
        )}

        <div className="pt-4 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={onReturnPublic}
            className="text-xs text-zinc-400 hover:text-[#00F5FF] transition-colors cursor-pointer"
          >
            মূল ওয়েবসাইটে ফিরে যান
          </button>
        </div>
      </div>
    </div>
  );
}
