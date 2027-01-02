import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  AdsConfig,
  AppRoute,
  EarningSite,
  GeneralConfig,
  HomepageConfig,
  Language,
  NotificationItem,
  RewardClaim,
  SiteCategory,
  UserProfile,
  WatchEarnItem,
} from './types';
import {
  canShowPeriodicAd,
  evaluatePreRedirectAd,
  markPeriodicAdShown,
} from './lib/adManager';
import {
  ensureUserProfile,
  fetchSiteConfigs,
  listCategories,
  listEarningSites,
  listMyFavorites,
  listMyRewardClaims,
  listNotifications,
  listWatchEarnItems,
  readCachedCategories,
  readCachedConfigs,
  readCachedSites,
  toggleFavoriteSite,
  updateMyPreferences,
  verifyAdminAccess,
} from './lib/dataService';
import { DEFAULT_SOCIAL_GATE } from './lib/defaults';
import { auth } from './lib/firebase';
import { tr } from './lib/i18n';
import { loadMonetagScripts } from './lib/monetag';
import { AdInterstitialModal } from './components/AdInterstitialModal';
import { AuthModal } from './components/AuthModal';
import { DashboardPage, type DashboardTab } from './components/DashboardPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { LoadingState } from './components/LoadingState';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PeriodicAdModal } from './components/PeriodicAdModal';
import { SiteDetailPage } from './components/SiteDetailPage';
import {
  isSocialGateUnlocked,
  SocialEntryGate,
} from './components/SocialEntryGate';
import { TopNavbar } from './components/TopNavbar';
import { WatchEarnPage } from './components/WatchEarnPage';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';

const STORAGE_LANG = 'arhot_lang';
const STORAGE_CURRENCY = 'arhot_currency';
const STORAGE_COUNTRY = 'arhot_country';

function parseRouteFromPath(pathname: string): AppRoute {
  if (pathname.startsWith('/admin')) return { view: 'admin' };
  if (pathname.startsWith('/watch-earn')) return { view: 'watch-earn' };
  if (pathname.startsWith('/dashboard')) return { view: 'dashboard', tab: 'overview' };
  if (pathname.startsWith('/site/')) {
    const id = decodeURIComponent(pathname.slice(6).split('/')[0] || '');
    if (id) return { view: 'site', siteId: id };
  }
  return { view: 'home' };
}

function routeToPath(route: AppRoute): string {
  switch (route.view) {
    case 'admin':
      return '/admin';
    case 'watch-earn':
      return '/watch-earn';
    case 'dashboard':
      return '/dashboard';
    case 'site':
      return `/site/${encodeURIComponent(route.siteId)}`;
    default:
      return '/';
  }
}

