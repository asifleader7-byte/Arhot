import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, X, Youtube } from 'lucide-react';
import type { Language } from '../types';
import { tr } from '../lib/i18n';
import { buildYouTubeSubscribeUrl, isSafeHttpUrl } from '../lib/validation';

interface SubscribeBeforeVideoModalProps {
  isOpen: boolean;
  siteName: string;
  videoUrl: string;
  youtubeChannelUrl?: string;
  lang: Language;
  onClose: () => void;
}

const WAIT_SECONDS = 3;

export const SubscribeBeforeVideoModal: React.FC<SubscribeBeforeVideoModalProps> = ({
  isOpen,
  siteName,
  videoUrl,
  youtubeChannelUrl,
  lang,
  onClose,
}) => {
  const [subClicked, setSubClicked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const safeVideoUrl = isSafeHttpUrl(videoUrl) ? videoUrl.trim() : '';
  const subscribeUrl = buildYouTubeSubscribeUrl(youtubeChannelUrl);
  const hasChannelUrl = Boolean(subscribeUrl);

  useEffect(() => {
    if (!isOpen) return;
    setSubClicked(false);
    setSecondsLeft(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !subClicked || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [isOpen, subClicked, secondsLeft]);

  if (!isOpen || !safeVideoUrl) return null;

  const canOpenVideo = !hasChannelUrl || (subClicked && secondsLeft === 0);

  const handleSubscribeClick = () => {
    setSubClicked(true);
    setSecondsLeft(WAIT_SECONDS);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D0A31]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-video-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-surface-strong relative w-full max-w-md rounded-3xl border border-white/95 p-6 sm:p-7 shadow-[0_28px_70px_-18px_rgba(45,10,49,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/80 p-1.5 text-[#5C2563] hover:bg-white"
          aria-label={tr(lang, 'Close', 'বন্ধ করুন')}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-lg shadow-rose-500/30">
          <Youtube className="h-7 w-7" />
        </div>

        <h3
          id="sub-video-modal-title"
          className="mt-4 text-center font-display text-2xl font-extrabold text-[#2D0A31]"
        >
          {tr(lang, 'Subscribe to Our Channel', 'চ্যানেলটি সাবস্ক্রাইব করুন')}
        </h3>

        <p className="mt-2 text-center text-sm leading-relaxed text-[#4A1C50]">
          {hasChannelUrl
            ? tr(
                lang,
                `Before opening the "${siteName}" tutorial on YouTube, please subscribe to our channel first. After subscribing, tap below to open the video directly in YouTube.`,
                `"${siteName}"-এর ভিডিওটি ইউটিউবে দেখার আগে প্রথমে আমাদের চ্যানেলটি সাবস্ক্রাইব করুন। নিচের বাটনে চাপ দিলে ইউটিউবে সাবস্ক্রাইব কনফার্মেশন খুলবে, এরপর ভিডিওটি সরাসরি ইউটিউবে খুলে যাবে।`
              )
            : tr(
                lang,
                `Tap below to watch the "${siteName}" guide directly on YouTube.`,
                `"${siteName}"-এর গাইড ভিডিওটি সরাসরি ইউটিউবে দেখতে নিচের বাটনে চাপ দিন।`
              )}
        </p>

        <div className="mt-6 space-y-3">
          {hasChannelUrl && (
            <a
              href={subscribeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleSubscribeClick}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-white transition ${
                subClicked
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-500/25'
              }`}
            >
              {subClicked ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {tr(lang, 'Subscribe Opened — Tap Again If Needed', 'সাবস্ক্রাইব পেজ খোলা হয়েছে')}
                  </span>
                </>
              ) : (
                <>
                  <Youtube className="h-5 w-5" />
                  <span>{tr(lang, 'Subscribe on YouTube', 'চ্যানেলটি সাবস্ক্রাইব করুন')}</span>
                </>
              )}
            </a>
          )}

          {canOpenVideo ? (
            <a
              href={safeVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="btn-neon-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold"
            >
              <ExternalLink className="h-4 w-4" />
              <span>{tr(lang, 'Open Video on YouTube', 'ভিডিওটি ইউটিউবে খুলুন')}</span>
            </a>
          ) : (
            <div className="rounded-xl border border-[#7C3AED]/15 bg-white/70 px-4 py-3 text-center text-xs font-bold text-[#65316B]">
              {subClicked && secondsLeft > 0
                ? tr(
                    lang,
                    `Unlocking video link in ${secondsLeft}s...`,
                    `${secondsLeft} সেকেন্ড পর ভিডিও লিংক খুলে যাবে...`
                  )
                : tr(
                    lang,
                    'First tap "Subscribe on YouTube" above to unlock the video link.',
                    'ভিডিও লিংক খুলতে প্রথমে উপরের "চ্যানেলটি সাবস্ক্রাইব করুন" বাটনে চাপ দিন।'
                  )}
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[#65316B]">
          {tr(
            lang,
            'Videos always open directly in YouTube — nothing plays inside this website.',
            'ভিডিও সবসময় সরাসরি ইউটিউবে খুলবে — এই ওয়েবসাইটের ভেতরে কোনো ভিডিও প্লে হবে না।'
          )}
        </p>
      </div>
    </div>
  );
};
