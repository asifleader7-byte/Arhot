import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  AdminRoleRecord,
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
} from '../types';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  DEFAULT_BACKGROUND_SETTINGS,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_NOTICE_SETTINGS,
  DEFAULT_VIP_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_VIDEOS,
} from './defaults';
import {
  backgroundSettingsSchema,
  categoryInputSchema,
  generalSettingsSchema,
  noticeSettingsSchema,
  videoInputSchema,
  vipRequestInputSchema,
  vipSettingsSchema,
} from './validation';

const LOCAL_SAVED_KEY = 'arhot_saved_videos_v1';
const LOCAL_HISTORY_KEY = 'arhot_watch_history_v1';

function formatTimestamp(val: unknown): string | null {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return null;
}

function mapVideo(data: Record<string, unknown>, id: string): VideoItem {
  return {
    id,
    title: String(data.title || ''),
    description: String(data.description || ''),
    thumbnailUrl: String(data.thumbnailUrl || ''),
    videoUrl: String(data.videoUrl || ''),
    categoryId: String(data.categoryId || ''),
    categoryName: String(data.categoryName || 'General'),
    duration: String(data.duration || '00:00'),
    views: Number.isFinite(Number(data.views)) ? Number(data.views) : 0,
    status: data.status === 'draft' ? 'draft' : 'published',
    featured: Boolean(data.featured),
    ownerId: String(data.ownerId || ''),
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: formatTimestamp(data.updatedAt),
  };
}

function mapCategory(data: Record<string, unknown>, id: string): CategoryItem {
  return {
    id,
    name: String(data.name || ''),
    slug: String(data.slug || id),
    description: String(data.description || ''),
    color: String(data.color || '#00F5FF'),
    order: Number.isFinite(Number(data.order)) ? Number(data.order) : 0,
    ownerId: String(data.ownerId || ''),
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: formatTimestamp(data.updatedAt),
  };
}

function mapVipRequest(data: Record<string, unknown>, id: string): VipRequestItem {
  const method = String(data.paymentMethod || 'bKash');
  const safeMethod: PaymentMethod =
    method === 'Nagad' || method === 'Rocket' || method === 'Other' ? method : 'bKash';
  const rawStatus = String(data.status || 'pending');
  return {
    id,
    userId: String(data.userId || ''),
    userEmail: String(data.userEmail || ''),
    userName: String(data.userName || ''),
    senderNumber: String(data.senderNumber || ''),
    transactionId: String(data.transactionId || ''),
    amount: Number.isFinite(Number(data.amount)) ? Number(data.amount) : 30,
    paymentMethod: safeMethod,
    status:
      rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending',
    adminNote: String(data.adminNote || ''),
    durationDays: Number.isFinite(Number(data.durationDays)) ? Number(data.durationDays) : 3,
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: formatTimestamp(data.updatedAt),
  };
}

