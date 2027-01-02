import React, { useEffect, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import type { AdsConfig, Language } from '../types';
import { tr } from '../lib/i18n';
import { isSafeHttpUrl, normalizeSafeUrl } from '../lib/validation';

interface SponsoredBannerProps {
  adsConfig: AdsConfig;
  lang: Language;
  className?: string;
}

/**
 * Clean, clearly labeled inline advertisement banner for public User App pages.
 * - Never forces clicks.
 * - Never awards points for viewing ads.
 * - Respects the Admin Panel toggle (`adsConfig.enabled`).
 */
export const SponsoredBanner: React.FC<SponsoredBannerProps> = ({
  adsConfig,
  lang,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = normalizeSafeUrl(adsConfig.sponsorImageUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (!adsConfig.enabled) return null;

  const label =
    lang === 'bn'
      ? adsConfig.adUnitLabelBn || 'বিজ্ঞাপন'
      : adsConfig.adUnitLabel || 'Advertisement';
  const title =
    lang === 'bn'
      ? adsConfig.sponsorTitleBn || adsConfig.sponsorTitle || 'স্পনসর্ড বার্তা'
      : adsConfig.sponsorTitle || 'Sponsored Message';
  const description =
    lang === 'bn'
      ? adsConfig.sponsorDescriptionBn ||
        adsConfig.sponsorDescription ||
        'এই ডিরেক্টরিটি বিনামূল্যে সচল রাখতে বিজ্ঞাপন দেখানো হয়। বিজ্ঞাপন দেখলে কোনো রিওয়ার্ড পয়েন্ট দেওয়া হয় না।'
      : adsConfig.sponsorDescription ||
        'Ads help keep this directory free for everyone. No reward points are given for viewing ads.';
  const targetUrl =
    adsConfig.sponsorTargetUrl && isSafeHttpUrl(adsConfig.sponsorTargetUrl)
      ? adsConfig.sponsorTargetUrl
      : '';

  return (
    <aside
      aria-label={tr(lang, 'Advertisement', 'বিজ্ঞাপন')}
      className={`glass-surface overflow-hidden rounded-2xl border border-[#7C3AED]/18 p-4 sm:p-5 ${className}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          {imageUrl && !imgFailed ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-16 w-24 shrink-0 rounded-xl border border-white bg-white object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7A18]/20 via-[#FF3D8D]/20 to-[#7C3AED]/20 text-[#7C3AED]">
              <Megaphone className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C3AED]">
              {label}
              {adsConfig.providerName ? ` · ${adsConfig.providerName}` : ''}
            </p>
            <h3 className="mt-0.5 truncate font-display text-base font-extrabold text-[#2D0A31]">
              {title}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C2563]">
              {description}
            </p>
          </div>
        </div>

        {targetUrl && (
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-glass-outline inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
          >
            <span>{tr(lang, 'Learn More', 'আরও দেখুন')}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </aside>
  );
};
