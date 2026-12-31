import { useEffect, useState } from 'react';
import type { BackgroundSettings } from '../types';
import { sanitizeHref } from '../lib/validation';

interface DynamicBackgroundProps {
  settings: BackgroundSettings;
}

const POSITION_MAP: Record<BackgroundSettings['position'], string> = {
  center: 'center center',
  top: 'center top',
  bottom: 'center bottom',
  left: 'left center',
  right: 'right center',
};

export function DynamicBackground({ settings }: DynamicBackgroundProps) {
  const safeUrl = sanitizeHref(settings.imageUrl);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [safeUrl]);

  const showImage = settings.enabled && Boolean(safeUrl) && !imageFailed;

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#050507]"
      aria-hidden="true"
    >
      {/* Hidden preloader to catch invalid image URLs without showing broken frames */}
      {showImage && (
        <img
          src={safeUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="hidden"
          onError={() => setImageFailed(true)}
        />
      )}

      {/* Dynamic admin-controlled background image layer */}
      {showImage && (
        <div
          className="absolute inset-0 transition-opacity duration-500 ease-out"
          style={{
            backgroundImage: `url("${safeUrl}")`,
            backgroundSize: settings.size,
            backgroundPosition: POSITION_MAP[settings.position] || 'center center',
            backgroundRepeat: 'no-repeat',
            opacity: Math.max(0, Math.min(100, settings.opacity)) / 100,
            filter: `blur(${Math.max(0, Math.min(24, settings.blur))}px) brightness(${
              Math.max(20, Math.min(160, settings.brightness)) / 100
            })`,
            transform: settings.blur > 0 ? 'scale(1.06)' : 'none',
          }}
        />
      )}

      {/* Ambient six-colour neon lighting orbs (lightweight GPU-composited) */}
      <div
        className="ambient-orb absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full"
        style={{ background: 'radial-gradient(circle, #9D4EDD 0%, #3B82F6 55%, transparent 75%)' }}
      />
      <div
        className="ambient-orb absolute top-1/3 -right-32 w-[460px] h-[460px] rounded-full"
        style={{
          background: 'radial-gradient(circle, #00F5FF 0%, #FF2A85 52%, transparent 75%)',
          animationDelay: '-3.5s',
        }}
      />
      <div
        className="ambient-orb absolute -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full"
        style={{
          background: 'radial-gradient(circle, #E11D48 0%, #F5C451 55%, transparent 75%)',
          animationDelay: '-7s',
        }}
      />

      {/* Contrast-preserving dark readability scrim */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: `linear-gradient(180deg, rgba(5,5,7,${
            Math.max(0, Math.min(95, settings.overlayOpacity)) / 100
          }) 0%, rgba(5,5,7,${
            Math.min(0.95, settings.overlayOpacity / 100 + 0.14)
          }) 60%, rgba(5,5,7,0.96) 100%)`,
        }}
      />
    </div>
  );
}
