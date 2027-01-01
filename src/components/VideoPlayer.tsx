import {
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  AlertTriangle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { getEmbedInfo, sanitizeHref } from '../lib/validation';

interface VideoPlayerProps {
  videoUrl: string;
  posterUrl?: string;
  title: string;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VideoPlayer({ videoUrl, posterUrl, title }: VideoPlayerProps) {
  const safeSrc = sanitizeHref(videoUrl);
  const safePoster = sanitizeHref(posterUrl || '');
  const embed = getEmbedInfo(safeSrc);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);

  const isHlsSource = /\.m3u8(\?|#|$)/i.test(safeSrc);

  const cycleSpeed = useCallback(() => {
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length;
    const next = speeds[nextIdx];
    setPlaybackRate(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  }, [playbackRate]);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current as
      | (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> })
      | null;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (v.requestPictureInPicture) {
        await v.requestPictureInPicture();
      }
    } catch {
      // PiP not supported on this device
    }
  }, []);

  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3200);
  }, [isPlaying]);

  useEffect(() => {
    retryCountRef.current = 0;
    lastTimeRef.current = 0;
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    setHasError(false);
    setIsLoading(true);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPct(0);

    const v = videoRef.current;
    if (!v || !safeSrc || embed.type !== 'html5') return;

    if (!isHlsSource) {
      if (v.getAttribute('src') !== safeSrc) {
        v.src = safeSrc;
      }
      return;
    }

    if (v.canPlayType('application/vnd.apple.mpegurl')) {
      v.src = safeSrc;
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 60,
        maxMaxBufferLength: 180,
        backBufferLength: 60,
        fragLoadingMaxRetry: 6,
        manifestLoadingMaxRetry: 6,
        levelLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 800,
      });
      hls.loadSource(safeSrc);
      hls.attachMedia(v);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        retryCountRef.current = 0;
        setIsLoading(false);
        setHasError(false);
      });
      hls.on(Hls.Events.FRAG_LOADED, () => {
        retryCountRef.current = 0;
        setHasError(false);
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && retryCountRef.current < 4) {
          retryCountRef.current += 1;
          setIsLoading(true);
          hls.startLoad();
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && retryCountRef.current < 4) {
          retryCountRef.current += 1;
          setIsLoading(true);
          hls.recoverMediaError();
          return;
        }
        setIsLoading(false);
        setHasError(true);
        hls.destroy();
      });
      return () => {
        hls.destroy();
      };
    }

    v.src = safeSrc;
  }, [safeSrc, embed.type, isHlsSource]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || hasError) return;
    if (v.paused) {
      const playPromise = v.play();
      if (playPromise) {
        playPromise.catch((err: unknown) => {
          const name = (err as { name?: string })?.name || '';
          // Never show a stream error for browser autoplay blocks or quick toggle aborts
          if (name === 'NotAllowedError' || name === 'AbortError') {
            setIsLoading(false);
            setIsPlaying(false);
            return;
          }
          setIsLoading(true);
        });
      }
    } else {
      v.pause();
    }
    resetHideTimer();
  }, [hasError, resetHideTimer]);

  const handleVideoError = useCallback(() => {
    const v = videoRef.current;
    if (!v || isHlsSource) return;

    // Silent automatic recovery up to 2 times before showing any fallback message
    if (retryCountRef.current < 2) {
      retryCountRef.current += 1;
      setIsLoading(true);
      setHasError(false);
      const resumeAt = lastTimeRef.current;
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = window.setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.load();
        if (resumeAt > 0) {
          const restore = () => {
            if (videoRef.current) {
              videoRef.current.currentTime = resumeAt;
            }
          };
          videoRef.current.addEventListener('loadedmetadata', restore, { once: true });
        }
        videoRef.current.play().catch(() => {
          // Stay silent if browser blocks autoplay on recovery
        });
      }, 900 * retryCountRef.current);
      return;
    }

    setIsLoading(false);
    setIsPlaying(false);
    setHasError(true);
  }, [isHlsSource]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v || !Number.isFinite(v.duration)) return;
      v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + delta));
      setCurrentTime(v.currentTime);
      lastTimeRef.current = v.currentTime;
      resetHideTimer();
    },
    [resetHideTimer]
  );

  const handleSeek = (value: number) => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(value)) return;
    v.currentTime = value;
    setCurrentTime(value);
    lastTimeRef.current = value;
    resetHideTimer();
  };

  const handleVolumeChange = (nextVol: number) => {
    const v = videoRef.current;
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    if (v) {
      v.volume = nextVol;
      v.muted = nextVol === 0;
    }
  };

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    v.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.75);
      v.volume = 0.75;
    }
    resetHideTimer();
  }, [isMuted, volume, resetHideTimer]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    const v = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (v?.webkitEnterFullscreen) {
        v.webkitEnterFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in restricted frames
    }
    resetHideTimer();
  }, [resetHideTimer]);

  const manualReload = () => {
    retryCountRef.current = 0;
    setHasError(false);
    setIsLoading(true);
    const v = videoRef.current;
    if (v) {
      const resumeAt = lastTimeRef.current;
      v.load();
      if (resumeAt > 0) {
        v.addEventListener(
          'loadedmetadata',
          () => {
            if (videoRef.current) videoRef.current.currentTime = resumeAt;
          },
          { once: true }
        );
      }
      v.play().catch(() => {});
    }
  };

  useEffect(() => {
    if (embed.type !== 'html5') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' || e.key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [embed.type, togglePlay, seekBy, toggleMute, toggleFullscreen]);

  if (!safeSrc) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-[#0a0a12] border border-white/10 flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle className="w-8 h-8 text-[#F5C451] mb-3" />
        <p className="text-sm text-zinc-200 font-medium">কোনো বৈধ ভিডিও লিঙ্ক পাওয়া যায়নি।</p>
      </div>
    );
  }

  if (embed.type !== 'html5' && embed.src) {
    return (
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black six-neon-border six-neon-glow-active">
        <iframe
          src={embed.src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
      className="group relative aspect-video w-full rounded-2xl overflow-hidden bg-black select-none six-neon-border six-neon-glow-active"
    >
      <video
        ref={videoRef}
        src={isHlsSource ? undefined : safeSrc || undefined}
        poster={safePoster || undefined}
        playsInline
        preload="auto"
        onClick={togglePlay}
        onPlay={() => {
          setIsPlaying(true);
          setIsLoading(false);
          setHasError(false);
          resetHideTimer();
        }}
        onPlaying={() => {
          retryCountRef.current = 0;
          setIsLoading(false);
          setHasError(false);
        }}
        onPause={() => {
          setIsPlaying(false);
          setShowControls(true);
        }}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setIsLoading(false);
          setHasError(false);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          const now = v.currentTime || 0;
          setCurrentTime(now);
          lastTimeRef.current = now;
          if (v.buffered.length > 0 && v.duration > 0) {
            setBufferedPct((v.buffered.end(v.buffered.length - 1) / v.duration) * 100);
          }
        }}
        onError={handleVideoError}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {/* Smooth Loading Ring Indicator */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 pointer-events-none">
          <div className="w-12 h-12 arhot-loader-ring p-[3px]">
            <div className="w-full h-full rounded-full bg-black/90" />
          </div>
        </div>
      )}

      {/* Permanent failure fallback only after automatic recovery attempts */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07070e]/95 p-6 text-center">
          <AlertTriangle className="w-9 h-9 text-[#E11D48] mb-3" />
          <h3 className="font-display text-lg font-semibold text-white mb-1">
            ভিডিওটি এই মুহূর্তে চালু করা যায়নি
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-sm mb-5">
            সরাসরি .mp4 বা .m3u8 ফাইলটি যাচাই করুন অথবা আপনার ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={manualReload}
            className="inline-flex items-center gap-2 neon-btn px-5 py-2.5 rounded-xl text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            আবার চালান
          </button>
        </div>
      )}

      {/* Center Play Affordance when paused */}
      {!isPlaying && !isLoading && !hasError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 flex items-center justify-center bg-black/25 cursor-pointer"
        >
          <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center bg-black/65 border border-white/25 backdrop-blur-md text-white shadow-[0_0_32px_rgba(255,42,133,0.48)] transition-transform duration-200 hover:scale-110 active:scale-95">
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
          </span>
        </button>
      )}

      {/* Bottom Controls Bar */}
      {!hasError && (
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent pt-10 pb-3 px-3 sm:px-5 transition-opacity duration-200 ${
            showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Progress / Seek Track */}
          <div className="relative flex items-center h-5 mb-1">
            <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/15 overflow-hidden pointer-events-none">
              <div
                className="h-full bg-white/25 transition-all duration-150"
                style={{ width: `${Math.min(100, bufferedPct)}%` }}
              />
            </div>
            <div
              className="absolute left-0 h-1.5 rounded-full six-neon-gradient pointer-events-none"
              style={{ width: `${Math.min(100, progressPct)}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Seek video position"
              className="relative w-full opacity-0 hover:opacity-100 focus:opacity-100 arhot-slider h-5 z-10"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            {/* Left controls */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white hover:bg-white/12 transition-colors cursor-pointer"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-white ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-zinc-200 hover:bg-white/12 transition-colors cursor-pointer"
                aria-label="Rewind 10 seconds"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-zinc-200 hover:bg-white/12 transition-colors cursor-pointer"
                aria-label="Forward 10 seconds"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 ml-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-zinc-200 hover:bg-white/12 transition-colors cursor-pointer"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-[#FF2A85]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#00F5FF]" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="hidden sm:block w-20 arhot-slider"
                />
              </div>

              <span className="font-mono tabular-nums text-[12px] text-zinc-200 ml-1 sm:ml-2 whitespace-nowrap">
                {formatTime(currentTime)} <span className="text-zinc-500">/</span> {formatTime(duration)}
              </span>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={cycleSpeed}
                className="h-9 sm:h-10 px-2.5 rounded-xl flex items-center justify-center font-mono text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/12 transition-colors cursor-pointer"
                aria-label={`Playback speed ${playbackRate}x`}
                title="Playback speed"
              >
                {playbackRate}x
              </button>

              <button
                type="button"
                onClick={() => void togglePiP()}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/12 transition-colors cursor-pointer"
                aria-label="Picture in Picture"
                title="Picture in Picture"
              >
                <PictureInPicture2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white hover:bg-white/12 transition-colors cursor-pointer"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
