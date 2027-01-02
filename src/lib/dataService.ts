import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AdsConfig,
  EarningSite,
  GeneralConfig,
  HomepageConfig,
  Language,
  NotificationItem,
  ReportReason,
  ReportStatus,
  RewardClaim,
  RewardClaimStatus,
  SiteCategory,
  UserProfile,
  UserReport,
  WatchEarnItem,
} from '../types';
import {
  DEFAULT_ADS_CONFIG,
  DEFAULT_CATEGORIES,
  DEFAULT_GENERAL_CONFIG,
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_SOCIAL_GATE,
} from './defaults';
import { getTodayUtcKey } from './currency';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  adsConfigSchema,
  categoryInputSchema,
  normalizeUsernameSlug,
  sanitizeDocId,
  socialGateSchema,
  usernameToAuthEmail,
} from './validation';

const CACHE_KEY_SITES = 'arhot_cache_sites_v1';
const CACHE_KEY_CATS = 'arhot_cache_categories_v1';
const CACHE_KEY_CONFIGS = 'arhot_cache_configs_v1';

export function readCachedConfigs(): {
  general: GeneralConfig;
  ads: AdsConfig;
  homepage: HomepageConfig;
} {
  try {
    const raw = localStorage.getItem(CACHE_KEY_CONFIGS);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        general?: Partial<GeneralConfig>;
        ads?: Partial<AdsConfig>;
        homepage?: Partial<HomepageConfig>;
      };
      return {
        general: {
          ...DEFAULT_GENERAL_CONFIG,
          ...(parsed.general || {}),
          socialGate: {
            ...DEFAULT_SOCIAL_GATE,
            ...(parsed.general?.socialGate || {}),
          },
          siteVideoLinks: parsed.general?.siteVideoLinks || {},
        },
        ads: { ...DEFAULT_ADS_CONFIG, ...(parsed.ads || {}) },
        homepage: { ...DEFAULT_HOMEPAGE_CONFIG, ...(parsed.homepage || {}) },
      };
    }
  } catch {
    // ignore
  }
  return {
    general: DEFAULT_GENERAL_CONFIG,
    ads: DEFAULT_ADS_CONFIG,
    homepage: DEFAULT_HOMEPAGE_CONFIG,
  };
}

