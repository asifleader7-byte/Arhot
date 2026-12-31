import { Bookmark, Crown, History, Home, User } from 'lucide-react';
import type { AppRoute } from '../types';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';

interface BottomNavProps {
  currentView: AppRoute['view'];
  language: AppLanguage;
  onNavigate: (view: 'home' | 'saved' | 'vip' | 'history' | 'profile') => void;
}

export function BottomNav({ currentView, language, onNavigate }: BottomNavProps) {
  const t = UI_TEXT[language];

  const items: {
    id: 'home' | 'saved' | 'vip' | 'history' | 'profile';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'saved', label: t.saved, icon: Bookmark },
    { id: 'vip', label: t.vip, icon: Crown },
    { id: 'history', label: t.history, icon: History },
    { id: 'profile', label: t.profile, icon: User },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/12 bg-[#050507]/92 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            currentView === item.id || (currentView === 'video' && item.id === 'home');
          const isVip = item.id === 'vip';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? isVip
                    ? 'text-[#F5C451]'
                    : 'text-[#00F5FF]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  active && isVip
                    ? 'drop-shadow-[0_0_8px_rgba(245,196,81,0.85)]'
                    : active
                    ? 'drop-shadow-[0_0_8px_rgba(0,245,255,0.75)]'
                    : ''
                }`}
              />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
