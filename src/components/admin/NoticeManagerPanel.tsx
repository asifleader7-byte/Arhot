import { Eye, Megaphone, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NoticeSettings } from '../../types';
import { isSafeMediaUrl } from '../../lib/validation';
import { NoticeBoardModal } from '../NoticeBoardModal';

interface NoticeManagerPanelProps {
  settings: NoticeSettings;
  onSave: (next: NoticeSettings) => Promise<void>;
}

export function NoticeManagerPanel({ settings, onSave }: NoticeManagerPanelProps) {
  const [draft, setDraft] = useState<NoticeSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.telegramUrl && !isSafeMediaUrl(draft.telegramUrl)) {
      setFeedback({ type: 'err', text: 'টেলিগ্রাম লিঙ্কটি অবশ্যই https:// দিয়ে শুরু হতে হবে।' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await onSave(draft);
      setFeedback({ type: 'ok', text: 'নোটিশ বোর্ড সেটিংস সেভ হয়েছে।' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Save failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-[#00F5FF]" />
            নোটিশ বোর্ড ম্যানেজমেন্ট
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            অ্যাপে ঢুকেই ভিজিটরদের সামনে এই নোটিশ পপআপ দেখাবে—টেলিগ্রাম বাটন ও বড় ক্লোজ বাটনসহ।
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/14 text-sm text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Eye className="w-4 h-4 text-[#00F5FF]" />
          প্রিভিউ দেখুন
        </button>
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

      <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 space-y-5">
        <label className="flex items-center justify-between gap-4 pb-3 border-b border-white/10 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-white">নোটিশ বোর্ড চালু রাখুন</div>
            <div className="text-xs text-zinc-400">বন্ধ করলে অ্যাপে ঢোকার সময় পপআপ দেখাবে না।</div>
          </div>
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(e) => setDraft((p) => ({ ...p, enabled: e.target.checked }))}
            className="w-5 h-5 accent-[#00F5FF]"
          />
        </label>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-300">নোটিশ শিরোনাম *</label>
          <input
            type="text"
            required
            value={draft.title}
            onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
            className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-300">নোটিশের বার্তা</label>
          <textarea
            rows={4}
            value={draft.message}
            onChange={(e) => setDraft((p) => ({ ...p, message: e.target.value }))}
            className="w-full p-3 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">বাটনের লেখা</label>
            <input
              type="text"
              value={draft.buttonText}
              onChange={(e) => setDraft((p) => ({ ...p, buttonText: e.target.value }))}
              placeholder="টেলিগ্রাম চ্যানেলে যুক্ত হন"
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">টেলিগ্রাম চ্যানেল লিঙ্ক</label>
            <input
              type="url"
              value={draft.telegramUrl}
              onChange={(e) => setDraft((p) => ({ ...p, telegramUrl: e.target.value }))}
              placeholder="https://t.me/your_channel"
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 pt-2 cursor-pointer">
          <div>
            <div className="text-sm font-medium text-white">প্রতি ভিজিটে দেখাবে</div>
            <div className="text-xs text-zinc-400">বন্ধ করলে একজন ভিজিটরকে দিনে একবার দেখাবে।</div>
          </div>
          <input
            type="checkbox"
            checked={draft.showEveryVisit}
            onChange={(e) => setDraft((p) => ({ ...p, showEveryVisit: e.target.checked }))}
            className="w-5 h-5 accent-[#00F5FF]"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'সেভ হচ্ছে...' : 'নোটিশ সেভ করুন'}
        </button>
      </form>

      {showPreview && (
        <NoticeBoardModal
          notice={draft}
          language="bn"
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}