export function readCachedSites(): EarningSite[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY_SITES);
    if (raw) {
      const parsed = JSON.parse(raw) as EarningSite[];
      if (Array.isArray(parsed)) {
        return parsed.filter((s) => s && typeof s.id === 'string' && !s.id.startsWith('starter-'));
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function readCachedCategories(): SiteCategory[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY_CATS);
    if (raw) {
      const parsed = JSON.parse(raw) as SiteCategory[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_CATEGORIES;
}

function tsToMs(val: unknown): number | undefined {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val) {
    return Number((val as { seconds: number }).seconds) * 1000;
  }
  if (typeof val === 'number') return val;
  return undefined;
}

function makeSlugId(prefix: string, name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${base || 'item'}-${rand}`;
}

export function checkIsAdminUser(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admin_roles', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------- Auth: Ordinary Users (Name + Password ONLY) ----------

export async function registerUserWithNamePassword(params: {
  username: string;
  password: string;
  country: string;
  currency: string;
  language: Language;
}): Promise<UserProfile> {
  const email = usernameToAuthEmail(params.username);
  const slug = normalizeUsernameSlug(params.username);
  const cred = await createUserWithEmailAndPassword(auth, email, params.password);
  const displayName = params.username.trim().slice(0, 80);

  await updateProfile(cred.user, { displayName });

  const profileRef = doc(db, 'profiles', cred.user.uid);
  const payload = {
    uid: cred.user.uid,
    username: slug,
    displayName,
    email,
    role: 'viewer' as const,
    country: params.country,
    currency: params.currency,
    language: params.language,
    rewardPoints: 0,
    status: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(profileRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `profiles/${cred.user.uid}`);
  }

  return {
    uid: cred.user.uid,
    username: slug,
    displayName,
    email,
    role: 'viewer',
    country: params.country,
    currency: params.currency,
    language: params.language,
    rewardPoints: 0,
    status: 'active',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function signInUserWithNamePassword(
  username: string,
  password: string
): Promise<User> {
  const email = usernameToAuthEmail(username);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signInAdminWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInAdminWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function sendAdminVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('আগে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function logoutCurrentUser(): Promise<void> {
  await signOut(auth);
}

// ---------- Profiles ----------

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      username: d.username || 'member',
      displayName: d.displayName || d.username || 'Member',
      email: d.email,
      role: d.role === 'admin' ? 'admin' : 'viewer',
      country: d.country || 'GLOBAL',
      currency: d.currency || 'USD',
      language: d.language === 'bn' ? 'bn' : 'en',
      rewardPoints: typeof d.rewardPoints === 'number' ? d.rewardPoints : 0,
      status: d.status === 'suspended' ? 'suspended' : 'active',
      createdAtMs: tsToMs(d.createdAt),
      updatedAtMs: tsToMs(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `profiles/${uid}`);
  }
}

export async function ensureUserProfile(
  user: User,
  defaults: { country: string; currency: string; language: Language }
): Promise<UserProfile> {
  const existing = await fetchUserProfile(user.uid);
  if (existing) return existing;
  const fallbackName = user.displayName?.trim() || user.email?.split('@')[0] || 'member';
  const slug = normalizeUsernameSlug(fallbackName);
  const profileRef = doc(db, 'profiles', user.uid);
  const payload = {
    uid: user.uid,
    username: slug,
    displayName: fallbackName.slice(0, 80),
    email: user.email || '',
    role: 'viewer' as const,
    country: defaults.country,
    currency: defaults.currency,
    language: defaults.language,
    rewardPoints: 0,
    status: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(profileRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `profiles/${user.uid}`);
  }
  return {
    uid: user.uid,
    username: slug,
    displayName: fallbackName.slice(0, 80),
    email: user.email || '',
    role: 'viewer',
    country: defaults.country,
    currency: defaults.currency,
    language: defaults.language,
    rewardPoints: 0,
    status: 'active',
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function updateMyPreferences(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'country' | 'currency' | 'language'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      displayName: updates.displayName.trim().slice(0, 80),
      country: updates.country,
      currency: updates.currency,
      language: updates.language,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${uid}`);
  }
}

