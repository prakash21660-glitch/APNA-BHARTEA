import { useEffect, useState } from 'react';

export const AD_FREE_GIFT_CONFIG_KEY = 'bhartea_ad_free_gift_config_v1';
export const AD_FREE_GIFT_STATE_KEY = 'bhartea_ad_free_gift_state_v1';
export const AD_FREE_GIFT_EVENT = 'bhartea-ad-free-gift-change';

export type AdFreeDurationMode = 'hours' | 'full-day';

export interface AdFreeGiftConfig {
  enabled: boolean;
  giftBoxTitle: string;
  giftBoxSubtitle: string;
  popupTitle: string;
  popupMessage: string;
  buttonLabel: string;
  durationMode: AdFreeDurationMode;
  durationHours: number;
  requiredAds: number;
  demoAdDurationSec: number;
}

export interface AdFreeGiftState {
  dateKey: string;
  adsWatchedToday: number;
  adFreeUntilMs: number;
}

export const DEFAULT_AD_FREE_GIFT_CONFIG: AdFreeGiftConfig = {
  enabled: true,
  giftBoxTitle: 'SPECIAL GIFT',
  giftBoxSubtitle: 'Ad-Free Padhai Unlock Karein',
  popupTitle: 'Ad-Free Gift Reward!',
  popupMessage:
    'Rewarded video prachar dekhne ke baad agle 6 ghante tak app ke sabhi banner aur native ads band ho jayenge. (Game section ke rules alag rahenge.)',
  buttonLabel: 'OPEN',
  durationMode: 'hours',
  durationHours: 6,
  requiredAds: 1,
  demoAdDurationSec: 10,
};

export function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function clampInt(
  val: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function normalizeAdFreeGiftConfig(
  raw: Partial<AdFreeGiftConfig> | null | undefined
): AdFreeGiftConfig {
  const base = DEFAULT_AD_FREE_GIFT_CONFIG;
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : base.enabled,
    giftBoxTitle:
      typeof raw.giftBoxTitle === 'string' && raw.giftBoxTitle.trim()
        ? raw.giftBoxTitle.trim().slice(0, 40)
        : base.giftBoxTitle,
    giftBoxSubtitle:
      typeof raw.giftBoxSubtitle === 'string'
        ? raw.giftBoxSubtitle.trim().slice(0, 80)
        : base.giftBoxSubtitle,
    popupTitle:
      typeof raw.popupTitle === 'string' && raw.popupTitle.trim()
        ? raw.popupTitle.trim().slice(0, 60)
        : base.popupTitle,
    popupMessage:
      typeof raw.popupMessage === 'string'
        ? raw.popupMessage.slice(0, 500)
        : base.popupMessage,
    buttonLabel:
      typeof raw.buttonLabel === 'string' && raw.buttonLabel.trim()
        ? raw.buttonLabel.trim().slice(0, 24)
        : base.buttonLabel,
    durationMode: raw.durationMode === 'full-day' ? 'full-day' : 'hours',
    durationHours: clampInt(raw.durationHours, 1, 48, base.durationHours),
    requiredAds: clampInt(raw.requiredAds, 1, 20, base.requiredAds),
    demoAdDurationSec: clampInt(
      raw.demoAdDurationSec,
      5,
      30,
      base.demoAdDurationSec
    ),
  };
}

function emitGiftChange(): void {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(AD_FREE_GIFT_EVENT));
    }
  } catch {
    // Ignore event errors
  }
}

export function loadAdFreeGiftConfig(): AdFreeGiftConfig {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_AD_FREE_GIFT_CONFIG };
    const raw = window.localStorage.getItem(AD_FREE_GIFT_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_AD_FREE_GIFT_CONFIG };
    return normalizeAdFreeGiftConfig(
      JSON.parse(raw) as Partial<AdFreeGiftConfig>
    );
  } catch {
    return { ...DEFAULT_AD_FREE_GIFT_CONFIG };
  }
}

export function saveAdFreeGiftConfig(
  next: AdFreeGiftConfig
): AdFreeGiftConfig {
  const safe = normalizeAdFreeGiftConfig(next);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AD_FREE_GIFT_CONFIG_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage errors
  }
  emitGiftChange();
  return safe;
}