export function isProfileVipCurrentlyActive(profile: UserProfile | null): boolean {
  if (!profile || !profile.vipActive || !profile.vipExpiresAt) return false;
  const expiryMs = new Date(profile.vipExpiresAt).getTime();
  return Number.isFinite(expiryMs) && expiryMs > Date.now();
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) return true;
  const rolePath = `admin_roles/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admin_roles', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, rolePath);
  }
}

export async function syncUserProfile(user: User, isAdmin: boolean): Promise<UserProfile | null> {
  if (!user.emailVerified) return null;
  const profileRef = doc(db, 'profiles', user.uid);
  try {
    const existing = await getDoc(profileRef);
    const displayName = (user.displayName || 'Viewer').slice(0, 100);
    const photoUrl = (user.photoURL || '').slice(0, 2048);
    const email = (user.email || '').slice(0, 160);

    if (!existing.exists()) {
      await setDoc(profileRef, {
        uid: user.uid,
        email,
        displayName,
        photoUrl,
        role: isAdmin ? 'admin' : 'viewer',
        vipActive: false,
        vipExpiresAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        email,
        displayName,
        photoUrl,
        role: isAdmin ? 'admin' : 'viewer',
        vipActive: false,
        vipExpiresAt: '',
      };
    } else {
      const data = existing.data();
      return {
        uid: String(data.uid || user.uid),
        email: String(data.email || email),
        displayName: String(data.displayName || displayName),
        photoUrl: String(data.photoUrl || photoUrl),
        role: data.role === 'admin' ? 'admin' : 'viewer',
        vipActive: Boolean(data.vipActive),
        vipExpiresAt: formatTimestamp(data.vipExpiresAt),
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    }
  } catch (error) {
    console.warn('Profile sync skipped:', error);
    return null;
  }
}

export async function updateMyDisplayName(uid: string, displayName: string): Promise<string> {
  const clean = displayName.trim().slice(0, 100);
  if (!clean) throw new Error('নাম খালি রাখা যাবে না।');
  const path = `profiles/${uid}`;
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      displayName: clean,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchGeneralSettings(): Promise<GeneralSettings> {
  const path = 'website_settings/general';
  try {
    const snap = await getDoc(doc(db, 'website_settings', 'general'));
    if (!snap.exists()) return { ...DEFAULT_GENERAL_SETTINGS };
    const d = snap.data();
    return {
      siteName: String(d.siteName || DEFAULT_GENERAL_SETTINGS.siteName),
      tagline: String(d.tagline || DEFAULT_GENERAL_SETTINGS.tagline),
      footerText: String(d.footerText || DEFAULT_GENERAL_SETTINGS.footerText),
      contactEmail: String(d.contactEmail || DEFAULT_GENERAL_SETTINGS.contactEmail),
      logoUrl: String(d.logoUrl || ''),
      logoText: String(d.logoText || DEFAULT_GENERAL_SETTINGS.logoText),
      showViews: typeof d.showViews === 'boolean' ? d.showViews : true,
      allowSearch: typeof d.allowSearch === 'boolean' ? d.allowSearch : true,
      updatedBy: String(d.updatedBy || ''),
      updatedAt: formatTimestamp(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveGeneralSettings(
  settings: GeneralSettings,
  adminUid: string
): Promise<GeneralSettings> {
  const parsed = generalSettingsSchema.parse(settings);
  const path = 'website_settings/general';
  try {
    await setDoc(doc(db, 'website_settings', 'general'), {
      ...parsed,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    return { ...parsed, updatedBy: adminUid, updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBackgroundSettings(): Promise<BackgroundSettings> {
  const path = 'website_settings/background';
  try {
    const snap = await getDoc(doc(db, 'website_settings', 'background'));
    if (!snap.exists()) return { ...DEFAULT_BACKGROUND_SETTINGS };
    const d = snap.data();
    return {
      imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : DEFAULT_BACKGROUND_SETTINGS.imageUrl,
      enabled: typeof d.enabled === 'boolean' ? d.enabled : true,
      opacity: Number.isFinite(Number(d.opacity)) ? Number(d.opacity) : 52,
      blur: Number.isFinite(Number(d.blur)) ? Number(d.blur) : 4,
      brightness: Number.isFinite(Number(d.brightness)) ? Number(d.brightness) : 78,
      overlayOpacity: Number.isFinite(Number(d.overlayOpacity)) ? Number(d.overlayOpacity) : 62,
      position: (['center', 'top', 'bottom', 'left', 'right'].includes(String(d.position))
        ? d.position
        : 'center') as BackgroundSettings['position'],
      size: d.size === 'contain' ? 'contain' : 'cover',
      updatedBy: String(d.updatedBy || ''),
      updatedAt: formatTimestamp(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBackgroundSettings(
  settings: BackgroundSettings,
  adminUid: string
): Promise<BackgroundSettings> {
  const parsed = backgroundSettingsSchema.parse({
    ...settings,
    opacity: Math.round(settings.opacity),
    blur: Math.round(settings.blur),
    brightness: Math.round(settings.brightness),
    overlayOpacity: Math.round(settings.overlayOpacity),
  });
  const path = 'website_settings/background';
  try {
    await setDoc(doc(db, 'website_settings', 'background'), {
      ...parsed,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    return { ...parsed, updatedBy: adminUid, updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchNoticeSettings(): Promise<NoticeSettings> {
  const path = 'website_settings/notice';
  try {
    const snap = await getDoc(doc(db, 'website_settings', 'notice'));
    if (!snap.exists()) return { ...DEFAULT_NOTICE_SETTINGS };
    const d = snap.data();
    return {
      enabled: typeof d.enabled === 'boolean' ? d.enabled : true,
      title: String(d.title || DEFAULT_NOTICE_SETTINGS.title),
      message: String(d.message || DEFAULT_NOTICE_SETTINGS.message),
      buttonText: String(d.buttonText || DEFAULT_NOTICE_SETTINGS.buttonText),
      telegramUrl: String(d.telegramUrl || DEFAULT_NOTICE_SETTINGS.telegramUrl),
      showEveryVisit: typeof d.showEveryVisit === 'boolean' ? d.showEveryVisit : true,
      updatedBy: String(d.updatedBy || ''),
      updatedAt: formatTimestamp(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveNoticeSettings(
  settings: NoticeSettings,
  adminUid: string
): Promise<NoticeSettings> {
  const parsed = noticeSettingsSchema.parse(settings);
  const path = 'website_settings/notice';
  try {
    await setDoc(doc(db, 'website_settings', 'notice'), {
      ...parsed,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    return { ...parsed, updatedBy: adminUid, updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchVipSettings(): Promise<VipSettings> {
  const path = 'website_settings/vip';
  try {
    const snap = await getDoc(doc(db, 'website_settings', 'vip'));
    if (!snap.exists()) return { ...DEFAULT_VIP_SETTINGS };
    const d = snap.data();
    return {
      enabled: typeof d.enabled === 'boolean' ? d.enabled : true,
      packageName: String(d.packageName || DEFAULT_VIP_SETTINGS.packageName),
      priceBdt: Number.isFinite(Number(d.priceBdt)) ? Number(d.priceBdt) : 30,
      durationDays: Number.isFinite(Number(d.durationDays)) ? Number(d.durationDays) : 3,
      paymentNumber: String(d.paymentNumber || DEFAULT_VIP_SETTINGS.paymentNumber),
      paymentMethods: String(d.paymentMethods || DEFAULT_VIP_SETTINGS.paymentMethods),
      instructions: String(d.instructions || DEFAULT_VIP_SETTINGS.instructions),
      updatedBy: String(d.updatedBy || ''),
      updatedAt: formatTimestamp(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveVipSettings(
  settings: VipSettings,
  adminUid: string
): Promise<VipSettings> {
  const parsed = vipSettingsSchema.parse({
    ...settings,
    priceBdt: Math.round(settings.priceBdt),
    durationDays: Math.round(settings.durationDays),
  });
  const path = 'website_settings/vip';
  try {
    await setDoc(doc(db, 'website_settings', 'vip'), {
      ...parsed,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    return { ...parsed, updatedBy: adminUid, updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitVipRequest(
  user: User,
  input: {
    senderNumber: string;
    transactionId: string;
    amount: number;
    paymentMethod: PaymentMethod;
  },
  durationDays: number
): Promise<VipRequestItem> {
  const parsed = vipRequestInputSchema.parse(input);
  const reqId = `vip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `vip_requests/${reqId}`;
  try {
    await setDoc(doc(db, 'vip_requests', reqId), {
      id: reqId,
      userId: user.uid,
      userEmail: (user.email || '').slice(0, 160),
      userName: (user.displayName || 'User').slice(0, 100),
      senderNumber: parsed.senderNumber,
      transactionId: parsed.transactionId,
      amount: parsed.amount,
      paymentMethod: parsed.paymentMethod,
      status: 'pending',
      adminNote: '',
      durationDays: Math.max(1, Math.min(365, Math.round(durationDays))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: reqId,
      userId: user.uid,
      userEmail: user.email || '',
      userName: user.displayName || 'User',
      ...parsed,
      status: 'pending',
      adminNote: '',
      durationDays,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyVipRequests(uid: string): Promise<VipRequestItem[]> {
  const path = 'vip_requests';
  try {
    const q = query(
      collection(db, 'vip_requests'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapVipRequest(d.data(), d.id))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllVipRequestsAdmin(): Promise<VipRequestItem[]> {
  const path = 'vip_requests';
  try {
    const snap = await getDocs(query(collection(db, 'vip_requests'), limit(150)));
    return snap.docs
      .map((d) => mapVipRequest(d.data(), d.id))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function approveVipRequest(
  reqItem: VipRequestItem,
  adminNote = ''
): Promise<string> {
  const path = `vip_requests/${reqItem.id}`;
  try {
    const batch = writeBatch(db);
    const expiresAt = new Date(
      Date.now() + Math.max(1, reqItem.durationDays) * 24 * 60 * 60 * 1000
    ).toISOString();

    batch.update(doc(db, 'vip_requests', reqItem.id), {
      status: 'approved',
      adminNote: adminNote.slice(0, 300),
      updatedAt: serverTimestamp(),
    });

    const profileRef = doc(db, 'profiles', reqItem.userId);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      batch.update(profileRef, {
        vipActive: true,
        vipExpiresAt: expiresAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(profileRef, {
        uid: reqItem.userId,
        email: reqItem.userEmail || 'member@example.com',
        displayName: reqItem.userName || 'Member',
        photoUrl: '',
        role: 'viewer',
        vipActive: true,
        vipExpiresAt: expiresAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return expiresAt;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rejectVipRequest(
  reqItem: VipRequestItem,
  adminNote = ''
): Promise<void> {
  const path = `vip_requests/${reqItem.id}`;
  try {
    await updateDoc(doc(db, 'vip_requests', reqItem.id), {
      status: 'rejected',
      adminNote: adminNote.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Local storage helpers for guest Saved Videos & Watch History
export function readLocalSavedVideos(): SavedVideoItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedVideoItem[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalSavedVideos(items: SavedVideoItem[]): void {
  try {
    window.localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota issues
  }
}

export function readLocalWatchHistory(): WatchHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalWatchHistory(items: WatchHistoryItem[]): void {
  try {
    window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchSavedVideosCloud(uid: string): Promise<SavedVideoItem[]> {
  const path = `saved_videos/${uid}/items`;
  try {
    const snap = await getDocs(query(collection(db, 'saved_videos', uid, 'items'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          videoId: String(data.videoId || d.id),
          title: String(data.title || ''),
          thumbnailUrl: String(data.thumbnailUrl || ''),
          duration: String(data.duration || '00:00'),
          categoryId: String(data.categoryId || ''),
          categoryName: String(data.categoryName || ''),
          savedCategory: String(data.savedCategory || 'ট্রেন্ডিং'),
          savedAt: formatTimestamp(data.savedAt) || new Date().toISOString(),
        };
      })
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVideoCloud(
  uid: string,
  video: VideoItem,
  savedCategory: string
): Promise<void> {
  const path = `saved_videos/${uid}/items/${video.id}`;
  try {
    await setDoc(doc(db, 'saved_videos', uid, 'items', video.id), {
      videoId: video.id,
      title: video.title.slice(0, 140),
      thumbnailUrl: video.thumbnailUrl.slice(0, 2048),
      duration: video.duration.slice(0, 20),
      categoryId: video.categoryId.slice(0, 80),
      categoryName: video.categoryName.slice(0, 60),
      savedCategory: savedCategory.slice(0, 60),
      savedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeSavedVideoCloud(uid: string, videoId: string): Promise<void> {
  const path = `saved_videos/${uid}/items/${videoId}`;
  try {
    await deleteDoc(doc(db, 'saved_videos', uid, 'items', videoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchWatchHistoryCloud(uid: string): Promise<WatchHistoryItem[]> {
  const path = `watch_history/${uid}/items`;
  try {
    const snap = await getDocs(query(collection(db, 'watch_history', uid, 'items'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          videoId: String(data.videoId || d.id),
          title: String(data.title || ''),
          thumbnailUrl: String(data.thumbnailUrl || ''),
          duration: String(data.duration || '00:00'),
          categoryName: String(data.categoryName || ''),
          watchedAt: formatTimestamp(data.watchedAt) || new Date().toISOString(),
        };
      })
      .sort((a, b) => b.watchedAt.localeCompare(a.watchedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordWatchHistoryCloud(uid: string, video: VideoItem): Promise<void> {
  const path = `watch_history/${uid}/items/${video.id}`;
  try {
    await setDoc(doc(db, 'watch_history', uid, 'items', video.id), {
      videoId: video.id,
      title: video.title.slice(0, 140),
      thumbnailUrl: video.thumbnailUrl.slice(0, 2048),
      duration: video.duration.slice(0, 20),
      categoryName: video.categoryName.slice(0, 60),
      watchedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Watch history sync skipped:', error);
  }
}

export async function removeWatchHistoryCloud(uid: string, videoId: string): Promise<void> {
  const path = `watch_history/${uid}/items/${videoId}`;
  try {
    await deleteDoc(doc(db, 'watch_history', uid, 'items', videoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearWatchHistoryCloud(uid: string, videoIds: string[]): Promise<void> {
  const path = `watch_history/${uid}/items`;
  try {
    const batch = writeBatch(db);
    videoIds.forEach((vid) => {
      batch.delete(doc(db, 'watch_history', uid, 'items', vid));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicVideos(): Promise<{ items: VideoItem[]; fromDatabase: boolean }> {
  const path = 'videos';
  try {
    const q = query(
      collection(db, 'videos'),
      where('status', '==', 'published'),
      limit(60)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { items: STARTER_VIDEOS, fromDatabase: false };
    }
    const items = snap.docs
      .map((d) => mapVideo(d.data(), d.id))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return { items, fromDatabase: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllVideosAdmin(): Promise<VideoItem[]> {
  const path = 'videos';
  try {
    const snap = await getDocs(query(collection(db, 'videos'), limit(120)));
    return snap.docs
      .map((d) => mapVideo(d.data(), d.id))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createVideo(
  input: Omit<VideoItem, 'ownerId' | 'createdAt' | 'updatedAt'>,
  adminUid: string
): Promise<VideoItem> {
  const parsed = videoInputSchema.parse(input);
  const path = `videos/${parsed.id}`;
  try {
    await setDoc(doc(db, 'videos', parsed.id), {
      ...parsed,
      ownerId: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...parsed,
      ownerId: adminUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVideo(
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
): Promise<void> {
  const path = `videos/${videoId}`;
  try {
    await updateDoc(doc(db, 'videos', videoId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVideo(videoId: string): Promise<void> {
  const path = `videos/${videoId}`;
  try {
    await deleteDoc(doc(db, 'videos', videoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCategories(): Promise<{ items: CategoryItem[]; fromDatabase: boolean }> {
  const path = 'categories';
  try {
    const snap = await getDocs(query(collection(db, 'categories'), orderBy('order', 'asc'), limit(50)));
    if (snap.empty) {
      return { items: STARTER_CATEGORIES, fromDatabase: false };
    }
    return {
      items: snap.docs.map((d) => mapCategory(d.data(), d.id)),
      fromDatabase: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCategory(
  input: Omit<CategoryItem, 'ownerId' | 'createdAt' | 'updatedAt'>,
  adminUid: string,
  isExisting: boolean
): Promise<CategoryItem> {
  const parsed = categoryInputSchema.parse(input);
  const path = `categories/${parsed.id}`;
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'categories', parsed.id), {
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description,
        color: parsed.color,
        order: parsed.order,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'categories', parsed.id), {
        ...parsed,
        ownerId: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ...parsed, ownerId: adminUid };
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterLibrary(adminUid: string): Promise<void> {
  const path = 'videos';
  try {
    const batch = writeBatch(db);
    for (const cat of STARTER_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        color: cat.color,
        order: cat.order,
        ownerId: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const vid of STARTER_VIDEOS) {
      batch.set(doc(db, 'videos', vid.id), {
        id: vid.id,
        title: vid.title,
        description: vid.description,
        thumbnailUrl: vid.thumbnailUrl,
        videoUrl: vid.videoUrl,
        categoryId: vid.categoryId,
        categoryName: vid.categoryName,
        duration: vid.duration,
        views: vid.views,
        status: vid.status,
        featured: vid.featured,
        ownerId: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'website_settings', 'general'), {
      ...DEFAULT_GENERAL_SETTINGS,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'website_settings', 'background'), {
      ...DEFAULT_BACKGROUND_SETTINGS,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'website_settings', 'notice'), {
      ...DEFAULT_NOTICE_SETTINGS,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'website_settings', 'vip'), {
      ...DEFAULT_VIP_SETTINGS,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdminRoles(): Promise<AdminRoleRecord[]> {
  const path = 'admin_roles';
  try {
    const snap = await getDocs(query(collection(db, 'admin_roles'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        email: String(data.email || ''),
        role: data.role === 'super_admin' ? 'super_admin' : 'admin',
        displayName: String(data.displayName || ''),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