export async function listAllProfiles(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'profiles'), limit(200)));
    return snap.docs.map((dSnap) => {
      const d = dSnap.data();
      return {
        uid: d.uid || dSnap.id,
        username: d.username || 'member',
        displayName: d.displayName || 'Member',
        email: d.email,
        role: d.role === 'admin' ? 'admin' : 'viewer',
        country: d.country || 'GLOBAL',
        currency: d.currency || 'USD',
        language: d.language === 'bn' ? 'bn' : 'en',
        rewardPoints: typeof d.rewardPoints === 'number' ? d.rewardPoints : 0,
        status: d.status === 'suspended' ? 'suspended' : 'active',
        createdAtMs: tsToMs(d.createdAt),
        updatedAtMs: tsToMs(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'profiles');
  }
}

export async function adminUpdateUserStatus(
  uid: string,
  status: 'active' | 'suspended'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'profiles', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${uid}`);
  }
}

// ---------- Categories ----------

export async function listCategories(): Promise<SiteCategory[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'site_categories'), where('sortOrder', '>=', 0), limit(50))
    );
    if (snap.empty) {
      return DEFAULT_CATEGORIES;
    }
    const items: SiteCategory[] = snap.docs.map((dSnap) => {
      const d = dSnap.data();
      return {
        id: d.id || dSnap.id,
        slug: d.slug || dSnap.id,
        name: d.name || dSnap.id,
        nameBn: d.nameBn,
        description: d.description,
        isInvestmentType: Boolean(d.isInvestmentType),
        sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 99,
        iconName: d.iconName,
        createdAtMs: tsToMs(d.createdAt),
      };
    });
    items.sort((a, b) => a.sortOrder - b.sortOrder);
    try {
      localStorage.setItem(CACHE_KEY_CATS, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
    return items;
  } catch {
    try {
      const cached = localStorage.getItem(CACHE_KEY_CATS);
      if (cached) return JSON.parse(cached) as SiteCategory[];
    } catch {
      // Ignore parse errors
    }
    return DEFAULT_CATEGORIES;
  }
}

export async function saveCategory(cat: SiteCategory): Promise<void> {
  const id = sanitizeDocId(cat.id.trim() || cat.name, 'cat');
  const validated = categoryInputSchema.safeParse({
    id,
    slug: sanitizeDocId(cat.slug.trim() || id, 'cat'),
    name: cat.name.trim(),
    nameBn: (cat.nameBn || '').trim(),
    description: (cat.description || '').trim(),
    isInvestmentType: Boolean(cat.isInvestmentType),
    sortOrder: Number.isFinite(cat.sortOrder) ? Math.min(999, Math.max(0, Math.round(cat.sortOrder))) : 10,
    iconName: (cat.iconName || 'Compass').trim(),
  });
  if (!validated.success) {
    throw new Error(validated.error.issues[0]?.message || 'Category validation failed.');
  }
  try {
    await setDoc(doc(db, 'site_categories', id), {
      ...validated.data,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `site_categories/${id}`);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'site_categories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `site_categories/${id}`);
  }
}

export async function seedDefaultCategories(): Promise<void> {
  for (const cat of DEFAULT_CATEGORIES) {
    await saveCategory(cat);
  }
}

// ---------- Earning Sites ----------

function mapSiteDoc(id: string, d: Record<string, unknown>): EarningSite {
  return {
    id: (d.id as string) || id,
    name: (d.name as string) || 'Untitled',
    logoUrl: (d.logoUrl as string) || undefined,
    description: (d.description as string) || '',
    categoryId: (d.categoryId as string) || 'other-opportunities',
    howItWorks: (d.howItWorks as string) || '',
    earningMethods: Array.isArray(d.earningMethods) ? (d.earningMethods as string[]) : [],
    minimumWithdrawal: (d.minimumWithdrawal as string) || '',
    minimumWithdrawalUsd:
      typeof d.minimumWithdrawalUsd === 'number' ? d.minimumWithdrawalUsd : undefined,
    paymentMethods: Array.isArray(d.paymentMethods) ? (d.paymentMethods as string[]) : [],
    supportedCountries: Array.isArray(d.supportedCountries)
      ? (d.supportedCountries as string[])
      : [],
    ageRequirement: (d.ageRequirement as string) || '',
    investmentRequired: Boolean(d.investmentRequired),
    investmentDetails: (d.investmentDetails as string) || '',
    feesInfo: (d.feesInfo as string) || '',
    riskLevel:
      d.riskLevel === 'low' ||
      d.riskLevel === 'medium' ||
      d.riskLevel === 'high' ||
      d.riskLevel === 'unknown'
        ? d.riskLevel
        : 'unknown',
    riskInformation: (d.riskInformation as string) || '',
    paymentProofUrl: (d.paymentProofUrl as string) || undefined,
    paymentProofNote: (d.paymentProofNote as string) || '',
    referralLink: (d.referralLink as string) || '',
    verificationStatus:
      d.verificationStatus === 'verified' ||
      d.verificationStatus === 'pending' ||
      d.verificationStatus === 'unverified' ||
      d.verificationStatus === 'warning'
        ? d.verificationStatus
        : 'unverified',
    lastVerifiedDate: (d.lastVerifiedDate as string) || '',
    featured: Boolean(d.featured),
    published: Boolean(d.published),
    createdAtMs: tsToMs(d.createdAt),
    updatedAtMs: tsToMs(d.updatedAt),
  };
}

export async function listEarningSites(includeUnpublished = false): Promise<EarningSite[]> {
  try {
    const q = includeUnpublished
      ? query(collection(db, 'earning_sites'), limit(300))
      : query(
          collection(db, 'earning_sites'),
          where('published', '==', true),
          limit(200)
        );
    const snap = await getDocs(q);
    if (snap.empty) {
      if (!includeUnpublished) {
        try {
          localStorage.removeItem(CACHE_KEY_SITES);
        } catch {
          // ignore
        }
      }
      return [];
    }
    const sites = snap.docs
      .map((dSnap) => mapSiteDoc(dSnap.id, dSnap.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    if (!includeUnpublished) {
      try {
        localStorage.setItem(CACHE_KEY_SITES, JSON.stringify(sites));
      } catch {
        // Ignore storage errors
      }
    }
    return sites;
  } catch {
    if (!includeUnpublished) {
      try {
        const cached = localStorage.getItem(CACHE_KEY_SITES);
        if (cached) {
          const parsed = JSON.parse(cached) as EarningSite[];
          if (Array.isArray(parsed)) {
            return parsed.filter((s) => s && typeof s.id === 'string' && !s.id.startsWith('starter-'));
          }
        }
      } catch {
        // Ignore parse errors
      }
    }
    return [];
  }
}

export async function saveEarningSite(
  site: Omit<EarningSite, 'id' | 'createdAtMs' | 'updatedAtMs'> & { id?: string }
): Promise<string> {
  const id = site.id?.trim() || makeSlugId('site', site.name);
  const ref = doc(db, 'earning_sites', id);

  let existsInDb = false;
  if (site.id?.trim()) {
    try {
      const snap = await getDoc(ref);
      existsInDb = snap.exists();
    } catch {
      existsInDb = false;
    }
  }

  const common = {
    id,
    name: site.name.trim(),
    logoUrl: (site.logoUrl || '').trim(),
    description: site.description.trim(),
    categoryId: site.categoryId,
    howItWorks: (site.howItWorks || '').trim(),
    earningMethods: site.earningMethods.slice(0, 15),
    minimumWithdrawal: (site.minimumWithdrawal || '').trim(),
    ...(typeof site.minimumWithdrawalUsd === 'number'
      ? { minimumWithdrawalUsd: site.minimumWithdrawalUsd }
      : {}),
    paymentMethods: site.paymentMethods.slice(0, 20),
    supportedCountries: site.supportedCountries.slice(0, 60),
    ageRequirement: (site.ageRequirement || '').trim(),
    investmentRequired: Boolean(site.investmentRequired),
    investmentDetails: (site.investmentDetails || '').trim(),
    feesInfo: (site.feesInfo || '').trim(),
    riskLevel: site.riskLevel,
    riskInformation: (site.riskInformation || '').trim(),
    paymentProofUrl: (site.paymentProofUrl || '').trim(),
    paymentProofNote: (site.paymentProofNote || '').trim(),
    referralLink: site.referralLink.trim(),
    verificationStatus: site.verificationStatus,
    lastVerifiedDate: (site.lastVerifiedDate || '').trim(),
    featured: Boolean(site.featured),
    published: Boolean(site.published),
    updatedAt: serverTimestamp(),
  };

  try {
    if (!existsInDb) {
      await setDoc(ref, { ...common, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, common);
    }
  } catch (err) {
    handleFirestoreError(err, !existsInDb ? OperationType.CREATE : OperationType.UPDATE, `earning_sites/${id}`);
  }
  return id;
}

export async function deleteStarterDemoSites(ids: string[]): Promise<number> {
  let count = 0;
  for (const id of ids) {
    if (id.startsWith('starter-')) {
      await deleteEarningSite(id);
      count += 1;
    }
  }
  try {
    localStorage.removeItem(CACHE_KEY_SITES);
  } catch {
    // ignore
  }
  return count;
}

export async function deleteEarningSite(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'earning_sites', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `earning_sites/${id}`);
  }
}

// ---------- Favorites ----------

export async function listMyFavorites(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'user_favorites', uid, 'items'), limit(200))
    );
    return snap.docs.map((d) => d.id);
  } catch {
    return [];
  }
}

export async function toggleFavoriteSite(
  uid: string,
  siteId: string,
  shouldSave: boolean
): Promise<void> {
  const ref = doc(db, 'user_favorites', uid, 'items', siteId);
  try {
    if (shouldSave) {
      await setDoc(ref, { siteId, createdAt: serverTimestamp() });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      shouldSave ? OperationType.CREATE : OperationType.DELETE,
      `user_favorites/${uid}/items/${siteId}`
    );
  }
}

// ---------- Watch & Earn ----------

export async function listWatchEarnItems(includeUnpublished = false): Promise<WatchEarnItem[]> {
  try {
    const q = includeUnpublished
      ? query(collection(db, 'watch_earn_items'), limit(100))
      : query(
          collection(db, 'watch_earn_items'),
          where('published', '==', true),
          limit(100)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((dSnap) => {
        const d = dSnap.data();
        return {
          id: d.id || dSnap.id,
          title: d.title || 'Untitled',
          description: d.description || '',
          mediaUrl: d.mediaUrl || '',
          thumbnailUrl: d.thumbnailUrl || undefined,
          rewardPoints: typeof d.rewardPoints === 'number' ? d.rewardPoints : 0,
          dailyLimit: typeof d.dailyLimit === 'number' ? d.dailyLimit : 1,
          durationSeconds: typeof d.durationSeconds === 'number' ? d.durationSeconds : 0,
          rewardedAdApproved: Boolean(d.rewardedAdApproved),
          requiresManualReview: Boolean(d.requiresManualReview ?? true),
          published: Boolean(d.published),
          createdAtMs: tsToMs(d.createdAt),
          updatedAtMs: tsToMs(d.updatedAt),
        } as WatchEarnItem;
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveWatchEarnItem(
  item: Omit<WatchEarnItem, 'id' | 'createdAtMs' | 'updatedAtMs'> & { id?: string }
): Promise<string> {
  const isNew = !item.id;
  const id = item.id || makeSlugId('watch', item.title);
  const ref = doc(db, 'watch_earn_items', id);
  const common = {
    id,
    title: item.title.trim(),
    description: (item.description || '').trim(),
    mediaUrl: item.mediaUrl.trim(),
    thumbnailUrl: (item.thumbnailUrl || '').trim(),
    rewardPoints: Math.max(0, Math.min(10000, Number(item.rewardPoints) || 0)),
    dailyLimit: Math.max(1, Math.min(100, Math.round(Number(item.dailyLimit) || 1))),
    durationSeconds: Math.max(0, Math.min(14400, Math.round(Number(item.durationSeconds) || 0))),
    rewardedAdApproved: Boolean(item.rewardedAdApproved),
    requiresManualReview: true,
    published: Boolean(item.published),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(ref, { ...common, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, common);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `watch_earn_items/${id}`);
  }
  return id;
}

export async function deleteWatchEarnItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'watch_earn_items', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `watch_earn_items/${id}`);
  }
}

// ---------- Reward Claims (Anti-fraud pending approval flow) ----------

export async function submitRewardClaim(params: {
  userId: string;
  username: string;
  item: WatchEarnItem;
}): Promise<string> {
  const claimDay = getTodayUtcKey();
  const id = `claim-${params.userId.slice(0, 10)}-${params.item.id.slice(0, 16)}-${Date.now().toString(36)}`;
  try {
    await setDoc(doc(db, 'reward_claims', id), {
      id,
      userId: params.userId,
      username: params.username.slice(0, 80),
      itemId: params.item.id,
      itemTitle: params.item.title.slice(0, 160),
      rewardPoints: params.item.rewardPoints,
      claimDay,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reward_claims/${id}`);
  }
  return id;
}

