import { z } from 'zod';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SLUG_PATTERN = /^[a-z0-9-]+$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 2048) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/uploads/')
  );
}

export function sanitizeHref(url: string): string {
  return isSafeMediaUrl(url) ? url.trim() : '';
}

export const videoInputSchema = z.object({
  id: z.string().min(1).max(80).regex(ID_PATTERN, 'ID must contain only letters, numbers, - or _'),
  title: z.string().trim().min(1, 'Video title is required').max(140),
  description: z.string().trim().max(3000),
  thumbnailUrl: z.string().trim().max(2048).refine(isSafeMediaUrl, 'Invalid thumbnail URL'),
  videoUrl: z
    .string()
    .trim()
    .min(1, 'Video source URL is required')
    .max(2048)
    .refine(isSafeMediaUrl, 'Video URL must start with https://, http://, or /uploads/'),
  categoryId: z.string().min(1).max(80).regex(ID_PATTERN),
  categoryName: z.string().trim().min(1).max(60),
  duration: z.string().trim().min(1).max(20),
  views: z.number().int().min(0).max(1_000_000_000),
  status: z.enum(['published', 'draft']),
  featured: z.boolean(),
});

export const categoryInputSchema = z.object({
  id: z.string().min(1).max(80).regex(ID_PATTERN),
  name: z.string().trim().min(1, 'Category name is required').max(60),
  slug: z.string().trim().min(1).max(60).regex(SLUG_PATTERN, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().trim().max(300),
  color: z.string().regex(HEX_COLOR_PATTERN, 'Must be a 6-digit hex color like #00F5FF'),
  order: z.number().int().min(0).max(1000),
});

export const generalSettingsSchema = z.object({
  siteName: z.string().trim().min(1).max(80),
  tagline: z.string().trim().max(180),
  footerText: z.string().trim().max(240),
  contactEmail: z.string().trim().max(160),
  logoUrl: z.string().trim().max(2048).refine(isSafeMediaUrl, 'Invalid logo URL'),
  logoText: z.string().trim().min(1).max(40),
  showViews: z.boolean(),
  allowSearch: z.boolean(),
});

export const backgroundSettingsSchema = z.object({
  imageUrl: z.string().trim().max(2048).refine(isSafeMediaUrl, 'Invalid background image URL'),
  enabled: z.boolean(),
  opacity: z.number().int().min(0).max(100),
  blur: z.number().int().min(0).max(24),
  brightness: z.number().int().min(20).max(160),
  overlayOpacity: z.number().int().min(0).max(95),
  position: z.enum(['center', 'top', 'bottom', 'left', 'right']),
  size: z.enum(['cover', 'contain']),
});

export const noticeSettingsSchema = z.object({
  enabled: z.boolean(),
  title: z.string().trim().min(1, 'Notice title is required').max(140),
  message: z.string().trim().max(1500),
  buttonText: z.string().trim().max(60),
  telegramUrl: z.string().trim().max(1024).refine(isSafeMediaUrl, 'Invalid Telegram URL'),
  showEveryVisit: z.boolean(),
});

export const vipSettingsSchema = z.object({
  enabled: z.boolean(),
  packageName: z.string().trim().min(1).max(80),
  priceBdt: z.number().int().min(1).max(100000),
  durationDays: z.number().int().min(1).max(365),
  paymentNumber: z.string().trim().min(1, 'Payment number is required').max(40),
  paymentMethods: z.string().trim().max(120),
  instructions: z.string().trim().max(1200),
});

export const vipRequestInputSchema = z.object({
  senderNumber: z.string().trim().min(5, 'Enter a valid sender phone number').max(30),
  transactionId: z.string().trim().min(3, 'Enter a valid transaction ID').max(80),
  amount: z.number().int().min(1, 'Amount must be at least 1').max(100000),
  paymentMethod: z.enum(['bKash', 'Nagad', 'Rocket', 'Other']),
});

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || `item-${Date.now().toString(36)}`;
}

export function generateVideoId(title: string): string {
  const base = slugify(title).slice(0, 42);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `vid-${base}-${suffix}`;
}

export function formatViews(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(count);
}

export function getEmbedInfo(rawUrl: string): { type: 'html5' | 'youtube' | 'vimeo'; src: string } {
  const url = rawUrl.trim();
  try {
    const parsed = new URL(url, window.location.origin);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const vid = parsed.searchParams.get('v');
      if (vid && /^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return { type: 'youtube', src: `https://www.youtube.com/embed/${vid}?rel=0&modestbranding=1` };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return { type: 'youtube', src: url };
      }
    }
    if (host === 'youtu.be') {
      const vid = parsed.pathname.slice(1).split('/')[0];
      if (vid && /^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return { type: 'youtube', src: `https://www.youtube.com/embed/${vid}?rel=0&modestbranding=1` };
      }
    }
    if (host === 'vimeo.com') {
      const vid = parsed.pathname.slice(1).split('/')[0];
      if (vid && /^\d+$/.test(vid)) {
        return { type: 'vimeo', src: `https://player.vimeo.com/video/${vid}` };
      }
    }
  } catch {
    // Relative path like /uploads/...
  }
  return { type: 'html5', src: url };
}
