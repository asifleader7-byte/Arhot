import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  ExternalLink,
  Globe,
  Heart,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { EarningSite, Language, SiteCategory } from '../types';
import { formatApproxCurrency } from '../lib/currency';
import { t } from '../lib/i18n';
import { normalizeSafeUrl } from '../lib/validation';

interface SiteCardProps {
  site: EarningSite;
  category?: SiteCategory;
  lang: Language;
  currency: string;
  isFavorite: boolean;
  onToggleFavorite: (siteId: string) => void;
  onViewDetails: (siteId: string) => void;
  onRegisterNow: (site: EarningSite) => void;
}

export function getVerificationMeta(status: EarningSite['verificationStatus'], lang: Language) {
  switch (status) {
    case 'verified':
      return {
        label: t(lang, 'statusVerified'),
        icon: ShieldCheck,
        textClass: 'text-emerald-700',
        dotClass: 'bg-emerald-500',
      };
    case 'pending':
      return {
        label: t(lang, 'statusPending'),
        icon: Clock,
        textClass: 'text-purple-700',
        dotClass: 'bg-purple-500',
      };
    case 'warning':
      return {
        label: t(lang, 'statusWarning'),
        icon: ShieldAlert,
        textClass: 'text-rose-700',
        dotClass: 'bg-rose-500',
      };
    default:
      return {
        label: t(lang, 'statusUnverified'),
        icon: AlertTriangle,
        textClass: 'text-amber-700',
        dotClass: 'bg-amber-500',
      };
  }
}

export const SiteCard: React.FC<SiteCardProps> = ({
  site,
  category,
  lang,
  currency,
  isFavorite,
  onToggleFavorite,
  onViewDetails,
  onRegisterNow,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeLogo = normalizeSafeUrl(site.logoUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [safeLogo]);
  const ver = getVerificationMeta(site.verificationStatus, lang);
  const VerIcon = ver.icon;
  const categoryLabel =
    lang === 'bn' && category?.nameBn ? category.nameBn : category?.name || site.categoryId;

  const minDisplay =
    typeof site.minimumWithdrawalUsd === 'number'
      ? `${site.minimumWithdrawal || `$${site.minimumWithdrawalUsd}`}${
          currency !== 'USD'
            ? ` (~${formatApproxCurrency(site.minimumWithdrawalUsd, currency, lang)})`
            : ''
        }`
      : site.minimumWithdrawal || '—';

  const countriesText =
    site.supportedCountries.length === 0
      ? 'Worldwide'
      : site.supportedCountries.slice(0, 3).join(', ') +
        (site.supportedCountries.length > 3 ? ` +${site.supportedCountries.length - 3}` : '');

  return (
    <article className="glass-card flex h-full flex-col rounded-2xl p-5">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          {safeLogo && !imgFailed ? (
            <img
              src={safeLogo}
              alt={`${site.name} logo`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-12 w-12 shrink-0 rounded-xl border border-white bg-white object-contain p-1 shadow-sm"
            />
          ) : (
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold text-white shadow-sm"
              style={{
                background: site.investmentRequired
                  ? 'linear-gradient(135deg, #FF7A18 0%, #E11D74 100%)'
                  : 'linear-gradient(135deg, #7C3AED 0%, #FF4D94 100%)',
              }}
              aria-hidden="true"
            >
              {site.name.trim().charAt(0).toUpperCase() || 'A'}
            </div>
          )}

          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-bold text-[#2D0A31] leading-tight">
              {site.name}
            </h3>
            <p className="mt-0.5 truncate text-xs font-medium text-[#65316B]">
              {categoryLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(site.id)}
          className={`shrink-0 rounded-xl p-2 transition ${
            isFavorite
              ? 'bg-[#FF3D8D]/14 text-[#E11D74]'
              : 'bg-white/60 text-[#65316B] hover:bg-white hover:text-[#E11D74]'
          }`}
          aria-label={isFavorite ? t(lang, 'savedFavorite') : t(lang, 'saveFavorite')}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Verification & Free/Paid honest status line (text + icon, zero pill clutter) */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold">
        <span className={`inline-flex items-center gap-1.5 ${ver.textClass}`}>
          <VerIcon className="h-3.5 w-3.5" />
          {ver.label}
        </span>
        <span className="text-[#65316B]/40">·</span>
        <span
          className={
            site.investmentRequired ? 'text-[#C2410C]' : 'text-[#6D28D9]'
          }
        >
          {site.investmentRequired ? t(lang, 'investmentBadge') : t(lang, 'freeBadge')}
        </span>
      </div>

      {/* Description */}
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#4A1C50]">
        {site.description}
      </p>

      {/* Risk warning callout when applicable */}
      {(site.investmentRequired || site.verificationStatus === 'warning' || site.riskLevel === 'high') && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-50/85 px-3 py-2 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span className="line-clamp-2 leading-snug">
            {site.riskInformation ||
              (lang === 'bn'
                ? 'এই সুযোগে আর্থিক ঝুঁকি থাকতে পারে। যুক্ত হওয়ার আগে বিস্তারিত সতর্কবার্তা পড়ুন।'
                : 'Financial risk may apply. Review full requirements and risk warnings before joining.')}
          </span>
        </div>
      )}

      {/* Key tabular specs */}
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#7C3AED]/12 pt-3.5 text-xs">
        <div>
          <dt className="flex items-center gap-1 text-[#65316B]">
            <Wallet className="h-3.5 w-3.5 text-[#FF7A18]" />
            <span>{t(lang, 'minWithdrawal')}</span>
          </dt>
          <dd className="mt-0.5 truncate font-mono font-semibold text-[#2D0A31] tabular-nums">
            {minDisplay}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-[#65316B]">
            <Globe className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>{t(lang, 'supportedCountries')}</span>
          </dt>
          <dd className="mt-0.5 truncate font-semibold text-[#2D0A31]">
            {countriesText}
          </dd>
        </div>
      </dl>

      {/* Prominent action pair */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 pt-1 mt-auto">
        <button
          type="button"
          onClick={() => onViewDetails(site.id)}
          className="btn-glass-outline inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold tracking-wide whitespace-nowrap"
        >
          <span>{t(lang, 'viewDetails')}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onRegisterNow(site)}
          className="btn-neon-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold tracking-wide whitespace-nowrap"
        >
          <span>{t(lang, 'registerNow')}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
};
