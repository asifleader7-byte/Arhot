/**
 * Modular Rewarded-Ad Architecture (Phase 1: Disabled)
 *
 * No advertisements, fake ad buttons, or simulated rewards are active in this phase.
 * Future legitimate rewarded-ad networks can implement the `AdProvider` interface
 * and register through `registerAdProvider()` without refactoring UI components.
 */

export type AdPlacement = 'pre_roll' | 'rewarded_unlock' | 'banner_footer';

export interface RewardedAdResult {
  completed: boolean;
  networkTransactionId?: string;
}

export interface AdProvider {
  readonly id: string;
  readonly isEnabled: boolean;
  initialize(): Promise<void>;
  canShow(placement: AdPlacement): boolean;
  requestRewardedAd(videoId: string): Promise<RewardedAdResult>;
}

export interface MonetizationConfig {
  adsEnabled: boolean;
  activeProviderId: string | null;
}

export const PHASE_ONE_MONETIZATION_CONFIG: MonetizationConfig = {
  adsEnabled: false,
  activeProviderId: null,
};

export class NoopAdProvider implements AdProvider {
  readonly id = 'noop';
  readonly isEnabled = false;

  async initialize(): Promise<void> {
    return;
  }

  canShow(): boolean {
    return false;
  }

  async requestRewardedAd(): Promise<RewardedAdResult> {
    return { completed: false };
  }
}

let activeProvider: AdProvider = new NoopAdProvider();

export function registerAdProvider(provider: AdProvider): void {
  activeProvider = provider;
}

export function getAdProvider(): AdProvider {
  return activeProvider;
}
