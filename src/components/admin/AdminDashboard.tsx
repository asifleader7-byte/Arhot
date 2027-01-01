import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Flag,
  FolderKanban,
  Globe,
  Home,
  LogOut,
  Megaphone,
  PlayCircle,
  Users,
} from 'lucide-react';
import type {
  AdsConfig,
  EarningSite,
  GeneralConfig,
  HomepageConfig,
  NotificationItem,
  RewardClaim,
  SiteCategory,
  UserReport,
  UserProfile,
  WatchEarnItem,
} from '../../types';
import {
  listAllProfiles,
  listAllReports,
  listAllRewardClaims,
  listCategories,
  listEarningSites,
  listNotifications,
  listWatchEarnItems,
  logoutCurrentUser,
  fetchSiteConfigs,
} from '../../lib/dataService';
import { LoadingState } from '../LoadingState';
import { AdminSitesPanel } from './AdminSitesPanel';
import { AdminWatchEarnPanel } from './AdminWatchEarnPanel';
import {
  AdminAdsPanel,
  AdminCategoriesPanel,
  AdminHomepagePanel,
  AdminNotificationsPanel,
  AdminOverviewPanel,
  AdminReportsPanel,
  AdminUsersPanel,
} from './AdminConfigPanels';

type AdminTab =
  | 'overview'
  | 'sites'
  | 'categories'
  | 'watch-earn'
  | 'ads'
  | 'users'
  | 'reports'
  | 'notifications'
  | 'homepage';

interface AdminDashboardProps {
  onBackHome: () => void;
  onPublicDataChanged: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackHome,
  onPublicDataChanged,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [sites, setSites] = useState<EarningSite[]>([]);
  const [categories, setCategories] = useState<SiteCategory[]>([]);
  const [watchItems, setWatchItems] = useState<WatchEarnItem[]>([]);
  const [claims, setClaims] = useState<RewardClaim[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [general, setGeneral] = useState<GeneralConfig | null>(null);
  const [ads, setAds] = useState<AdsConfig | null>(null);
  const [homepage, setHomepage] = useState<HomepageConfig | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRefresh = () => {
    void loadAll();
    onPublicDataChanged();
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'sites', label: 'Earning Sites', icon: Globe },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'watch-earn', label: 'Watch & Earn', icon: PlayCircle },
    { id: 'ads', label: 'Ads', icon: Megaphone },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'reports', label: 'Reports', icon: Flag },
    { id: 'notifications', label: 'Alerts', icon: Bell },
    { id: 'homepage', label: 'Homepage', icon: Home },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="glass-surface-strong mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Site
          </button>
          <span className="font-display text-lg font-extrabold arhot-gradient-text">
            ARHOT Admin Console
          </span>
        </div>
        <button
          type="button"
          onClick={() => void logoutCurrentUser()}
          className="btn-glass-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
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
                    active
                      ? 'btn-neon-primary'
                      : 'text-[#4A1252] hover:bg-white/75'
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
          {loading || !general || !ads || !homepage ? (
            <LoadingState label="Loading admin console..." />
          ) : (
            <>
              {tab === 'overview' && (
                <AdminOverviewPanel
                  sites={sites}
                  categories={categories}
                  users={users}
                  claims={claims}
                  reports={reports}
                />
              )}
              {tab === 'sites' && (
                <AdminSitesPanel
                  sites={sites}
                  categories={categories}
                  onRefresh={handleRefresh}
                />
              )}
              {tab === 'categories' && (
                <AdminCategoriesPanel
                  categories={categories}
                  onRefresh={handleRefresh}
                />
              )}
              {tab === 'watch-earn' && (
                <AdminWatchEarnPanel
                  items={watchItems}
                  claims={claims}
                  onRefresh={handleRefresh}
                />
              )}
              {tab === 'ads' && (
                <AdminAdsPanel ads={ads} onRefresh={handleRefresh} />
              )}
              {tab === 'users' && (
                <AdminUsersPanel users={users} onRefresh={handleRefresh} />
              )}
              {tab === 'reports' && (
                <AdminReportsPanel reports={reports} onRefresh={handleRefresh} />
              )}
              {tab === 'notifications' && (
                <AdminNotificationsPanel
                  notifications={notifications}
                  onRefresh={handleRefresh}
                />
              )}
              {tab === 'homepage' && (
                <AdminHomepagePanel
                  general={general}
                  homepage={homepage}
                  onRefresh={handleRefresh}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