export async function listMyRewardClaims(uid: string): Promise<RewardClaim[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'reward_claims'),
        where('userId', '==', uid),
        limit(100)
      )
    );
    return snap.docs
      .map((dSnap) => {
        const d = dSnap.data();
        return {
          id: d.id || dSnap.id,
          userId: d.userId,
          username: d.username,
          itemId: d.itemId,
          itemTitle: d.itemTitle,
          rewardPoints: typeof d.rewardPoints === 'number' ? d.rewardPoints : 0,
          claimDay: d.claimDay || '',
          status: (d.status || 'pending') as RewardClaimStatus,
          reviewNote: d.reviewNote,
          createdAtMs: tsToMs(d.createdAt),
          updatedAtMs: tsToMs(d.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function listAllRewardClaims(): Promise<RewardClaim[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reward_claims'), limit(200)));
    return snap.docs
      .map((dSnap) => {
        const d = dSnap.data();
        return {
          id: d.id || dSnap.id,
          userId: d.userId,
          username: d.username,
          itemId: d.itemId,
          itemTitle: d.itemTitle,
          rewardPoints: typeof d.rewardPoints === 'number' ? d.rewardPoints : 0,
          claimDay: d.claimDay || '',
          status: (d.status || 'pending') as RewardClaimStatus,
          reviewNote: d.reviewNote,
          createdAtMs: tsToMs(d.createdAt),
          updatedAtMs: tsToMs(d.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reward_claims');
  }
}

export async function reviewRewardClaim(
  claimId: string,
  decision: 'approved' | 'rejected',
  reviewNote: string
): Promise<void> {
  const claimRef = doc(db, 'reward_claims', claimId);
  try {
    await runTransaction(db, async (tx) => {
      const claimSnap = await tx.get(claimRef);
      if (!claimSnap.exists()) throw new Error('Claim not found.');
      const claimData = claimSnap.data();
      if (claimData.status !== 'pending') {
        throw new Error('This claim has already been processed.');
      }

      tx.update(claimRef, {
        status: decision,
        reviewNote: reviewNote.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });

      if (decision === 'approved') {
        const profileRef = doc(db, 'profiles', claimData.userId);
        const profileSnap = await tx.get(profileRef);
        if (profileSnap.exists()) {
          tx.update(profileRef, {
            rewardPoints: increment(Number(claimData.rewardPoints) || 0),
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reward_claims/${claimId}`);
  }
}

// ---------- Notifications ----------

export async function listNotifications(
  userId?: string | null,
  includeInactive = false
): Promise<NotificationItem[]> {
  try {
    const q = includeInactive
      ? query(collection(db, 'notifications'), limit(100))
      : query(
          collection(db, 'notifications'),
          where('active', '==', true),
          limit(50)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((dSnap) => {
        const d = dSnap.data();
        return {
          id: d.id || dSnap.id,
          title: d.title || '',
          message: d.message || '',
          level: (d.level || 'info') as 'info' | 'warning' | 'success',
          targetUserId: d.targetUserId || '',
          active: Boolean(d.active),
          createdAtMs: tsToMs(d.createdAt),
        };
      })
      .filter((n) => includeInactive || !n.targetUserId || (userId && n.targetUserId === userId))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveNotification(params: {
  title: string;
  message: string;
  level: 'info' | 'warning' | 'success';
  targetUserId?: string;
  active: boolean;
}): Promise<string> {
  const id = makeSlugId('note', params.title);
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      title: params.title.trim().slice(0, 140),
      message: params.message.trim().slice(0, 1200),
      level: params.level,
      targetUserId: (params.targetUserId || '').trim(),
      active: Boolean(params.active),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
  }
  return id;
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notifications/${id}`);
  }
}

// ---------- User Reports ----------

export async function submitUserReport(params: {
  siteId: string;
  siteName: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  details: string;
}): Promise<string> {
  const id = makeSlugId('rep', params.siteId);
  try {
    await setDoc(doc(db, 'user_reports', id), {
      id,
      siteId: params.siteId,
      siteName: params.siteName.slice(0, 120),
      reporterId: params.reporterId,
      reporterName: params.reporterName.slice(0, 80),
      reason: params.reason,
      details: params.details.trim().slice(0, 1200),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `user_reports/${id}`);
  }
  return id;
}

export async function listAllReports(): Promise<UserReport[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'user_reports'), orderBy('createdAt', 'desc'), limit(200))
    );
    return snap.docs.map((dSnap) => {
      const d = dSnap.data();
      return {
        id: d.id || dSnap.id,
        siteId: d.siteId,
        siteName: d.siteName,
        reporterId: d.reporterId,
        reporterName: d.reporterName,
        reason: (d.reason || 'other') as ReportReason,
        details: d.details || '',
        status: (d.status || 'open') as ReportStatus,
        adminNote: d.adminNote,
        createdAtMs: tsToMs(d.createdAt),
        updatedAtMs: tsToMs(d.updatedAt),
      };
    });
  } catch {
    return [];
  }
}

export async function updateReportStatus(
  id: string,
  status: ReportStatus,
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'user_reports', id), {
      status,
      adminNote: adminNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `user_reports/${id}`);
  }
}

// ---------- Site Config (general, ads, homepage) ----------

export async function fetchSiteConfigs(): Promise<{
  general: GeneralConfig;
  ads: AdsConfig;
  homepage: HomepageConfig;
}> {
  try {
    const [genSnap, adsSnap, homeSnap] = await Promise.all([
      getDoc(doc(db, 'site_config', 'general')),
      getDoc(doc(db, 'site_config', 'ads')),
      getDoc(doc(db, 'site_config', 'homepage')),
    ]);
    const rawGen = genSnap.exists() ? (genSnap.data() as Partial<GeneralConfig>) : {};
    const result = {
      general: {
        ...DEFAULT_GENERAL_CONFIG,
        ...rawGen,
        socialGate: {
          ...DEFAULT_SOCIAL_GATE,
          ...(rawGen.socialGate || {}),
        },
        siteVideoLinks:
          rawGen.siteVideoLinks && typeof rawGen.siteVideoLinks === 'object'
            ? rawGen.siteVideoLinks
            : {},
      },
      ads: adsSnap.exists()
        ? { ...DEFAULT_ADS_CONFIG, ...(adsSnap.data() as Partial<AdsConfig>) }
        : DEFAULT_ADS_CONFIG,
      homepage: homeSnap.exists()
        ? { ...DEFAULT_HOMEPAGE_CONFIG, ...(homeSnap.data() as Partial<HomepageConfig>) }
        : DEFAULT_HOMEPAGE_CONFIG,
    };
    try {
      localStorage.setItem(CACHE_KEY_CONFIGS, JSON.stringify(result));
    } catch {
      // ignore quota errors
    }
    return result;
  } catch {
    return readCachedConfigs();
  }
}

export async function saveGeneralConfig(config: GeneralConfig): Promise<void> {
  const gateInput = {
    ...DEFAULT_SOCIAL_GATE,
    ...(config.socialGate || {}),
    waitSeconds: Math.min(30, Math.max(3, Math.round(config.socialGate?.waitSeconds ?? DEFAULT_SOCIAL_GATE.waitSeconds))),
    rememberHours: Math.min(720, Math.max(1, Math.round(config.socialGate?.rememberHours ?? DEFAULT_SOCIAL_GATE.rememberHours))),
  };
  const parsedGate = socialGateSchema.safeParse(gateInput);
  if (!parsedGate.success) {
    throw new Error(parsedGate.error.issues[0]?.message || 'Social gate URL must start with https:// or http://');
  }
  try {
    let existingLinks: Record<string, string> = config.siteVideoLinks || {};
    if (!config.siteVideoLinks) {
      const snap = await getDoc(doc(db, 'site_config', 'general'));
      if (snap.exists()) {
        const raw = snap.data().siteVideoLinks;
        if (raw && typeof raw === 'object') {
          existingLinks = raw as Record<string, string>;
        }
      }
    }
    await setDoc(doc(db, 'site_config', 'general'), {
      brandName: config.brandName.trim().slice(0, 40) || 'ARHOT',
      tagline: config.tagline.trim().slice(0, 140),
      taglineBn: config.taglineBn.trim().slice(0, 160),
      contactEmail: config.contactEmail.trim().slice(0, 140),
      disclaimer: config.disclaimer.trim().slice(0, 800),
      disclaimerBn: config.disclaimerBn.trim().slice(0, 900),
      socialGate: parsedGate.data,
      siteVideoLinks: existingLinks,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_config/general');
  }
}

/** Saves or removes a site's external YouTube tutorial video link inside site_config/general.siteVideoLinks. */
export async function saveSiteVideoLink(
  siteId: string,
  videoUrl: string,
  fallbackGeneral?: GeneralConfig
): Promise<Record<string, string>> {
  const ref = doc(db, 'site_config', 'general');
  const trimmed = videoUrl.trim();
  const base = fallbackGeneral || DEFAULT_GENERAL_CONFIG;
  let currentData: Record<string, unknown> = {
    brandName: base.brandName,
    tagline: base.tagline,
    taglineBn: base.taglineBn,
    contactEmail: base.contactEmail,
    disclaimer: base.disclaimer,
    disclaimerBn: base.disclaimerBn,
    socialGate: { ...DEFAULT_SOCIAL_GATE, ...(base.socialGate || {}) },
    siteVideoLinks: { ...(base.siteVideoLinks || {}) },
  };
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      currentData = { ...currentData, ...snap.data() };
    }
  } catch {
    // Use fallbackGeneral if offline read fails
  }
  const nextLinks: Record<string, string> = {
    ...((currentData.siteVideoLinks as Record<string, string>) || {}),
  };
  if (trimmed) {
    nextLinks[siteId] = trimmed.slice(0, 800);
  } else {
    delete nextLinks[siteId];
  }
  try {
    await setDoc(ref, {
      ...currentData,
      siteVideoLinks: nextLinks,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_config/general');
  }
  return nextLinks;
}

export async function saveAdsConfig(config: AdsConfig): Promise<void> {
  const normalized = {
    enabled: Boolean(config.enabled),
    preRedirectEnabled: Boolean(config.preRedirectEnabled),
    periodicEnabled: Boolean(config.periodicEnabled),
    periodicIntervalSeconds: Math.min(1800, Math.max(30, Math.round(config.periodicIntervalSeconds || 120))),
    periodicMaxPerSession: Math.min(30, Math.max(1, Math.round(config.periodicMaxPerSession || 4))),
    displaySeconds: Math.min(15, Math.max(2, Math.round(config.displaySeconds || 5))),
    providerName: (config.providerName || '').trim().slice(0, 80),
    adUnitLabel: (config.adUnitLabel || '').trim().slice(0, 80) || 'Sponsored message',
    adUnitLabelBn: (config.adUnitLabelBn || '').trim().slice(0, 100) || 'স্পনসর্ড বিজ্ঞাপন',
    adSlotCode: (config.adSlotCode || '').trim().slice(0, 240),
    sponsorTitle: (config.sponsorTitle || '').trim().slice(0, 120),
    sponsorTitleBn: (config.sponsorTitleBn || '').trim().slice(0, 160),
    sponsorDescription: (config.sponsorDescription || '').trim().slice(0, 320),
    sponsorDescriptionBn: (config.sponsorDescriptionBn || '').trim().slice(0, 380),
    sponsorImageUrl: (config.sponsorImageUrl || '').trim().slice(0, 800),
    sponsorTargetUrl: (config.sponsorTargetUrl || '').trim().slice(0, 800),
    rewardedAdsEnabled: Boolean(config.rewardedAdsEnabled),
  };
  const parsed = adsConfigSchema.safeParse(normalized);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Ad configuration is invalid.');
  }
  try {
    await setDoc(doc(db, 'site_config', 'ads'), {
      ...parsed.data,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_config/ads');
  }
}

export async function saveHomepageConfig(config: HomepageConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'site_config', 'homepage'), {
      heroEyebrow: config.heroEyebrow.trim().slice(0, 60),
      heroEyebrowBn: config.heroEyebrowBn.trim().slice(0, 80),
      heroTitle: config.heroTitle.trim().slice(0, 160),
      heroTitleBn: config.heroTitleBn.trim().slice(0, 200),
      heroSubtitle: config.heroSubtitle.trim().slice(0, 420),
      heroSubtitleBn: config.heroSubtitleBn.trim().slice(0, 500),
      featuredTitle: config.featuredTitle.trim().slice(0, 80),
      featuredTitleBn: config.featuredTitleBn.trim().slice(0, 100),
      noticeText: config.noticeText.trim().slice(0, 300),
      noticeTextBn: config.noticeTextBn.trim().slice(0, 360),
      showNoticeBanner: Boolean(config.showNoticeBanner),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'site_config/homepage');
  }
}
