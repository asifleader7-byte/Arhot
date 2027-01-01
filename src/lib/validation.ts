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

export function normalizeSafeUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return isSafeHttpUrl(trimmed) ? trimmed : undefined;
}

export function extractDomain(raw: string): string {
  try {
    const url = new URL(raw);
    return url.hostname.replace(/^www\./, '');
  } catch {
    return '';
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
