import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import {
  logoutCurrentUser,
  signInAdminWithEmail,
  signInAdminWithGoogle,
} from '../../lib/dataService';
import { BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';

interface AdminLoginProps {
  currentUserEmail?: string | null;
  onSuccess: () => void;
  onBackHome: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  currentUserEmail,
  onSuccess,
  onBackHome,
}) => {
  const [email, setEmail] = useState(BOOTSTRAP_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInAdminWithGoogle();
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInAdminWithEmail(email, password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[82svh] items-center justify-center px-4 py-12">
      <div className="glass-surface-strong w-full max-w-md rounded-3xl p-7 sm:p-8">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#65316B] hover:text-[#E11D74]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to ARHOT
        </button>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF7A18] via-[#FF3D8D] to-[#7C3AED] text-white shadow-md">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#2D0A31]">
              Admin Access
            </h1>
            <p className="text-xs text-[#65316B]">Restricted to verified administrators</p>
          </div>
        </div>

        {currentUserEmail && currentUserEmail.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            Currently signed in as <strong>{currentUserEmail}</strong>, which does not have
            admin access. Sign out and continue with the authorized admin account.
            <button
              type="button"
              onClick={() => void logoutCurrentUser()}
              className="mt-2 block font-bold underline"
            >
              Sign out current account
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogle()}
          className="btn-neon-primary mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:opacity-60"
        >
          <Lock className="h-4 w-4" />
          <span>{loading ? 'Checking...' : 'Continue with Google (Verified)'}</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase text-[#8C5A92]">
          <span className="h-px flex-1 bg-[#7C3AED]/15" />
          <span>Or email</span>
          <span className="h-px flex-1 bg-[#7C3AED]/15" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3.5">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin email"
            className="input-glass"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="input-glass"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="btn-glass-outline w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60"
          >
            Sign in with Email
          </button>
        </form>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
