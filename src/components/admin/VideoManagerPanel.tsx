import {
  Edit3,
  Eye,
  EyeOff,
  Play,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { CategoryItem, VideoItem, VideoStatus } from '../../types';
import { uploadMediaFile } from '../../lib/mediaUpload';
import { formatViews, generateVideoId, isSafeMediaUrl } from '../../lib/validation';
import { VideoPlayer } from '../VideoPlayer';

interface VideoManagerPanelProps {
  videos: VideoItem[];
  categories: CategoryItem[];
  adminUid: string;
  featuredOnly?: boolean;
  onCreate: (input: Omit<VideoItem, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdate: (
    videoId: string,
    updates: Partial<
      Pick<
        VideoItem,
        | 'title'
        | 'description'
        | 'thumbnailUrl'
        | 'videoUrl'
        | 'categoryId'
        | 'categoryName'
        | 'duration'
        | 'views'
        | 'status'
        | 'featured'
      >
    >
  ) => Promise<void>;
  onDelete: (videoId: string) => Promise<void>;
}

interface FormState {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  categoryId: string;
  duration: string;
  views: number;
  status: VideoStatus;
  featured: boolean;
}

const EMPTY_FORM = (defaultCatId: string): FormState => ({
  id: '',
  title: '',
  description: '',
  thumbnailUrl: '',
  videoUrl: '',
  categoryId: defaultCatId,
  duration: '01:00',
  views: 0,
  status: 'published',
  featured: false,
});

export function VideoManagerPanel({
  videos,
  categories,
  featuredOnly = false,
  onCreate,
  onUpdate,
  onDelete,
}: VideoManagerPanelProps) {
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => EMPTY_FORM(categories[0]?.id || 'cat-cinema'));
  const [previewVideo, setPreviewVideo] = useState<VideoItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadState, setUploadState] = useState<{ field: 'thumb' | 'video'; pct: number } | null>(
    null
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const displayedVideos = videos.filter((v) => {
    if (featuredOnly && !v.featured) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      v.title.toLowerCase().includes(q) ||
      v.categoryName.toLowerCase().includes(q) ||
      v.id.toLowerCase().includes(q)
    );
  });

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM(categories[0]?.id || 'cat-cinema'));
    setFeedback(null);
    setFormOpen(true);
  };

  const openEditForm = (v: VideoItem) => {
    setEditingId(v.id);
    setForm({
      id: v.id,
      title: v.title,
      description: v.description,
      thumbnailUrl: v.thumbnailUrl,
      videoUrl: v.videoUrl,
      categoryId: v.categoryId,
      duration: v.duration,
      views: v.views,
      status: v.status,
      featured: v.featured,
    });
    setFeedback(null);
    setFormOpen(true);
  };

  const handleFileUpload = async (file: File, field: 'thumb' | 'video') => {
    setUploadState({ field, pct: 0 });
    setFeedback(null);
    try {
      const folder = field === 'thumb' ? 'thumbnails' : 'videos';
      const result = await uploadMediaFile(file, folder, (pct) =>
        setUploadState({ field, pct })
      );
      setForm((prev) =>
        field === 'thumb' ? { ...prev, thumbnailUrl: result.url } : { ...prev, videoUrl: result.url }
      );
      setFeedback({
        type: 'ok',
        text: field === 'thumb' ? 'Thumbnail uploaded.' : 'Video file uploaded.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      setUploadState(null);
      if (field === 'thumb' && thumbInputRef.current) thumbInputRef.current.value = '';
      if (field === 'video' && videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ type: 'err', text: 'Please enter a video title.' });
      return;
    }
    if (!form.videoUrl.trim() || !isSafeMediaUrl(form.videoUrl)) {
      setFeedback({ type: 'err', text: 'Please provide a valid video URL or upload a video file.' });
      return;
    }
    if (form.thumbnailUrl && !isSafeMediaUrl(form.thumbnailUrl)) {
      setFeedback({ type: 'err', text: 'Thumbnail URL must start with https://, http://, or /uploads/.' });
      return;
    }

    const cat = categories.find((c) => c.id === form.categoryId);
    const categoryName = cat?.name || 'General';
    const categoryId = cat?.id || form.categoryId || 'cat-general';

    setBusy(true);
    setFeedback(null);
    try {
      if (editingId) {
        await onUpdate(editingId, {
          title: form.title.trim(),
          description: form.description.trim(),
          thumbnailUrl: form.thumbnailUrl.trim(),
          videoUrl: form.videoUrl.trim(),
          categoryId,
          categoryName,
          duration: form.duration.trim() || '00:00',
          views: Math.max(0, Math.round(form.views)),
          status: form.status,
          featured: form.featured,
        });
        setFeedback({ type: 'ok', text: 'Video updated successfully.' });
      } else {
        const videoId = form.id.trim() || generateVideoId(form.title);
        await onCreate({
          id: videoId,
          title: form.title.trim(),
          description: form.description.trim(),
          thumbnailUrl: form.thumbnailUrl.trim(),
          videoUrl: form.videoUrl.trim(),
          categoryId,
          categoryName,
          duration: form.duration.trim() || '00:00',
          views: Math.max(0, Math.round(form.views)),
          status: form.status,
          featured: form.featured,
        });
        setFeedback({ type: 'ok', text: 'New video added to library.' });
      }
      setFormOpen(false);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save video.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {featuredOnly ? 'Featured Videos' : 'Video Management'}
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            {featuredOnly
              ? 'Manage which videos appear in the hero spotlight and Featured section.'
              : 'Upload videos, add streaming URLs, edit details, publish or unpublish entries.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="h-11 px-5 rounded-xl neon-btn text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Video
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

      {/* Search */}
      <input
        type="search"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Filter videos by title, category, or ID..."
        className="w-full sm:max-w-md h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#00F5FF]"
      />

      {/* Create / Edit Video Form */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-5 six-neon-border">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white">
              {editingId ? `Edit Video (${editingId})` : 'Add New Video'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            ref={thumbInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileUpload(f, 'thumb');
            }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileUpload(f, 'video');
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-zinc-300">Video Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Enter video title"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-zinc-300">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Write a concise description..."
                className="w-full p-3 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-zinc-300">
                  ভিডিও উৎস (সরাসরি MP4 / M3U8 / WebM লিঙ্ক বা আপলোড) *
                </label>
                <button
                  type="button"
                  disabled={Boolean(uploadState)}
                  onClick={() => videoInputRef.current?.click()}
                  className="text-xs font-medium text-[#00F5FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadState?.field === 'video'
                    ? `আপলোড হচ্ছে ${uploadState.pct}%`
                    : 'ফোন/পিসি থেকে ভিডিও আপলোড'}
                </button>
              </div>
              <input
                type="url"
                required
                value={form.videoUrl}
                onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
                placeholder="https://cdn.example.com/video.mp4 অথবা .m3u8 লিঙ্ক"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              />
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                দ্রুত ও লোডিং-মুক্ত প্লেব্যাকের জন্য সরাসরি <span className="text-[#00F5FF]">.mp4</span> বা{' '}
                <span className="text-[#00F5FF]">.m3u8 (HLS)</span> লিঙ্ক ব্যবহার করুন অথবা ফাইল আপলোড করুন।
                সাধারণ ওয়েব পেজ লিঙ্ক সরাসরি প্লেয়ারে চলে না।
              </p>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-zinc-300">Thumbnail Image URL</label>
                <button
                  type="button"
                  disabled={Boolean(uploadState)}
                  onClick={() => thumbInputRef.current?.click()}
                  className="text-xs font-medium text-[#F5C451] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadState?.field === 'thumb' ? `Uploading ${uploadState.pct}%` : 'Upload Thumbnail'}
                </button>
              </div>
              <input
                type="url"
                value={form.thumbnailUrl}
                onChange={(e) => setForm((p) => ({ ...p, thumbnailUrl: e.target.value }))}
                placeholder="https://example.com/thumb.jpg or upload from device"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                className="w-full h-11 px-3 rounded-xl bg-[#0e0e18] border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Duration</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                placeholder="04:32"
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as VideoStatus }))}
                className="w-full h-11 px-3 rounded-xl bg-[#0e0e18] border border-white/14 text-sm text-white focus:outline-none focus:border-[#00F5FF]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-300">Initial Views</label>
              <input
                type="number"
                min={0}
                value={form.views}
                onChange={(e) => setForm((p) => ({ ...p, views: Number(e.target.value) || 0 }))}
                className="w-full h-11 px-4 rounded-xl bg-white/6 border border-white/14 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#00F5FF]"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-3 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                className="w-4 h-4 accent-[#F5C451]"
              />
              <span className="text-sm text-zinc-200">Highlight in Featured Videos</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={busy || Boolean(uploadState)}
              className="h-11 px-6 rounded-xl neon-btn text-sm cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Create Video'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-11 px-5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-sm text-zinc-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Video Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-white/10 text-xs text-zinc-400">
                <th className="py-3.5 px-4 font-medium">Video</th>
                <th className="py-3.5 px-4 font-medium">Category</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Views</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {displayedVideos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-zinc-400">
                    {featuredOnly
                      ? 'No featured videos yet. Mark any video as featured from Video Management.'
                      : 'No videos found. Click "Add Video" to upload your first video.'}
                  </td>
                </tr>
              ) : (
                displayedVideos.map((v) => (
                  <tr key={v.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-16 aspect-video rounded-lg overflow-hidden bg-white/6 shrink-0">
                          {v.thumbnailUrl.trim() ? (
                            <img
                              src={v.thumbnailUrl.trim()}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate max-w-[260px]">
                            {v.title}
                          </div>
                          <div className="text-xs text-zinc-500 font-mono truncate max-w-[240px]">
                            {v.id} · {v.duration}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{v.categoryName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-medium ${
                          v.status === 'published' ? 'text-[#00F5FF]' : 'text-zinc-400'
                        }`}
                      >
                        {v.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      {v.featured && (
                        <span className="text-xs text-[#F5C451] ml-2">· Featured</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300">
                      {formatViews(v.views)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewVideo(v)}
                          title="Preview video"
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onUpdate(v.id, { featured: !v.featured })}
                          title={v.featured ? 'Remove from featured' : 'Feature video'}
                          className={`w-9 h-9 rounded-lg inline-flex items-center justify-center hover:bg-white/10 cursor-pointer ${
                            v.featured ? 'text-[#F5C451]' : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${v.featured ? 'fill-[#F5C451]' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdate(v.id, {
                              status: v.status === 'published' ? 'draft' : 'published',
                            })
                          }
                          title={v.status === 'published' ? 'Unpublish' : 'Publish'}
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-300 hover:text-[#00F5FF] hover:bg-white/10 cursor-pointer"
                        >
                          {v.status === 'published' ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(v)}
                          title="Edit video"
                          className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === v.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              void onDelete(v.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-[#E11D48] text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(v.id)}
                            title="Delete video"
                            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-zinc-400 hover:text-[#E11D48] hover:bg-white/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* In-Dashboard Preview Modal */}
      {previewVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="max-w-4xl w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white truncate pr-4">
                Preview: {previewVideo.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <VideoPlayer
              videoUrl={previewVideo.videoUrl}
              posterUrl={previewVideo.thumbnailUrl}
              title={previewVideo.title}
            />
          </div>
        </div>
      )}
    </div>
  );
}
