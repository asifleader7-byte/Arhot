import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  ShieldCheck,
  ThumbsUp,
  Youtube,
} from 'lucide-react';
import type { Language, SocialGateConfig } from '../types';
import { tr } from '../lib/i18n';
import { isSafeHttpUrl } from '../lib/validation';

const STORAGE_GATE_KEY = 'arhot_social_gate_unlocked_at';

export function isSocialGateUnlocked(config?: SocialGateConfig): boolean {
  if (!config || !config.enabled) return true;
  const hasYt = isSafeHttpUrl(config.youtubeUrl);
  const hasFb = isSafeHttpUrl(config.facebookUrl);
  if (!hasYt && !hasFb) return true;

  try {
    const raw = localStorage.getItem(STORAGE_GATE_KEY);
    if (!raw) return false;
    const unlockedAt = Number(raw);
    if (!Number.isFinite(unlockedAt) || unlockedAt <= 0) return false;
    const rememberMs = Math.min(720, Math.max(1, config.rememberHours || 24)) * 3600 * 1000;
    return Date.now() - unlockedAt < rememberMs;
  } catch {
    return false;
  }
}

export function markSocialGateUnlocked(): void {
  try {
    localStorage.setItem(STORAGE_GATE_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

interface SocialEntryGateProps {
  brandName: string;
  config: SocialGateConfig;
  lang: Language;
  onToggleLang: () => void;
  onUnlocked: () => void;
  isPreview?: boolean;
}

export const SocialEntryGate: React.FC<SocialEntryGateProps> = ({
  brandName,
  config,
  lang,
  onToggleLang,
  onUnlocked,
  isPreview = false,
}) => {
  const hasYt = isSafeHttpUrl(config.youtubeUrl);
  const hasFb = isSafeHttpUrl(config.facebookUrl);
  const waitSecs = Math.min(30, Math.max(3, Math.round(config.waitSeconds || 6)));

  const [ytClicked, setYtClicked] = useState(!hasYt);
  const [fbClicked, setFbClicked] = useState(!hasFb);
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [checkedReady, setCheckedReady] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const allClicked = ytClicked && fbClicked;

  useEffect(() => {
    if (!allClicked || checkedReady || verifying) return;
    setVerifying(true);
    setSecondsLeft(waitSecs);
  }, [allClicked, checkedReady, verifying, waitSecs]);

  useEffect(() => {
    if (!verifying) return;
    if (secondsLeft <= 0) {
      setVerifying(false);
      setCheckedReady(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [verifying, secondsLeft]);

  const title =
    lang === 'bn'
      ? config.titleBn || 'প্রবেশের আগে ARHOT-এর সাথে যুক্ত হোন'
      : config.titleEn || 'Join ARHOT Before Entering';
  const subtitle =
    lang === 'bn'
      ? config.subtitleBn ||
        'প্রতিদিনের আপডেটের জন্য আমাদের YouTube চ্যানেল সাবস্ক্রাইব এবং Facebook পেজ ফলো করে প্রবেশ নিশ্চিত করুন।'
      : config.subtitleEn ||
        'Please subscribe to our YouTube channel and follow our Facebook page for daily updates, then confirm to continue.';

  const progress = verifying
    ? Math.min(100, Math.round(((waitSecs - secondsLeft) / waitSecs) * 100))
    : checkedReady
      ? 100
      : (ytClicked ? (hasFb ? 50 : 100) : 0) + (fbClicked && hasFb ? (hasYt ? 50 : 100) : 0);

  const handleEnter = () => {
    if (!checkedReady || !confirmed) return;
    if (!isPreview) {
      markSocialGateUnlocked();
    }
    onUnlocked();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-gradient-to-br from-[#FFF0F6]/96 via-[#F5E9FF]/96 to-[#FFE8D6]/96 p-4 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="social-gate-title"
    >
      <div className="glass-surface-strong relative my-auto w-full max-w-lg rounded-[2rem] border border-white/95 p-6 shadow-[0_24px_70px_-20px_rgba(124,58,237,0.35)] sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#7C3AED]">
            <ShieldCheck className="h-4 w-4 text-[#FF7A18]" />
            <span>{brandName || 'ARHOT'}</span>
          </div>
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C3AED]/20 bg-white/80 px-3 py-1.5 text-xs font-bold text-[#4A1252] transition hover:bg-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
          </button>
        </div>

        <h1
          id="social-gate-title"
          className="mt-4 font-display text-2xl font-extrabold leading-tight text-[#2D0A31] sm:text-3xl"
        >
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5C2563]">{subtitle}</p>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#65316B]">
            <span>{tr(lang, 'Step Completion', 'ধাপ সম্পন্ন')}</span>
            <span className="font-mono tabular-nums">{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#7C3AED]/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF7A18] via-[#FF3D8D] to-[#7C3AED] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Social Actions */}
        <div className="mt-5 space-y-3">
          {hasYt && (
            <a
              href={config.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setYtClicked(true)}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                ytClicked
                  ? 'border-emerald-300 bg-emerald-50/90 text-emerald-900'
                  : 'border-rose-200 bg-white/90 text-[#2D0A31] hover:border-rose-400 hover:bg-rose-50/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    ytClicked ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {ytClicked ? <CheckCircle2 className="h-5 w-5" /> : <Youtube className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-extrabold">
                    {config.youtubeLabel || tr(lang, 'Subscribe on YouTube', 'YouTube সাবস্ক্রাইব করুন')}
                  </p>
                  <p className="text-xs opacity-75">
                    {ytClicked
                      ? tr(lang, 'Step opened — thank you!', 'লিংক খোলা হয়েছে — ধন্যবাদ!')
                      : tr(lang, 'Step 1: Open channel & subscribe', 'ধাপ ১: চ্যানেলে গিয়ে সাবস্ক্রাইব করুন')}
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 opacity-70" />
            </a>
          )}

          {hasFb && (
            <a
              href={config.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setFbClicked(true)}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                fbClicked
                  ? 'border-emerald-300 bg-emerald-50/90 text-emerald-900'
                  : 'border-blue-200 bg-white/90 text-[#2D0A31] hover:border-blue-400 hover:bg-blue-50/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    fbClicked ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
                  }`}
                >
                  {fbClicked ? <CheckCircle2 className="h-5 w-5" /> : <ThumbsUp className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-extrabold">
                    {config.facebookLabel || tr(lang, 'Follow on Facebook', 'Facebook পেজ ফলো করুন')}
                  </p>
                  <p className="text-xs opacity-75">
                    {fbClicked
                      ? tr(lang, 'Step opened — thank you!', 'লিংক খোলা হয়েছে — ধন্যবাদ!')
                      : tr(lang, 'Step 2: Open page & follow', 'ধাপ ২: পেজে গিয়ে ফলো করুন')}
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 opacity-70" />
            </a>
          )}
        </div>

        {/* Status / Honest Check Notice */}
        {verifying && (
          <div className="mt-4 rounded-2xl border border-[#7C3AED]/20 bg-white/80 p-3.5 text-center text-xs font-bold text-[#5C2563]">
            {tr(
              lang,
              `Checking confirmation window... please wait ${secondsLeft}s`,
              `যাচাই প্রক্রিয়া চলছে... অনুগ্রহ করে ${secondsLeft} সেকেন্ড অপেক্ষা করুন`
            )}
          </div>
        )}

        {checkedReady && (
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs font-semibold text-emerald-950">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-emerald-600"
            />
            <span>
              {tr(
                lang,
                'I confirm that I have subscribed on YouTube and followed the Facebook page.',
                'আমি নিশ্চিত করছি যে আমি YouTube চ্যানেল সাবস্ক্রাইব এবং Facebook পেজ ফলো করেছি।'
              )}
            </span>
          </label>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-[#65316B]">
          {tr(
            lang,
            'Privacy note: Browsers cannot read private YouTube or Facebook follow status automatically, so access unlocks after opening the links and confirming above.',
            'গোপনীয়তা তথ্য: ব্রাউজার স্বয়ংক্রিয়ভাবে আপনার ব্যক্তিগত YouTube বা Facebook অ্যাকাউন্ট দেখতে পারে না; তাই লিংকে গিয়ে সাবস্ক্রাইব/ফলো করে উপরে নিশ্চিত করলে প্রবেশ চালু হবে।'
          )}
        </p>

        <div className="mt-5 flex items-center gap-3">
          {isPreview && (
            <button
              type="button"
              onClick={onUnlocked}
              className="btn-glass-outline flex-1 rounded-xl px-4 py-3 text-xs font-bold"
            >
              {tr(lang, 'Close Preview', 'প্রিভিউ বন্ধ করুন')}
            </button>
          )}
          <button
            type="button"
            disabled={!checkedReady || !confirmed}
            onClick={handleEnter}
            className="btn-neon-primary flex-1 rounded-xl px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45"
          >
            {verifying
              ? tr(lang, `Please wait ${secondsLeft}s...`, `অপেক্ষা করুন ${secondsLeft}s...`)
              : tr(lang, 'Enter Website', 'ওয়েবসাইটে প্রবেশ করুন')}
          </button>
        </div>
      </div>
    </div>
  );
};
