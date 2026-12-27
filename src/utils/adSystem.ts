import { isAdFreeGiftActive } from './adFreeGiftStore';
import { loadFocusModeState } from './focusModeStore';

export function isCoinGameAdSlot(slotId: string): boolean {
  const id = slotId.toLowerCase();
  return id.includes('coin-game') || id === 'attendance-google-form-bottom';
}

export function isNonGameAdSuppressed(nowMs: number = Date.now()): boolean {
  if (isAdFreeGiftActive(nowMs)) return true;
  const focus = loadFocusModeState();
  return focus.expiresAtMs > nowMs;
}

export type AdFormat =
  | 'banner'
  | 'inline'
  | 'interstitial'
  | 'rewarded'
  | 'app-open';

export type AdProviderId =
  | 'none'
  | 'custom-sponsor'
  | 'remote-feed'
  | 'admob-native';

export type AdSlotSize = 'compact' | 'standard' | 'large' | 'card';

export type AdOfflineBehavior = 'dark-blank' | 'collapse';

export interface AdPlacementConfig {
  slotId: string;
  format: AdFormat;
  size?: AdSlotSize;
  offlineBehavior?: AdOfflineBehavior;
  enabled?: boolean;
  minIntervalSec?: number;
  bypassGlobalCooldown?: boolean;
  refreshKey?: string | number;
  adUnitIds?: {
    android?: string;
    ios?: string;
    web?: string;
  };
}

export interface AdCreativePayload {
  id: string;
  slotId: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  targetUrl?: string;
  ctaLabel?: string;
  sponsorLabel?: string;
}

export interface AdRuntimeContext {
  isOnline: boolean;
  lowDataMode: boolean;
  isWeakConnection: boolean;
}

export interface AdRewardResult {
  rewarded: boolean;
  amount?: number;
  rewardType?: string;
}

export interface AdAdapter {
  id: AdProviderId;
  initialize?: (ctx: AdRuntimeContext) => Promise<void>;
  loadSlot?: (
    placement: AdPlacementConfig,
    ctx: AdRuntimeContext
  ) => Promise<AdCreativePayload | null>;
  showInterstitial?: (
    placement: AdPlacementConfig,
    ctx: AdRuntimeContext
  ) => Promise<boolean>;
  showRewarded?: (
    placement: AdPlacementConfig,
    ctx: AdRuntimeContext
  ) => Promise<AdRewardResult>;
  destroySlot?: (slotId: string) => void;
}

export interface AdSystemConfig {
  activeProvider: AdProviderId;
  enabled: boolean;
  globalInterstitialCooldownSec: number;
  defaultOfflineBehavior: AdOfflineBehavior;
}

export const UNIVERSAL_INTERSTITIAL_COOLDOWN_SEC = 5 * 60; // 5 minutes across the entire app
const LAST_INTERSTITIAL_STORAGE_KEY = 'bhartea_last_universal_interstitial_at_v1';

/**
 * Central Ad System configuration.
 * Change `activeProvider` or plug in a custom/AdMob adapter anytime without editing screens.
 */
export const DEFAULT_AD_SYSTEM_CONFIG: AdSystemConfig = {
  activeProvider: 'none',
  enabled: true,
  globalInterstitialCooldownSec: UNIVERSAL_INTERSTITIAL_COOLDOWN_SEC,
  defaultOfflineBehavior: 'dark-blank',
};

const SAFE_URL_PROTOCOLS = new Set(['https:', 'http:']);

