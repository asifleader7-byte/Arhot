import React, { useState } from 'react';
import { ArrowLeft, Globe, Lock, MailCheck, ShieldCheck } from 'lucide-react';
import type { Language } from '../../types';
import { toAdminError } from '../../lib/adminErrors';
import {
  logoutCurrentUser,
  sendAdminVerificationEmail,
  signInAdminWithEmail,
  signInAdminWithGoogle,
} from '../../lib/dataService';
import { auth, BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';
import { tr } from '../../lib/i18n';

interface AdminLoginProps {
  lang: Language;
  onToggleLang: () => void;
  currentUserEmail?: string | null;
  onSuccess: () => void;
  onBackHome: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  lang,
  onToggleLang,
  currentUserEmail,
  onSuccess,
  onBackHome,
}) => {
  const [email, setEmail] = useState(BOOTSTRAP_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const isUnverifiedAdminEmail =
    Boolean(auth.currentUser) &&
    auth.currentUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL &&
    !auth.currentUser?.emailVerified;

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await signInAdminWithGoogle();
      onSuccess();
    } catch (err) {
      setError(toAdminError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const user = await signInAdminWithEmail(email, password);
      if (!user.emailVerified) {
        setError(
          tr(
            lang,
            'Your email is not verified yet. Send a verification email below or sign in with Google (auto-verified).',
            'আপনার ইমেইলটি এখনো ভেরিফাই করা হয়নি। নিচের বাটন থেকে ভেরিফিকেশন ইমেইল পাঠান অথবা "Google দিয়ে লগইন" করুন (স্বয়ংক্রিয়ভাবে ভেরিফায়েড থাকে)।'
          )
        );
        return;
      }
      onSuccess();
    } catch (err) {
      setError(toAdminError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleSendVerify = async () => {
    setSendingVerify(true);
    setError('');
    setNotice('');
    try {
      await sendAdminVerificationEmail();
      setNotice(
        tr(
          lang,
          'Verification link sent to your Gmail. Confirm it and sign in again.',
          'ভেরিফিকেশন লিংক আপনার জিমেইলে পাঠানো হয়েছে। ইমেইল কনফার্ম করে আবার লগইন করুন।'
        )
      );
    } catch (err) {
      setError(toAdminError(err, lang));
    } finally {
      setSendingVerify(false);
    }
  };

  return (
    <div className="flex min-h-[82svh] items-center justify-center px-4 py-12">
      <div className="glass-surface-strong w-full max-w-md rounded-3xl p-7 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#65316B] hover:text-[#E11D74]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {tr(lang, 'Back to ARHOT Home', 'ARHOT হোমপেজে ফিরুন')}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C3AED]/20 bg-white/80 px-2.5 py-1.5 text-xs font-bold text-[#4A1252] hover:bg-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF7A18] via-[#FF3D8D] to-[#7C3AED] text-white shadow-md">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#2D0A31]">
              {tr(lang, 'Admin Login', 'অ্যাডমিন লগইন')}
            </h1>
            <p className="text-xs text-[#65316B]">
              {tr(lang, 'Restricted to authorized administrator', 'শুধুমাত্র অনুমোদিত অ্যাডমিনের জন্য সংরক্ষিত')}
            </p>
          </div>
        </div>

        {currentUserEmail && currentUserEmail.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            {tr(
              lang,
              `Currently signed in as ${currentUserEmail}, which does not have admin access.`,
              `বর্তমানে ${currentUserEmail} দিয়ে লগইন করা আছে, যার অ্যাডমিন অনুমতি নেই।`
            )}
            <button
              type="button"
              onClick={() => void logoutCurrentUser()}
              className="mt-2 block font-bold underline"
            >
              {tr(lang, 'Sign out of current account', 'বর্তমান অ্যাকাউন্ট থেকে লগআউট করুন')}
            </button>
          </div>
        )}

        {isUnverifiedAdminEmail && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            {tr(
              lang,
              `${currentUserEmail} is not verified yet. Verify below or sign in with Google.`,
              `${currentUserEmail} ইমেইলটি এখনো ভেরিফাই করা হয়নি। নিচে ক্লিক করুন অথবা Google দিয়ে লগইন করুন।`
            )}
            <button
              type="button"
              disabled={sendingVerify}
              onClick={() => void handleSendVerify()}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              <MailCheck className="h-3.5 w-3.5" />
              {sendingVerify
                ? tr(lang, 'Sending...', 'পাঠানো হচ্ছে...')
                : tr(lang, 'Send Verification Email', 'ভেরিফিকেশন ইমেইল পাঠান')}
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
          <span>
            {loading
              ? tr(lang, 'Checking...', 'যাচাই হচ্ছে...')
              : tr(lang, 'Sign in with Google (Recommended)', 'Google দিয়ে লগইন করুন (সবচেয়ে নিরাপদ)')}
          </span>
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase text-[#8C5A92]">
          <span className="h-px flex-1 bg-[#7C3AED]/15" />
          <span>{tr(lang, 'Or Email', 'অথবা ইমেইল')}</span>
          <span className="h-px flex-1 bg-[#7C3AED]/15" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3.5">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={tr(lang, 'Admin email', 'অ্যাডমিন ইমেইল')}
            className="input-glass"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tr(lang, 'Password', 'পাসওয়ার্ড')}
            className="input-glass"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="btn-glass-outline w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60"
          >
            {tr(lang, 'Sign in with Email', 'ইমেইল দিয়ে লগইন করুন')}
          </button>
        </form>

        {notice && (
          <p className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            {notice}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 leading-relaxed">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
