import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckSquare,
  ClipboardList,
  Compass,
  Gamepad2,
  Gift,
  Globe,
  Megaphone,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import heroVisual from '../assets/images/arhot_hero_visual_1798802341177.jpg';
import globalHubImg from '../assets/images/arhot_global_hub_1798802341123.jpg';
import shieldImg from '../assets/images/arhot_verified_shield_1798802341429.jpg';
import type {
  AdsConfig,
  EarningSite,
  HomepageConfig,
  Language,
  SiteCategory,
} from '../types';
import { COUNTRIES, formatNumber } from '../lib/currency';
import { t } from '../lib/i18n';
import { CardSkeletonGrid } from './LoadingState';
import { SiteCard } from './SiteCard';
import { SponsoredBanner } from './SponsoredBanner';

interface HomePageProps {
  sites: EarningSite[];
  categories: SiteCategory[];
  homepage: HomepageConfig;
  adsConfig: AdsConfig;
  loading: boolean;
  lang: Language;
  currency: string;
  initialCategory?: string;
  favoriteIds: Set<string>;
  onToggleFavorite: (siteId: string) => void;
  onViewDetails: (siteId: string) => void;
  onRegisterNow: (site: EarningSite) => void;
  onOpenWatchEarn: () => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Gift,
  AlertTriangle,
  PlayCircle,
  CheckSquare,
  ClipboardList,
  Briefcase,
  Users,
  Gamepad2,
  Compass,
};

