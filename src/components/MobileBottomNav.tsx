import React from 'react';
import { Compass, Heart, LayoutDashboard, PlayCircle } from 'lucide-react';
import type { AppRoute, Language } from '../types';
import { t } from '../lib/i18n';

interface MobileBottomNavProps {
  route: AppRoute;
  lang: Language;
  onNavigate: (route: AppRoute) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  route,
  lang,
  onNavigate,
}) => {
  const items = [
    {
      key: 'home',
      label: t(lang, 'navHome'),
      icon: Compass,
      active: route.view === 'home' || route.view === 'site',
      target: { view: 'home' } as AppRoute,
    },
    {
      key: 'watch',
      label: t(lang, 'navWatchEarn'),
      icon: PlayCircle,
      active: route.view === 'watch-earn',
      target: { view: 'watch-earn' } as AppRoute,
    },
    {
      key: 'favorites',
      label: t(lang, 'tabFavorites'),
      icon: Heart,
      active: route.view === 'dashboard' && route.tab === 'favorites',
      target: { view: 'dashboard', tab: 'favorites' } as AppRoute,
    },
    {
      key: 'dashboard',
      label: t(lang, 'navDashboard'),
      icon: LayoutDashboard,
      active: route.view === 'dashboard' && route.tab !== 'favorites',
      target: { view: 'dashboard', tab: 'overview' } as AppRoute,
    },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-white/86 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] md:hidden shadow-[0_-8px_28px_-14px_rgba(124,58,237,0.22)]"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.target)}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                item.active ? 'text-[#E11D74]' : 'text-[#65316B]'
              }`}
            >
              <Icon className={`h-5 w-5 ${item.active ? 'text-[#FF3D8D]' : 'text-[#7C3AED]/70'}`} />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
