import type { AdsConfig } from '../types';
import { isSafeHttpUrl } from './validation';

const SESSION_AD_COUNT_KEY = 'arhot_periodic_ads_count';
const SESSION_AD_LAST_KEY = 'arhot_periodic_ads_last_ms';

export interface RedirectDecision {
  shouldShowAd: boolean;
  displaySeconds: number;
  targetUrl: string;
}

/**
 * Policy-compliant ad gate:
 * - Never forces clicks on advertisements
 * - Never awards points for viewing regular browsing/interstitial ads
 * - Always allows safe continuation to the destination URL
 */
export function evaluatePreRedirectAd(
  targetUrl: string,
  adsConfig: AdsConfig
): RedirectDecision | null {
  if (!isSafeHttpUrl(targetUrl)) {
    return null;
  }

  const hasActiveAdUnit = Boolean(
    adsConfig.enabled &&
      adsConfig.preRedirectEnabled &&
      (adsConfig.providerName.trim().length > 0 ||
        adsConfig.adSlotCode.trim().length > 0 ||
        (adsConfig.sponsorTitle && adsConfig.sponsorTitle.trim().length > 0))
  );

  return {
    shouldShowAd: hasActiveAdUnit,
    displaySeconds: Math.min(15, Math.max(2, Math.round(adsConfig.displaySeconds || 5))),
    targetUrl,
  };
}

export function hasPeriodicAdCreative(adsConfig: AdsConfig): boolean {
  return Boolean(
    adsConfig.enabled &&
      adsConfig.periodicEnabled &&
      (adsConfig.providerName.trim().length > 0 ||
        adsConfig.adSlotCode.trim().length > 0 ||
        (adsConfig.sponsorTitle && adsConfig.sponsorTitle.trim().length > 0) ||
        (adsConfig.sponsorImageUrl && isSafeHttpUrl(adsConfig.sponsorImageUrl)))
  );
}

export function getPeriodicSessionCount(): number {
  try {
    return Number(sessionStorage.getItem(SESSION_AD_COUNT_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

export function canShowPeriodicAd(adsConfig: AdsConfig): boolean {
  if (!hasPeriodicAdCreative(adsConfig)) return false;
  const maxPerSession = Math.min(30, Math.max(1, Math.round(adsConfig.periodicMaxPerSession || 4)));
  if (getPeriodicSessionCount() >= maxPerSession) return false;

  const intervalMs = Math.min(1800, Math.max(30, Math.round(adsConfig.periodicIntervalSeconds || 120))) * 1000;
  try {
    const lastMs = Number(sessionStorage.getItem(SESSION_AD_LAST_KEY) || '0') || 0;
    if (lastMs > 0 && Date.now() - lastMs < intervalMs) {
      return false;
    }
  } catch {
    // ignore storage errors
  }
  return true;
}

export function markPeriodicAdShown(): void {
  try {
    const nextCount = getPeriodicSessionCount() + 1;
    sessionStorage.setItem(SESSION_AD_COUNT_KEY, String(nextCount));
    sessionStorage.setItem(SESSION_AD_LAST_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function canRequestRewardedWatch(adsConfig: AdsConfig, itemRewardedApproved: boolean): boolean {
  return Boolean(itemRewardedApproved && adsConfig.rewardedAdsEnabled);
}