export function sanitizeExternalAdUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (SAFE_URL_PROTOCOLS.has(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export const noopAdAdapter: AdAdapter = {
  id: 'none',
  async initialize() {
    // Blank dark-slot fallback until a sponsor or AdMob adapter is configured
  },
  async loadSlot() {
    return null;
  },
  async showInterstitial() {
    return false;
  },
  async showRewarded() {
    return { rewarded: false };
  },
};

/**
 * Ready-to-use adapter for Phase 1 (APK / Direct Sponsors / Affiliate Cards).
 * Runs strictly when online; automatically stays blank when offline.
 */
export function createCustomSponsorAdapter(
  creativesBySlot: Record<string, AdCreativePayload | AdCreativePayload[]>
): AdAdapter {
  return {
    id: 'custom-sponsor',
    async loadSlot(placement, ctx) {
      if (!ctx.isOnline) return null;
      const entry = creativesBySlot[placement.slotId];
      if (!entry) return null;
      if (Array.isArray(entry)) {
        if (entry.length === 0) return null;
        const seedOffset =
          typeof placement.refreshKey === 'number'
            ? placement.refreshKey
            : placement.refreshKey
              ? placement.refreshKey.length
              : 0;
        const idx =
          (Math.floor(Date.now() / 60000) + seedOffset) % entry.length;
        return entry[idx] ?? null;
      }
      return entry;
    },
  };
}

/**
 * Ready-to-use adapter for remote JSON campaign feeds (no APK rebuild needed to update promos).
 * Automatically skipped when offline or on low-data mode if desired.
 */
export function createRemoteFeedAdapter(feedUrl: string): AdAdapter {
  let cachedMap: Record<string, AdCreativePayload> | null = null;
  let lastFetchedAt = 0;
  let lastRefreshKey: string | number | undefined;

  return {
    id: 'remote-feed',
    async loadSlot(placement, ctx) {
      if (!ctx.isOnline) return null;
      const safeFeedUrl = sanitizeExternalAdUrl(feedUrl);
      if (!safeFeedUrl) return null;

      const now = Date.now();
      const refreshChanged =
        placement.refreshKey !== undefined &&
        placement.refreshKey !== lastRefreshKey;
      if (!cachedMap || refreshChanged || now - lastFetchedAt > 5 * 60 * 1000) {
        try {
          const res = await fetch(safeFeedUrl, { cache: 'no-store' });
          if (res.ok) {
            const parsed = (await res.json()) as Record<string, AdCreativePayload>;
            if (parsed && typeof parsed === 'object') {
              cachedMap = parsed;
              lastFetchedAt = now;
              lastRefreshKey = placement.refreshKey;
            }
          }
        } catch {
          return null;
        }
      }

      return cachedMap?.[placement.slotId] ?? null;
    },
  };
}

export interface NativeAdMobBridge {
  initialize?: () => Promise<void>;
  showBanner?: (adUnitId: string, slotId: string) => Promise<void>;
  hideBanner?: (slotId: string) => Promise<void>;
  showInterstitial?: (adUnitId: string) => Promise<boolean>;
  showRewarded?: (adUnitId: string) => Promise<AdRewardResult>;
}

/**
 * Ready-to-use bridge adapter for Phase 2 (Google Play Store + Capacitor AdMob Native SDK).
 * Ensures AdMob SDK is never invoked when the student is offline.
 */
export function createAdMobBridgeAdapter(bridge: NativeAdMobBridge): AdAdapter {
  let initialized = false;

  return {
    id: 'admob-native',
    async initialize(ctx) {
      if (!ctx.isOnline || initialized) return;
      await bridge.initialize?.();
      initialized = true;
    },
    async loadSlot(placement, ctx) {
      if (!ctx.isOnline) return null;
      const unitId = placement.adUnitIds?.android || placement.adUnitIds?.web;
      if (unitId && bridge.showBanner) {
        if (placement.refreshKey !== undefined) {
          await bridge.hideBanner?.(placement.slotId).catch(() => {});
        }
        await bridge.showBanner(unitId, placement.slotId);
      }
      return null;
    },
    async showInterstitial(placement, ctx) {
      if (!ctx.isOnline) return false;
      const unitId = placement.adUnitIds?.android || placement.adUnitIds?.web;
      if (!unitId || !bridge.showInterstitial) return false;
      return bridge.showInterstitial(unitId);
    },
    async showRewarded(placement, ctx) {
      if (!ctx.isOnline) return { rewarded: false };
      const unitId = placement.adUnitIds?.android || placement.adUnitIds?.web;
      if (!unitId || !bridge.showRewarded) return { rewarded: false };
      return bridge.showRewarded(unitId);
    },
    destroySlot(slotId) {
      bridge.hideBanner?.(slotId).catch(() => {});
    },
  };
}

class AdSystemController {
  private config: AdSystemConfig = { ...DEFAULT_AD_SYSTEM_CONFIG };
  private adapters = new Map<AdProviderId, AdAdapter>([['none', noopAdAdapter]]);
  private placements = new Map<string, AdPlacementConfig>();
  private lastInterstitialAt = 0;
  private listeners = new Set<() => void>();

  constructor() {
    this.lastInterstitialAt = this.readPersistedLastInterstitialAt();
  }

  private readPersistedLastInterstitialAt(): number {
    try {
      if (typeof window === 'undefined') return 0;
      const raw = window.localStorage.getItem(LAST_INTERSTITIAL_STORAGE_KEY);
      if (!raw) return 0;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed <= 0) return 0;
      // Ignore invalid future timestamps if system clock jumped backwards
      if (parsed > Date.now()) return 0;
      return parsed;
    } catch {
      return 0;
    }
  }

  getLastInterstitialAt(): number {
    const persisted = this.readPersistedLastInterstitialAt();
    if (persisted > this.lastInterstitialAt) {
      this.lastInterstitialAt = persisted;
    }
    return this.lastInterstitialAt;
  }

  getUniversalCooldownRemainingMs(minIntervalSec?: number): number {
    const lastShown = this.getLastInterstitialAt();
    if (!lastShown) return 0;
    const effectiveSec = Math.max(
      this.config.globalInterstitialCooldownSec,
      minIntervalSec ?? 0
    );
    const elapsed = Date.now() - lastShown;
    return Math.max(0, effectiveSec * 1000 - elapsed);
  }

  canShowUniversalInterstitial(minIntervalSec?: number): boolean {
    return this.getUniversalCooldownRemainingMs(minIntervalSec) === 0;
  }

  markUniversalInterstitialShown(): void {
    const now = Date.now();
    this.lastInterstitialAt = now;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LAST_INTERSTITIAL_STORAGE_KEY, String(now));
      }
    } catch {
      // Ignore storage quota / privacy errors
    }
    this.notify();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  getConfig(): AdSystemConfig {
    return this.config;
  }

  updateConfig(patch: Partial<AdSystemConfig>) {
    this.config = { ...this.config, ...patch };
    this.notify();
  }

  registerAdapter(adapter: AdAdapter) {
    this.adapters.set(adapter.id, adapter);
    this.notify();
  }

  setActiveProvider(providerId: AdProviderId) {
    this.config = { ...this.config, activeProvider: providerId };
    this.notify();
  }

  getActiveAdapter(): AdAdapter {
    if (!this.config.enabled) return noopAdAdapter;
    return this.adapters.get(this.config.activeProvider) ?? noopAdAdapter;
  }

  registerPlacement(placement: AdPlacementConfig) {
    this.placements.set(placement.slotId, placement);
    this.notify();
  }

  getPlacement(
    slotId: string,
    fallback?: Partial<AdPlacementConfig>
  ): AdPlacementConfig {
    const existing = this.placements.get(slotId);
    if (existing) {
      return { ...existing, ...fallback, slotId };
    }
    return {
      slotId,
      format: fallback?.format ?? 'banner',
      size: fallback?.size ?? 'standard',
      offlineBehavior:
        fallback?.offlineBehavior ?? this.config.defaultOfflineBehavior,
      enabled: fallback?.enabled ?? true,
      minIntervalSec: fallback?.minIntervalSec,
      refreshKey: fallback?.refreshKey,
      adUnitIds: fallback?.adUnitIds,
    };
  }

  async initializeForNetwork(ctx: AdRuntimeContext): Promise<void> {
    if (!ctx.isOnline || !this.config.enabled) return;
    const adapter = this.getActiveAdapter();
    await adapter.initialize?.(ctx);
  }

  async loadSlotCreative(
    slotId: string,
    ctx: AdRuntimeContext,
    overrides?: Partial<AdPlacementConfig>
  ): Promise<AdCreativePayload | null> {
    if (!ctx.isOnline || !this.config.enabled) return null;
    if (!isCoinGameAdSlot(slotId) && isNonGameAdSuppressed()) {
      return null;
    }
    const placement = this.getPlacement(slotId, overrides);
    if (placement.enabled === false) return null;
    if (
      placement.format === 'interstitial' &&
      !placement.bypassGlobalCooldown &&
      !this.canShowUniversalInterstitial(placement.minIntervalSec)
    ) {
      return null;
    }
    const adapter = this.getActiveAdapter();
    return (await adapter.loadSlot?.(placement, ctx)) ?? null;
  }

  async showInterstitial(
    slotId: string,
    ctx: AdRuntimeContext,
    overrides?: Partial<AdPlacementConfig>
  ): Promise<boolean> {
    if (!ctx.isOnline || !this.config.enabled) return false;
    if (!isCoinGameAdSlot(slotId) && isNonGameAdSuppressed()) {
      return false;
    }
    const placement = this.getPlacement(slotId, {
      format: 'interstitial',
      ...overrides,
    });
    if (placement.enabled === false) return false;

    if (
      !placement.bypassGlobalCooldown &&
      !this.canShowUniversalInterstitial(placement.minIntervalSec)
    ) {
      return false;
    }

    const adapter = this.getActiveAdapter();
    if (!adapter.showInterstitial) return false;
    const shown = await adapter.showInterstitial(placement, ctx);
    if (shown) {
      this.markUniversalInterstitialShown();
    }
    return shown;
  }

  async showRewarded(
    slotId: string,
    ctx: AdRuntimeContext,
    overrides?: Partial<AdPlacementConfig>
  ): Promise<AdRewardResult> {
    if (!ctx.isOnline || !this.config.enabled) {
      return { rewarded: false };
    }
    const placement = this.getPlacement(slotId, {
      format: 'rewarded',
      ...overrides,
    });
    if (placement.enabled === false) {
      return { rewarded: false };
    }
    const adapter = this.getActiveAdapter();
    if (!adapter.showRewarded) return { rewarded: false };
    return adapter.showRewarded(placement, ctx);
  }

  destroySlot(slotId: string) {
    const adapter = this.getActiveAdapter();
    adapter.destroySlot?.(slotId);
  }
}

export const adSystem = new AdSystemController();
