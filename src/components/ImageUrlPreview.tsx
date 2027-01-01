import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Language } from '../types';
import { tr } from '../lib/i18n';
import { getImageLinkIssue, resolveDirectImageUrl } from '../lib/validation';

interface ImageUrlPreviewProps {
  url: string;
  lang: Language;
  label?: string;
}

export const ImageUrlPreview: React.FC<ImageUrlPreviewProps> = ({ url, lang, label }) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const directUrl = resolveDirectImageUrl(url);
  const knownIssue = getImageLinkIssue(url, lang);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [directUrl]);

  if (!url.trim()) return null;

  if (knownIssue) {
    return (
      <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950 leading-relaxed">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
        <span>{knownIssue}</span>
      </div>
    );
  }

  if (!directUrl) return null;

  return (
    <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#7C3AED]/15 bg-white/80 p-2">
      {!failed ? (
        <img
          src={directUrl}
          alt={label || 'Preview'}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className="h-12 w-12 shrink-0 rounded-lg border border-white bg-white object-contain p-0.5 shadow-sm"
        />
      ) : (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
          <AlertTriangle className="h-5 w-5" />
        </div>
      )}

      <div className="min-w-0 text-[11px] leading-snug">
        {failed ? (
          <p className="font-bold text-rose-700">
            {tr(
              lang,
              'Image failed to load. Copy the direct image link ending in .png / .jpg / .webp (e.g. i.ibb.co/...).',
              'ছবিটি লোড হয়নি। সরাসরি ছবির লিংক দিন (যেমন i.ibb.co/... অথবা .png / .jpg / .webp লিংক)।'
            )}
          </p>
        ) : loaded ? (
          <p className="inline-flex items-center gap-1 font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{tr(lang, 'Image preview loaded!', 'ছবিটি সঠিকভাবে লোড হয়েছে!')}</span>
          </p>
        ) : (
          <p className="font-medium text-[#65316B]">
            {tr(lang, 'Loading preview...', 'ছবি যাচাই হচ্ছে...')}
          </p>
        )}
      </div>
    </div>
  );
};