export const HomePage: React.FC<HomePageProps> = ({
  sites,
  categories,
  homepage,
  adsConfig,
  loading,
  lang,
  currency,
  initialCategory,
  favoriteIds,
  onToggleFavorite,
  onViewDetails,
  onRegisterNow,
  onOpenWatchEarn,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'free' | 'investment' | 'verified'>('all');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');

  const categoryMap = useMemo(() => {
    const map = new Map<string, SiteCategory>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const realStats = useMemo(() => {
    const verifiedCount = sites.filter((s) => s.verificationStatus === 'verified').length;
    const freeCount = sites.filter((s) => !s.investmentRequired).length;
    return {
      total: sites.length,
      verified: verifiedCount,
      categories: categories.length,
      free: freeCount,
    };
  }, [sites, categories]);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sites.filter((site) => {
      if (selectedCategory !== 'all' && site.categoryId !== selectedCategory) return false;
      if (typeFilter === 'free' && site.investmentRequired) return false;
      if (typeFilter === 'investment' && !site.investmentRequired) return false;
      if (typeFilter === 'verified' && site.verificationStatus !== 'verified') return false;
      if (countryFilter !== 'ALL') {
        const lowerTargets = site.supportedCountries.map((c) => c.toLowerCase());
        const matchesGlobal =
          lowerTargets.length === 0 ||
          lowerTargets.some((c) => c.includes('world') || c.includes('global') || c.includes('all'));
        const countryName = COUNTRIES.find((c) => c.code === countryFilter)?.name.toLowerCase() || '';
        const matchesCountry = lowerTargets.some(
          (c) => c === countryFilter.toLowerCase() || (countryName && c.includes(countryName))
        );
        if (!matchesGlobal && !matchesCountry) return false;
      }
      if (!q) return true;
      return (
        site.name.toLowerCase().includes(q) ||
        site.description.toLowerCase().includes(q) ||
        site.paymentMethods.some((p) => p.toLowerCase().includes(q)) ||
        site.supportedCountries.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [sites, selectedCategory, typeFilter, countryFilter, searchQuery]);

  const featuredSites = useMemo(
    () => sites.filter((s) => s.featured).slice(0, 6),
    [sites]
  );

  const heroEyebrow = lang === 'bn' && homepage.heroEyebrowBn ? homepage.heroEyebrowBn : homepage.heroEyebrow;
  const heroTitle = lang === 'bn' && homepage.heroTitleBn ? homepage.heroTitleBn : homepage.heroTitle;
  const heroSubtitle = lang === 'bn' && homepage.heroSubtitleBn ? homepage.heroSubtitleBn : homepage.heroSubtitle;
  const featuredTitle = lang === 'bn' && homepage.featuredTitleBn ? homepage.featuredTitleBn : homepage.featuredTitle;
  const noticeText = lang === 'bn' && homepage.noticeTextBn ? homepage.noticeTextBn : homepage.noticeText;

  const hasActiveFilter =
    selectedCategory !== 'all' ||
    searchQuery.trim().length > 0 ||
    typeFilter !== 'all' ||
    countryFilter !== 'ALL';

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setTypeFilter('all');
    setCountryFilter('ALL');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
      {/* Optional Admin Notice Banner */}
      {homepage.showNoticeBanner && noticeText.trim() && (
        <div className="mb-5 glass-surface flex items-center gap-3 rounded-2xl border border-[#FF7A18]/35 px-4 py-3 text-sm font-medium text-[#2D0A31]">
          <Megaphone className="h-4 w-4 shrink-0 text-[#FF7A18]" />
          <span>{noticeText}</span>
        </div>
      )}

      {/* Futuristic Pink/Orange/Purple Split Hero */}
      <section className="glass-surface-strong relative overflow-hidden rounded-[2rem] border border-white/95">
        <img
          src={heroVisual}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 sm:opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FFF0F6]/95 via-[#FFE4F0]/86 to-transparent"
        />

        <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12 items-center">
          <div className="lg:col-span-8">
            <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#7C3AED]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF7A18]" />
              <span>{heroEyebrow}</span>
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#2D0A31] sm:text-5xl">
              {heroTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#4A1C50] sm:text-base">
              {heroSubtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#directory-section"
                className="btn-neon-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
              >
                <Compass className="h-4 w-4" />
                <span>{t(lang, 'exploreOpportunities')}</span>
              </a>
              <button
                type="button"
                onClick={onOpenWatchEarn}
                className="btn-glass-outline inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
              >
                <PlayCircle className="h-4 w-4 text-[#FF4D94]" />
                <span>{t(lang, 'navWatchEarn')}</span>
              </button>
            </div>

            {/* Real Firestore aggregate counters — zero fake metrics */}
            <dl className="mt-8 grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-4 border-t border-[#7C3AED]/15 pt-5">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#65316B]">
                  {t(lang, 'statListed')}
                </dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-[#2D0A31] tabular-nums">
                  {formatNumber(realStats.total, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#65316B]">
                  {t(lang, 'statVerified')}
                </dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {formatNumber(realStats.verified, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#65316B]">
                  {t(lang, 'statFree')}
                </dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-[#7C3AED] tabular-nums">
                  {formatNumber(realStats.free, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#65316B]">
                  {t(lang, 'statCategories')}
                </dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-[#E85D04] tabular-nums">
                  {formatNumber(realStats.categories, lang)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="hidden lg:flex lg:col-span-4 flex-col gap-3">
            <div className="glass-surface flex items-center gap-3 rounded-2xl p-3.5">
              <img
                src={shieldImg}
                alt=""
                aria-hidden="true"
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div>
                <p className="text-sm font-bold text-[#2D0A31]">
                  {lang === 'bn' ? 'স্বচ্ছ ঝুঁকি সতর্কবার্তা' : 'Honest Risk Labels'}
                </p>
                <p className="mt-0.5 text-xs text-[#5C2563]">
                  {lang === 'bn'
                    ? 'আনভেরিফায়েড সাইটকে কখনো বিশ্বস্ত বলা হয় না।'
                    : 'Unverified sites are never marked trusted.'}
                </p>
              </div>
            </div>
            <div className="glass-surface flex items-center gap-3 rounded-2xl p-3.5">
              <img
                src={globalHubImg}
                alt=""
                aria-hidden="true"
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div>
                <p className="text-sm font-bold text-[#2D0A31]">
                  {lang === 'bn' ? 'বিশ্বব্যাপী সাপোর্ট' : 'Worldwide Access'}
                </p>
                <p className="mt-0.5 text-xs text-[#5C2563]">
                  {lang === 'bn'
                    ? 'দেশ, কারেন্সি ও পেমেন্ট মেথড অনুযায়ী ফিল্টার করুন।'
                    : 'Filter by country, currency, and payment methods.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Opportunities (only shown if admin marked sites featured) */}
      {!loading && featuredSites.length > 0 && !hasActiveFilter && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold text-[#2D0A31]">
              <ShieldCheck className="h-5 w-5 text-[#FF7A18]" />
              <span>{featuredTitle}</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredSites.map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                category={categoryMap.get(site.categoryId)}
                lang={lang}
                currency={currency}
                isFavorite={favoriteIds.has(site.id)}
                onToggleFavorite={onToggleFavorite}
                onViewDetails={onViewDetails}
                onRegisterNow={onRegisterNow}
              />
            ))}
          </div>
        </section>
      )}

      <SponsoredBanner adsConfig={adsConfig} lang={lang} className="mt-8" />

      {/* Categories Selector */}
      <section id="directory-section" className="mt-10 scroll-mt-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#2D0A31]">
              {t(lang, 'navCategories')}
            </h2>
            <p className="mt-1 text-sm text-[#5C2563]">
              {lang === 'bn'
                ? 'ফ্রি ও ইনভেস্টমেন্ট-ভিত্তিক সুযোগ আলাদাভাবে যাচাই করুন।'
                : 'Clear separation between free-to-start and investment-based platforms.'}
            </p>
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[#E11D74] hover:text-[#7C3AED]"
            >
              <X className="h-3.5 w-3.5" />
              {t(lang, 'clearFilters')}
            </button>
          )}
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
              selectedCategory === 'all'
                ? 'btn-neon-primary'
                : 'glass-surface text-[#4A1252] hover:bg-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{t(lang, 'allCategories')}</span>
          </button>

          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.iconName || 'Compass'] || Compass;
            const active = selectedCategory === cat.id;
            const label = lang === 'bn' && cat.nameBn ? cat.nameBn : cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'btn-neon-purple'
                    : cat.isInvestmentType
                      ? 'border border-amber-400/50 bg-amber-50/85 text-amber-900 hover:bg-amber-100/90'
                      : 'glass-surface text-[#4A1252] hover:bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Search + Type + Country Filter Bar */}
        <div className="mt-4 glass-surface grid grid-cols-1 gap-3 rounded-2xl p-3.5 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C3AED]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(lang, 'searchPlaceholder')}
              className="input-glass pl-10"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
              className="input-glass"
              aria-label="Filter by opportunity type"
            >
              <option value="all">{t(lang, 'allTypes')}</option>
              <option value="free">{t(lang, 'freeOnly')}</option>
              <option value="investment">{t(lang, 'investmentOnly')}</option>
              <option value="verified">{t(lang, 'verifiedOnly')}</option>
            </select>
          </div>

          <div className="relative md:col-span-3">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF7A18]" />
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="input-glass pl-9"
              aria-label="Filter by country"
            >
              <option value="ALL">{t(lang, 'allCountries')}</option>
              {COUNTRIES.filter((c) => c.code !== 'GLOBAL').map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Directory Results */}
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#2D0A31]">
              {hasActiveFilter
                ? `${formatNumber(filteredSites.length, lang)} ${lang === 'bn' ? 'টি ফলাফল' : 'results'}`
                : t(lang, 'recentlyAdded')}
            </h3>
          </div>

          {loading ? (
            <CardSkeletonGrid count={6} />
          ) : filteredSites.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSites.map((site) => (
                <SiteCard
                  key={site.id}
                  site={site}
                  category={categoryMap.get(site.categoryId)}
                  lang={lang}
                  currency={currency}
                  isFavorite={favoriteIds.has(site.id)}
                  onToggleFavorite={onToggleFavorite}
                  onViewDetails={onViewDetails}
                  onRegisterNow={onRegisterNow}
                />
              ))}
            </div>
          ) : (
            <div className="glass-surface rounded-3xl p-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF7A18]/20 via-[#FF4D94]/20 to-[#7C3AED]/20">
                <Compass className="h-7 w-7 text-[#7C3AED]" />
              </div>
              <h3 className="mt-4 font-display text-xl font-extrabold text-[#2D0A31]">
                {sites.length === 0 ? t(lang, 'noSitesTitle') : t(lang, 'noMatchTitle')}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5C2563]">
                {sites.length === 0 ? t(lang, 'noSitesBody') : t(lang, 'noMatchBody')}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-neon-primary mt-5 rounded-xl px-5 py-2.5 text-sm font-bold"
                >
                  {t(lang, 'clearFilters')}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
