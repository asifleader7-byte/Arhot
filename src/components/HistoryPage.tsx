import { Clock, History, Play, Trash2 } from 'lucide-react';
import type { WatchHistoryItem } from '../types';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';
import { sanitizeHref } from '../lib/validation';

interface HistoryPageProps {
  history: WatchHistoryItem[];
  language: AppLanguage;
  onPlayVideo: (videoId: string) => void;
  onRemoveItem: (videoId: string) => void;
  onClearAll: () => void;
  onGoHome: () => void;
}

export function HistoryPage({
  history,
  language,
  onPlayVideo,
  onRemoveItem,
  onClearAll,
  onGoHome,
}: HistoryPageProps) {
  const t = UI_TEXT[language];

  return (
    <main className="relative z-10 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 md:pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <History className="w-6 h-6 text-[#00F5FF]" />
            {t.history}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {history.length} {language === 'bn' ? 'টি দেখা ভিডিও' : 'watched items'}
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="h-10 px-4 rounded-xl bg-white/8 hover:bg-[#E11D48]/20 border border-white/12 hover:border-[#E11D48]/45 text-sm text-zinc-200 hover:text-rose-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            {t.clearHistory}
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-4">
          <Clock className="w-10 h-10 text-zinc-500 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-white">{t.historyEmptyTitle}</h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">{t.historyEmptyDesc}</p>
          <button
            type="button"
            onClick={onGoHome}
            className="neon-btn px-6 py-2.5 rounded-xl text-sm cursor-pointer"
          >
            {t.browseLibrary}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.videoId}
              className="glass-card rounded-2xl p-3 sm:p-4 flex items-center gap-4"
            >
              <button
                type="button"
                onClick={() => onPlayVideo(item.videoId)}
                className="relative w-28 sm:w-40 aspect-video rounded-xl overflow-hidden bg-[#0e0e18] shrink-0 cursor-pointer group"
              >
                {sanitizeHref(item.thumbnailUrl) ? (
                  <img
                    src={sanitizeHref(item.thumbnailUrl)}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play className="w-5 h-5 fill-white text-white" />
                </div>
                <span className="absolute bottom-1 right-1 font-mono text-[10px] bg-black/75 text-white px-1.5 py-0.5 rounded">
                  {item.duration}
                </span>
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <button
                  type="button"
                  onClick={() => onPlayVideo(item.videoId)}
                  className="text-left font-display text-sm sm:text-base font-semibold text-white hover:text-[#00F5FF] line-clamp-2 cursor-pointer"
                >
                  {item.title}
                </button>
                <div className="text-xs text-zinc-400">
                  {item.categoryName} ·{' '}
                  {new Date(item.watchedAt).toLocaleString(
                    language === 'bn' ? 'bn-BD' : 'en-US',
                    { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRemoveItem(item.videoId)}
                className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-zinc-400 hover:text-[#E11D48] hover:bg-white/10 cursor-pointer"
                aria-label={t.removeSaved}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