function AppContent() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRouteFromPath(window.location.pathname)
  );
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem(STORAGE_LANG) === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });
  const [currency, setCurrency] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_CURRENCY) || 'USD';
    } catch {
      return 'USD';
    }
  });
  const [country, setCountry] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_COUNTRY) || 'GLOBAL';
    } catch {
      return 'GLOBAL';
    }
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const initialConfigs = useMemo(() => readCachedConfigs(), []);
  const [loadingData, setLoadingData] = useState(false);
  const [categories, setCategories] = useState<SiteCategory[]>(() => readCachedCategories());
  const [sites, setSites] = useState<EarningSite[]>(() => readCachedSites());
  const [watchItems, setWatchItems] = useState<WatchEarnItem[]>([]);
  const [general, setGeneral] = useState<GeneralConfig>(initialConfigs.general);
  const [adsConfig, setAdsConfig] = useState<AdsConfig>(initialConfigs.ads);
  const [homepage, setHomepage] = useState<HomepageConfig>(initialConfigs.homepage);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [claims, setClaims] = useState<RewardClaim[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [gateUnlocked, setGateUnlocked] = useState<boolean>(() =>
    isSocialGateUnlocked(initialConfigs.general.socialGate)
  );
  const [periodicAdOpen, setPeriodicAdOpen] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAdRedirect, setPendingAdRedirect] = useState<{
    siteName: string;
    targetUrl: string;
  } | null>(null);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const nextPath = routeToPath(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRouteFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [cats, publicSites, watch, cfg, notifs] = await Promise.all([
        listCategories(),
        listEarningSites(false),
        listWatchEarnItems(false),
        fetchSiteConfigs(),
        listNotifications(auth.currentUser?.uid || null, false),
      ]);
      setCategories(cats);
      setSites(publicSites);
      setWatchItems(watch);
      setGeneral(cfg.general);
      setAdsConfig(cfg.ads);
      setHomepage(cfg.homepage);
      setGateUnlocked(isSocialGateUnlocked(cfg.general.socialGate));
      setNotifications(notifs);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  const prefsRef = useRef({ country, currency, lang });
  useEffect(() => {
    prefsRef.current = { country, currency, lang };
  }, [country, currency, lang]);

  const loadUserPrivateData = useCallback(async (user: User) => {
    try {
      const current = prefsRef.current;
      const [prof, favs, myClaims, notifs, adminOk] = await Promise.all([
        ensureUserProfile(user, {
          country: current.country,
          currency: current.currency,
          language: current.lang,
        }),
        listMyFavorites(user.uid),
        listMyRewardClaims(user.uid),
        listNotifications(user.uid, false),
        verifyAdminAccess(user),
      ]);
      setProfile(prof);
      setFavoriteIds(new Set(favs));
      setClaims(myClaims);
      setNotifications(notifs);
      setIsAdmin(adminOk);

      // Respect explicit local choice so toggling language never snaps back to stale Firestore value
      let hasLocalLang = false;
      try {
        hasLocalLang = Boolean(localStorage.getItem(STORAGE_LANG));
      } catch {
        hasLocalLang = false;
      }
      if (!hasLocalLang && prof.language) {
        setLang(prof.language);
      }
      if (prof.currency) setCurrency(prof.currency);
      if (prof.country) setCountry(prof.country);
    } catch (err) {
      console.error('Failed loading user profile:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        await loadUserPrivateData(user);
      } else {
        setProfile(null);
        setFavoriteIds(new Set());
        setClaims([]);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserPrivateData]);

  // Load Monetag ad scripts once on public routes only (never on /admin)
  useEffect(() => {
    if (route.view === 'admin') return;
    loadMonetagScripts();
  }, [route.view]);

  // Occasional non-rewarded browsing ad scheduler (never runs on /admin or social gate)
  useEffect(() => {
    if (route.view === 'admin' || !gateUnlocked || pendingAdRedirect || authModalOpen) return;
    if (!adsConfig.enabled || !adsConfig.periodicEnabled) return;

    const intervalMs = Math.min(1800, Math.max(30, Math.round(adsConfig.periodicIntervalSeconds || 120))) * 1000;
    const timer = window.setInterval(() => {
      if (canShowPeriodicAd(adsConfig)) {
        markPeriodicAdShown();
        setPeriodicAdOpen(true);
      }
    }, Math.min(intervalMs, 30000));

    return () => window.clearInterval(timer);
  }, [route.view, gateUnlocked, pendingAdRedirect, authModalOpen, adsConfig]);

  const handleToggleLang = () => {
    const next: Language = lang === 'en' ? 'bn' : 'en';
    setLang(next);
    try {
      localStorage.setItem(STORAGE_LANG, next);
    } catch {
      // ignore
    }
    setProfile((prev) => (prev ? { ...prev, language: next } : prev));
    if (auth.currentUser) {
      const current = prefsRef.current;
      void updateMyPreferences(auth.currentUser.uid, {
        displayName: profile?.displayName || auth.currentUser.displayName || 'Member',
        country: profile?.country || current.country || 'GLOBAL',
        currency: profile?.currency || current.currency || 'USD',
        language: next,
      }).catch(() => {
        // localStorage already preserves user choice even if offline or restricted
      });
    }
  };

  const handleToggleFavorite = async (siteId: string) => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    const shouldSave = !favoriteIds.has(siteId);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (shouldSave) next.add(siteId);
      else next.delete(siteId);
      return next;
    });
    try {
      await toggleFavoriteSite(authUser.uid, siteId, shouldSave);
    } catch {
      // revert on error
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (shouldSave) next.delete(siteId);
        else next.add(siteId);
        return next;
      });
    }
  };

  const handleRegisterNow = (site: EarningSite) => {
    const decision = evaluatePreRedirectAd(site.referralLink, adsConfig);
    if (!decision) return;
    setPendingAdRedirect({
      siteName: site.name,
      targetUrl: decision.targetUrl,
    });
  };

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const activeSite =
    route.view === 'site' ? sites.find((s) => s.id === route.siteId) || null : null;

  // Private Admin Route (/admin — never blocked by social gate)
  if (route.view === 'admin') {
    if (!authReady) {
      return <LoadingState label={tr(lang, 'Checking admin access...', 'অ্যাডমিন অনুমতি যাচাই হচ্ছে...')} />;
    }
    if (!authUser || !isAdmin) {
      return (
        <AdminLogin
          lang={lang}
          onToggleLang={handleToggleLang}
          currentUserEmail={authUser?.email}
          onSuccess={async () => {
            if (auth.currentUser) {
              const ok = await verifyAdminAccess(auth.currentUser);
              setIsAdmin(ok);
            }
          }}
          onBackHome={() => navigate({ view: 'home' })}
        />
      );
    }
    return (
      <AdminDashboard
        lang={lang}
        onToggleLang={handleToggleLang}
        onBackHome={() => navigate({ view: 'home' })}
        onPublicDataChanged={() => void loadPublicData()}
      />
    );
  }

  // Optional YouTube & Facebook Entry Gate (configured in Admin Panel)
  if (!gateUnlocked && general.socialGate?.enabled) {
    return (
      <SocialEntryGate
        brandName={general.brandName || 'ARHOT'}
        config={{ ...DEFAULT_SOCIAL_GATE, ...general.socialGate }}
        lang={lang}
        onToggleLang={handleToggleLang}
        onUnlocked={() => setGateUnlocked(true)}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopNavbar
        brandName={general.brandName || 'ARHOT'}
        route={route}
        lang={lang}
        profile={profile}
        onNavigate={navigate}
        onToggleLang={handleToggleLang}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {route.view === 'home' && (
          <HomePage
            sites={sites}
            categories={categories}
            homepage={homepage}
            adsConfig={adsConfig}
            loading={loadingData}
            lang={lang}
            currency={currency}
            initialCategory={route.category}
            favoriteIds={favoriteIds}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onViewDetails={(siteId) => navigate({ view: 'site', siteId })}
            onRegisterNow={handleRegisterNow}
            onOpenWatchEarn={() => navigate({ view: 'watch-earn' })}
          />
        )}

        {route.view === 'site' &&
          (loadingData ? (
            <LoadingState label="Loading opportunity..." />
          ) : activeSite ? (
            <SiteDetailPage
              site={activeSite}
              category={categoryMap.get(activeSite.categoryId)}
              videoUrl={general.siteVideoLinks?.[activeSite.id]}
              youtubeChannelUrl={general.socialGate?.youtubeUrl}
              lang={lang}
              currency={currency}
              profile={profile}
              isFavorite={favoriteIds.has(activeSite.id)}
              onBack={() => navigate({ view: 'home' })}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onRegisterNow={handleRegisterNow}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          ) : (
            <div className="mx-auto max-w-xl px-4 py-16 text-center">
              <div className="glass-surface rounded-3xl p-8">
                <h1 className="font-display text-2xl font-extrabold text-[#2D0A31]">
                  Opportunity not found
                </h1>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'home' })}
                  className="btn-neon-primary mt-5 rounded-xl px-5 py-2.5 text-sm font-bold"
                >
                  Back to Directory
                </button>
              </div>
            </div>
          ))}

        {route.view === 'watch-earn' && (
          <WatchEarnPage
            items={watchItems}
            claims={claims}
            adsConfig={adsConfig}
            profile={profile}
            youtubeChannelUrl={general.socialGate?.youtubeUrl}
            lang={lang}
            onRequireAuth={() => setAuthModalOpen(true)}
            onClaimSubmitted={() => {
              if (authUser) void loadUserPrivateData(authUser);
            }}
          />
        )}

        {route.view === 'dashboard' && (
          <DashboardPage
            activeTab={(route.tab || 'overview') as DashboardTab}
            profile={profile}
            sites={sites}
            categories={categories}
            favoriteIds={favoriteIds}
            claims={claims}
            notifications={notifications}
            lang={lang}
            currency={currency}
            onChangeTab={(tab) => navigate({ view: 'dashboard', tab })}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onViewDetails={(siteId) => navigate({ view: 'site', siteId })}
            onRegisterNow={handleRegisterNow}
            onOpenWatchEarn={() => navigate({ view: 'watch-earn' })}
            onPreferencesUpdated={(prefs) => {
              setLang(prefs.language);
              setCurrency(prefs.currency);
              setCountry(prefs.country);
              setProfile((prev) => (prev ? { ...prev, ...prefs } : prev));
              try {
                localStorage.setItem(STORAGE_LANG, prefs.language);
                localStorage.setItem(STORAGE_CURRENCY, prefs.currency);
                localStorage.setItem(STORAGE_COUNTRY, prefs.country);
              } catch {
                // ignore
              }
            }}
          />
        )}
      </main>

      <Footer general={general} lang={lang} onNavigate={navigate} />

      <MobileBottomNav route={route} lang={lang} onNavigate={navigate} />

      <AuthModal
        isOpen={authModalOpen}
        lang={lang}
        defaultCountry={country}
        defaultCurrency={currency}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          if (auth.currentUser) void loadUserPrivateData(auth.currentUser);
        }}
      />

      <AdInterstitialModal
        isOpen={Boolean(pendingAdRedirect)}
        siteName={pendingAdRedirect?.siteName || ''}
        targetUrl={pendingAdRedirect?.targetUrl || ''}
        adsConfig={adsConfig}
        lang={lang}
        onClose={() => setPendingAdRedirect(null)}
      />

      <PeriodicAdModal
        isOpen={periodicAdOpen && !pendingAdRedirect && !authModalOpen}
        adsConfig={adsConfig}
        lang={lang}
        onClose={() => setPeriodicAdOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
