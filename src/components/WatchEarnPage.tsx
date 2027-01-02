import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Play,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
  Youtube,
} from 'lucide-react';
import watchBanner from '../assets/images/arhot_watch_earn_banner_1798802340220.jpg';
import type { AdsConfig, Language, RewardClaim, UserProfile, WatchEarnItem } from '../types';
import { canRequestRewardedWatch } from '../lib/adManager';
import { formatDate, formatNumber, getTodayUtcKey } from '../lib/currency';
import { submitRewardClaim } from '../lib/dataService';
import { t, tr } from '../lib/i18n';
import {
  getYouTubeThumbnailUrl,
  isSafeHttpUrl,
  isYouTubeUrl,
  normalizeSafeUrl,
} from '../lib/validation';
import { SubscribeBeforeVideoModal } from './SubscribeBeforeVideoModal';

interface WatchEarnPageProps {
  items: WatchEarnItem[];
  claims: RewardClaim[];
  adsConfig: AdsConfig;
  profile: UserProfile | null;
  youtubeChannelUrl?: string;
  lang: Language;
  onRequireAuth: () => void;
  onClaimSubmitted: () => void;
}

export const WatchEarnPage: React.FC<WatchEarnPageProps> = ({
  items,
  claims,
  adsConfig,
  profile,
  youtubeChannelUrl,
  lang,
  onRequireAuth,
  onClaimSubmitted,
}) => {
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ itemId: string; type: 'ok' | 'err'; msg: string } | null>(null);
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());
  const [playingItem, setPlayingItem] = useState<WatchEarnItem | null>(null);

  const todayKey = getTodayUtcKey();

  const todayClaimCounts = useMemo(() => {
    const map = new Map<string, number>();
    claims.forEach((c) => {
      if (c.claimDay === todayKey && c.status !== 'rejected') {
        map.set(c.itemId, (map.get(c.itemId) || 0) + 1);
      }
    });
    return map;
  }, [claims, todayKey]);

  const handleOpenMedia = (item: WatchEarnItem) => {
    setOpenedIds((prev) => new Set(prev).add(item.id));
  };

  const handlePlayYouTube = (item: WatchEarnItem) => {
    handleOpenMedia(item);
    setPlayingItem(item);
  };

  const handleClaim = async (item: WatchEarnItem) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    const usedToday = todayClaimCounts.get(item.id) || 0;
    if (usedToday >= item.dailyLimit) {
      setFeedback({
        itemId: item.id,
        type: 'err',
        msg: lang === 'bn' ? 'আজকের দৈনিক সীমা পূর্ণ হয়েছে।' : 'Daily claim limit reached for this item.',
      });
      return;
    }
    if (!canRequestRewardedWatch(adsConfig, item.rewardedAdApproved)) {
      setFeedback({
        itemId: item.id,
        type: 'err',
        msg:
          lang === 'bn'
            ? 'এই আইটেমে এখনো অনুমোদিত রিওয়ার্ডেড বিজ্ঞাপন চালু নেই।'
            : 'Rewarded ad verification is not enabled for this item right now.',
      });
      return;
    }

    setSubmittingId(item.id);
    setFeedback(null);
    try {
      await submitRewardClaim({
        userId: profile.uid,
        username: profile.displayName,
        item,
      });
      setFeedback({
        itemId: item.id,
        type: 'ok',
        msg: t(lang, 'claimPending'),
      });
      onClaimSubmitted();
    } catch (err) {
      setFeedback({
        itemId: item.id,
        type: 'err',
        msg: err instanceof Error ? err.message : 'Unable to submit claim.',
      });
    } finally {
      setSubmittingId(null);
    }
  };

  const safeChannelUrl =
    youtubeChannelUrl && isSafeHttpUrl(youtubeChannelUrl) ? youtubeChannelUrl : '';

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
      {/* Banner */}
      <section className="glass-surface-strong relative overflow-hidden rounded-[2rem] border border-white/95">
        <img
          src={watchBanner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 sm:opacity-65"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FFF0F6]/96 via-[#FFE4F0]/86 to-transparent"
        />
        <div className="relative z-10 max-w-2xl p-6 sm:p-10">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#7C3AED]">
            <Sparkles className="h-3.5 w-3.5 text-[#FF7A18]" />
            <span>{tr(lang, 'Channel Videos & Watch', 'চ্যানেল ভিডিও ও Watch')}</span>
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#2D0A31] sm:text-4xl">
            {t(lang, 'watchEarnTitle')}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4A1C50]">
            {tr(
              lang,
              'Watch our official YouTube videos directly inside ARHOT. When a video has approved rewards enabled, signed-in users can submit a claim for review.',
              'ARHOT অ্যাপের ভেতর থেকেই সরাসরি আমাদের ইউটিউব চ্যানেলের ভিডিও দেখুন। কোনো ভিডিওতে অনুমোদিত রিওয়ার্ড চালু থাকলে সাইন ইন করে ক্লেইম জমা দিতে পারবেন।'
            )}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {safeChannelUrl && (
              <a
                href={safeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Youtube className="h-4 w-4" />
                <span>{tr(lang, 'Subscribe on YouTube', 'ইউটিউবে সাবস্ক্রাইব')}</span>
              </a>
            )}
            {profile ? (
              <p className="inline-flex items-center gap-2 text-sm font-bold text-[#2D0A31]">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>
                  {t(lang, 'yourPoints')}:{' '}
                  <span className="font-mono tabular-nums arhot-gradient-text">
                    {formatNumber(profile.rewardPoints, lang)}
                  </span>
                </span>
              </p>
            ) : (
              <button
                type="button"
                onClick={onRequireAuth}
                className="btn-neon-primary rounded-xl px-5 py-2.5 text-xs font-bold"
              >
                {t(lang, 'navSignIn')}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Media Items */}
      <section className="mt-8">
        {items.length === 0 ? (
          <div className="glass-surface rounded-3xl p-10 text-center">
            <PlayCircle className="mx-auto h-10 w-10 text-[#7C3AED]" />
            <h2 className="mt-3 font-display text-xl font-extrabold text-[#2D0A31]">
              {t(lang, 'noWatchItems')}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5C2563]">
              {t(lang, 'noWatchItemsBody')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const isYt = isYouTubeUrl(item.mediaUrl);
              const safeThumb =
                normalizeSafeUrl(item.thumbnailUrl) || getYouTubeThumbnailUrl(item.mediaUrl);
              const safeMedia = isSafeHttpUrl(item.mediaUrl) ? item.mediaUrl : '';
              const usedToday = todayClaimCounts.get(item.id) || 0;
              const hasRewardProgram = item.rewardedAdApproved && item.rewardPoints > 0;
              const eligible = canRequestRewardedWatch(adsConfig, item.rewardedAdApproved);
              const hasOpened = openedIds.has(item.id);
              const itemFeedback = feedback?.itemId === item.id ? feedback : null;

              return (
                <article key={item.id} className="glass-card flex h-full flex-col overflow-hidden rounded-2xl">
                  <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#FFD1E6] via-[#FFEAF3] to-[#DDD6FE]">
                    {safeThumb ? (
                      <img
                        src={safeThumb}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <PlayCircle className="h-12 w-12 text-[#7C3AED]/70" />
                      </div>
                    )}

                    {isYt && (
                      <button
                        type="button"
                        onClick={() => handlePlayYouTube(item)}
                        className="group absolute inset-0 flex items-center justify-center bg-[#2D0A31]/25 transition hover:bg-[#2D0A31]/40"
                        aria-label={tr(lang, `Watch ${item.title} on YouTube`, `${item.title} ইউটিউবে দেখুন`)}
                      >
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg transition group-hover:scale-105">
                          <Play className="ml-0.5 h-6 w-6 fill-current" />
                        </span>
                      </button>
                    )}
                    {isYt && (
                      <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-rose-600/95 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Youtube className="h-3 w-3" />
                        <span>YouTube</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-lg font-bold text-[#2D0A31] leading-snug">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-[#5C2563]">
                        {item.description}
                      </p>
                    )}

                    {hasRewardProgram ? (
                      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#7C3AED]/12 pt-3 text-xs">
                        <div>
                          <dt className="text-[#65316B]">{t(lang, 'rewardPointsLabel')}</dt>
                          <dd className="font-mono text-base font-bold text-[#E11D74] tabular-nums">
                            +{formatNumber(item.rewardPoints, lang)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#65316B]">{t(lang, 'dailyLimitLabel')}</dt>
                          <dd className="font-mono text-base font-bold text-[#2D0A31] tabular-nums">
                            {usedToday}/{item.dailyLimit}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="mt-4 border-t border-[#7C3AED]/12 pt-3 text-[11px] font-bold text-[#7C3AED]">
                        {isYt
                          ? tr(lang, 'Official YouTube Video', 'আমাদের চ্যানেলের ইউটিউব ভিডিও')
                          : tr(lang, 'Sponsored / Media Guide', 'ভিডিও ও মিডিয়া গাইড')}
                      </p>
                    )}

                    <div className="mt-auto flex flex-col gap-2 pt-4">
                      {isYt ? (
                        <button
                          type="button"
                          onClick={() => handlePlayYouTube(item)}
                          className="btn-neon-primary flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
                        >
                          <Youtube className="h-4 w-4" />
                          <span>{tr(lang, 'Watch on YouTube', 'ইউটিউবে দেখুন')}</span>
                        </button>
                      ) : (
                        safeMedia && (
                          <a
                            href={safeMedia}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handleOpenMedia(item)}
                            className="btn-glass-outline inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{tr(lang, 'Watch Media', 'মিডিয়া দেখুন')}</span>
                          </a>
                        )
                      )}

                      {hasRewardProgram && (
                        <button
                          type="button"
                          disabled={
                            submittingId === item.id ||
                            !eligible ||
                            usedToday >= item.dailyLimit ||
                            (Boolean(safeMedia) && !hasOpened)
                          }
                          onClick={() => handleClaim(item)}
                          className="btn-glass-outline inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>
                            {!eligible
                              ? tr(lang, 'Reward Verification Off', 'রিওয়ার্ড ভেরিফিকেশন বন্ধ')
                              : usedToday >= item.dailyLimit
                                ? tr(lang, 'Daily Limit Reached', 'দৈনিক সীমা শেষ')
                                : submittingId === item.id
                                  ? '...'
                                  : t(lang, 'submitClaim')}
                          </span>
                        </button>
                      )}

                      {itemFeedback && (
                        <p
                          className={`text-xs font-medium ${
                            itemFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {itemFeedback.msg}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Reward History */}
      {profile && (
        <section className="mt-10 glass-surface rounded-3xl p-6">
          <h2 className="font-display text-xl font-extrabold text-[#2D0A31]">
            {t(lang, 'yourRewardHistory')}
          </h2>

          {claims.length === 0 ? (
            <p className="mt-3 text-sm text-[#5C2563]">{t(lang, 'noClaimsYet')}</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#7C3AED]/15 text-xs uppercase text-[#65316B]">
                    <th className="py-2.5 pr-4">{tr(lang, 'Item', 'আইটেম')}</th>
                    <th className="py-2.5 pr-4">{tr(lang, 'Date', 'তারিখ')}</th>
                    <th className="py-2.5 pr-4 text-right">{tr(lang, 'Points', 'পয়েন্ট')}</th>
                    <th className="py-2.5">{tr(lang, 'Status', 'অবস্থা')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#7C3AED]/10">
                  {claims.map((claim) => (
                    <tr key={claim.id} className="hover:bg-white/40">
                      <td className="py-3 pr-4 font-semibold text-[#2D0A31]">{claim.itemTitle}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#65316B] tabular-nums">
                        {formatDate(claim.createdAtMs || claim.claimDay, lang)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-bold text-[#2D0A31] tabular-nums">
                        +{formatNumber(claim.rewardPoints, lang)}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold capitalize ${
                            claim.status === 'approved'
                              ? 'text-emerald-700'
                              : claim.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {claim.status === 'approved' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : claim.status === 'rejected' ? (
                            <XCircle className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {claim.status === 'approved'
                            ? tr(lang, 'Approved', 'অনুমোদিত')
                            : claim.status === 'rejected'
                              ? tr(lang, 'Rejected', 'বাতিল')
                              : tr(lang, 'Pending', 'অপেক্ষমাণ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <SubscribeBeforeVideoModal
        isOpen={Boolean(playingItem)}
        siteName={playingItem?.title || ''}
        videoUrl={playingItem?.mediaUrl || ''}
        youtubeChannelUrl={safeChannelUrl}
        lang={lang}
        onClose={() => setPlayingItem(null)}
      />
    </div>
  );
};
