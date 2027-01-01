import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, X } from 'lucide-react';
import type { Language } from '../types';
import { COUNTRIES, CURRENCIES } from '../lib/currency';
import {
  registerUserWithNamePassword,
  signInUserWithNamePassword,
} from '../lib/dataService';
import { t } from '../lib/i18n';
import { loginSchema, registerSchema } from '../lib/validation';

interface AuthModalProps {
  isOpen: boolean;
  lang: Language;
  defaultCountry: string;
  defaultCurrency: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  lang,
  defaultCountry,
  defaultCurrency,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState(defaultCountry || 'GLOBAL');
  const [currency, setCurrency] = useState(defaultCurrency || 'USD');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/email-already-in-use') {
      return lang === 'bn'
        ? 'এই নাম দিয়ে আগে থেকেই অ্যাকাউন্ট আছে। লগইন করুন অথবা অন্য নাম দিন।'
        : 'That name is already taken. Sign in instead or choose another name.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return lang === 'bn'
        ? 'নাম অথবা পাসওয়ার্ড মিলেনি। আবার চেষ্টা করুন।'
        : 'Incorrect name or password. Please try again.';
    }
    if (code === 'auth/operation-not-allowed') {
      return lang === 'bn'
        ? 'Firebase Console → Authentication → Sign-in method থেকে Email/Password চালু করুন।'
        : 'Enable Email/Password in Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/too-many-requests') {
      return lang === 'bn'
        ? 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।'
        : 'Too many attempts. Please wait a moment and try again.';
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      const parsed = registerSchema.safeParse({ username, password, country, currency });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Check your input.');
        return;
      }
      setLoading(true);
      try {
        await registerUserWithNamePassword({
          username: parsed.data.username,
          password: parsed.data.password,
          country: parsed.data.country,
          currency: parsed.data.currency,
          language: lang,
        });
        onSuccess();
        onClose();
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setLoading(false);
      }
    } else {
      const parsed = loginSchema.safeParse({ username, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || 'Check your input.');
        return;
      }
      setLoading(true);
      try {
        await signInUserWithNamePassword(parsed.data.username, parsed.data.password);
        onSuccess();
        onClose();
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D0A31]/52 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-surface-strong relative w-full max-w-md rounded-3xl p-6 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[#65316B] transition hover:bg-white hover:text-[#2D0A31]"
          aria-label={t(lang, 'cancel')}
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
          {mode === 'register' ? t(lang, 'authTitleRegister') : t(lang, 'authTitleSignIn')}
        </h2>
        <p className="mt-1.5 text-sm text-[#5C2563]">{t(lang, 'authSubtitle')}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#5C2563]">
              {t(lang, 'nameLabel')}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C3AED]" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: rahim_bd' : 'e.g. alex_global'}
                className="input-glass pl-10"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#5C2563]">
              {t(lang, 'passwordLabel')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF4D94]" />
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="input-glass pl-10 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#65316B] hover:text-[#2D0A31]"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#5C2563]">
                  {t(lang, 'countryLabel')}
                </label>
                <select
                  value={country}
                  onChange={(e) => {
                    const nextCountry = e.target.value;
                    setCountry(nextCountry);
                    const match = COUNTRIES.find((c) => c.code === nextCountry);
                    if (match) setCurrency(match.defaultCurrency);
                  }}
                  className="input-glass"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#5C2563]">
                  {t(lang, 'currencyLabel')}
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="input-glass"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.code} ({cur.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-neon-primary w-full rounded-xl py-3 text-sm font-bold disabled:opacity-60"
          >
            {loading
              ? '...'
              : mode === 'register'
                ? t(lang, 'registerBtn')
                : t(lang, 'signInBtn')}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === 'register' ? 'login' : 'register'));
              setError('');
            }}
            className="text-xs font-bold text-[#7C3AED] hover:text-[#E11D74]"
          >
            {mode === 'register' ? t(lang, 'switchToSignIn') : t(lang, 'switchToRegister')}
          </button>
        </div>
      </div>
    </div>
  );
};