export function loadAdFreeGiftState(): AdFreeGiftState {
  const today = getLocalDateKey();
  try {
    if (typeof window === 'undefined') {
      return { dateKey: today, adsWatchedToday: 0, adFreeUntilMs: 0 };
    }
    const raw = window.localStorage.getItem(AD_FREE_GIFT_STATE_KEY);
    if (!raw) {
      return { dateKey: today, adsWatchedToday: 0, adFreeUntilMs: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<AdFreeGiftState>;
    const adFreeUntilMs =
      typeof parsed?.adFreeUntilMs === 'number' &&
      Number.isFinite(parsed.adFreeUntilMs)
        ? parsed.adFreeUntilMs
        : 0;

    if (!parsed || parsed.dateKey !== today) {
      return {
        dateKey: today,
        adsWatchedToday: 0,
        adFreeUntilMs: adFreeUntilMs > Date.now() ? adFreeUntilMs : 0,
      };
    }

    return {
      dateKey: today,
      adsWatchedToday: clampInt(parsed.adsWatchedToday, 0, 1000, 0),
      adFreeUntilMs: adFreeUntilMs > Date.now() ? adFreeUntilMs : 0,
    };
  } catch {
    return { dateKey: today, adsWatchedToday: 0, adFreeUntilMs: 0 };
  }
}

export function saveAdFreeGiftState(state: AdFreeGiftState): AdFreeGiftState {
  const today = getLocalDateKey();
  const safe: AdFreeGiftState = {
    dateKey: today,
    adsWatchedToday: clampInt(state.adsWatchedToday, 0, 1000, 0),
    adFreeUntilMs:
      Number.isFinite(state.adFreeUntilMs) && state.adFreeUntilMs > 0
        ? Math.round(state.adFreeUntilMs)
        : 0,
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(AD_FREE_GIFT_STATE_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage errors
  }
  emitGiftChange();
  return safe;
}

export function computeAdFreeExpiryMs(config: AdFreeGiftConfig): number {
  const now = new Date();
  if (config.durationMode === 'full-day') {
    const end = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );
    return end.getTime();
  }
  return Date.now() + config.durationHours * 60 * 60 * 1000;
}

export function recordGiftRewardedAdWatched(): {
  state: AdFreeGiftState;
  unlockedNow: boolean;
} {
  const config = loadAdFreeGiftConfig();
  const prev = loadAdFreeGiftState();
  const nextCount = prev.adsWatchedToday + 1;
  let nextUntil = prev.adFreeUntilMs;
  let unlockedNow = false;

  if (nextCount >= config.requiredAds) {
    nextUntil = computeAdFreeExpiryMs(config);
    unlockedNow = true;
  }

  const saved = saveAdFreeGiftState({
    dateKey: getLocalDateKey(),
    adsWatchedToday: nextCount,
    adFreeUntilMs: nextUntil,
  });

  return { state: saved, unlockedNow };
}

export function clearAdFreeGiftProgress(): AdFreeGiftState {
  return saveAdFreeGiftState({
    dateKey: getLocalDateKey(),
    adsWatchedToday: 0,
    adFreeUntilMs: 0,
  });
}

export function isAdFreeGiftActive(nowMs: number = Date.now()): boolean {
  const state = loadAdFreeGiftState();
  return state.adFreeUntilMs > nowMs;
}

export function formatRemainingAdFree(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export function formatDurationLabel(config: AdFreeGiftConfig): string {
  return config.durationMode === 'full-day'
    ? 'Aaj poora din'
    : `Agle ${config.durationHours} ghante`;
}

export function useAdFreeGift(): {
  config: AdFreeGiftConfig;
  state: AdFreeGiftState;
  isActive: boolean;
  remainingMs: number;
} {
  const [config, setConfig] = useState<AdFreeGiftConfig>(() =>
    loadAdFreeGiftConfig()
  );
  const [state, setState] = useState<AdFreeGiftState>(() =>
    loadAdFreeGiftState()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const syncAll = () => {
      setConfig(loadAdFreeGiftConfig());
      setState(loadAdFreeGiftState());
      setNowMs(Date.now());
    };
    const onStorage = (ev: StorageEvent) => {
      if (
        ev.key === AD_FREE_GIFT_CONFIG_KEY ||
        ev.key === AD_FREE_GIFT_STATE_KEY
      ) {
        syncAll();
      }
    };
    window.addEventListener(AD_FREE_GIFT_EVENT, syncAll);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(AD_FREE_GIFT_EVENT, syncAll);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Tick once per second while Ad-Free is active so countdown & expiry are live
  const remainingMs = Math.max(0, state.adFreeUntilMs - nowMs);
  const isActive = remainingMs > 0;

  useEffect(() => {
    if (!isActive) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isActive]);

  return { config, state, isActive, remainingMs };
}
