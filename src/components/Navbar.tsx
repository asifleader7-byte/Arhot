import { Crown, Menu, Search, X } from 'lucide-react';
import { useState } from 'react';
import { BrandMark } from './BrandMark';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';
import type { AppRoute } from '../types';

interface NavbarProps {
  logoUrl?: string;
  logoText: string;
  allowSearch: boolean;
  searchQuery: string;
  language: AppLanguage;
  currentView: AppRoute['view'];
  onLanguageChange: (lang: AppLanguage) => void;
  onSearchChange: (q: string) => void;
  onNavigateView: (view: 'home' | 'saved' | 'vip' | 'history' | 'profile') => void;
  showAdminShortcut: boolean;
  onOpenAdmin: () => void;
}

export function Navbar({
  logoUrl,
  logoText,
  allowSearch,
  searchQuery,
  language,
  currentView,
  onLanguageChange,
  onSearchChange,
  onNavigateView,
  showAdminShortcut,
  onOpenAdmin,
}: NavbarProps) {
  const t = UI_TEXT[language];
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: 'home' | 'saved' | 'vip' | 'history' | 'profile'; label: string }[] = [
    { id: 'home', label: t.home },
    { id: 'saved', label: t.saved },
    { id: 'vip', label: t.vip },
    { id: 'history', label: t.history },
    { id: 'profile', label: t.profile },
  ];

  const handleNav = (id: 'home' | 'saved' | 'vip' | 'history' | 'profile') => {
    setMobileMenuOpen(false);
    onNavigateView(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050507]/86 backdrop-blur-xl">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF] rounded-lg px-1"
          aria-label="A.R.HOT Home"
        >
          <BrandMark logoUrl={logoUrl} logoText={logoText} />
        </button>

        {/* Zone 2: Clean 5-item desktop navigation */}
        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const active =
              currentView === item.id || (currentView === 'video' && item.id === 'home');
            const isVip = item.id === 'vip';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? isVip
                      ? 'text-[#F5C451]'
                      : 'text-white'
                    : isVip
                    ? 'text-[#F5C451]/85 hover:text-[#F5C451]'
                    : 'hover:text-white'
                }`}
              >
                {isVip && <Crown className="w-3.5 h-3.5" />}
                {item.label}
                {active && (
                  <span className="absolute left-0 -bottom-0.5 h-[2px] w-full six-neon-gradient rounded-full" />
                )}
              </button>
            );
          })}
          {showAdminShortcut && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="py-1 text-[#00F5FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard
            </button>
          )}
        </nav>

        {/* Zone 3: Language + Search */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onLanguageChange(language === 'bn' ? 'en' : 'bn')}
            className="h-10 px-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-zinc-200 cursor-pointer whitespace-nowrap"
            title="Switch Language"
          >
            {language === 'bn' ? 'EN' : 'বাংলা'}
          </button>

          {allowSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-xl text-sm font-medium text-white bg-white/8 hover:bg-white/14 border border-white/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={searchOpen ? t.close : t.search}
            >
              {searchOpen ? (
                <X className="w-4 h-4 text-[#FF2A85]" />
              ) : (
                <Search className="w-4 h-4 text-[#00F5FF]" />
              )}
              <span className="hidden sm:inline">{searchOpen ? t.close : t.search}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setSearchOpen(false);
            }}
            className="hidden items-center justify-center w-10 h-10 rounded-xl text-zinc-200 bg-white/8 hover:bg-white/14 border border-white/12 cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {allowSearch && searchOpen && (
        <div className="border-t border-white/10 bg-[#07070d]/95 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-3xl mx-auto relative flex items-center">
            <Search className="w-4 h-4 text-[#00F5FF] absolute left-4 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              autoFocus
              className="w-full h-11 pl-11 pr-10 rounded-xl bg-white/6 border border-white/14 text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#00F5FF]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 w-8 h-8 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
