import type { AdsConfig } from '../types';
import { isSafeHttpUrl } from './validation';

export interface RedirectDecision {
  shouldShowAd: boolean;
  displaySeconds: number;
  targetUrl: string;
}

/**
 * Policy-compliant ad gate:
 * - Never forces clicks on advertisements
 * - Never fakes ad completion when no real ad unit is configured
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
      (adsConfig.providerName.trim().length > 0 || adsConfig.adSlotCode.trim().length > 0)
  );

  return {
    shouldShowAd: hasActiveAdUnit,
    displaySeconds: Math.min(15, Math.max(2, Math.round(adsConfig.displaySeconds || 5))),
    targetUrl,
  };
}

export function canRequestRewardedWatch(adsConfig: AdsConfig, itemRewardedApproved: boolean): boolean {
  return Boolean(itemRewardedApproved && (!adsConfig.enabled || adsConfig.rewardedAdsEnabled));
}
