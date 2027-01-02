export type Language = 'en' | 'bn';

export type VerificationStatus = 'verified' | 'pending' | 'unverified' | 'warning';
export type RiskLevel = 'low' | 'medium' | 'high' | 'unknown';
export type RewardClaimStatus = 'pending' | 'approved' | 'rejected';
export type ReportStatus = 'open' | 'reviewed' | 'resolved';
export type ReportReason =
  | 'broken_link'
  | 'scam_suspicion'
  | 'outdated_info'
  | 'payment_issue'
  | 'other';

export interface SiteCategory {
  id: string;
  slug: string;
  name: string;
  nameBn?: string;
  description?: string;
  isInvestmentType: boolean;
  sortOrder: number;
  iconName?: string;
  createdAtMs?: number;
}

export interface EarningSite {
  id: string;
  name: string;
  logoUrl?: string;
  description: string;
  categoryId: string;
  howItWorks?: string;
  earningMethods: string[];
  minimumWithdrawal?: string;
  minimumWithdrawalUsd?: number;
  paymentMethods: string[];
  supportedCountries: string[];
  ageRequirement?: string;
  investmentRequired: boolean;
  investmentDetails?: string;
  feesInfo?: string;
  riskLevel: RiskLevel;
  riskInformation?: string;
  paymentProofUrl?: string;
  paymentProofNote?: string;
  referralLink: string;
  verificationStatus: VerificationStatus;
  lastVerifiedDate?: string;
  featured: boolean;
  published: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface WatchEarnItem {
  id: string;
  title: string;
  description?: string;
  mediaUrl: string;
  thumbnailUrl?: string;
  rewardPoints: number;
  dailyLimit: number;
  durationSeconds?: number;
  rewardedAdApproved: boolean;
  requiresManualReview?: boolean;
  published: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface RewardClaim {
  id: string;
  userId: string;
  username?: string;
  itemId: string;
  itemTitle: string;
  rewardPoints: number;
  claimDay: string;
  status: RewardClaimStatus;
  reviewNote?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'success';
  targetUserId?: string;
  active: boolean;
  createdAtMs?: number;
}

export interface UserReport {
  id: string;
  siteId: string;
  siteName: string;
  reporterId: string;
  reporterName?: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  adminNote?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  email?: string;
  role: 'viewer' | 'admin';
  country: string;
  currency: string;
  language: Language;
  rewardPoints: number;
  status: 'active' | 'suspended';
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface SocialGateConfig {
  enabled: boolean;
  youtubeUrl: string;
  youtubeLabel: string;
  facebookUrl: string;
  facebookLabel: string;
  waitSeconds: number;
  rememberHours: number;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
}

export interface GeneralConfig {
  brandName: string;
  tagline: string;
  taglineBn: string;
  contactEmail: string;
  disclaimer: string;
  disclaimerBn: string;
  socialGate?: SocialGateConfig;
  siteVideoLinks?: Record<string, string>;
  updatedAtMs?: number;
}

export interface AdsConfig {
  enabled: boolean;
  preRedirectEnabled: boolean;
  periodicEnabled: boolean;
  periodicIntervalSeconds: number;
  periodicMaxPerSession: number;
  displaySeconds: number;
  providerName: string;
  adUnitLabel: string;
  adUnitLabelBn?: string;
  adSlotCode: string;
  sponsorTitle?: string;
  sponsorTitleBn?: string;
  sponsorDescription?: string;
  sponsorDescriptionBn?: string;
  sponsorImageUrl?: string;
  sponsorTargetUrl?: string;
  rewardedAdsEnabled: boolean;
  updatedAtMs?: number;
}

export interface HomepageConfig {
  heroEyebrow: string;
  heroEyebrowBn: string;
  heroTitle: string;
  heroTitleBn: string;
  heroSubtitle: string;
  heroSubtitleBn: string;
  featuredTitle: string;
  featuredTitleBn: string;
  noticeText: string;
  noticeTextBn: string;
  showNoticeBanner: boolean;
  updatedAtMs?: number;
}

export type AppRoute =
  | { view: 'home'; category?: string }
  | { view: 'site'; siteId: string }
  | { view: 'watch-earn' }
  | { view: 'dashboard'; tab?: 'overview' | 'favorites' | 'rewards' | 'notifications' | 'settings' }
  | { view: 'admin' };
