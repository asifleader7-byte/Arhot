export type VideoStatus = 'published' | 'draft';
export type BackgroundPosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type BackgroundSize = 'cover' | 'contain';
export type AdminRoleType = 'super_admin' | 'admin';
export type PaymentMethod = 'bKash' | 'Nagad' | 'Rocket' | 'Other';
export type VipRequestStatus = 'pending' | 'approved' | 'rejected';

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  categoryId: string;
  categoryName: string;
  duration: string;
  views: number;
  status: VideoStatus;
  featured: boolean;
  ownerId: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  order: number;
  ownerId: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface GeneralSettings {
  siteName: string;
  tagline: string;
  footerText: string;
  contactEmail: string;
  logoUrl: string;
  logoText: string;
  showViews: boolean;
  allowSearch: boolean;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface BackgroundSettings {
  imageUrl: string;
  enabled: boolean;
  opacity: number;
  blur: number;
  brightness: number;
  overlayOpacity: number;
  position: BackgroundPosition;
  size: BackgroundSize;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface NoticeSettings {
  enabled: boolean;
  title: string;
  message: string;
  buttonText: string;
  telegramUrl: string;
  showEveryVisit: boolean;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface VipSettings {
  enabled: boolean;
  packageName: string;
  priceBdt: number;
  durationDays: number;
  paymentNumber: string;
  paymentMethods: string;
  instructions: string;
  updatedBy?: string;
  updatedAt?: string | null;
}

export interface VipRequestItem {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  senderNumber: string;
  transactionId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: VipRequestStatus;
  adminNote: string;
  durationDays: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface SavedVideoItem {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  duration: string;
  categoryId: string;
  categoryName: string;
  savedCategory: string;
  savedAt: string;
}

export interface WatchHistoryItem {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  duration: string;
  categoryName: string;
  watchedAt: string;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  role: AdminRoleType;
  displayName: string;
  createdAt?: string | null;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: 'viewer' | 'admin';
  vipActive?: boolean;
  vipExpiresAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export type AdminSection =
  | 'overview'
  | 'videos'
  | 'categories'
  | 'vip_requests'
  | 'notice'
  | 'background'
  | 'settings'
  | 'logo'
  | 'featured'
  | 'stats';

export type AppRoute =
  | { view: 'home' }
  | { view: 'saved' }
  | { view: 'vip' }
  | { view: 'history' }
  | { view: 'profile' }
  | { view: 'video'; videoId: string }
  | { view: 'admin'; section: AdminSection };
