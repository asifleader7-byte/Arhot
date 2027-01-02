import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  ExternalLink,
  Flag,
  FolderKanban,
  Globe,
  Home,
  LogOut,
  Megaphone,
  MoreVertical,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
  Youtube,
} from 'lucide-react';
import type {
  AdsConfig,
  EarningSite,
  GeneralConfig,
  HomepageConfig,
  Language,
  NotificationItem,
  RewardClaim,
  SiteCategory,
  UserProfile,
  UserReport,
  WatchEarnItem,
} from '../../types';
import {
  fetchSiteConfigs,
  listAllProfiles,
  listAllReports,
  listAllRewardClaims,
  listCategories,
  listEarningSites,
  listNotifications,
  listWatchEarnItems,
  logoutCurrentUser,
  readCachedCategories,
  readCachedConfigs,
  readCachedSites,
} from '../../lib/dataService';
import { tr } from '../../lib/i18n';
import { ToastBanner, type ToastState } from '../ToastBanner';
import { AdminSitesPanel } from './AdminSitesPanel';
import { AdminWatchEarnPanel } from './AdminWatchEarnPanel';
import {
  AdminAdsPanel,
  AdminCategoriesPanel,
  AdminHomepagePanel,
  AdminNotificationsPanel,
  AdminOverviewPanel,
  AdminReportsPanel,
  AdminSocialGatePanel,
  AdminUsersPanel,
} from './AdminConfigPanels';

type AdminTab =
  | 'overview'
  | 'sites'
  | 'categories'
  | 'social-gate'
  | 'ads'
  | 'watch-earn'
  | 'users'
  | 'reports'
  | 'notifications'
  | 'homepage';

