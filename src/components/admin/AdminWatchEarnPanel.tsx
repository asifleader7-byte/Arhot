import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  X,
  XCircle,
  Youtube,
} from 'lucide-react';
import type { Language, RewardClaim, WatchEarnItem } from '../../types';
import { toAdminError } from '../../lib/adminErrors';
import {
  deleteWatchEarnItem,
  reviewRewardClaim,
  saveWatchEarnItem,
} from '../../lib/dataService';
import { formatDate } from '../../lib/currency';
import { tr } from '../../lib/i18n';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
  resolveDirectImageUrl,
  watchItemSchema,
} from '../../lib/validation';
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [description, setDescription] = useState('');
  const [rewardPoints, setRewardPoints] = useState('0');
  const [dailyLimit, setDailyLimit] = useState('1');
  const [rewardedAdApproved, setRewardedAdApproved] = useState(false);
  const [published, setPublished] = useState(true);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const detectedYtId = extractYouTubeVideoId(mediaUrl);
  const autoYtThumb = getYouTubeThumbnailUrl(mediaUrl);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setMediaUrl('');
    setThumbnailUrl('');
    setDescription('');
    setRewardPoints('0');
    setDailyLimit('1');
    setRewardedAdApproved(false);
    setPublished(true);
    setErr('');
  };

  const startEdit = (item: WatchEarnItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setMediaUrl(item.mediaUrl);
    setThumbnailUrl(item.thumbnailUrl || '');
    setDescription(item.description || '');
    setRewardPoints(String(item.rewardPoints || 0));
    setDailyLimit(String(item.dailyLimit || 1));
    setRewardedAdApproved(Boolean(item.rewardedAdApproved));
    setPublished(Boolean(item.published));
    setErr('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');

    const resolvedThumb =
      resolveDirectImageUrl(thumbnailUrl) ||
      thumbnailUrl.trim() ||
      autoYtThumb ||
      '';

    const parsed = watchItemSchema.safeParse({
      title,
      description,
      mediaUrl,
      thumbnailUrl: resolvedThumb,
      rewardPoints: Math.max(0, Number(rewardPoints) || 0),
      dailyLimit: Math.round(Number(dailyLimit) || 1),
      rewardedAdApproved,
      published,
    });
    if (!parsed.success) {
      setErr(toAdminError(parsed.error.issues[0]?.message || 'Invalid input.', lang));
      return;
    }

    setSaving(true);
    try {
      await saveWatchEarnItem({
        ...(editingId ? { id: editingId } : {}),
        title: parsed.data.title,
        description: parsed.data.description || '',
        mediaUrl: parsed.data.mediaUrl,
        thumbnailUrl: parsed.data.thumbnailUrl || '',
        rewardPoints: parsed.data.rewardPoints,
        dailyLimit: parsed.data.dailyLimit,
        rewardedAdApproved: parsed.data.rewardedAdApproved,
        published: parsed.data.published,
      });
      onNotify(
        editingId
          ? tr(lang, 'Success! Video updated.', 'সাকসেসফুল! ভিডিও আপডেট হয়েছে।')
          : tr(lang, 'Success! Video added.', 'সাকসেসফুল! নতুন ভিডিও যুক্ত হয়েছে।'),
        'success'
      );
      resetForm();
      onRefresh();
    } catch (error) {
      const msg = toAdminError(error, lang);
      setErr(msg);
      onNotify(msg, 'error');
    } finally {
      setSaving(false);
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
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
          {tr(lang, 'YouTube Videos & Watch-Earn Manager', 'ইউটিউব ভিডিও ও Watch & Earn ম্যানেজার')}
        </h2>
        <p className="mt-1 text-xs text-[#5C2563]">
          {tr(
            lang,
            'Paste any YouTube video link (normal video, Shorts, Live, or youtu.be). Clicking takes users through a subscribe prompt directly to YouTube (no video plays inside your site).',
            'যেকোনো ইউটিউব ভিডিও লিংক বসান। ক্লিক করলে আগে চ্যানেল সাবস্ক্রাইব পপআপ আসবে, তারপর সরাসরি ইউটিউবে ভিডিও খুলবে (সাইটের ভেতরে কোনো ভিডিও চলবে না)।'
          )}
        </p>
      </div>

      {err && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {err}
        </div>
      )}

      {/* Create / Edit Video Form */}
      <form onSubmit={handleSave} className="glass-surface grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-2">
        <div className="sm:col-span-2 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#2D0A31]">
            <Youtube className="h-5 w-5 text-rose-600" />
            <span>
              {editingId
                ? tr(lang, 'Edit Video / Item', 'ভিডিও / আইটেম এডিট করুন')
                : tr(lang, 'Add YouTube Video or Media Link', 'নতুন ইউটিউব ভিডিও বা মিডিয়া লিংক যোগ করুন')}
            </span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-[#4A1252] hover:bg-white"
            >
              <X className="h-3.5 w-3.5" /> {tr(lang, 'Cancel Edit', 'এডিট বাতিল')}
            </button>
          )}
        </div>

        <input
          className="input-glass"
          placeholder={tr(lang, 'Video Title *', 'ভিডিওর শিরোনাম *')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="url"
          className="input-glass font-mono text-xs"
          placeholder={tr(
            lang,
            'YouTube or Media URL (https://youtu.be/... or youtube.com/watch?v=...) *',
            'ইউটিউব ভিডিও লিংক (https://youtu.be/... বা youtube.com/watch?v=...) *'
          )}
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
          required
        />

        {/* Instant YouTube Auto-Detection */}
        {detectedYtId && autoYtThumb && (
          <div className="sm:col-span-2 rounded-2xl border border-rose-200 bg-rose-50/75 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={autoYtThumb}
                  alt="YouTube thumbnail preview"
                  className="h-14 w-24 shrink-0 rounded-lg object-cover border border-white"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
                    <Youtube className="h-3.5 w-3.5" />
                    <span>
                      {tr(lang, 'YouTube video detected!', 'ইউটিউব ভিডিও শনাক্ত হয়েছে!')}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5C2563]">
                    {tr(
                      lang,
                      'Thumbnail will be loaded automatically. Users will open this directly on YouTube.',
                      'থাম্বনেইল স্বয়ংক্রিয়ভাবে বসে যাবে। ইউজাররা সরাসরি ইউটিউবে গিয়ে ভিডিওটি দেখবেন।'
                    )}
                  </p>
                </div>
              </div>
              <a
                href={mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{tr(lang, 'Open on YouTube', 'ইউটিউবে খুলুন')}</span>
              </a>
            </div>
          </div>
        )}

        <div>
          <input
            className="input-glass text-xs"
            placeholder={tr(
              lang,
              'Custom Thumbnail URL (optional — auto for YouTube)',
              'কাস্টম থাম্বনেইল লিংক (ঐচ্ছিক — ইউটিউবে অটো হবে)'
            )}
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
          />
          {thumbnailUrl.trim() && (
            <ImageUrlPreview url={thumbnailUrl} lang={lang} label="Thumbnail" />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-[#65316B]">
              {tr(lang, 'Reward Points (0 = video only)', 'পয়েন্ট (0 = শুধু ভিডিও)')}
            </label>
            <input
              type="number"
              min="0"
              max="10000"
              className="input-glass font-mono"
              placeholder={tr(lang, 'Points', 'পয়েন্ট')}
              value={rewardPoints}
              onChange={(e) => setRewardPoints(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-[#65316B]">
              {tr(lang, 'Daily Limit', 'দৈনিক সীমা')}
            </label>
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
        </div>

        <textarea
          className="input-glass sm:col-span-2"
          rows={2}
          placeholder={tr(
            lang,
            'Short description or instructions (optional)',
            'সংক্ষিপ্ত বিবরণ বা নির্দেশনা (ঐচ্ছিক)'
          )}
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
              {tr(lang, 'Enable reward claim (optional)', 'রিওয়ার্ড ক্লেইম চালু (ঐচ্ছিক)')}
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
              />
              {tr(lang, 'Published (Visible to users)', 'পাবলিশ করুন (ইউজার দেখবে)')}
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-neon-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>
              {saving
                ? tr(lang, 'Saving...', 'সেভ হচ্ছে...')
                : editingId
                  ? tr(lang, 'Update Video', 'আপডেট করুন')
                  : tr(lang, 'Add Video', 'ভিডিও যুক্ত করুন')}
            </span>
          </button>
        </div>
      </form>

      {/* Existing Videos & Watch Items */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-bold text-[#2D0A31]">
          {tr(
            lang,
            `Published & Draft Videos (${items.length})`,
            `সকল ভিডিও তালিকা (${items.length})`
          )}
        </h3>
        {items.length === 0 ? (
          <div className="glass-surface rounded-2xl p-6 text-center text-xs text-[#65316B]">
            {tr(
              lang,
              'No videos added yet. Paste a YouTube link above to show your channel videos to users.',
              'এখনো কোনো ভিডিও যুক্ত করা হয়নি। উপরে আপনার চ্যানেলের ইউটিউব ভিডিও লিংক বসিয়ে শুরু করুন।'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.map((item) => {
              const ytThumb = getYouTubeThumbnailUrl(item.mediaUrl);
              const thumb = resolveDirectImageUrl(item.thumbnailUrl) || ytThumb;
              const isYt = Boolean(ytThumb);
              return (
                <div
                  key={item.id}
                  className="glass-surface flex items-start gap-3 rounded-2xl p-3.5"
                >
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#FFD1E6] to-[#DDD6FE]">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <PlayCircle className="h-6 w-6 text-[#7C3AED]/70" />
                      </div>
                    )}
                    {isYt && (
                      <span className="absolute bottom-1 right-1 rounded bg-rose-600 px-1 py-0.5 text-[9px] font-bold text-white">
                        YT
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-bold text-[#2D0A31]">{item.title}</h4>
                    <p className="mt-0.5 font-mono text-[11px] text-[#65316B]">
                      {item.rewardedAdApproved && item.rewardPoints > 0
                        ? `+${item.rewardPoints} ${tr(lang, 'pts', 'পয়েন্ট')} · ${item.dailyLimit}/${tr(lang, 'day', 'দিন')}`
                        : tr(lang, 'Channel Video', 'চ্যানেল ভিডিও')}{' '}
                      ·{' '}
                      <span className={item.published ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                        {item.published ? tr(lang, 'Live', 'লাইভ') : tr(lang, 'Draft', 'ড্রাফট')}
                      </span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-1 text-[11px] font-bold text-[#4A1252] hover:bg-white"
                      >
                        <Edit3 className="h-3 w-3" /> {tr(lang, 'Edit', 'এডিট')}
                      </button>
                      <a
                        href={item.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-1 text-[11px] font-bold text-[#7C3AED] hover:bg-white"
                      >
                        <ExternalLink className="h-3 w-3" /> {tr(lang, 'Open', 'খুলুন')}
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteWatchEarnItem(item.id);
                            if (editingId === item.id) resetForm();
                            onNotify(
                              tr(lang, 'Success! Video deleted.', 'সাকসেসফুল! ভিডিও মুছে ফেলা হয়েছে।'),
                              'success'
                            );
                            onRefresh();
                          } catch (error) {
                            onNotify(toAdminError(error, lang), 'error');
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                        aria-label={tr(lang, 'Delete item', 'আইটেম মুছুন')}
                      >
                        <Trash2 className="h-3 w-3" /> {tr(lang, 'Delete', 'মুছুন')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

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
    </div>
  );
};
