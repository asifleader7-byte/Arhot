import { Save, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { GeneralSettings } from '../../types';
import { uploadMediaFile } from '../../lib/mediaUpload';
import { isSafeMediaUrl } from '../../lib/validation';
import { BrandMark } from '../BrandMark';

interface SettingsPanelProps {
  settings: GeneralSettings;
  onSave: (next: GeneralSettings) => Promise<void>;
}

export function WebsiteSettingsPanel({ settings, onSave }: SettingsPanelProps) {
  const [draft, setDraft] = useState<GeneralSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await onSave(draft);
      setFeedback({ type: 'ok', text: 'Website settings saved.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save website settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Website Settings</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Configure public site identity, footer details, and viewer display options.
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

      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="space-y-1.5">
          <label className="text-xs text-zinc-300">Platform Name</label>
          <input
            type="text"
            required
            value={draft.siteName}
            onChange={(e) => setDraft((p) => ({ ...p, siteName: e.target.value }))}
            className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-300">Tagline</label>
          <textarea
            rows={2}
            value={draft.tagline}
            onChange={(e) => setDraft((p) => ({ ...p, tagline: e.target.value }))}
            className="w-full p-3 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-300">Footer Copyright Text</label>
          <input
            type="text"
            value={draft.footerText}
            onChange={(e) => setDraft((p) => ({ ...p, footerText: e.target.value }))}
            className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-300">Contact Email</label>
          <input
            type="email"
            value={draft.contactEmail}
            onChange={(e) => setDraft((p) => ({ ...p, contactEmail: e.target.value }))}
            className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
          />
        </div>

        <div className="pt-2 border-t border-white/10 space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">Show View Counts</div>
              <div className="text-xs text-zinc-400">Display views beside video metadata on cards and watch pages.</div>
            </div>
            <input
              type="checkbox"
              checked={draft.showViews}
              onChange={(e) => setDraft((p) => ({ ...p, showViews: e.target.checked }))}
              className="w-5 h-5 accent-[#00F5FF]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">Enable Public Search</div>
              <div className="text-xs text-zinc-400">Allow visitors to filter videos from the navigation bar.</div>
            </div>
            <input
              type="checkbox"
              checked={draft.allowSearch}
              onChange={(e) => setDraft((p) => ({ ...p, allowSearch: e.target.checked }))}
              className="w-5 h-5 accent-[#00F5FF]"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}

export function LogoManagementPanel({ settings, onSave }: SettingsPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [logoText, setLogoText] = useState(settings.logoText);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setLogoUrl(settings.logoUrl);
    setLogoText(settings.logoText);
  }, [settings]);

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Please select a PNG, JPG, WebP, or GIF image.' });
      return;
    }
    setUploading(true);
    setProgress(0);
    setFeedback(null);
    try {
      const res = await uploadMediaFile(file, 'logos', (pct) => setProgress(pct));
      setLogoUrl(res.url);
      setFeedback({ type: 'ok', text: 'Logo uploaded. Click "Save Logo" to publish.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Logo upload failed.',
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (logoUrl && !isSafeMediaUrl(logoUrl)) {
      setFeedback({ type: 'err', text: 'Logo URL must start with https://, http://, or /uploads/.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await onSave({
        ...settings,
        logoUrl: logoUrl.trim(),
        logoText: logoText.trim() || 'A.R.HOT🫦',
      });
      setFeedback({ type: 'ok', text: 'Brand logo updated across the site.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save logo.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Logo Management</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Upload a custom image logo or customize the glowing neon text wordmark.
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

      <div className="glass-panel rounded-2xl p-6 space-y-6">
        <div className="rounded-xl bg-[#050507] border border-white/10 p-8 flex items-center justify-center">
          <BrandMark logoUrl={logoUrl} logoText={logoText} size="lg" />
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleUpload(f);
          }}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="h-11 px-5 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {uploading ? `Uploading ${progress}%` : 'Upload Logo Image'}
          </button>

          {logoUrl && (
            <button
              type="button"
              onClick={() => setLogoUrl('')}
              className="h-11 px-4 rounded-xl bg-white/8 hover:bg-[#E11D48]/20 border border-white/14 text-sm text-zinc-200 inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Use Text Wordmark
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">Wordmark Text</label>
            <input
              type="text"
              value={logoText}
              onChange={(e) => setLogoText(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300">Logo Image URL</label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="Leave empty for neon text"
              className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={saving || uploading}
          onClick={() => void handleSave()}
          className="h-11 px-6 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Logo'}
        </button>
      </div>
    </div>
  );
}
