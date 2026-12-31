import { ArrowLeft, Bookmark, BookmarkCheck, Calendar, Clock, Eye } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CategoryItem, GeneralSettings, SavedVideoItem, VideoItem } from '../types';
import { formatViews } from '../lib/validation';
import type { AppLanguage } from '../lib/i18n';
import { SAVED_COLLECTIONS, UI_TEXT } from '../lib/i18n';
import { VideoPlayer } from './VideoPlayer';
import { VideoCard } from './VideoCard';

interface VideoWatchPageProps {
  video: VideoItem;
  allVideos: VideoItem[];
  categories: CategoryItem[];
  settings: GeneralSettings;
  savedRecord: SavedVideoItem | null;
  language: AppLanguage;
  onBack: () => void;
  onSelectVideo: (videoId: string) => void;
  onSaveVideo: (video: VideoItem, savedCategory: string) => void;
  onRemoveSaved: (videoId: string) => void;
}

export function VideoWatchPage({
  video,
  allVideos,
  categories,
  settings,
  savedRecord,
  language,
  onBack,
  onSelectVideo,
  onSaveVideo,
  onRemoveSaved,
}: VideoWatchPageProps) {
  const t = UI_TEXT[language];
  const [pickerOpen, setPickerOpen] = useState(false);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.color));
    return map;
  }, [categories]);

  const related = useMemo(() => {
    const sameCat = allVideos.filter((v) => v.id !== video.id && v.categoryId === video.categoryId);
    const others = allVideos.filter((v) => v.id !== video.id && v.categoryId !== video.categoryId);
    return [...sameCat, ...others].slice(0, 6);
  }, [allVideos, video.id, video.categoryId]);

  const accent = categoryColorMap.get(video.categoryId) || '#00F5FF';
  const uploadedDate = video.createdAt
    ? new Date(video.createdAt).toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <main className="relative z-10 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-medium text-zinc-200 bg-white/8 hover:bg-white/14 border border-white/12 transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 text-[#00F5FF]" />
        {t.backToLibrary}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Player Column */}
        <div className="lg:col-span-8 space-y-6">
          <VideoPlayer
            videoUrl={video.videoUrl}
            posterUrl={video.thumbnailUrl}
            title={video.title}
          />

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
                <span style={{ color: accent }} className="font-semibold">
                  {video.categoryName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {video.duration}
                </span>
                {settings.showViews && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Eye className="w-3.5 h-3.5" />
                      {formatViews(video.views)} {t.views}
                    </span>
                  </>
                )}
                {uploadedDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {uploadedDate}
                    </span>
                  </>
                )}
              </div>

              {/* Save Video Action */}
              <div className="relative">
                {savedRecord ? (
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(video.id)}
                    className="h-10 px-4 rounded-xl bg-[#FF2A85]/18 border border-[#FF2A85]/50 text-pink-100 text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <BookmarkCheck className="w-4 h-4 text-[#FF2A85]" />
                    {t.savedDone} ({savedRecord.savedCategory})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPickerOpen((v) => !v)}
                    className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4 text-[#00F5FF]" />
                    {t.saveVideo}
                  </button>
                )}

                {pickerOpen && !savedRecord && (
                  <div className="absolute right-0 mt-2 w-56 glass-panel rounded-2xl p-3 six-neon-border z-20 space-y-1.5 shadow-2xl">
                    <div className="text-[11px] text-zinc-400 px-2 pb-1">
                      {t.chooseSavedCategory}
                    </div>
                    {SAVED_COLLECTIONS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          onSaveVideo(video, col.id);
                          setPickerOpen(false);
                        }}
                        className="w-full h-9 px-3 rounded-xl hover:bg-white/12 text-left text-sm text-white flex items-center gap-2.5 cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: col.color }}
                        />
                        {language === 'bn' ? col.bn : col.en}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {video.title}
            </h1>

            <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed whitespace-pre-line">
              {video.description || t.noDescription}
            </p>

            <div className="pt-4 border-t border-white/10 text-xs text-zinc-500 font-mono tabular-nums">
              {t.videoId}: {video.id}
            </div>
          </div>
        </div>

        {/* Related Videos Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">{t.upNext}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {related.map((item) => (
              <VideoCard
                key={item.id}
                video={item}
                showViews={settings.showViews}
                onSelect={onSelectVideo}
                accentColor={categoryColorMap.get(item.categoryId) || '#9D4EDD'}
              />
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
