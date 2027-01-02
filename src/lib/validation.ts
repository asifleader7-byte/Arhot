import { z } from 'zod';

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolveDirectImageUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) return undefined;

  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();

    // Google Drive share links -> direct thumbnail image endpoint
    if (host === 'drive.google.com') {
      const fileMatch = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = fileMatch?.[1] || u.searchParams.get('id');
      if (id) {
        return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1000`;
      }
    }

    // Dropbox share links -> raw direct link
    if (host === 'www.dropbox.com' || host === 'dropbox.com') {
      u.searchParams.delete('dl');
      u.searchParams.set('raw', '1');
      return u.toString();
    }

    // Imgur single-page URL (not gallery/album/direct i.imgur.com) -> direct image
    if (host === 'imgur.com' || host === 'www.imgur.com') {
      const m = u.pathname.match(/^\/([a-zA-Z0-9]{5,12})$/);
      if (m) {
        return `https://i.imgur.com/${m[1]}.jpg`;
      }
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

export function normalizeSafeUrl(raw?: string): string | undefined {
  return resolveDirectImageUrl(raw);
}

/** Detects common non-direct photo viewer page URLs (which <img> tags cannot display). */
export function getImageLinkIssue(raw: string, lang: 'en' | 'bn'): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!isSafeHttpUrl(trimmed)) {
    return lang === 'bn'
      ? 'লিংকটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।'
      : 'URL must start with https:// or http://';
  }
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    if (host === 'ibb.co' || host === 'www.ibb.co') {
      return lang === 'bn'
        ? 'এটি ImgBB পেজের লিংক, ছবির সরাসরি লিংক নয়। ImgBB-তে ছবিটির নিচে "Direct link" (যেটি i.ibb.co দিয়ে শুরু হয়) কপি করে বসান।'
        : 'This is an ImgBB webpage link, not a direct image file. Copy the "Direct link" starting with i.ibb.co instead.';
    }
    if (host === 'postimg.cc' || host === 'www.postimg.cc') {
      return lang === 'bn'
        ? 'এটি Postimages পেজের লিংক। "Direct link" (i.postimg.cc/...) কপি করে বসান।'
        : 'This is a Postimages webpage link. Copy the "Direct link" (i.postimg.cc/...) instead.';
    }
    if (host === 'photos.app.goo.gl' || host === 'photos.google.com') {
      return lang === 'bn'
        ? 'Google Photos লিংক সরাসরি ওয়েবসাইটে দেখায় না। ছবিটি ImgBB-তে আপলোড করে Direct link (i.ibb.co/...) ব্যবহার করুন।'
        : 'Google Photos links cannot be embedded directly. Upload to ImgBB/Cloudinary and paste the direct image URL.';
    }
  } catch {
    // ignore
  }
  return null;
}

