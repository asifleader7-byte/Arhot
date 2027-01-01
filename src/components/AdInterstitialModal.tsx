import React, { useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import type { AdsConfig, Language } from '../types';
import { t } from '../lib/i18n';
import { isSafeHttpUrl } from '../lib/validation';

interface AdInterstitialModalProps {
  isOpen: boolean;
  siteName: string;
  targetUrl: string;
  adsConfig: AdsConfig;
  lang: Language;
  onClose: () => void;
}

export const AdInterstitialModal: React.FC<AdInterstitialModalProps> = ({
  isOpen,
  siteName,
  targetUrl,
  adsConfig,
  lang,
  onClose,
}) => {
  const safeTarget = isSafeHttpUrl(targetUrl) ? targetUrl : '';
  const hasRealAd = Boolean(
    adsConfig.enabled &&
      adsConfig.preRedirectEnabled &&
      (adsConfig.providerName.trim() || adsConfig.adSlotCode.trim())
  );
  const initialSeconds = hasRealAd
    ? Math.min(15, Math.max(2, Math.round(adsConfig.displaySeconds || 5)))
    : 0;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(initialSeconds);
    if (initialSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen, initialSeconds]);

  if (!isOpen || !safeTarget) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D0A31]/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arhot-ad-modal-title"
    >
      <div className="glass-surface-strong relative w-full max-w-md rounded-3xl p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[#65316B] transition hover:bg-white hover:text-[#2D0A31]"
          aria-label={t(lang, 'cancel')}
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
          <ShieldCheck className="h-4 w-4 text-[#FF7A18]" />
          <span>
            {hasRealAd
              ? lang === 'bn'
                ? adsConfig.adUnitLabelBn || adsConfig.adUnitLabel || t(lang, 'adTitle')
                : adsConfig.adUnitLabel || t(lang, 'adTitle')
              : siteName}
          </span>
        </div>

        <h3
          id="arhot-ad-modal-title"
          className="mt-2 font-display text-2xl font-extrabold text-[#2D0A31]"
        >
          {lang === 'bn' ? `${siteName}-এ যাচ্ছেন` : `Continuing to ${siteName}`}
        </h3>

        {hasRealAd ? (
          <div className="mt-4 rounded-2xl border border-[#7C3AED]/20 bg-white/85 p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#65316B]">
              {adsConfig.providerName || (lang === 'bn' ? 'স্পনসর্ড বিজ্ঞাপন' : 'Sponsored Slot')}
            </p>
            <p className="mt-2 text-sm text-[#4A1C50]">
              {lang === 'bn'
                ? 'বিজ্ঞাপনে ক্লিক করা বাধ্যতামূলক নয় এবং এর জন্য কোনো পয়েন্ট দেওয়া হয় না। সময় শেষ হলে নিরাপদে এগিয়ে যান।'
                : 'No click required and no reward points are given for viewing ads. Continue safely when the timer ends.'}
            </p>
            <div className="mt-4 font-mono text-3xl font-bold tabular-nums arhot-gradient-text">
              {secondsLeft > 0 ? `${secondsLeft}s` : lang === 'bn' ? 'প্রস্তুত' : 'Ready'}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-[#4A1C50]">
            {t(lang, 'adUnavailable')}
          </p>
        )}

        <p className="mt-3 truncate rounded-xl bg-[#FFEAF3]/80 px-3 py-2 font-mono text-xs text-[#65316B]">
          {safeTarget}
        </p>

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-glass-outline flex-1 rounded-xl px-4 py-2.5 text-sm"
          >
            {t(lang, 'cancel')}
          </button>

          {secondsLeft > 0 ? (
            <button
              type="button"
              disabled
              className="flex-1 rounded-xl bg-[#2D0A31]/12 px-4 py-2.5 text-sm font-semibold text-[#65316B] cursor-not-allowed tabular-nums"
            >
              {lang === 'bn' ? `অপেক্ষা করুন (${secondsLeft}s)` : `Wait ${secondsLeft}s`}
            </button>
          ) : (
            <a
              href={safeTarget}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="btn-neon-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm"
            >
              <span>{t(lang, 'continueToSite')}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
