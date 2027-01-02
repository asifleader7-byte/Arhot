import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe,
  Heart,
  Send,
  ShieldAlert,
  UserCheck,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import type { EarningSite, Language, ReportReason, SiteCategory, UserProfile } from '../types';
import { formatApproxCurrency, formatDate } from '../lib/currency';
import { submitUserReport } from '../lib/dataService';
import { t, tr } from '../lib/i18n';
import { isSafeHttpUrl, isTelegramUrl, normalizeSafeUrl, reportSchema } from '../lib/validation';
import { getVerificationMeta } from './SiteCard';
import { SubscribeBeforeVideoModal } from './SubscribeBeforeVideoModal';

interface SiteDetailPageProps {
  site: EarningSite;
  category?: SiteCategory;
  videoUrl?: string;
  youtubeChannelUrl?: string;
  lang: Language;
  currency: string;
  profile: UserProfile | null;
  isFavorite: boolean;
  onBack: () => void;
  onToggleFavorite: (siteId: string) => void;
  onRegisterNow: (site: EarningSite) => void;
  onRequireAuth: () => void;
}

export const SiteDetailPage: React.FC<SiteDetailPageProps> = ({
  site,
  category,
  videoUrl,
  youtubeChannelUrl,
  lang,
  currency,
  profile,
  isFavorite,
  onBack,
  onToggleFavorite,
  onRegisterNow,
  onRequireAuth,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const [proofFailed, setProofFailed] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('broken_link');
  const [details, setDetails] = useState('');
  const [reportStatus, setReportStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [reportError, setReportError] = useState('');

  const safeVideoUrl = videoUrl && isSafeHttpUrl(videoUrl) ? videoUrl.trim() : '';

  const safeLogo = normalizeSafeUrl(site.logoUrl);
  const safeProof = normalizeSafeUrl(site.paymentProofUrl);
  const proofIsTelegram = isTelegramUrl(site.paymentProofUrl);

  useEffect(() => {
    setLogoFailed(false);
  }, [safeLogo]);

  useEffect(() => {
    setProofFailed(false);
  }, [safeProof]);
  const ver = getVerificationMeta(site.verificationStatus, lang);
  const VerIcon = ver.icon;
  const catLabel = lang === 'bn' && category?.nameBn ? category.nameBn : category?.name || site.categoryId;

  const riskLabel =
    site.riskLevel === 'low'
      ? t(lang, 'riskLow')
      : site.riskLevel === 'medium'
        ? t(lang, 'riskMedium')
        : site.riskLevel === 'high'
          ? t(lang, 'riskHigh')
          : t(lang, 'riskUnknown');

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setReportOpen(false);
      onRequireAuth();
      return;
    }
    const parsed = reportSchema.safeParse({ reason, details });
    if (!parsed.success) {
      setReportError(parsed.error.issues[0]?.message || 'Check your input.');
      return;
    }
    setReportStatus('submitting');
    setReportError('');
    try {
      await submitUserReport({
        siteId: site.id,
        siteName: site.name,
        reporterId: profile.uid,
        reporterName: profile.displayName,
        reason: parsed.data.reason,
        details: parsed.data.details,
      });
      setReportStatus('sent');
      setDetails('');
    } catch (err) {
      setReportStatus('error');
      setReportError(err instanceof Error ? err.message : 'Failed to send report.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5C2563] hover:text-[#E11D74]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t(lang, 'backToDirectory')}</span>
      </button>

      {/* Main header card */}
      <section className="mt-4 glass-surface-strong rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {safeLogo && !logoFailed ? (
              <img
                src={safeLogo}
                alt={`${site.name} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-16 w-16 shrink-0 rounded-2xl border border-white bg-white object-contain p-1.5 shadow-sm"
              />
            ) : (
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-2xl font-extrabold text-white shadow-md"
                style={{
                  background: site.investmentRequired
                    ? 'linear-gradient(135deg, #FF7A18 0%, #E11D74 100%)'
                    : 'linear-gradient(135deg, #7C3AED 0%, #FF4D94 100%)',
                }}
              >
                {site.name.trim().charAt(0).toUpperCase() || 'A'}
              </div>
            )}

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                {catLabel}
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold text-[#2D0A31]">
                {site.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold">
                <span className={`inline-flex items-center gap-1.5 ${ver.textClass}`}>
                  <VerIcon className="h-4 w-4" />
                  {ver.label}
                </span>
                <span className={site.investmentRequired ? 'text-[#C2410C]' : 'text-[#6D28D9]'}>
                  {site.investmentRequired ? t(lang, 'investmentBadge') : t(lang, 'freeBadge')}
                </span>
                <span className="text-[#5C2563]">{riskLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(site.id)}
              className={`btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold ${
                isFavorite ? 'border-[#FF3D8D] text-[#E11D74]' : ''
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              <span>{isFavorite ? t(lang, 'savedFavorite') : t(lang, 'saveFavorite')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReportStatus('idle');
                setReportError('');
                setReportOpen(true);
              }}
              className="btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{t(lang, 'reportIssue')}</span>
            </button>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#4A1C50] sm:text-base whitespace-pre-line">
          {site.description}
        </p>

        {/* Prominent REGISTER NOW action */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#7C3AED]/15 pt-5">
          <button
            type="button"
            onClick={() => onRegisterNow(site)}
            className="btn-neon-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold tracking-wide"
          >
            <span>{t(lang, 'registerNow')}</span>
            <ExternalLink className="h-4 w-4" />
          </button>
          {site.lastVerifiedDate && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#65316B]">
              <CalendarCheck className="h-4 w-4 text-emerald-600" />
              {t(lang, 'lastVerified')}: {formatDate(site.lastVerifiedDate, lang)}
            </span>
          )}
        </div>
      </section>

      {/* Need Help? Watch Tutorial Video on YouTube (external only, subscribe prompt first) */}
      {safeVideoUrl && (
        <section className="mt-5 rounded-2xl border border-rose-300/80 bg-gradient-to-r from-rose-50/95 via-white/90 to-pink-50/90 p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md shadow-rose-500/25">
                <Youtube className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold text-[#2D0A31] sm:text-lg">
                  {tr(
                    lang,
                    'Having trouble understanding? Watch the video',
                    'বুঝতে সমস্যা হলে ভিডিও দেখুন'
                  )}
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#5C2563] sm:text-sm">
                  {tr(
                    lang,
                    'Open our YouTube tutorial guide directly on YouTube to see step-by-step instructions.',
                    'কীভাবে কাজ ও রেজিস্ট্রেশন করবেন তা বুঝতে সরাসরি আমাদের ইউটিউব চ্যানেলের ভিডিওটি দেখুন।'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setVideoModalOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-rose-500/25 transition hover:bg-rose-700"
            >
              <Youtube className="h-4 w-4" />
              <span>{tr(lang, 'Watch Video', 'ভিডিও দেখুন')}</span>
            </button>
          </div>
        </section>
      )}

      {/* Risk & Transparency Notice */}
      <section
        className={`mt-5 rounded-2xl border p-5 ${
          site.investmentRequired || site.verificationStatus === 'warning' || site.riskLevel === 'high'
            ? 'border-amber-400/60 bg-amber-50/90 text-amber-950'
            : 'border-[#7C3AED]/20 bg-white/75 text-[#3B1240]'
        }`}
      >
        <div className="flex items-start gap-3">
          {site.verificationStatus === 'warning' || site.riskLevel === 'high' ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          )}
          <div>
            <h2 className="font-display text-base font-bold">
              {t(lang, 'riskInfoTitle')}
            </h2>
            <p className="mt-1 text-sm leading-relaxed">
              {site.riskInformation ||
                (site.verificationStatus === 'verified'
                  ? 'Reviewed by the site administrator. Earnings still depend on your country, effort, and the platform’s active terms.'
                  : 'This platform is not fully verified yet. Do your own research and never deposit money you cannot afford to lose.')}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Specs Grid */}
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-surface rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#65316B]">
            <Wallet className="h-4 w-4 text-[#FF7A18]" />
            {t(lang, 'minWithdrawal')}
          </p>
          <p className="mt-1.5 font-mono text-base font-bold text-[#2D0A31] tabular-nums">
            {site.minimumWithdrawal || (site.minimumWithdrawalUsd ? `$${site.minimumWithdrawalUsd}` : '—')}
          </p>
          {typeof site.minimumWithdrawalUsd === 'number' && currency !== 'USD' && (
            <p className="mt-0.5 font-mono text-xs text-[#65316B] tabular-nums">
              ≈ {formatApproxCurrency(site.minimumWithdrawalUsd, currency, lang)}
            </p>
          )}
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#65316B]">
            <UserCheck className="h-4 w-4 text-[#7C3AED]" />
            {t(lang, 'ageRequirement')}
          </p>
          <p className="mt-1.5 text-sm font-bold text-[#2D0A31]">
            {site.ageRequirement || 'Check platform terms'}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#65316B]">
            <Globe className="h-4 w-4 text-[#FF3D8D]" />
            {t(lang, 'supportedCountries')}
          </p>
          <p className="mt-1.5 text-sm font-bold text-[#2D0A31]">
            {site.supportedCountries.length > 0 ? site.supportedCountries.join(', ') : 'Worldwide'}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#65316B]">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            {t(lang, 'investmentInfo')}
          </p>
          <p className="mt-1.5 text-sm font-bold text-[#2D0A31]">
            {site.investmentRequired ? site.investmentDetails || 'Paid / Deposit required' : 'Free to start'}
          </p>
          {site.feesInfo && (
            <p className="mt-0.5 text-xs text-[#65316B]">{site.feesInfo}</p>
          )}
        </div>
      </section>

      {/* How it works + methods */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="glass-surface rounded-2xl p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-[#2D0A31]">
            {t(lang, 'howItWorks')}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4A1C50] whitespace-pre-line">
            {site.howItWorks || 'No step-by-step guide added yet. Click REGISTER NOW to review official onboarding steps.'}
          </p>

          {site.earningMethods.length > 0 && (
            <div className="mt-5 border-t border-[#7C3AED]/12 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#65316B]">
                {t(lang, 'earningMethods')}
              </h3>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {site.earningMethods.map((method) => (
                  <li key={method} className="flex items-center gap-2 text-sm text-[#2D0A31]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                    <span>{method}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="glass-surface rounded-2xl p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-[#2D0A31]">
            {t(lang, 'paymentMethods')}
          </h2>
          {site.paymentMethods.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm text-[#2D0A31]">
              {site.paymentMethods.map((pm) => (
                <li key={pm} className="flex items-center gap-2 border-b border-[#7C3AED]/10 pb-2 last:border-b-0">
                  <Wallet className="h-4 w-4 text-[#FF7A18]" />
                  <span className="font-medium">{pm}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[#65316B]">Check the platform website for payout options.</p>
          )}

          {(proofIsTelegram ||
            (site.verificationStatus === 'verified' && (safeProof || site.paymentProofNote)) ||
            site.paymentProofNote) && (
            <div className="mt-5 border-t border-[#7C3AED]/12 pt-4">
              <h3
                className={`text-xs font-bold uppercase tracking-wider ${
                  site.verificationStatus === 'verified' ? 'text-emerald-700' : 'text-sky-700'
                }`}
              >
                {site.verificationStatus === 'verified'
                  ? t(lang, 'paymentProofTitle')
                  : tr(lang, 'Payment Proof (Telegram)', 'পেমেন্ট প্রুফ (টেলিগ্রাম)')}
              </h3>
              {site.paymentProofNote && (
                <p className="mt-1.5 text-xs text-[#4A1C50]">{site.paymentProofNote}</p>
              )}
              {safeProof && proofIsTelegram ? (
                <a
                  href={safeProof}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-sky-500/25 transition hover:bg-sky-600"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {tr(lang, 'View Proof on Telegram', 'টেলিগ্রামে পেমেন্ট প্রুফ দেখুন')}
                  </span>
                </a>
              ) : (
                site.verificationStatus === 'verified' &&
                safeProof &&
                !proofFailed && (
                  <a
                    href={safeProof}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 block overflow-hidden rounded-xl border border-emerald-200 bg-white"
                  >
                    <img
                      src={safeProof}
                      alt={`${site.name} payment proof`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => setProofFailed(true)}
                      className="h-44 w-full object-cover"
                    />
                  </a>
                )
              )}
            </div>
          )}
        </section>
      </div>

      {/* Report Issue Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D0A31]/52 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-surface-strong relative w-full max-w-md rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-[#65316B] hover:bg-white"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="font-display text-xl font-extrabold text-[#2D0A31]">
              {t(lang, 'reportIssue')} — {site.name}
            </h3>

            {reportStatus === 'sent' ? (
              <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                {tr(
                  lang,
                  'Thank you. Your report has been submitted to the administrator for review.',
                  'ধন্যবাদ। আপনার রিপোর্টটি যাচাইয়ের জন্য অ্যাডমিনের কাছে পাঠানো হয়েছে।'
                )}
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="btn-neon-primary mt-4 w-full rounded-xl py-2.5 text-xs font-bold"
                >
                  {tr(lang, 'Done', 'সম্পন্ন')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-[#5C2563]">
                    {tr(lang, 'Reason', 'কারণ')}
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value as ReportReason)}
                    className="input-glass"
                  >
                    <option value="broken_link">{tr(lang, 'Broken referral link', 'লিংক কাজ করছে না')}</option>
                    <option value="scam_suspicion">{tr(lang, 'Scam or suspicious activity', 'স্ক্যাম বা সন্দেহজনক কার্যক্রম')}</option>
                    <option value="outdated_info">{tr(lang, 'Outdated info / payout limit', 'পুরনো তথ্য / পেআউট সীমা')}</option>
                    <option value="payment_issue">{tr(lang, 'Payment problem', 'পেমেন্ট সমস্যা')}</option>
                    <option value="other">{tr(lang, 'Other', 'অন্যান্য')}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-[#5C2563]">
                    {tr(lang, 'Details', 'বিস্তারিত')}
                  </label>
                  <textarea
                    rows={4}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder={tr(
                      lang,
                      'Share what happened so the admin can verify...',
                      'কী সমস্যা হয়েছে লিখুন যাতে অ্যাডমিন যাচাই করতে পারেন...'
                    )}
                    className="input-glass resize-none"
                    required
                  />
                </div>

                {reportError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {reportError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reportStatus === 'submitting'}
                  className="btn-neon-primary w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  {reportStatus === 'submitting'
                    ? tr(lang, 'Sending...', 'পাঠানো হচ্ছে...')
                    : tr(lang, 'Submit Report', 'রিপোর্ট পাঠান')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <SubscribeBeforeVideoModal
        isOpen={videoModalOpen}
        siteName={site.name}
        videoUrl={safeVideoUrl}
        youtubeChannelUrl={youtubeChannelUrl}
        lang={lang}
        onClose={() => setVideoModalOpen(false)}
      />
    </div>
  );
};