export function extractDomain(raw: string): string {
  try {
    const url = new URL(raw);
    return url.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/** Safely extracts an 11-character YouTube video ID from standard, short, Shorts, Live, or embed URLs. */
export function extractYouTubeVideoId(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    let candidate: string | null = null;

    if (host === 'youtu.be') {
      candidate = u.pathname.split('/').filter(Boolean)[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (u.pathname === '/watch') {
        candidate = u.searchParams.get('v');
      } else {
        const parts = u.pathname.split('/').filter(Boolean);
        if (
          parts.length >= 2 &&
          (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'v')
        ) {
          candidate = parts[1];
        }
      }
    }

    if (candidate && YOUTUBE_ID_RE.test(candidate)) {
      return candidate;
    }
  } catch {
    return null;
  }
  return null;
}

export function isYouTubeUrl(raw?: string): boolean {
  return extractYouTubeVideoId(raw) !== null;
}

export function getYouTubeEmbedUrl(raw?: string): string | null {
  const id = extractYouTubeVideoId(raw);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&modestbranding=1`;
}

export function getYouTubeThumbnailUrl(raw?: string): string | null {
  const id = extractYouTubeVideoId(raw);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
}

/** Appends YouTube's official sub_confirmation=1 parameter to channel links. */
export function buildYouTubeSubscribeUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!isSafeHttpUrl(trimmed)) return '';
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtube.com') {
      u.searchParams.set('sub_confirmation', '1');
      return u.toString();
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

/** Detects safe Telegram group, channel, or message links (t.me / telegram.me / telegram.dog). */
export function isTelegramUrl(raw?: string): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!isSafeHttpUrl(trimmed)) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase().replace(/^www\./, '');
    return host === 't.me' || host === 'telegram.me' || host === 'telegram.dog';
  } catch {
    return false;
  }
}

/**
 * Normalizes a user-entered Name/Username into a stable slug for synthetic auth email mapping.
 * Ordinary users only type Name + Password; no email field is needed.
 */
export function normalizeUsernameSlug(rawName: string): string {
  const cleaned = rawName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9._-]/g, '');
  if (cleaned.length >= 2) {
    return cleaned.slice(0, 32);
  }
  // Fallback deterministic ASCII hash for non-Latin (e.g., Bangla-only) names
  let hash = 0;
  const source = rawName.trim();
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
  }
  return `user_${hash.toString(36)}`;
}

export function usernameToAuthEmail(rawName: string): string {
  const slug = normalizeUsernameSlug(rawName);
  return `${slug}@users.arhot.app`;
}

export const registerSchema = z.object({
  username: z.string().trim().min(2, 'Enter at least 2 characters for your name.').max(50),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  country: z.string().min(2).max(10),
  currency: z.string().min(3).max(10),
});

export const loginSchema = z.object({
  username: z.string().trim().min(2, 'Enter your name or username.').max(50),
  password: z.string().min(1, 'Enter your password.').max(128),
});

export const siteInputSchema = z.object({
  name: z.string().trim().min(2, 'Website name is required.').max(120),
  logoUrl: z
    .string()
    .trim()
    .max(800)
    .refine((v) => v === '' || isSafeHttpUrl(v), 'Logo URL must start with https:// or http://'),
  description: z.string().trim().min(10, 'Add a clear description (min 10 chars).').max(2000),
  categoryId: z.string().trim().min(1).max(80),
  howItWorks: z.string().trim().max(3000),
  earningMethods: z.array(z.string().trim().min(1).max(80)).max(15),
  minimumWithdrawal: z.string().trim().max(120),
  minimumWithdrawalUsd: z.number().min(0).max(1000000).optional(),
  paymentMethods: z.array(z.string().trim().min(1).max(80)).max(20),
  supportedCountries: z.array(z.string().trim().min(1).max(80)).max(60),
  ageRequirement: z.string().trim().max(100),
  investmentRequired: z.boolean(),
  investmentDetails: z.string().trim().max(600),
  feesInfo: z.string().trim().max(400),
  riskLevel: z.enum(['low', 'medium', 'high', 'unknown']),
  riskInformation: z.string().trim().max(1000),
  paymentProofUrl: z
    .string()
    .trim()
    .max(800)
    .refine((v) => v === '' || isSafeHttpUrl(v), 'Payment proof URL must start with https:// or http://'),
  paymentProofNote: z.string().trim().max(500),
  referralLink: z
    .string()
    .trim()
    .min(8, 'Referral link is required.')
    .max(1000)
    .refine((v) => isSafeHttpUrl(v), 'Referral link must start with https:// or http://'),
  verificationStatus: z.enum(['verified', 'pending', 'unverified', 'warning']),
  lastVerifiedDate: z.string().trim().max(40),
  featured: z.boolean(),
  published: z.boolean(),
});

export const reportSchema = z.object({
  reason: z.enum(['broken_link', 'scam_suspicion', 'outdated_info', 'payment_issue', 'other']),
  details: z.string().trim().min(5, 'Please describe the issue briefly.').max(1200),
});

export function splitCommaList(input: string, maxItems: number): string[] {
  return Array.from(
    new Set(
      input
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item.length <= 80)
    )
  ).slice(0, maxItems);
}

/** Ensures document IDs strictly match firestore.rules `^[a-zA-Z0-9_-]+$` (1–128 chars). */
export function sanitizeDocId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  return cleaned || `${fallbackPrefix}-${Date.now().toString(36)}`;
}

export const optionalUrlSchema = z
  .string()
  .trim()
  .max(800)
  .refine((v) => v === '' || isSafeHttpUrl(v), 'URL must start with https:// or http://');

export const categoryInputSchema = z.object({
  id: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2, 'Category name is required.').max(100),
  nameBn: z.string().trim().max(120).optional(),
  description: z.string().trim().max(400).optional(),
  isInvestmentType: z.boolean(),
  sortOrder: z.number().min(0).max(999),
  iconName: z.string().trim().max(40).optional(),
});

export const watchItemSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(160),
  description: z.string().trim().max(1200).optional(),
  mediaUrl: z
    .string()
    .trim()
    .min(8, 'Media URL is required.')
    .max(1000)
    .refine((v) => isSafeHttpUrl(v), 'Media URL must start with https:// or http://'),
  thumbnailUrl: optionalUrlSchema.optional(),
  rewardPoints: z.number().min(0).max(10000),
  dailyLimit: z.number().int().min(1).max(100),
  rewardedAdApproved: z.boolean(),
  published: z.boolean(),
});

export const notificationInputSchema = z.object({
  title: z.string().trim().min(2, 'Notification title is required.').max(140),
  message: z.string().trim().min(3, 'Notification message is required.').max(1200),
  level: z.enum(['info', 'warning', 'success']),
  active: z.boolean(),
});

export const socialGateSchema = z.object({
  enabled: z.boolean(),
  youtubeUrl: optionalUrlSchema,
  youtubeLabel: z.string().trim().max(80),
  facebookUrl: optionalUrlSchema,
  facebookLabel: z.string().trim().max(80),
  waitSeconds: z.number().min(3).max(30),
  rememberHours: z.number().min(1).max(720),
  titleEn: z.string().trim().max(120),
  titleBn: z.string().trim().max(160),
  subtitleEn: z.string().trim().max(320),
  subtitleBn: z.string().trim().max(380),
});

export const adsConfigSchema = z.object({
  enabled: z.boolean(),
  preRedirectEnabled: z.boolean(),
  periodicEnabled: z.boolean(),
  periodicIntervalSeconds: z.number().min(30).max(1800),
  periodicMaxPerSession: z.number().min(1).max(30),
  displaySeconds: z.number().min(2).max(15),
  providerName: z.string().trim().max(80),
  adUnitLabel: z.string().trim().max(80),
  adUnitLabelBn: z.string().trim().max(100).optional(),
  adSlotCode: z.string().trim().max(240),
  sponsorTitle: z.string().trim().max(120).optional(),
  sponsorTitleBn: z.string().trim().max(160).optional(),
  sponsorDescription: z.string().trim().max(320).optional(),
  sponsorDescriptionBn: z.string().trim().max(380).optional(),
  sponsorImageUrl: optionalUrlSchema.optional(),
  sponsorTargetUrl: optionalUrlSchema.optional(),
  rewardedAdsEnabled: z.boolean(),
});

