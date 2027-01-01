import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import type { Language, RewardClaim, WatchEarnItem } from '../../types';
import { toAdminError } from '../../lib/adminErrors';
import {
  deleteWatchEarnItem,
  reviewRewardClaim,
  saveWatchEarnItem,
} from '../../lib/dataService';
import { formatDate } from '../../lib/currency';
import { tr } from '../../lib/i18n';
import { resolveDirectImageUrl, watchItemSchema } from '../../lib/validation';
import { ImageUrlPreview } from '../ImageUrlPreview';

interface AdminWatchEarnPanelProps {
  lang: Language;
  items: WatchEarnItem[];
  claims: RewardClaim[];
  onRefresh: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const AdminWatchEarnPanel: React.FC<AdminWatchEarnPanelProps> = ({
  lang,
  items,
  claims,
  onRefresh,
  onNotify,
}) => {
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [description, setDescription] = useState('');
  const [rewardPoints, setRewardPoints] = useState('10');
  const [dailyLimit, setDailyLimit] = useState('1');
  const [rewardedAdApproved, setRewardedAdApproved] = useState(false);
  const [published, setPublished] = useState(true);
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const parsed = watchItemSchema.safeParse({
      title,
      description,
      mediaUrl,
      thumbnailUrl,
      rewardPoints: Number(rewardPoints) || 0,
      dailyLimit: Math.round(Number(dailyLimit) || 1),
      rewardedAdApproved,
      published,
    });
    if (!parsed.success) {
      setErr(toAdminError(parsed.error.issues[0]?.message || 'Invalid input.', lang));
      return;
    }
    try {
      await saveWatchEarnItem({
        title: parsed.data.title,
        description: parsed.data.description || '',
        mediaUrl: parsed.data.mediaUrl,
        thumbnailUrl: resolveDirectImageUrl(parsed.data.thumbnailUrl) || parsed.data.thumbnailUrl || '',
        rewardPoints: parsed.data.rewardPoints,
        dailyLimit: parsed.data.dailyLimit,
        rewardedAdApproved: parsed.data.rewardedAdApproved,
        published: parsed.data.published,
      });
      setTitle('');
      setMediaUrl('');
      setThumbnailUrl('');
      setDescription('');
      onNotify(
        tr(lang, 'Success! Watch & Earn item added.', 'সাকসেসফুল! Watch & Earn আইটেম যুক্ত হয়েছে।'),
        'success'
      );
      onRefresh();
    } catch (error) {
      const msg = toAdminError(error, lang);
      setErr(msg);
      onNotify(msg, 'error');
    }
  };

