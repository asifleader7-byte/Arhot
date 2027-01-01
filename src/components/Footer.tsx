import React from 'react';
import { Globe, Mail } from 'lucide-react';
import type { AppRoute, GeneralConfig, Language } from '../types';
import { t } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  general: GeneralConfig;
  lang: Language;
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ general, lang, onNavigate }) => {
  const year = new Date().getFullYear();
  const tagline = lang === 'bn' && general.taglineBn ? general.taglineBn : general.tagline;
  const disclaimer =
    lang === 'bn' && general.disclaimerBn ? general.disclaimerBn : general.disclaimer;

  return (
    <footer className="mt-16 border-t border-white/80 bg-white/60 backdrop-blur-lg pb-24 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo name={general.brandName || 'ARHOT'} onClick={() => onNavigate({ view: 'home' })} />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5C2563]">
              {tagline}
            </p>
            {general.contactEmail && (
              <a
                href={`mailto:${general.contactEmail}`}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] hover:text-[#E11D74]"
              >
                <Mail className="h-3.5 w-3.5" />
                {general.contactEmail}
              </a>
            )}
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#2D0A31]">
              {lang === 'bn' ? 'নেভিগেশন' : 'Explore'}
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5C2563]">
              <li>
                <button type="button" onClick={() => onNavigate({ view: 'home' })} className="hover:text-[#E11D74]">
                  {t(lang, 'navHome')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ view: 'watch-earn' })} className="hover:text-[#E11D74]">
                  {t(lang, 'navWatchEarn')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ view: 'dashboard', tab: 'overview' })} className="hover:text-[#E11D74]">
                  {t(lang, 'navDashboard')}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D0A31]">
              <Globe className="h-3.5 w-3.5 text-[#FF7A18]" />
              {lang === 'bn' ? 'স্বচ্ছতা ও ঝুঁকি সতর্কবার্তা' : 'Transparency & Risk Notice'}
            </h4>
            <p className="mt-3 text-xs leading-relaxed text-[#5C2563]">
              {disclaimer}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-[#7C3AED]/12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#65316B]">
          <span>© {year} {general.brandName || 'ARHOT'}. {t(lang, 'footerRights')}</span>
          <span>{lang === 'bn' ? 'বাংলা / EN · বিশ্বব্যাপী' : 'EN / বাংলা · Worldwide'}</span>
        </div>
      </div>
    </footer>
  );
};