interface AdminDashboardProps {
  lang: Language;
  onToggleLang: () => void;
  onBackHome: () => void;
  onPublicDataChanged: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  lang,
  onToggleLang,
  onBackHome,
  onPublicDataChanged,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const initialConfigs = readCachedConfigs();
  const [sites, setSites] = useState<EarningSite[]>(() => readCachedSites());
  const [categories, setCategories] = useState<SiteCategory[]>(() => readCachedCategories());
  const [watchItems, setWatchItems] = useState<WatchEarnItem[]>([]);
  const [claims, setClaims] = useState<RewardClaim[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [general, setGeneral] = useState<GeneralConfig>(initialConfigs.general);
  const [ads, setAds] = useState<AdsConfig>(initialConfigs.ads);
  const [homepage, setHomepage] = useState<HomepageConfig>(initialConfigs.homepage);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const loadAll = useCallback(async () => {
    setSyncing(true);
    try {
      const [s, c, w, cl, u, r, n, cfg] = await Promise.all([
        listEarningSites(true),
        listCategories(),
        listWatchEarnItems(true),
        listAllRewardClaims().catch(() => []),
        listAllProfiles().catch(() => []),
        listAllReports().catch(() => []),
        listNotifications(null, true),
        fetchSiteConfigs(),
      ]);
      setSites(s);
      setCategories(c);
      setWatchItems(w);
      setClaims(cl);
      setUsers(u);
      setReports(r);
      setNotifications(n);
      setGeneral(cfg.general);
      setAds(cfg.ads);
      setHomepage(cfg.homepage);
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRefresh = () => {
    void loadAll();
    onPublicDataChanged();
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: tr(lang, 'Overview', 'ওভারভিউ'), icon: BarChart3 },
    { id: 'sites', label: tr(lang, 'Earning Sites', 'আর্নিং সাইট'), icon: Globe },
    { id: 'categories', label: tr(lang, 'Categories', 'ক্যাটাগরি'), icon: FolderKanban },
    { id: 'social-gate', label: tr(lang, 'Social Gate (YT/FB)', 'সোশ্যাল গেট (YT/FB)'), icon: Youtube },
    { id: 'ads', label: tr(lang, 'Browsing Ads', 'বিজ্ঞাপন'), icon: Megaphone },
    { id: 'watch-earn', label: tr(lang, 'Videos & Watch', 'ভিডিও ও Watch'), icon: PlayCircle },
    { id: 'users', label: tr(lang, 'Users', 'ইউজার'), icon: Users },
    { id: 'reports', label: tr(lang, 'Reports', 'রিপোর্ট'), icon: Flag },
    { id: 'notifications', label: tr(lang, 'Announcements', 'নোটিশ'), icon: Bell },
    { id: 'homepage', label: tr(lang, 'Homepage', 'হোমপেজ'), icon: Home },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} durationMs={3000} />

      <div className="glass-surface-strong mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {tr(lang, 'Site', 'সাইট')}
          </button>
          <span className="font-display text-lg font-extrabold arhot-gradient-text">
            {tr(lang, 'ARHOT Admin Panel', 'ARHOT অ্যাডমিন প্যানেল')}
          </span>
          {syncing && (
            <span className="text-[11px] font-semibold text-[#65316B]">
              {tr(lang, 'Syncing...', 'আপডেট হচ্ছে...')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C3AED]/22 bg-white/80 px-3 py-2 text-xs font-bold text-[#4A1252] hover:bg-white"
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
          </button>

          {/* Three-Dot (⋮) Quick Actions & Navigation Menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="btn-glass-outline inline-flex h-9 w-9 items-center justify-center rounded-xl"
              aria-label={tr(lang, 'Open admin menu', 'অ্যাডমিন মেনু খুলুন')}
              aria-expanded={menuOpen}
            >
              <MoreVertical className="h-4 w-4 text-[#4A1252]" />
            </button>

            {menuOpen && (
              <div className="glass-surface-strong absolute right-0 top-11 z-50 w-60 rounded-2xl border border-white/95 p-2 shadow-[0_20px_50px_-14px_rgba(45,10,49,0.28)]">
                <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#65316B]">
                  {tr(lang, 'Quick Actions', 'দ্রুত কাজ')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleRefresh();
                    showToast(tr(lang, 'Data refreshed!', 'ডাটা রিফ্রেশ হয়েছে!'), 'success');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#2D0A31] hover:bg-white/80"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#7C3AED]" />
                  <span>{tr(lang, 'Refresh Dashboard', 'ড্যাশবোর্ড রিফ্রেশ')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onBackHome();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#2D0A31] hover:bg-white/80"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#FF7A18]" />
                  <span>{tr(lang, 'Open Live User App', 'ইউজার অ্যাপ দেখুন')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    try {
                      localStorage.removeItem('arhot_social_gate_unlocked_at');
                    } catch {
                      // ignore
                    }
                    showToast(
                      tr(
                        lang,
                        'Social gate reset for testing on this device.',
                        'এই ফোনে টেস্টের জন্য সোশ্যাল গেট রিসেট করা হয়েছে।'
                      ),
                      'success'
                    );
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#2D0A31] hover:bg-white/80"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{tr(lang, 'Reset Social Gate Test', 'সোশ্যাল গেট রিসেট')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    try {
                      localStorage.removeItem('arhot_cache_sites_v1');
                      localStorage.removeItem('arhot_cache_categories_v1');
                      localStorage.removeItem('arhot_cache_configs_v1');
                    } catch {
                      // ignore
                    }
                    handleRefresh();
                    showToast(
                      tr(lang, 'Cache cleared & synced!', 'ক্যাশ পরিষ্কার করে আপডেট করা হয়েছে!'),
                      'success'
                    );
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#2D0A31] hover:bg-white/80"
                >
                  <Trash2 className="h-3.5 w-3.5 text-amber-600" />
                  <span>{tr(lang, 'Clear Local Cache', 'ক্যাশ পরিষ্কার করুন')}</span>
                </button>

                <div className="my-1.5 h-px bg-[#7C3AED]/12" />
                <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#65316B]">
                  {tr(lang, 'Sections', 'সেকশন')}
                </p>
                <div className="max-h-52 overflow-y-auto space-y-0.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTab(item.id);
                          setMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-semibold ${
                          tab === item.id
                            ? 'bg-[#7C3AED]/12 text-[#7C3AED]'
                            : 'text-[#4A1252] hover:bg-white/80'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="my-1.5 h-px bg-[#7C3AED]/12" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void logoutCurrentUser();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{tr(lang, 'Logout', 'লগআউট')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="glass-surface flex gap-1.5 overflow-x-auto rounded-2xl p-2 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold whitespace-nowrap transition ${
                    active ? 'btn-neon-primary' : 'text-[#4A1252] hover:bg-white/75'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="lg:col-span-9 min-w-0">
          {tab === 'overview' && (
            <AdminOverviewPanel
              lang={lang}
              sites={sites}
              categories={categories}
              users={users}
              claims={claims}
              reports={reports}
            />
          )}
          {tab === 'sites' && (
            <AdminSitesPanel
              lang={lang}
              sites={sites}
              categories={categories}
              general={general}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'categories' && (
            <AdminCategoriesPanel
              lang={lang}
              categories={categories}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'social-gate' && (
            <AdminSocialGatePanel
              lang={lang}
              onToggleLang={onToggleLang}
              general={general}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'ads' && (
            <AdminAdsPanel
              lang={lang}
              ads={ads}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'watch-earn' && (
            <AdminWatchEarnPanel
              lang={lang}
              items={watchItems}
              claims={claims}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'users' && (
            <AdminUsersPanel
              lang={lang}
              users={users}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'reports' && (
            <AdminReportsPanel
              lang={lang}
              reports={reports}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'notifications' && (
            <AdminNotificationsPanel
              lang={lang}
              notifications={notifications}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
          {tab === 'homepage' && (
            <AdminHomepagePanel
              lang={lang}
              general={general}
              homepage={homepage}
              onRefresh={handleRefresh}
              onNotify={showToast}
            />
          )}
        </main>
      </div>
    </div>
  );
};
