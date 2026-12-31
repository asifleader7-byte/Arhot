import { Eye, Image as ImageIcon, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BackgroundPosition, BackgroundSettings, BackgroundSize } from '../../types';
import { DEFAULT_BACKGROUND_SETTINGS } from '../../lib/defaults';
import { uploadMediaFile } from '../../lib/mediaUpload';
import { isSafeMediaUrl, sanitizeHref } from '../../lib/validation';

interface BackgroundSettingsPanelProps {
  settings: BackgroundSettings;
  onPreviewChange: (draft: BackgroundSettings | null) => void;
  onSave: (next: BackgroundSettings) => Promise<void>;
}

const POSITIONS: { value: BackgroundPosition; label: string }[] = [
  { value: 'center', label: 'Center' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

const SIZES: { value: BackgroundSize; label: string }[] = [
  { value: 'cover', label: 'Cover (fill screen)' },
  { value: 'contain', label: 'Contain (fit whole image)' },
];

export function BackgroundSettingsPanel({
  settings,
  onPreviewChange,
  onSave,
}: BackgroundSettingsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<BackgroundSettings>(settings);
  const [livePreview, setLivePreview] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    onPreviewChange(livePreview ? draft : null);
    return () => {
      onPreviewChange(null);
    };
  }, [draft, livePreview, onPreviewChange]);

  const updateField = <K extends keyof BackgroundSettings>(key: K, value: BackgroundSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Please select a valid image file (JPG, PNG, WebP, or GIF).' });
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setFeedback(null);
    try {
      const res = await uploadMediaFile(file, 'backgrounds', (pct) => setUploadProgress(pct));
      setDraft((prev) => ({ ...prev, imageUrl: res.url, enabled: true }));
      setFeedback({
        type: 'ok',
        text: 'Image uploaded and ready to preview. Click "Save Background" to publish site-wide.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Image upload failed.',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (draft.imageUrl && !isSafeMediaUrl(draft.imageUrl)) {
      setFeedback({ type: 'err', text: 'Image URL must start with https://, http://, or /uploads/.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await onSave(draft);
      setFeedback({ type: 'ok', text: 'Background saved and updated across the public website.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save background settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const safePreviewUrl = sanitizeHref(draft.imageUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Background Settings</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Upload from Android or PC, fine-tune atmosphere, preview live, and persist globally.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLivePreview((v) => !v)}
          className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer whitespace-nowrap ${
            livePreview
              ? 'bg-[#00F5FF]/14 border-[#00F5FF]/50 text-[#00F5FF]'
              : 'bg-white/6 border-white/12 text-zinc-300'
          }`}
        >
          <Eye className="w-4 h-4" />
          Live Preview: {livePreview ? 'On' : 'Off'}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-6">
          {/* Upload / Replace / Remove Row */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-white block">Background Image</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
              }}
              className="hidden"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-11 px-5 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                {uploading ? `Uploading ${uploadProgress}%` : draft.imageUrl ? 'Replace Image' : 'Upload Image'}
              </button>

              <button
                type="button"
                onClick={() => updateField('imageUrl', '')}
                className="h-11 px-4 rounded-xl bg-white/8 hover:bg-[#E11D48]/20 border border-white/14 hover:border-[#E11D48]/50 text-sm text-zinc-200 hover:text-rose-200 inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </button>

              <button
                type="button"
                onClick={() => setDraft({ ...DEFAULT_BACKGROUND_SETTINGS })}
                className="h-11 px-4 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-sm text-zinc-300 inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Default
              </button>
            </div>

            {uploading && (
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full six-neon-gradient transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <label htmlFor="bg-url" className="text-xs text-zinc-400">
                Or paste image URL
              </label>
              <input
                id="bg-url"
                type="url"
                value={draft.imageUrl}
                onChange={(e) => updateField('imageUrl', e.target.value)}
                placeholder="https://example.com/backdrop.jpg"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00F5FF]"
              />
            </div>
          </div>

          {/* Enable Toggle */}
          <label className="flex items-center justify-between gap-4 py-3 border-y border-white/10 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-white">Enable Background Image</div>
              <div className="text-xs text-zinc-400">
                When off, the platform uses the pure black and neon ambient lighting canvas.
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => updateField('enabled', e.target.checked)}
              className="w-5 h-5 accent-[#00F5FF] cursor-pointer"
            />
          </label>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-300">Opacity</span>
                <span className="font-mono tabular-nums text-[#00F5FF]">{draft.opacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={draft.opacity}
                onChange={(e) => updateField('opacity', Number(e.target.value))}
                className="w-full arhot-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-300">Blur</span>
                <span className="font-mono tabular-nums text-[#9D4EDD]">{draft.blur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                value={draft.blur}
                onChange={(e) => updateField('blur', Number(e.target.value))}
                className="w-full arhot-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-300">Brightness</span>
                <span className="font-mono tabular-nums text-[#F5C451]">{draft.brightness}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={160}
                value={draft.brightness}
                onChange={(e) => updateField('brightness', Number(e.target.value))}
                className="w-full arhot-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-300">Dark Readability Overlay</span>
                <span className="font-mono tabular-nums text-[#FF2A85]">{draft.overlayOpacity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={95}
                value={draft.overlayOpacity}
                onChange={(e) => updateField('overlayOpacity', Number(e.target.value))}
                className="w-full arhot-slider"
              />
            </div>
          </div>

          {/* Position & Fit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="bg-position" className="text-xs text-zinc-300">
                Image Position
              </label>
              <select
                id="bg-position"
                value={draft.position}
                onChange={(e) => updateField('position', e.target.value as BackgroundPosition)}
                className="w-full h-11 px-3 rounded-xl bg-[#0e0e18] border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              >
                {POSITIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bg-size" className="text-xs text-zinc-300">
                Image Sizing
              </label>
              <select
                id="bg-size"
                value={draft.size}
                onChange={(e) => updateField('size', e.target.value as BackgroundSize)}
                className="w-full h-11 px-3 rounded-xl bg-[#0e0e18] border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              >
                {SIZES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              disabled={saving || uploading}
              onClick={() => void handleSave()}
              className="h-12 px-7 rounded-xl neon-btn text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Background'}
            </button>
          </div>
        </div>

        {/* Miniature Preview Column */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-sm font-medium text-white">Preview Frame</div>
          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#050507] six-neon-border">
            {draft.enabled && safePreviewUrl ? (
              <div
                className="absolute inset-0 transition-all duration-200"
                style={{
                  backgroundImage: `url("${safePreviewUrl}")`,
                  backgroundSize: draft.size,
                  backgroundPosition: draft.position,
                  backgroundRepeat: 'no-repeat',
                  opacity: draft.opacity / 100,
                  filter: `blur(${draft.blur}px) brightness(${draft.brightness / 100})`,
                  transform: draft.blur > 0 ? 'scale(1.06)' : 'none',
                }}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-zinc-500">
                <ImageIcon className="w-10 h-10" />
              </div>
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `rgba(5,5,7,${draft.overlayOpacity / 100})`,
              }}
            />
            <div className="relative h-full p-5 flex flex-col justify-between">
              <div className="font-display font-bold text-base six-neon-text">A.R.HOT🫦</div>
              <div className="space-y-1">
                <div className="font-display font-bold text-white text-lg">Readability Check</div>
                <p className="text-xs text-zinc-300 max-w-xs">
                  Make sure headlines and video cards stay crisp over your background image.
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-zinc-400">
            Images are automatically compressed before upload for fast loading on Android and desktop browsers.
          </p>
        </div>
      </div>
    </div>
  );
}
