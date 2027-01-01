import React, { useEffect, useState } from 'react';
import { ExternalLink, Megaphone, X } from 'lucide-react';
import type { AdsConfig, Language } from '../types';
import { tr } from '../lib/i18n';
import { isSafeHttpUrl, normalizeSafeUrl } from '../lib/validation';

interface PeriodicAdModalProps {
  isOpen: boolean;
  adsConfig: AdsConfig;
  lang: Language;
  onClose: () => void;
}

/**
 * Occasional browsing advertisement modal (non-rewarded).
 * - Never grants points for viewing ads.
 * - Never forces clicks.
 * - Always offers a clear Close button once the short timer completes.
 */
export const PeriodicAdModal: React.FC<PeriodicAdModalProps> = ({
  isOpen,
  adsConfig,
  lang,
  onClose,
}) => {
  const initialSeconds = Math.min(15, Math.max(2, Math.round(adsConfig.displaySeconds || 5)));
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(initialSeconds);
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

  if (!isOpen) return null;

  const label =
    lang === 'bn'
      ? adsConfig.adUnitLabelBn || adsConfig.adUnitLabel || 'স্পনসর্ড বিজ্ঞাপন'
      : adsConfig.adUnitLabel || 'Sponsored Ad';
  const title =
    lang === 'bn'
      ? adsConfig.sponsorTitleBn || adsConfig.sponsorTitle || adsConfig.providerName || 'স্পনসর্ড বিরতি'
      : adsConfig.sponsorTitle || adsConfig.providerName || 'Sponsored Break';
  const description =
    lang === 'bn'
      ? adsConfig.sponsorDescriptionBn ||
        adsConfig.sponsorDescription ||
        'সাইটটি বিনামূল্যে সচল রাখতে মাঝে মাঝে এই বিজ্ঞাপন দেখানো হয়। বিজ্ঞাপন দেখার জন্য কোনো রিওয়ার্ড পয়েন্ট দেওয়া হয় না।'
      : adsConfig.sponsorDescription ||
        'Occasional ads help keep this directory free. No reward points are given for viewing ads.';
  const imageUrl = normalizeSafeUrl(adsConfig.sponsorImageUrl);
  const targetUrl =
    adsConfig.sponsorTargetUrl && isSafeHttpUrl(adsConfig.sponsorTargetUrl)
      ? adsConfig.sponsorTargetUrl
      : '';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#2D0A31]/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="periodic-ad-title"
    >
      <div className="glass-surface-strong relative w-full max-w-md overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#7C3AED]">
            <Megaphone className="h-4 w-4 text-[#FF7A18]" />
            <span>{label}</span>
          </span>

          {secondsLeft === 0 ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-[#65316B] transition hover:bg-white hover:text-[#2D0A31]"
              aria-label={tr(lang, 'Close ad', 'বিজ্ঞাপন বন্ধ করুন')}
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <span className="font-mono text-xs font-bold text-[#65316B] tabular-nums">
              {secondsLeft}s
            </span>
          )}
        </div>

        {imageUrl && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/80 bg-white/70">
            <img
              src={imageUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="max-h-52 w-full object-cover"
            />
          </div>
        )}

        <h3
          id="periodic-ad-title"
          className="mt-4 font-display text-xl font-extrabold text-[#2D0A31]"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#4A1C50]">{description}</p>

        {adsConfig.providerName && (
          <p className="mt-3 text-[11px] font-semibold text-[#65316B]">
            {tr(lang, 'Ad Provider', 'বিজ্ঞাপন মাধ্যম')}: {adsConfig.providerName}
            {adsConfig.adSlotCode ? ` · ${adsConfig.adSlotCode}` : ''}
          </p>
        )}

        <div className="mt-5 flex items-center gap-2.5">
          {targetUrl && (
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass-outline inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
            >
              <span>{tr(lang, 'Visit Sponsor', 'স্পনসর দেখুন')}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={onClose}
            className="btn-neon-primary flex-1 rounded-xl px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-55 tabular-nums"
          >
            {secondsLeft > 0
              ? tr(lang, `Close in ${secondsLeft}s`, `${secondsLeft} সেকেন্ড পর বন্ধ করুন`)
              : tr(lang, 'Continue Browsing', 'সাইট ব্যবহার চালিয়ে যান')}
          </button>
        </div>
      </div>
    </div>
  );
};
