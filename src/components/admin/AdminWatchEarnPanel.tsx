import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import type { RewardClaim, WatchEarnItem } from '../../types';
import {
  deleteWatchEarnItem,
  reviewRewardClaim,
  saveWatchEarnItem,
} from '../../lib/dataService';
import { formatDate } from '../../lib/currency';
import { isSafeHttpUrl } from '../../lib/validation';

interface AdminWatchEarnPanelProps {
  items: WatchEarnItem[];
  claims: RewardClaim[];
  onRefresh: () => void;
}

export const AdminWatchEarnPanel: React.FC<AdminWatchEarnPanelProps> = ({
  items,
  claims,
  onRefresh,
}) => {
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [description, setDescription] = useState('');
  const [rewardPoints, setRewardPoints] = useState('10');
  const [dailyLimit, setDailyLimit] = useState('1');
  const [rewardedAdApproved, setRewardedAdApproved] = useState(true);
  const [published, setPublished] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!isSafeHttpUrl(mediaUrl)) {
      setErr('Media URL must start with https:// or http://');
      return;
    }
    try {
      await saveWatchEarnItem({
        title,
        description,
        mediaUrl,
        thumbnailUrl,
        rewardPoints: Number(rewardPoints) || 0,
        dailyLimit: Number(dailyLimit) || 1,
        rewardedAdApproved,
        published,
      });
      setTitle('');
      setMediaUrl('');
      setThumbnailUrl('');
      setDescription('');
      setMsg('Watch & Earn item saved.');
      onRefresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to add item.');
    }
  };

  const handleDecision = async (claimId: string, decision: 'approved' | 'rejected') => {
    setBusyId(claimId);
    setErr('');
    setMsg('');
    try {
      await reviewRewardClaim(
        claimId,
        decision,
        decision === 'approved' ? 'Approved by admin review.' : 'Rejected by admin review.'
      );
      setMsg(`Claim ${decision}.`);
      onRefresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Review failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
        Watch & Earn Manager
      </h2>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800">
          {err}
        </div>
      )}

      {/* Pending Claims Review */}
      <section className="glass-surface rounded-2xl p-5">
        <h3 className="font-display text-lg font-bold text-[#2D0A31]">
          Reward Claims Queue ({claims.filter((c) => c.status === 'pending').length} pending)
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#7C3AED]/15 text-xs uppercase text-[#65316B]">
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3 text-right">Points</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7C3AED]/10">
              {claims.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-[#65316B]">
                    No reward claims submitted yet.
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
                      {formatDate(claim.createdAtMs || claim.claimDay)}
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
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === claim.id}
                            onClick={() => void handleDecision(claim.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold capitalize text-[#65316B]">
                          {claim.status}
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
          Add Watch & Earn Content
        </h3>
        <input
          className="input-glass"
          placeholder="Title *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="url"
          className="input-glass font-mono text-xs"
          placeholder="Media URL (https://...) *"
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
          required
        />
        <input
          className="input-glass text-xs"
          placeholder="Thumbnail URL (optional)"
          value={thumbnailUrl}
          onChange={(e) => setThumbnailUrl(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min="0"
            max="10000"
            className="input-glass font-mono"
            placeholder="Points"
            value={rewardPoints}
            onChange={(e) => setRewardPoints(e.target.value)}
          />
          <input
            type="number"
            min="1"
            max="100"
            className="input-glass font-mono"
            placeholder="Daily limit"
            value={dailyLimit}
            onChange={(e) => setDailyLimit(e.target.value)}
          />
        </div>
        <textarea
          className="input-glass sm:col-span-2"
          rows={2}
          placeholder="Short description / task instructions"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-4 text-xs font-bold text-[#4A1252]">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={rewardedAdApproved}
                onChange={(e) => setRewardedAdApproved(e.target.checked)}
              />
              Rewarded Ad Approved
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
              />
              Published
            </label>
          </div>
          <button
            type="submit"
            className="btn-neon-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <Plus className="h-4 w-4" /> Add Item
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
                +{item.rewardPoints} pts · {item.dailyLimit}/day · {item.published ? 'Live' : 'Draft'}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await deleteWatchEarnItem(item.id);
                onRefresh();
              }}
              className="rounded-lg bg-white/80 p-2 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
