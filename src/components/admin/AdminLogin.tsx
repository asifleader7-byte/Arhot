import { Lock, LogOut, ShieldAlert } from 'lucide-react';
import type { User } from 'firebase/auth';
import { NeonSpinner } from '../LoadingScreen';

interface AdminLoginProps {
  user: User | null;
  authLoading: boolean;
  isAuthorizedAdmin: boolean;
  loginError: string;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onReturnPublic: () => void;
}

export function AdminLogin({
  user,
  authLoading,
  isAuthorizedAdmin,
  loginError,
  onGoogleSignIn,
  onSignOut,
  onReturnPublic,
}: AdminLoginProps) {
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center p-6">
        <NeonSpinner label="Verifying administrator session..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative z-10 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full glass-panel rounded-2xl p-7 sm:p-9 six-neon-border six-neon-glow-active space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-white/8 border border-white/14 mb-4">
            {user && !isAuthorizedAdmin ? (
              <ShieldAlert className="w-6 h-6 text-[#E11D48]" />
            ) : (
              <Lock className="w-6 h-6 text-[#00F5FF]" />
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold six-neon-text">
            A.R.HOT🫦 Admin
          </h1>
          <p className="text-sm text-zinc-400">
            {user && !isAuthorizedAdmin
              ? 'This account does not have administrator access.'
              : 'Sign in with your verified administrator account to manage videos and site settings.'}
          </p>
        </div>

        {loginError && (
          <div className="rounded-xl bg-[#E11D48]/14 border border-[#E11D48]/40 p-3.5 text-xs sm:text-sm text-rose-200">
            {loginError}
          </div>
        )}

        {user && !isAuthorizedAdmin ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-xs text-zinc-300 space-y-1">
              <div className="text-zinc-500">Signed in as</div>
              <div className="font-medium text-white truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/14 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onGoogleSignIn}
            className="w-full h-12 neon-btn rounded-xl text-sm inline-flex items-center justify-center gap-2.5 cursor-pointer"
          >
            Continue with Google
          </button>
        )}

        <div className="pt-4 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={onReturnPublic}
            className="text-xs text-zinc-400 hover:text-[#00F5FF] transition-colors cursor-pointer"
          >
            Return to Public Website
          </button>
        </div>
      </div>
    </div>
  );
}
