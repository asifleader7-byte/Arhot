import { Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { VideoItem } from '../types';
import { formatViews, sanitizeHref } from '../lib/validation';

interface VideoCardProps {
  video: VideoItem;
  showViews: boolean;
  onSelect: (videoId: string) => void;
  accentColor?: string;
}

export function VideoCard({ video, showViews, onSelect, accentColor = '#00F5FF' }: VideoCardProps) {
  const safeThumb = sanitizeHref(video.thumbnailUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeThumb]);

  return (
    <button
      type="button"
      onClick={() => onSelect(video.id)}
      className="group text-left w-full glass-card rounded-2xl overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF]"
    >
      {/* 16:9 Media Frame with lazy loading and CSS fallback */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#0e0e18]">
        {safeThumb && !imgFailed ? (
          <img
            src={safeThumb}
            alt={video.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center p-4"
            style={{
              background: `linear-gradient(135deg, ${accentColor}33 0%, #0b0b12 60%, #9D4EDD33 100%)`,
            }}
          >
            <span className="font-display text-sm font-semibold text-zinc-200 line-clamp-2 text-center">
              {video.title}
            </span>
          </div>
        )}

        {/* Measured contrast scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-85 group-hover:opacity-100 transition-opacity duration-200" />

        {/* Hover play trigger */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
          <span className="w-12 h-12 rounded-full flex items-center justify-center bg-black/65 border border-white/25 backdrop-blur-md text-white shadow-[0_0_24px_rgba(0,245,255,0.45)] transition-transform duration-200 group-hover:scale-110">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </span>
        </div>

        {/* Duration marker bottom-right */}
        <span className="absolute bottom-2.5 right-2.5 font-mono tabular-nums text-[12px] font-medium text-white bg-black/75 backdrop-blur-sm px-2 py-0.5 rounded-md">
          {video.duration}
        </span>
      </div>

      {/* Card Body with Zero-Pill unboxed metadata */}
      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <h3 className="font-display text-[15px] sm:text-base font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#00F5FF] transition-colors">
          {video.title}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 mt-auto pt-1">
          <span style={{ color: accentColor }} className="font-medium">
            {video.categoryName}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{video.duration}</span>
          {showViews && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatViews(video.views)} views</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}
