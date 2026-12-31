import { useEffect, useState } from 'react';
import { sanitizeHref } from '../lib/validation';

interface BrandMarkProps {
  logoUrl?: string;
  logoText: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ logoUrl, logoText, size = 'md' }: BrandMarkProps) {
  const safeLogo = sanitizeHref(logoUrl || '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeLogo]);

  const textSize =
    size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : size === 'sm'
      ? 'text-lg'
      : 'text-xl sm:text-2xl';

  if (safeLogo && !failed) {
    const imgHeight = size === 'lg' ? 'h-10' : size === 'sm' ? 'h-7' : 'h-8';
    return (
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
        <img
          src={safeLogo}
          alt={logoText || 'A.R.HOT🫦'}
          referrerPolicy="no-referrer"
          className={`${imgHeight} w-auto max-w-[160px] object-contain rounded`}
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={`font-display font-extrabold tracking-tight six-neon-text whitespace-nowrap shrink-0 ${textSize}`}
      style={{ filter: 'drop-shadow(0 0 12px rgba(157, 78, 221, 0.4))' }}
    >
      {logoText || 'A.R.HOT🫦'}
    </span>
  );
}
