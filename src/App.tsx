import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import type {
  AdminSection,
  AppRoute,
  BackgroundSettings,
  CategoryItem,
  GeneralSettings,
  NoticeSettings,
  PaymentMethod,
  SavedVideoItem,
  UserProfile,
  VideoItem,
  VipRequestItem,
  VipSettings,
  WatchHistoryItem,
} from './types';
import type { AppLanguage } from './lib/i18n';
import { auth, googleProvider } from './lib/firebase';
import {
  DEFAULT_BACKGROUND_SETTINGS,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_NOTICE_SETTINGS,
  DEFAULT_VIP_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_VIDEOS,
} from './lib/defaults';
import {
  approveVipRequest,
  checkIsAdminUser,
  clearWatchHistoryCloud,
  createVideo,
  deleteCategory,
  deleteVideo,
  fetchAllVideosAdmin,
  fetchAllVipRequestsAdmin,
  fetchBackgroundSettings,
  fetchCategories,
  fetchGeneralSettings,
  fetchMyVipRequests,
  fetchNoticeSettings,
  fetchPublicVideos,
  fetchSavedVideosCloud,
  fetchVipSettings,
  fetchWatchHistoryCloud,
  isProfileVipCurrentlyActive,
  readLocalSavedVideos,
  readLocalWatchHistory,
  recordWatchHistoryCloud,
  rejectVipRequest,
  removeSavedVideoCloud,
  removeWatchHistoryCloud,
  saveBackgroundSettings,
  saveCategory,
  saveGeneralSettings,
  saveNoticeSettings,
  saveVideoCloud,
  saveVipSettings,
  seedStarterLibrary,
  submitVipRequest,
  syncUserProfile,
  updateMyDisplayName,
  updateVideo,
  writeLocalSavedVideos,
  writeLocalWatchHistory,
} from './lib/dataService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DynamicBackground } from './components/DynamicBackground';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { NoticeBoardModal } from './components/NoticeBoardModal';
import { HomePage } from './components/HomePage';
import { SavedVideosPage } from './components/SavedVideosPage';
import { HistoryPage } from './components/HistoryPage';
import { VipPage } from './components/VipPage';
import { ProfilePage } from './components/ProfilePage';
import { VideoWatchPage } from './components/VideoWatchPage';
import { Footer } from './components/Footer';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';

const LANG_STORAGE_KEY = 'arhot_lang';
const NOTICE_SEEN_KEY = 'arhot_notice_last_seen';

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname;
  const hash = window.location.hash;

  if (path === '/admin' || path.startsWith('/admin/') || hash.startsWith('#/admin')) {
    return { view: 'admin', section: 'overview' };
  }
  if (path === '/saved' || hash === '#/saved') return { view: 'saved' };
  if (path === '/vip' || hash === '#/vip') return { view: 'vip' };
  if (path === '/history' || hash === '#/history') return { view: 'history' };
  if (path === '/profile' || hash === '#/profile') return { view: 'profile' };

  if (path.startsWith('/video/')) {
    const id = decodeURIComponent(path.slice('/video/'.length).split('/')[0] || '');
    if (id) return { view: 'video', videoId: id };
  }
  if (hash.startsWith('#/video/')) {
    const id = decodeURIComponent(hash.slice('#/video/'.length).split('/')[0] || '');
    if (id) return { view: 'video', videoId: id };
  }

  return { view: 'home' };
}

function getInitialLanguage(): AppLanguage {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'bn') return stored;
  } catch {
    // Ignore storage access issues
  }
  return 'bn';
}

