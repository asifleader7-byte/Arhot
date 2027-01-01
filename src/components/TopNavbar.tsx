import React from 'react';
import { Compass, Globe, LayoutDashboard, PlayCircle, User } from 'lucide-react';
import type { AppRoute, Language, UserProfile } from '../types';
import { t } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';

interface TopNavbarProps {
  brandName: string;
  route: AppRoute;
  lang: Language;
  profile: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onToggleLang: () => void;
  onOpenAuth: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  brandName,
  route,
  lang,
  profile,
  onNavigate,
  onToggleLang,
  onOpenAuth,
}) => {
  const navItems: Array<{ label: string; target: AppRoute; active: boolean; icon: React.ReactNode }> = [
    {
      label: t(lang, 'navHome'),
      target: { view: 'home' },
      active: route.view === 'home' || route.view === 'site',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      label: t(lang, 'navWatchEarn'),
      target: { view: 'watch-earn' },
      active: route.view === 'watch-earn',
      icon: <PlayCircle className="h-4 w-4" />,
    },
    {
      label: t(lang, 'navDashboard'),
      target: { view: 'dashboard', tab: 'overview' },
      active: route.view === 'dashboard',
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/70 bg-white/72 backdrop-blur-xl shadow-[0_6px_28px_-14px_rgba(124,58,237,0.22)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand */}
        <BrandLogo name={brandName} onClick={() => onNavigate({ view: 'home' })} />

        {/* Zone 2: Primary links (hidden on mobile; shown in bottom nav) */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.target)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ${
                item.active
                  ? 'bg-gradient-to-r from-[#FF7A18]/15 via-[#FF3D8D]/15 to-[#7C3AED]/15 text-[#2D0A31] ring-1 ring-[#FF4D94]/35'
                  : 'text-[#5C2563] hover:bg-white/75 hover:text-[#2D0A31]'
              }`}
            >
              <span className={item.active ? 'text-[#E11D74]' : 'text-[#7C3AED]/80'}>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Language toggle + Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C3AED]/22 bg-white/75 px-3 py-2 text-xs font-bold text-[#4A1252] whitespace-nowrap shrink-0 transition hover:bg-white hover:border-[#FF7A18]/45"
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>{lang === 'en' ? 'BN' : 'EN'}</span>
          </button>

          {profile ? (
            <button
              type="button"
              onClick={() => onNavigate({ view: 'dashboard', tab: 'overview' })}
              className="btn-neon-primary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4" />
              <span className="max-w-[110px] truncate">{profile.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-neon-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm whitespace-nowrap shrink-0"
            >
              {t(lang, 'navSignIn')}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
