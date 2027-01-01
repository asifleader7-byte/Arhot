import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Heart,
  LayoutDashboard,
  LogOut,
  PlayCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import type {
  EarningSite,
  Language,
  NotificationItem,
  RewardClaim,
  SiteCategory,
  UserProfile,
} from '../types';
import { COUNTRIES, CURRENCIES, formatDate, formatNumber } from '../lib/currency';
import { logoutCurrentUser, updateMyPreferences } from '../lib/dataService';
import { t, tr } from '../lib/i18n';
import { SiteCard } from './SiteCard';

export type DashboardTab = 'overview' | 'favorites' | 'rewards' | 'notifications' | 'settings';

interface DashboardPageProps {
  activeTab: DashboardTab;
  profile: UserProfile | null;
  sites: EarningSite[];
  categories: SiteCategory[];
  favoriteIds: Set<string>;
  claims: RewardClaim[];
  notifications: NotificationItem[];
  lang: Language;
  currency: string;
  onChangeTab: (tab: DashboardTab) => void;
  onOpenAuth: () => void;
  onToggleFavorite: (siteId: string) => void;
  onViewDetails: (siteId: string) => void;
  onRegisterNow: (site: EarningSite) => void;
  onOpenWatchEarn: () => void;
  onPreferencesUpdated: (prefs: { language: Language; currency: string; country: string; displayName: string }) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  activeTab,
  profile,
  sites,
  categories,
  favoriteIds,
  claims,
  notifications,
  lang,
  currency,
  onChangeTab,
  onOpenAuth,
  onToggleFavorite,
  onViewDetails,
  onRegisterNow,
  onOpenWatchEarn,
  onPreferencesUpdated,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [country, setCountry] = useState(profile?.country || 'GLOBAL');
  const [prefCurrency, setPrefCurrency] = useState(profile?.currency || currency || 'USD');
  const [prefLang, setPrefLang] = useState<Language>(profile?.language || lang);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCountry(profile.country);
      setPrefCurrency(profile.currency);
      setPrefLang(profile.language);
    }
  }, [profile]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-12">
        <div className="glass-surface-strong rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF7A18] via-[#FF3D8D] to-[#7C3AED] text-white shadow-lg">
            <User className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#2D0A31]">
            {t(lang, 'dashboardTitle')}
          </h1>
          <p className="mt-2 text-sm text-[#5C2563]">{t(lang, 'authSubtitle')}</p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="btn-neon-primary mt-6 rounded-xl px-6 py-3 text-sm font-bold"
          >
            {t(lang, 'navSignIn')}
          </button>
        </div>
      </div>
    );
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const favoriteSites = sites.filter((s) => favoriteIds.has(s.id));
  const pendingClaimsCount = claims.filter((c) => c.status === 'pending').length;

  const tabs: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: t(lang, 'tabOverview'), icon: LayoutDashboard },
    { id: 'favorites', label: t(lang, 'tabFavorites'), icon: Heart },
    { id: 'rewards', label: t(lang, 'tabRewards'), icon: Sparkles },
    { id: 'notifications', label: t(lang, 'tabNotifications'), icon: Bell },
    { id: 'settings', label: t(lang, 'tabSettings'), icon: Settings },
  ];

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      await updateMyPreferences(profile.uid, {
        displayName: displayName.trim() || profile.displayName,
        country,
        currency: prefCurrency,
        language: prefLang,
      });
      onPreferencesUpdated({
        displayName: displayName.trim() || profile.displayName,
        country,
        currency: prefCurrency,
        language: prefLang,
      });
      setSavedNotice(t(prefLang, 'settingsSaved'));
    } catch {
      setSavedNotice('Could not save preferences right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
      <div className="glass-surface-strong flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
            @{profile.username}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#2D0A31] sm:text-3xl">
            {t(lang, 'dashboardTitle')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenWatchEarn}
            className="btn-neon-purple inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <PlayCircle className="h-4 w-4" />
            <span>{t(lang, 'navWatchEarn')}</span>
          </button>
          <button
            type="button"
            onClick={() => void logoutCurrentUser()}
            className="btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <LogOut className="h-4 w-4" />
            <span>{t(lang, 'signOut')}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap transition ${
                active ? 'btn-neon-primary' : 'glass-surface text-[#4A1252] hover:bg-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-5">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="glass-surface rounded-2xl p-5">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#65316B]">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {t(lang, 'yourPoints')}
                </dt>
                <dd className="mt-2 font-mono text-3xl font-bold arhot-gradient-text tabular-nums">
                  {formatNumber(profile.rewardPoints, lang)}
                </dd>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#65316B]">
                  <Heart className="h-4 w-4 text-[#FF3D8D]" />
                  {t(lang, 'savedSitesCount')}
                </dt>
                <dd className="mt-2 font-mono text-3xl font-bold text-[#2D0A31] tabular-nums">
                  {formatNumber(favoriteSites.length, lang)}
                </dd>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <dt className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#65316B]">
                  <Clock className="h-4 w-4 text-[#FF7A18]" />
                  {t(lang, 'pendingClaimsCount')}
                </dt>
                <dd className="mt-2 font-mono text-3xl font-bold text-[#2D0A31] tabular-nums">
                  {formatNumber(pendingClaimsCount, lang)}
                </dd>
              </div>
            </dl>

            <div>
              <h2 className="mb-4 font-display text-xl font-bold text-[#2D0A31]">
                {t(lang, 'recentlyAdded')}
              </h2>
              {sites.length === 0 ? (
                <div className="glass-surface rounded-2xl p-6 text-sm text-[#5C2563]">
                  {t(lang, 'noSitesBody')}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {sites.slice(0, 3).map((site) => (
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
              )}
            </div>
          </div>
        )}

        {activeTab === 'favorites' && (
          <div>
            {favoriteSites.length === 0 ? (
              <div className="glass-surface rounded-3xl p-8 text-center text-sm text-[#5C2563]">
                {t(lang, 'noFavorites')}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteSites.map((site) => (
                  <SiteCard
                    key={site.id}
                    site={site}
                    category={categoryMap.get(site.categoryId)}
                    lang={lang}
                    currency={currency}
                    isFavorite
                    onToggleFavorite={onToggleFavorite}
                    onViewDetails={onViewDetails}
                    onRegisterNow={onRegisterNow}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'rewards' && (
          <div className="glass-surface rounded-3xl p-6">
            <h2 className="font-display text-xl font-bold text-[#2D0A31]">
              {t(lang, 'yourRewardHistory')}
            </h2>
            {claims.length === 0 ? (
              <p className="mt-3 text-sm text-[#5C2563]">{t(lang, 'noClaimsYet')}</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#7C3AED]/15 text-xs uppercase text-[#65316B]">
                      <th className="py-2 pr-4">{tr(lang, 'Item', 'আইটেম')}</th>
                      <th className="py-2 pr-4">{tr(lang, 'Date', 'তারিখ')}</th>
                      <th className="py-2 pr-4 text-right">{tr(lang, 'Points', 'পয়েন্ট')}</th>
                      <th className="py-2">{tr(lang, 'Status', 'অবস্থা')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#7C3AED]/10">
                    {claims.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 pr-4 font-semibold text-[#2D0A31]">{c.itemTitle}</td>
                        <td className="py-3 pr-4 font-mono text-xs text-[#65316B] tabular-nums">
                          {formatDate(c.createdAtMs || c.claimDay, lang)}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono font-bold tabular-nums">
                          +{formatNumber(c.rewardPoints, lang)}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold capitalize ${
                              c.status === 'approved'
                                ? 'text-emerald-700'
                                : c.status === 'rejected'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {c.status === 'approved' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : c.status === 'rejected' ? (
                              <XCircle className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            {c.status === 'approved'
                              ? tr(lang, 'Approved', 'অনুমোদিত')
                              : c.status === 'rejected'
                                ? tr(lang, 'Rejected', 'বাতিল')
                                : tr(lang, 'Pending', 'অপেক্ষমাণ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="glass-surface rounded-3xl p-8 text-center text-sm text-[#5C2563]">
                {t(lang, 'noNotifications')}
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`glass-surface rounded-2xl border-l-4 p-5 ${
                    n.level === 'warning'
                      ? 'border-l-amber-500'
                      : n.level === 'success'
                        ? 'border-l-emerald-500'
                        : 'border-l-[#7C3AED]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#2D0A31]">{n.title}</h3>
                    <span className="font-mono text-xs text-[#65316B] whitespace-nowrap">
                      {formatDate(n.createdAtMs, lang)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#4A1C50]">{n.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <form
            onSubmit={handleSavePrefs}
            className="glass-surface max-w-xl rounded-3xl p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#2D0A31]">
              {t(lang, 'settingsTitle')}
            </h2>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#5C2563]">
                {t(lang, 'displayNameLabel')}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input-glass"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-[#5C2563]">
                  {t(lang, 'countryLabel')}
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-glass"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-[#5C2563]">
                  {t(lang, 'currencyLabel')}
                </label>
                <select
                  value={prefCurrency}
                  onChange={(e) => setPrefCurrency(e.target.value)}
                  className="input-glass"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#5C2563]">
                {t(lang, 'languageLabel')}
              </label>
              <select
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as Language)}
                className="input-glass"
              >
                <option value="en">English (Default)</option>
                <option value="bn">বাংলা (Bangla)</option>
              </select>
            </div>

            {savedNotice && (
              <p className="text-xs font-bold text-emerald-700">{savedNotice}</p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="btn-neon-primary rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
            >
              {saving ? '...' : t(lang, 'saveSettings')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
