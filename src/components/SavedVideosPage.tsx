import { Bookmark, Crown, Lock, Play, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SavedVideoItem, VipSettings } from '../types';
import type { AppLanguage } from '../lib/i18n';
import { SAVED_COLLECTIONS, UI_TEXT } from '../lib/i18n';
import { sanitizeHref } from '../lib/validation';
import { getAdProvider } from '../lib/monetization/adProvider';

interface SavedVideosPageProps {
  savedVideos: SavedVideoItem[];
  language: AppLanguage;
  isVipActive: boolean;
  vipSettings: VipSettings;
  onRemove: (videoId: string) => void;
  onPlayVideo: (videoId: string) => void;
  onGoVip: () => void;
  onGoHome: () => void;
}

export function SavedVideosPage({
  savedVideos,
  language,
  isVipActive,
  vipSettings,
  onRemove,
  onPlayVideo,
  onGoVip,
  onGoHome,
}: SavedVideosPageProps) {
  const t = UI_TEXT[language];
  const [activeCollection, setActiveCollection] = useState<string>('all');
  const [gatedVideo, setGatedVideo] = useState<SavedVideoItem | null>(null);

  const filtered = useMemo(() => {
    if (activeCollection === 'all') return savedVideos;
    return savedVideos.filter((v) => v.savedCategory === activeCollection);
  }, [savedVideos, activeCollection]);

  const handleOpenSaved = async (item: SavedVideoItem) => {
    if (isVipActive) {
      onPlayVideo(item.videoId);
      return;
    }

    const adProvider = getAdProvider();
    if (adProvider.isEnabled && adProvider.canShow('rewarded_unlock')) {
      const result = await adProvider.requestRewardedAd(item.videoId);
      if (result.completed) {
        onPlayVideo(item.videoId);
      }
      return;
    }

    setGatedVideo(item);
  };

  return (
    <main className="relative z-10 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 md:pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-[#FF2A85]" />
            {t.saved}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {isVipActive
              ? t.vipApprovedDesc
              : language === 'bn'
              ? 'ট্রেন্ডিং, ভাইরাল, নিউ ও হট ক্যাটাগরিতে আপনার সেভ করা ভিডিওসমূহ।'
              : 'Your saved videos organized by collection.'}
          </p>
        </div>

        {!isVipActive && (
          <button
            type="button"
            onClick={onGoVip}
            className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#FF2A85] text-black font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-[0_0_24px_-6px_rgba(245,196,81,0.7)]"
          >
            <Crown className="w-4 h-4" />
            {t.goVip} · {vipSettings.priceBdt}৳
          </button>
        )}
      </div>

      {/* Collection filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveCollection('all')}
          className={`h-10 px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            activeCollection === 'all'
              ? 'neon-btn'
              : 'bg-white/6 text-zinc-300 border border-white/10 hover:text-white'
          }`}
        >
          {t.allCategories} ({savedVideos.length})
        </button>
        {SAVED_COLLECTIONS.map((col) => {
          const count = savedVideos.filter((v) => v.savedCategory === col.id).length;
          const active = activeCollection === col.id;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setActiveCollection(col.id)}
              className={`h-10 px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                active ? 'text-white bg-white/14' : 'bg-white/5 text-zinc-300 border-white/10 hover:text-white'
              }`}
              style={active ? { borderColor: col.color, boxShadow: `0 0 18px -6px ${col.color}` } : undefined}
            >
              {language === 'bn' ? col.bn : col.en} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-4">
          <Bookmark className="w-10 h-10 text-zinc-500 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-white">{t.savedEmptyTitle}</h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">{t.savedEmptyDesc}</p>
          <button
            type="button"
            onClick={onGoHome}
            className="neon-btn px-6 py-2.5 rounded-xl text-sm cursor-pointer"
          >
            {t.browseLibrary}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const colMeta = SAVED_COLLECTIONS.find((c) => c.id === item.savedCategory);
            return (
              <div key={item.videoId} className="glass-card rounded-2xl overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() => void handleOpenSaved(item)}
                  className="relative aspect-video w-full overflow-hidden bg-[#0e0e18] group cursor-pointer"
                >
                  {sanitizeHref(item.thumbnailUrl) ? (
                    <img
                      src={sanitizeHref(item.thumbnailUrl)}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-black/65 border border-white/25 backdrop-blur-md flex items-center justify-center text-white">
                      {isVipActive ? (
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      ) : (
                        <Lock className="w-5 h-5 text-[#F5C451]" />
                      )}
                    </span>
                  </div>
                  <span className="absolute bottom-2.5 right-2.5 font-mono tabular-nums text-xs text-white bg-black/75 px-2 py-0.5 rounded-md">
                    {item.duration}
                  </span>
                </button>
                <div className="p-4 flex items-start justify-between gap-3 flex-1">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => void handleOpenSaved(item)}
                      className="text-left font-display text-[15px] font-semibold text-white line-clamp-2 hover:text-[#00F5FF] cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <div className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
                      <span style={{ color: colMeta?.color || '#FF2A85' }} className="font-medium">
                        {item.savedCategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.categoryName}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(item.videoId)}
                    title={t.removeSaved}
                    className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-zinc-400 hover:text-[#E11D48] hover:bg-white/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Honest Ad-Gate / VIP Upgrade Notice Modal */}
      {gatedVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setGatedVideo(null)}
        >
          <div
            className="relative max-w-md w-full glass-panel rounded-3xl p-6 sm:p-7 six-neon-border space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setGatedVideo(null)}
              aria-label={t.close}
              className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-[#F5C451]/18 border border-[#F5C451]/45 flex items-center justify-center">
              <Crown className="w-6 h-6 text-[#F5C451]" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-white">{t.savedAdNoticeTitle}</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">{t.savedAdNoticeDesc}</p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setGatedVideo(null);
                  onGoVip();
                }}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#F5C451] to-[#FF2A85] text-black font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                {t.goVip} ({vipSettings.priceBdt}৳ / {vipSettings.durationDays}{' '}
                {language === 'bn' ? 'দিন' : 'days'})
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = gatedVideo.videoId;
                  setGatedVideo(null);
                  onPlayVideo(id);
                }}
                className="w-full h-11 rounded-xl bg-white/8 hover:bg-white/14 border border-white/14 text-sm text-zinc-200 cursor-pointer"
              >
                {t.watchAnywayPreview}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
