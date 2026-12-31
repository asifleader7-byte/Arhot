import { CheckCircle2, Clock, Crown, Save, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { VipRequestItem, VipSettings } from '../../types';

interface VipManagerPanelProps {
  vipSettings: VipSettings;
  requests: VipRequestItem[];
  onSaveSettings: (next: VipSettings) => Promise<void>;
  onApprove: (req: VipRequestItem, note?: string) => Promise<void>;
  onReject: (req: VipRequestItem, note?: string) => Promise<void>;
}

export function VipManagerPanel({
  vipSettings,
  requests,
  onSaveSettings,
  onApprove,
  onReject,
}: VipManagerPanelProps) {
  const [draft, setDraft] = useState<VipSettings>(vipSettings);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [savingSettings, setSavingSettings] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(vipSettings);
  }, [vipSettings]);

  const filteredRequests = requests.filter((r) => filter === 'all' || r.status === filter);
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);
    try {
      await onSaveSettings(draft);
      setFeedback({ type: 'ok', text: 'VIP পেমেন্ট নাম্বার ও প্যাকেজ সেটিংস সেভ হয়েছে।' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save VIP settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAction = async (req: VipRequestItem, action: 'approve' | 'reject') => {
    setBusyId(req.id);
    setFeedback(null);
    try {
      if (action === 'approve') {
        await onApprove(req, `${req.durationDays} দিনের VIP চালু করা হয়েছে`);
        setFeedback({
          type: 'ok',
          text: `${req.userEmail}-এর আইডি সফলভাবে VIP মোডে চালু করা হয়েছে!`,
        });
      } else {
        await onReject(req, 'ট্রানজেকশন কোড মেলেনি');
        setFeedback({ type: 'ok', text: 'অনুরোধটি বাতিল করা হয়েছে।' });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
          <Crown className="w-6 h-6 text-[#F5C451]" />
          VIP অনুরোধ ও পেমেন্ট সেটিংস
        </h2>
        <p className="text-sm text-zinc-400 mt-1">
          ব্যবহারকারীর পেমেন্ট যাচাই করে কনফার্ম করলেই তার আইডি স্বয়ংক্রিয়ভাবে ৩ দিনের অ্যাড-ফ্রি VIP হয়ে যাবে।
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#00F5FF]/12 border-[#00F5FF]/40 text-cyan-100'
              : 'bg-[#E11D48]/14 border-[#E11D48]/40 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* VIP Requests Queue */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'pending', label: `পেনডিং (${pendingCount})` },
              { id: 'approved', label: 'কনফার্মড' },
              { id: 'rejected', label: 'বাতিল' },
              { id: 'all', label: `সব (${requests.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-9 px-4 rounded-xl text-xs font-medium cursor-pointer border transition-colors ${
                filter === tab.id
                  ? 'neon-btn border-transparent'
                  : 'bg-white/6 border-white/12 text-zinc-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-white/10 text-xs text-zinc-400">
                  <th className="py-3.5 px-4 font-medium">ইউজার</th>
                  <th className="py-3.5 px-4 font-medium">প্রেরকের নাম্বার</th>
                  <th className="py-3.5 px-4 font-medium">TrxID</th>
                  <th className="py-3.5 px-4 font-medium">পরিমাণ</th>
                  <th className="py-3.5 px-4 font-medium">অবস্থা</th>
                  <th className="py-3.5 px-4 font-medium text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-sm">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-zinc-400">
                      এই তালিকায় কোনো VIP অনুরোধ নেই।
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">{req.userName}</div>
                        <div className="text-xs text-zinc-400">{req.userEmail}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-200">
                        {req.senderNumber}
                        <div className="text-[11px] text-zinc-500">{req.paymentMethod}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#00F5FF] font-semibold">
                        {req.transactionId}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#F5C451] font-semibold">
                        ৳{req.amount}
                        <div className="text-[11px] text-zinc-500">{req.durationDays} দিন</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            req.status === 'approved'
                              ? 'text-[#00F5FF]'
                              : req.status === 'rejected'
                              ? 'text-[#E11D48]'
                              : 'text-[#F5C451]'
                          }`}
                        >
                          {req.status === 'approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {req.status === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                          {req.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                          {req.status === 'approved'
                            ? 'কনফার্মড'
                            : req.status === 'rejected'
                            ? 'বাতিল'
                            : 'পেনডিং'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          {req.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => void handleAction(req, 'approve')}
                              className="h-9 px-3 rounded-lg bg-[#00F5FF]/20 hover:bg-[#00F5FF]/35 border border-[#00F5FF]/50 text-[#00F5FF] text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              কনফার্ম করুন
                            </button>
                          )}
                          {req.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => void handleAction(req, 'reject')}
                              className="h-9 px-3 rounded-lg bg-[#E11D48]/18 hover:bg-[#E11D48]/35 border border-[#E11D48]/45 text-rose-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              বাতিল
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* VIP Package & Payment Number Settings */}
      <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 space-y-5 max-w-3xl">
        <h3 className="font-display text-lg font-bold text-white">পেমেন্ট নাম্বার ও প্যাকেজ সেটিংস</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs text-zinc-300">পেমেন্ট নাম্বার (bKash / Nagad / Rocket) *</label>
            <input
              type="text"
              required
              value={draft.paymentNumber}
              onChange={(e) => setDraft((p) => ({ ...p, paymentNumber: e.target.value }))}
              placeholder="01XXXXXXXXX"
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-base font-mono text-[#00F5FF] focus:outline-none focus:border-[#00F5FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">দাম (টাকা)</label>
            <input
              type="number"
              min={1}
              required
              value={draft.priceBdt}
              onChange={(e) => setDraft((p) => ({ ...p, priceBdt: Number(e.target.value) || 30 }))}
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">মেয়াদ (দিন)</label>
            <input
              type="number"
              min={1}
              required
              value={draft.durationDays}
              onChange={(e) =>
                setDraft((p) => ({ ...p, durationDays: Number(e.target.value) || 3 }))
              }
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">প্যাকেজের নাম</label>
            <input
              type="text"
              value={draft.packageName}
              onChange={(e) => setDraft((p) => ({ ...p, packageName: e.target.value }))}
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">পেমেন্ট মেথড নোট</label>
            <input
              type="text"
              value={draft.paymentMethods}
              onChange={(e) => setDraft((p) => ({ ...p, paymentMethods: e.target.value }))}
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs text-zinc-300">নির্দেশনা (ইউজারদের দেখাবে)</label>
            <textarea
              rows={3}
              value={draft.instructions}
              onChange={(e) => setDraft((p) => ({ ...p, instructions: e.target.value }))}
              className="w-full p-3 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingSettings}
          className="h-11 px-6 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {savingSettings ? 'সেভ হচ্ছে...' : 'VIP সেটিংস সেভ করুন'}
        </button>
      </form>
    </div>
  );
}