  const handleDecision = async (claimId: string, decision: 'approved' | 'rejected') => {
    setBusyId(claimId);
    setErr('');
    try {
      await reviewRewardClaim(
        claimId,
        decision,
        decision === 'approved'
          ? tr(lang, 'Approved by admin review.', 'অ্যাডমিন যাচাই করে অনুমোদন করেছেন।')
          : tr(lang, 'Rejected by admin review.', 'অ্যাডমিন রিভিউতে বাতিল হয়েছে।')
      );
      onNotify(
        decision === 'approved'
          ? tr(lang, 'Success! Claim approved.', 'সাকসেসফুল! ক্লেইম অনুমোদন করা হয়েছে।')
          : tr(lang, 'Success! Claim rejected.', 'সাকসেসফুল! ক্লেইম বাতিল করা হয়েছে।'),
        'success'
      );
      onRefresh();
    } catch (error) {
      const msg = toAdminError(error, lang);
      setErr(msg);
      onNotify(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        {tr(lang, 'Watch & Earn Manager', 'ওয়াচ ও আর্ন ম্যানেজার')}
      </h2>

      {err && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {err}
        </div>
      )}

      {/* Pending Claims Review */}
      <section className="glass-surface rounded-2xl p-5">
        <h3 className="font-display text-lg font-bold text-[#2D0A31]">
          {tr(
            lang,
            `Reward Claims (${claims.filter((c) => c.status === 'pending').length} pending)`,
            `রিওয়ার্ড ক্লেইম তালিকা (${claims.filter((c) => c.status === 'pending').length} পেন্ডিং)`
          )}
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#7C3AED]/15 text-xs uppercase text-[#65316B]">
                <th className="py-2 pr-3">{tr(lang, 'User', 'ইউজার')}</th>
                <th className="py-2 pr-3">{tr(lang, 'Item', 'আইটেম')}</th>
                <th className="py-2 pr-3 text-right">{tr(lang, 'Points', 'পয়েন্ট')}</th>
                <th className="py-2 pr-3">{tr(lang, 'Date', 'তারিখ')}</th>
                <th className="py-2">{tr(lang, 'Action', 'অ্যাকশন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7C3AED]/10">
              {claims.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-[#65316B]">
                    {tr(lang, 'No reward claims submitted yet.', 'এখনো কোনো রিওয়ার্ড ক্লেইম জমা হয়নি।')}
                  </td>
                </tr>
              ) : (
                claims.map((claim) => (
                  <tr key={claim.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#2D0A31]">
                      {claim.username || claim.userId.slice(0, 8)}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#5C2563]">{claim.itemTitle}</td>
                    <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">
                      +{claim.rewardPoints}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-[#65316B]">
                      {formatDate(claim.createdAtMs || claim.claimDay, lang)}
                    </td>
                    <td className="py-2.5 whitespace-nowrap">
                      {claim.status === 'pending' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === claim.id}
                            onClick={() => void handleDecision(claim.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> {tr(lang, 'Approve', 'অনুমোদন')}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === claim.id}
                            onClick={() => void handleDecision(claim.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> {tr(lang, 'Reject', 'বাতিল')}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold capitalize text-[#65316B]">
                          {claim.status === 'approved'
                            ? tr(lang, 'Approved', 'অনুমোদিত')
                            : tr(lang, 'Rejected', 'বাতিল')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create Item */}
      <form onSubmit={handleAdd} className="glass-surface grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-2">
        <h3 className="sm:col-span-2 font-display text-lg font-bold text-[#2D0A31]">
          {tr(lang, 'Add Watch & Earn Item', 'নতুন Watch & Earn আইটেম যোগ করুন')}
        </h3>
        <input
          className="input-glass"
          placeholder={tr(lang, 'Title *', 'শিরোনাম *')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="url"
          className="input-glass font-mono text-xs"
          placeholder={tr(lang, 'Media URL (https://...) *', 'মিডিয়া লিংক (https://...) *')}
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
          required
        />
        <div>
          <input
            className="input-glass text-xs"
            placeholder={tr(lang, 'Thumbnail URL (optional)', 'থাম্বনেইল লিংক (ঐচ্ছিক)')}
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
          />
          <ImageUrlPreview url={thumbnailUrl} lang={lang} label="Thumbnail" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min="0"
            max="10000"
            className="input-glass font-mono"
            placeholder={tr(lang, 'Points', 'পয়েন্ট')}
            value={rewardPoints}
            onChange={(e) => setRewardPoints(e.target.value)}
          />
          <input
            type="number"
            min="1"
            max="100"
            className="input-glass font-mono"
            placeholder={tr(lang, 'Daily Limit', 'দৈনিক সীমা')}
            value={dailyLimit}
            onChange={(e) => setDailyLimit(e.target.value)}
          />
        </div>
        <textarea
          className="input-glass sm:col-span-2"
          rows={2}
          placeholder={tr(lang, 'Short instructions', 'সংক্ষিপ্ত নির্দেশনা')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-4 text-xs font-bold text-[#4A1252]">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={rewardedAdApproved}
                onChange={(e) => setRewardedAdApproved(e.target.checked)}
              />
              {tr(lang, 'Rewarded claim enabled', 'রিওয়ার্ডেড ক্লেইম অনুমোদিত')}
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
              />
              {tr(lang, 'Published', 'পাবলিশ করুন')}
            </label>
          </div>
          <button
            type="submit"
            className="btn-neon-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <Plus className="h-4 w-4" /> {tr(lang, 'Add Item', 'যুক্ত করুন')}
          </button>
        </div>
      </form>

      {/* Existing items */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.id} className="glass-surface flex items-start justify-between gap-3 rounded-2xl p-4">
            <div>
              <h4 className="font-bold text-[#2D0A31]">{item.title}</h4>
              <p className="mt-1 font-mono text-xs text-[#65316B]">
                +{item.rewardPoints} {tr(lang, 'pts', 'পয়েন্ট')} · {item.dailyLimit}/{tr(lang, 'day', 'দিন')} ·{' '}
                {item.published ? tr(lang, 'Live', 'লাইভ') : tr(lang, 'Draft', 'ড্রাফট')}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await deleteWatchEarnItem(item.id);
                  onNotify(
                    tr(lang, 'Success! Item deleted.', 'সাকসেসফুল! আইটেম মুছে ফেলা হয়েছে।'),
                    'success'
                  );
                  onRefresh();
                } catch (error) {
                  onNotify(toAdminError(error, lang), 'error');
                }
              }}
              className="rounded-lg bg-white/80 p-2 text-rose-600 hover:bg-rose-50"
              aria-label={tr(lang, 'Delete item', 'আইটেম মুছুন')}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