function AppContent() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [language, setLanguage] = useState<AppLanguage>(() => getInitialLanguage());
  const [searchQuery, setSearchQuery] = useState('');

  // Auth & Profile state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Public & Settings state
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadNotice, setLoadNotice] = useState('');
  const [publicVideos, setPublicVideos] = useState<VideoItem[]>(STARTER_VIDEOS);
  const [adminVideos, setAdminVideos] = useState<VideoItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(STARTER_CATEGORIES);
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings>(DEFAULT_GENERAL_SETTINGS);
  const [backgroundSettings, setBackgroundSettings] = useState<BackgroundSettings>(
    DEFAULT_BACKGROUND_SETTINGS
  );
  const [noticeSettings, setNoticeSettings] = useState<NoticeSettings>(DEFAULT_NOTICE_SETTINGS);
  const [vipSettings, setVipSettings] = useState<VipSettings>(DEFAULT_VIP_SETTINGS);
  const [previewBackground, setPreviewBackground] = useState<BackgroundSettings | null>(null);
  const [isUsingDatabaseCatalog, setIsUsingDatabaseCatalog] = useState(false);

  // Notice modal state
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [noticeDismissedThisSession, setNoticeDismissedThisSession] = useState(false);

  // User Saved Videos, Watch History, VIP Requests
  const [savedVideos, setSavedVideos] = useState<SavedVideoItem[]>(() => readLocalSavedVideos());
  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>(() => readLocalWatchHistory());
  const [myVipRequests, setMyVipRequests] = useState<VipRequestItem[]>([]);
  const [allVipRequests, setAllVipRequests] = useState<VipRequestItem[]>([]);

  const isVipActive = isProfileVipCurrentlyActive(userProfile);

  const handleLanguageChange = useCallback((nextLang: AppLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    let url = '/';
    if (next.view === 'video') url = `/video/${encodeURIComponent(next.videoId)}`;
    else if (next.view === 'saved') url = '/saved';
    else if (next.view === 'vip') url = '/vip';
    else if (next.view === 'history') url = '/history';
    else if (next.view === 'profile') url = '/profile';
    else if (next.view === 'admin') url = '/admin';

    if (window.location.pathname !== url) {
      window.history.pushState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateView = useCallback(
    (view: 'home' | 'saved' | 'vip' | 'history' | 'profile') => {
      setPreviewBackground(null);
      navigate({ view });
    },
    [navigate]
  );

  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  // Load public catalog & settings once on mount
  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    setLoadNotice('');
    try {
      const [genRes, bgRes, noticeRes, vipRes, catRes, vidRes] = await Promise.allSettled([
        fetchGeneralSettings(),
        fetchBackgroundSettings(),
        fetchNoticeSettings(),
        fetchVipSettings(),
        fetchCategories(),
        fetchPublicVideos(),
      ]);

      if (genRes.status === 'fulfilled') setGeneralSettings(genRes.value);
      if (bgRes.status === 'fulfilled') setBackgroundSettings(bgRes.value);
      if (noticeRes.status === 'fulfilled') setNoticeSettings(noticeRes.value);
      if (vipRes.status === 'fulfilled') setVipSettings(vipRes.value);
      if (catRes.status === 'fulfilled') setCategories(catRes.value.items);
      if (vidRes.status === 'fulfilled') {
        setPublicVideos(vidRes.value.items);
        setIsUsingDatabaseCatalog(vidRes.value.fromDatabase);
      }

      if (vidRes.status === 'rejected' && catRes.status === 'rejected') {
        setLoadNotice(
          language === 'bn'
            ? 'ক্লাউড ডাটাবেসে সংযুক্ত হচ্ছে—এই মুহূর্তে প্রাথমিক ভিডিও লাইব্রেরি দেখানো হচ্ছে।'
            : 'Showing starter library while reconnecting to the cloud database.'
        );
      }
    } finally {
      setLoadingPublic(false);
    }
  }, [language]);

  useEffect(() => {
    void loadPublicData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger Startup Notice Board once public settings finish loading
  useEffect(() => {
    if (loadingPublic || route.view === 'admin' || noticeDismissedThisSession) return;
    if (!noticeSettings.enabled) {
      setShowNoticeModal(false);
      return;
    }
    if (noticeSettings.showEveryVisit) {
      setShowNoticeModal(true);
      return;
    }
    try {
      const lastSeen = window.localStorage.getItem(NOTICE_SEEN_KEY);
      const today = new Date().toISOString().slice(0, 10);
      if (lastSeen !== today) {
        setShowNoticeModal(true);
      }
    } catch {
      setShowNoticeModal(true);
    }
  }, [loadingPublic, route.view, noticeSettings.enabled, noticeSettings.showEveryVisit, noticeDismissedThisSession]);

  const handleCloseNotice = () => {
    setShowNoticeModal(false);
    setNoticeDismissedThisSession(true);
    try {
      window.localStorage.setItem(NOTICE_SEEN_KEY, new Date().toISOString().slice(0, 10));
    } catch {
      // Ignore storage access issues
    }
  };

  // Auth listener & user-scoped data sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setLoginError('');
      if (!nextUser) {
        setIsAdmin(false);
        setUserProfile(null);
        setAdminVideos([]);
        setMyVipRequests([]);
        setAllVipRequests([]);
        setSavedVideos(readLocalSavedVideos());
        setWatchHistory(readLocalWatchHistory());
        setAuthReady(true);
        return;
      }
      try {
        const adminOk = await checkIsAdminUser(nextUser);
        setIsAdmin(adminOk);
        const syncedProfile = await syncUserProfile(nextUser, adminOk);
        setUserProfile(syncedProfile);

        const [cloudSavedRes, cloudHistRes, myVipRes] = await Promise.allSettled([
          fetchSavedVideosCloud(nextUser.uid),
          fetchWatchHistoryCloud(nextUser.uid),
          fetchMyVipRequests(nextUser.uid),
        ]);

        if (cloudSavedRes.status === 'fulfilled') setSavedVideos(cloudSavedRes.value);
        if (cloudHistRes.status === 'fulfilled') setWatchHistory(cloudHistRes.value);
        if (myVipRes.status === 'fulfilled') setMyVipRequests(myVipRes.value);

        if (adminOk) {
          const [allVidsRes, allVipsRes] = await Promise.allSettled([
            fetchAllVideosAdmin(),
            fetchAllVipRequestsAdmin(),
          ]);
          if (allVidsRes.status === 'fulfilled') {
            setAdminVideos(allVidsRes.value);
            if (allVidsRes.value.length > 0) setIsUsingDatabaseCatalog(true);
          }
          if (allVipsRes.status === 'fulfilled') {
            setAllVipRequests(allVipsRes.value);
          }
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Sync browser tab title
  useEffect(() => {
    document.title = `${generalSettings.siteName || 'A.R.HOT🫦'} — প্রিমিয়াম নিয়ন স্ট্রিমিং`;
  }, [generalSettings.siteName]);

  // Auto-record watch history whenever opening a valid video
  useEffect(() => {
    if (route.view !== 'video') return;
    const vid =
      publicVideos.find((v) => v.id === route.videoId) ||
      adminVideos.find((v) => v.id === route.videoId);
    if (!vid) return;

    const entry: WatchHistoryItem = {
      videoId: vid.id,
      title: vid.title,
      thumbnailUrl: vid.thumbnailUrl,
      duration: vid.duration,
      categoryName: vid.categoryName,
      watchedAt: new Date().toISOString(),
    };

    setWatchHistory((prev) => {
      const next = [entry, ...prev.filter((h) => h.videoId !== vid.id)].slice(0, 100);
      if (!user) writeLocalWatchHistory(next);
      return next;
    });

    if (user) {
      void recordWatchHistoryCloud(user.uid, vid);
    }
  }, [route, publicVideos, adminVideos, user]);

  const handleGoogleSignIn = async () => {
    setLoginError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setLoginError(
          language === 'bn'
            ? 'Google লগইন সম্পন্ন করা যায়নি। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
            : 'Unable to complete Google sign-in. Please allow popups and try again.'
        );
      }
    }
  };

  const handleAdminEmailPasswordAuth = async (
    email: string,
    password: string,
    mode: 'login' | 'register'
  ) => {
    setLoginError('');
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(cred.user);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/email-already-in-use') {
        throw new Error('এই জিমেইলে আগে থেকেই অ্যাকাউন্ট আছে—লগইন ট্যাব থেকে পাসওয়ার্ড দিন।');
      }
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        throw new Error('ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।');
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error(
          'Firebase Console → Authentication → Sign-in method থেকে Email/Password চালু করুন।'
        );
      }
      throw new Error('লগইন করা যায়নি। আবার চেষ্টা করুন।');
    }
  };

  const handleAdminResetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) throw new Error('আগে লগইন করুন।');
    await sendEmailVerification(auth.currentUser);
  };

  const handleRefreshAuth = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    const adminOk = await checkIsAdminUser(refreshed);
    setIsAdmin(adminOk);
    if (adminOk) {
      const syncedProfile = await syncUserProfile(refreshed, true);
      setUserProfile(syncedProfile);
      const [allVidsRes, allVipsRes] = await Promise.allSettled([
        fetchAllVideosAdmin(),
        fetchAllVipRequestsAdmin(),
      ]);
      if (allVidsRes.status === 'fulfilled') setAdminVideos(allVidsRes.value);
      if (allVipsRes.status === 'fulfilled') setAllVipRequests(allVipsRes.value);
    }
  };

  const handleUpdateDisplayName = async (nextName: string) => {
    if (!user) return;
    const saved = await updateMyDisplayName(user.uid, nextName);
    setUserProfile((prev) => (prev ? { ...prev, displayName: saved } : prev));
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setPreviewBackground(null);
    if (route.view === 'admin') {
      navigate({ view: 'home' });
    }
  };

  // Saved video handlers
  const handleSaveVideo = async (video: VideoItem, savedCategory: string) => {
    const newItem: SavedVideoItem = {
      videoId: video.id,
      title: video.title,
      thumbnailUrl: video.thumbnailUrl,
      duration: video.duration,
      categoryId: video.categoryId,
      categoryName: video.categoryName,
      savedCategory,
      savedAt: new Date().toISOString(),
    };
    setSavedVideos((prev) => {
      const next = [newItem, ...prev.filter((s) => s.videoId !== video.id)];
      if (!user) writeLocalSavedVideos(next);
      return next;
    });
    if (user) {
      try {
        await saveVideoCloud(user.uid, video, savedCategory);
      } catch (err) {
        console.warn('Could not sync saved video to cloud:', err);
      }
    }
  };

  const handleRemoveSaved = async (videoId: string) => {
    setSavedVideos((prev) => {
      const next = prev.filter((s) => s.videoId !== videoId);
      if (!user) writeLocalSavedVideos(next);
      return next;
    });
    if (user) {
      try {
        await removeSavedVideoCloud(user.uid, videoId);
      } catch (err) {
        console.warn('Could not remove saved video from cloud:', err);
      }
    }
  };

  // Watch history handlers
  const handleRemoveHistory = async (videoId: string) => {
    setWatchHistory((prev) => {
      const next = prev.filter((h) => h.videoId !== videoId);
      if (!user) writeLocalWatchHistory(next);
      return next;
    });
    if (user) {
      try {
        await removeWatchHistoryCloud(user.uid, videoId);
      } catch (err) {
        console.warn('Could not remove history item from cloud:', err);
      }
    }
  };

  const handleClearHistory = async () => {
    const ids = watchHistory.map((h) => h.videoId);
    setWatchHistory([]);
    if (!user) {
      writeLocalWatchHistory([]);
    } else if (ids.length > 0) {
      try {
        await clearWatchHistoryCloud(user.uid, ids);
      } catch (err) {
        console.warn('Could not clear cloud history:', err);
      }
    }
  };

  // User VIP Request submission
  const handleSubmitVipRequest = async (input: {
    senderNumber: string;
    transactionId: string;
    amount: number;
    paymentMethod: PaymentMethod;
  }) => {
    if (!user) throw new Error('লগইন করা প্রয়োজন।');
    const created = await submitVipRequest(user, input, vipSettings.durationDays);
    setMyVipRequests((prev) => [created, ...prev]);
    if (isAdmin) {
      setAllVipRequests((prev) => [created, ...prev]);
    }
  };

  // Admin handlers
  const refreshAfterAdminWrite = useCallback(async () => {
    const [allVids, pubVids, cats] = await Promise.all([
      fetchAllVideosAdmin(),
      fetchPublicVideos(),
      fetchCategories(),
    ]);
    setAdminVideos(allVids);
    setPublicVideos(pubVids.items);
    setCategories(cats.items);
    setIsUsingDatabaseCatalog(allVids.length > 0 || pubVids.fromDatabase);
  }, []);

  const handleCreateVideo = async (
    input: Omit<VideoItem, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await createVideo(input, user.uid);
    await refreshAfterAdminWrite();
  };

  const handleUpdateVideo = async (
    videoId: string,
    updates: Partial<
      Pick<
        VideoItem,
        | 'title'
        | 'description'
        | 'thumbnailUrl'
        | 'videoUrl'
        | 'categoryId'
        | 'categoryName'
        | 'duration'
        | 'views'
        | 'status'
        | 'featured'
      >
    >
  ) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await updateVideo(videoId, updates);
    await refreshAfterAdminWrite();
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await deleteVideo(videoId);
    await refreshAfterAdminWrite();
  };

  const handleSaveCategory = async (
    input: Omit<CategoryItem, 'ownerId' | 'createdAt' | 'updatedAt'>,
    isExisting: boolean
  ) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await saveCategory(input, user.uid, isExisting);
    const cats = await fetchCategories();
    setCategories(cats.items);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await deleteCategory(categoryId);
    const cats = await fetchCategories();
    setCategories(cats.items);
  };

  const handleSaveBackground = async (next: BackgroundSettings) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const saved = await saveBackgroundSettings(next, user.uid);
    setBackgroundSettings(saved);
    setPreviewBackground(null);
  };

  const handleSaveGeneral = async (next: GeneralSettings) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const saved = await saveGeneralSettings(next, user.uid);
    setGeneralSettings(saved);
  };

  const handleSaveNotice = async (next: NoticeSettings) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const saved = await saveNoticeSettings(next, user.uid);
    setNoticeSettings(saved);
  };

  const handleSaveVipSettings = async (next: VipSettings) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const saved = await saveVipSettings(next, user.uid);
    setVipSettings(saved);
  };

  const handleApproveVipRequest = async (reqItem: VipRequestItem, note?: string) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const expiresAt = await approveVipRequest(reqItem, note || '');
    const refreshed = await fetchAllVipRequestsAdmin();
    setAllVipRequests(refreshed);
    if (reqItem.userId === user.uid) {
      setUserProfile((prev) =>
        prev ? { ...prev, vipActive: true, vipExpiresAt: expiresAt } : prev
      );
      setMyVipRequests((prev) =>
        prev.map((r) =>
          r.id === reqItem.id ? { ...r, status: 'approved', adminNote: note || '' } : r
        )
      );
    }
  };

  const handleRejectVipRequest = async (reqItem: VipRequestItem, note?: string) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await rejectVipRequest(reqItem, note || '');
    const refreshed = await fetchAllVipRequestsAdmin();
    setAllVipRequests(refreshed);
    if (reqItem.userId === user.uid) {
      setMyVipRequests((prev) =>
        prev.map((r) =>
          r.id === reqItem.id ? { ...r, status: 'rejected', adminNote: note || '' } : r
        )
      );
    }
  };

  const handleSeedLibrary = async () => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    await seedStarterLibrary(user.uid);
    await Promise.all([loadPublicData(), refreshAfterAdminWrite()]);
  };

  const effectiveBackground = previewBackground || backgroundSettings;

  // Dedicated Hidden Admin Route (never linked anywhere for ordinary visitors)
  if (route.view === 'admin') {
    if (!authReady || !user || !isAdmin) {
      return (
        <>
          <DynamicBackground settings={effectiveBackground} />
          <AdminLogin
            user={user}
            authLoading={!authReady}
            isAuthorizedAdmin={isAdmin}
            loginError={loginError}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onEmailPasswordAuth={handleAdminEmailPasswordAuth}
            onResetPassword={handleAdminResetPassword}
            onResendVerification={handleResendVerification}
            onRefreshAuth={handleRefreshAuth}
            onSignOut={() => void handleSignOut()}
            onReturnPublic={() => navigate({ view: 'home' })}
          />
        </>
      );
    }

    return (
      <>
        <DynamicBackground settings={effectiveBackground} />
        <AdminDashboard
          user={user}
          activeSection={route.section}
          onSectionChange={(section: AdminSection) => setRoute({ view: 'admin', section })}
          videos={adminVideos.length > 0 || isUsingDatabaseCatalog ? adminVideos : []}
          categories={categories}
          generalSettings={generalSettings}
          backgroundSettings={backgroundSettings}
          noticeSettings={noticeSettings}
          vipSettings={vipSettings}
          vipRequests={allVipRequests}
          isUsingDatabaseCatalog={isUsingDatabaseCatalog}
          onPreviewBackground={setPreviewBackground}
          onSaveBackground={handleSaveBackground}
          onSaveGeneral={handleSaveGeneral}
          onSaveNotice={handleSaveNotice}
          onSaveVipSettings={handleSaveVipSettings}
          onApproveVipRequest={handleApproveVipRequest}
          onRejectVipRequest={handleRejectVipRequest}
          onCreateVideo={handleCreateVideo}
          onUpdateVideo={handleUpdateVideo}
          onDeleteVideo={handleDeleteVideo}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          onSeedLibrary={handleSeedLibrary}
          onSignOut={() => void handleSignOut()}
          onViewPublicSite={() => navigate({ view: 'home' })}
        />
      </>
    );
  }

  // Public Streaming Shell (5 main views + Video Watch page)
  const selectedVideo =
    route.view === 'video'
      ? publicVideos.find((v) => v.id === route.videoId) ||
        adminVideos.find((v) => v.id === route.videoId) ||
        null
      : null;

  const savedRecord =
    selectedVideo ? savedVideos.find((s) => s.videoId === selectedVideo.id) || null : null;

  return (
    <div className="min-h-screen flex flex-col">
      <DynamicBackground settings={effectiveBackground} />
      <Navbar
        logoUrl={generalSettings.logoUrl}
        logoText={generalSettings.logoText}
        allowSearch={generalSettings.allowSearch}
        searchQuery={searchQuery}
        language={language}
        currentView={route.view}
        onLanguageChange={handleLanguageChange}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim() && route.view !== 'home') navigate({ view: 'home' });
        }}
        onNavigateView={navigateView}
        showAdminShortcut={isAdmin}
        onOpenAdmin={() => navigate({ view: 'admin', section: 'overview' })}
      />

      {route.view === 'home' && loadNotice && (
        <div className="relative z-10 max-w-[1380px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="rounded-xl bg-[#F5C451]/12 border border-[#F5C451]/35 px-4 py-2.5 text-xs text-amber-100">
            {loadNotice}
          </div>
        </div>
      )}

      <div className="flex-1">
        {route.view === 'home' && (
          <HomePage
            videos={publicVideos}
            categories={categories}
            settings={generalSettings}
            loading={loadingPublic}
            searchQuery={searchQuery}
            language={language}
            onClearSearch={() => setSearchQuery('')}
            onSelectVideo={(id) => navigate({ view: 'video', videoId: id })}
          />
        )}

        {route.view === 'saved' && (
          <SavedVideosPage
            savedVideos={savedVideos}
            language={language}
            isVipActive={isVipActive}
            vipSettings={vipSettings}
            onRemove={(id) => void handleRemoveSaved(id)}
            onPlayVideo={(id) => navigate({ view: 'video', videoId: id })}
            onGoVip={() => navigate({ view: 'vip' })}
            onGoHome={() => navigate({ view: 'home' })}
          />
        )}

        {route.view === 'vip' && (
          <VipPage
            user={user}
            profile={userProfile}
            vipSettings={vipSettings}
            myRequests={myVipRequests}
            isVipActive={isVipActive}
            language={language}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onSubmitRequest={handleSubmitVipRequest}
          />
        )}

        {route.view === 'history' && (
          <HistoryPage
            history={watchHistory}
            language={language}
            onPlayVideo={(id) => navigate({ view: 'video', videoId: id })}
            onRemoveItem={(id) => void handleRemoveHistory(id)}
            onClearAll={() => void handleClearHistory()}
            onGoHome={() => navigate({ view: 'home' })}
          />
        )}

        {route.view === 'profile' && (
          <ProfilePage
            user={user}
            profile={userProfile}
            isVipActive={isVipActive}
            savedCount={savedVideos.length}
            historyCount={watchHistory.length}
            language={language}
            onLanguageChange={handleLanguageChange}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onSignOut={() => void handleSignOut()}
            onUpdateDisplayName={handleUpdateDisplayName}
            onOpenSection={(v) => navigate({ view: v })}
          />
        )}

        {route.view === 'video' &&
          (selectedVideo ? (
            <VideoWatchPage
              video={selectedVideo}
              allVideos={publicVideos}
              categories={categories}
              settings={generalSettings}
              savedRecord={savedRecord}
              language={language}
              onBack={() => navigate({ view: 'home' })}
              onSelectVideo={(id) => navigate({ view: 'video', videoId: id })}
              onSaveVideo={(video, savedCat) => void handleSaveVideo(video, savedCat)}
              onRemoveSaved={(id) => void handleRemoveSaved(id)}
            />
          ) : (
            <main className="relative z-10 max-w-xl mx-auto px-6 py-24 text-center">
              <div className="glass-panel rounded-2xl p-8 space-y-4 six-neon-border">
                <h1 className="font-display text-2xl font-bold text-white">
                  {language === 'bn' ? 'ভিডিওটি পাওয়া যায়নি' : 'Video not found'}
                </h1>
                <p className="text-sm text-zinc-400">
                  {language === 'bn'
                    ? 'এই ভিডিওটি মুছে ফেলা হয়েছে বা এখনো প্রকাশিত হয়নি।'
                    : 'This video may have been removed or unpublished.'}
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'home' })}
                  className="neon-btn px-6 py-2.5 rounded-xl text-sm cursor-pointer"
                >
                  {language === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}
                </button>
              </div>
            </main>
          ))}
      </div>

      <Footer settings={generalSettings} language={language} onNavigateView={navigateView} />
      <BottomNav currentView={route.view} language={language} onNavigate={navigateView} />

      {showNoticeModal && noticeSettings.enabled && (
        <NoticeBoardModal
          notice={noticeSettings}
          language={language}
          onClose={handleCloseNotice}
        />
      )}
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
