import type { GeneralSettings } from '../types';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';
import { BrandMark } from './BrandMark';

interface FooterProps {
  settings: GeneralSettings;
  language: AppLanguage;
  onNavigateView: (view: 'home' | 'saved' | 'vip' | 'history' | 'profile') => void;
}

export function Footer({ settings, language, onNavigateView }: FooterProps) {
  const t = UI_TEXT[language];

  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#050507]/90 backdrop-blur-lg pb-20 md:pb-0">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-md">
          <BrandMark logoUrl={settings.logoUrl} logoText={settings.logoText} size="sm" />
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            {settings.tagline}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-6 text-sm text-zinc-400" aria-label="Footer navigation">
          <button
            type="button"
            onClick={() => onNavigateView('home')}
            className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.home}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('saved')}
            className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.saved}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('vip')}
            className="hover:text-[#F5C451] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.vip}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('history')}
            className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.history}
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('profile')}
            className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.profile}
          </button>
        </nav>
      </div>

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-5 border-t border-white/8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
        <span>{settings.footerText}</span>
        {settings.contactEmail && (
          <a
            href={`mailto:${settings.contactEmail}`}
            className="hover:text-[#00F5FF] transition-colors"
          >
            {settings.contactEmail}
          </a>
        )}
      </div>
    </footer>
  );
}
