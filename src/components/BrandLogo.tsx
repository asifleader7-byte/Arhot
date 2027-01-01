import React from 'react';

interface BrandLogoProps {
  name?: string;
  compact?: boolean;
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  name = 'ARHOT',
  compact = false,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus:outline-none neon-ring-focus rounded-xl"
      aria-label={name}
    >
      <span
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-transform duration-200 group-hover:scale-105"
        style={{
          background: 'linear-gradient(135deg, #FF7A18 0%, #FF3D8D 52%, #7C3AED 100%)',
          boxShadow: '0 6px 18px -6px rgba(255, 61, 141, 0.72), 0 0 14px -4px rgba(124, 58, 237, 0.48)',
        }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 18 10.5 5.5a1.5 1.5 0 0 1 2.7 0L19.5 18" />
          <path d="M7.6 13.5h8.8" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight arhot-gradient-text leading-none">
          {name}
        </span>
      )}
    </button>
  );
};
