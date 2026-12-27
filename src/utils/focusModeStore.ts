import { useEffect, useState } from 'react';

export const FOCUS_MODE_CONFIG_KEY = 'bhartea_focus_mode_config_v1';
export const FOCUS_MODE_STATE_KEY = 'bhartea_focus_mode_state_v1';
export const FOCUS_MODE_EVENT = 'bhartea-focus-mode-change';

export type FocusDiscountMode = 'flat-after-1min' | 'progressive-hourly';

export interface FocusModeConfig {
  /** Base coins charged per minute (e.g., 10 coins/min) */
  baseCoinsPerMinute: number;
  /** Discount rule mode */
  discountMode: FocusDiscountMode;
  /** Discount % applied to total cost when minutes >= 2 (e.g., 10%, 20%, 30%) */
  discountPercent: number;
  /** Extra discount % added per completed extra hour in progressive-hourly mode */
  extraDiscountPerHour: number;
  /** Maximum total discount % cap in progressive-hourly mode */
  maxDiscountPercent: number;
  /** Minimum selectable duration in minutes (default 1) */
  minMinutes: number;
  /** Maximum selectable duration in minutes (default 360) */
  maxMinutes: number;
}

export interface FocusModeState {
  /** Epoch ms when current Focus Mode session started (0 if inactive) */
  startedAtMs: number;
  /** Epoch ms when current Focus Mode session expires / locks again (0 if inactive) */
  expiresAtMs: number;
  /** Total planned minutes for current session */
  durationMinutes: number;
  /** Selected study goal label */
  goalLabel: string;
  /** Coins spent on current active session */
  coinsSpent: number;
  /** Local date key YYYY-MM-DD for tracking today's focused minutes */
  dateKey: string;
  /** Minutes unlocked today */
  focusedMinutesToday: number;
  /** Number of focus sessions started today */
  sessionsToday: number;
}

export interface FocusCostBreakdown {
  minutes: number;
  rawCoins: number;
  discountPercent: number;
  savingsCoins: number;
  finalCoins: number;
  effectiveRatePerMin: number;
}

export const FOCUS_GOAL_OPTIONS = [
  'Deep Study',
  'Mock Test',
  'Physics Revision',
  'Chemistry Notes',
  'Maths Practice',
  'PYQ Sprint',
] as const;

export const DEFAULT_FOCUS_MODE_CONFIG: FocusModeConfig = {
  baseCoinsPerMinute: 10,
  discountMode: 'flat-after-1min',
  discountPercent: 10,
  extraDiscountPerHour: 5,
  maxDiscountPercent: 40,
  minMinutes: 1,
  maxMinutes: 360,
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

export function normalizeFocusModeConfig(
  raw: Partial<FocusModeConfig> | null | undefined
): FocusModeConfig {
  const base = DEFAULT_FOCUS_MODE_CONFIG;
  if (!raw || typeof raw !== 'object') return { ...base };
  const minMinutes = clampInt(raw.minMinutes, 1, 60, base.minMinutes);
  const maxMinutes = clampInt(
    raw.maxMinutes,
    Math.max(minMinutes, 60),
    360,
    base.maxMinutes
  );
  const discountPercent = clampInt(
    raw.discountPercent,
    0,
    90,
    base.discountPercent
  );
  const maxDiscountPercent = clampInt(
    raw.maxDiscountPercent,
    discountPercent,
    90,
    Math.max(discountPercent, base.maxDiscountPercent)
  );
  return {
    baseCoinsPerMinute: clampInt(
      raw.baseCoinsPerMinute,
      1,
      1000,
      base.baseCoinsPerMinute
    ),
    discountMode:
      raw.discountMode === 'progressive-hourly'
        ? 'progressive-hourly'
        : 'flat-after-1min',
    discountPercent,
    extraDiscountPerHour: clampInt(
      raw.extraDiscountPerHour,
      0,
      25,
      base.extraDiscountPerHour
    ),
    maxDiscountPercent,
    minMinutes,
    maxMinutes,
  };
}

function emitFocusChange(): void {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(FOCUS_MODE_EVENT));
    }
  } catch {
    // Ignore event dispatch errors
  }
}

export function loadFocusModeConfig(): FocusModeConfig {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_FOCUS_MODE_CONFIG };
    const raw = window.localStorage.getItem(FOCUS_MODE_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_FOCUS_MODE_CONFIG };
    return normalizeFocusModeConfig(
      JSON.parse(raw) as Partial<FocusModeConfig>
    );
  } catch {
    return { ...DEFAULT_FOCUS_MODE_CONFIG };
  }
}

export function saveFocusModeConfig(next: FocusModeConfig): FocusModeConfig {
  const safe = normalizeFocusModeConfig(next);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(FOCUS_MODE_CONFIG_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage errors
  }
  emitFocusChange();
  return safe;
}

function emptyFocusState(): FocusModeState {
  return {
    startedAtMs: 0,
    expiresAtMs: 0,
    durationMinutes: 0,
    goalLabel: 'Deep Study',
    coinsSpent: 0,
    dateKey: getLocalDateKey(),
    focusedMinutesToday: 0,
    sessionsToday: 0,
  };
}

export function loadFocusModeState(): FocusModeState {
  const today = getLocalDateKey();
  try {
    if (typeof window === 'undefined') return emptyFocusState();
    const raw = window.localStorage.getItem(FOCUS_MODE_STATE_KEY);
    if (!raw) return emptyFocusState();
    const parsed = JSON.parse(raw) as Partial<FocusModeState>;
    const expiresAtMs =
      typeof parsed?.expiresAtMs === 'number' &&
      Number.isFinite(parsed.expiresAtMs)
        ? parsed.expiresAtMs
        : 0;
    const isStillActive = expiresAtMs > Date.now();
    const sameDay = parsed?.dateKey === today;

    return {
      startedAtMs:
        isStillActive &&
        typeof parsed?.startedAtMs === 'number' &&
        Number.isFinite(parsed.startedAtMs)
          ? parsed.startedAtMs
          : 0,
      expiresAtMs: isStillActive ? expiresAtMs : 0,
      durationMinutes: isStillActive
        ? clampInt(parsed?.durationMinutes, 1, 7200, 1)
        : 0,
      goalLabel:
        typeof parsed?.goalLabel === 'string' && parsed.goalLabel.trim()
          ? parsed.goalLabel.trim().slice(0, 40)
          : 'Deep Study',
      coinsSpent: isStillActive ? clampInt(parsed?.coinsSpent, 0, 9999999, 0) : 0,
      dateKey: today,
      focusedMinutesToday: sameDay
        ? clampInt(parsed?.focusedMinutesToday, 0, 10000, 0)
        : 0,
      sessionsToday: sameDay
        ? clampInt(parsed?.sessionsToday, 0, 1000, 0)
        : 0,
    };
  } catch {
    return emptyFocusState();
  }
}

export function saveFocusModeState(next: FocusModeState): FocusModeState {
  const safe: FocusModeState = {
    ...next,
    dateKey: getLocalDateKey(),
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(FOCUS_MODE_STATE_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage errors
  }
  emitFocusChange();
  return safe;
}

/**
 * Calculates coin cost for a given duration using the Admin-configured rule.
 * - 1 minute always charges the exact base rate (0% discount).
 * - 2+ minutes apply the configured discount % (flat or progressive hourly).
 * - Example (base=10, discount=10%, flat): 1m=10, 2m=18, 3m=27, 60m=540, 360m=3240.
 */
export function calculateFocusModeCost(
  rawMinutes: number,
  config: FocusModeConfig
): FocusCostBreakdown {
  const minutes = clampInt(rawMinutes, 1, 360, 1);
  const rawCoins = minutes * config.baseCoinsPerMinute;

  let discountPercent = 0;
  if (minutes >= 2) {
    if (config.discountMode === 'progressive-hourly') {
      const extraHours = Math.floor((minutes - 1) / 60);
      discountPercent = Math.min(
        config.maxDiscountPercent,
        config.discountPercent + extraHours * config.extraDiscountPerHour
      );
    } else {
      discountPercent = config.discountPercent;
    }
  }

  const finalCoins = Math.max(
    1,
    Math.round(rawCoins * (1 - discountPercent / 100))
  );
  const savingsCoins = Math.max(0, rawCoins - finalCoins);
  const effectiveRatePerMin = finalCoins / minutes;

  return {
    minutes,
    rawCoins,
    discountPercent,
    savingsCoins,
    finalCoins,
    effectiveRatePerMin,
  };
}

export function startOrExtendFocusMode(
  minutesToAdd: number,
  coinsCost: number,
  goalLabel: string
): FocusModeState {
  const now = Date.now();
  const prev = loadFocusModeState();
  const currentlyActive = prev.expiresAtMs > now;
  const safeMins = clampInt(minutesToAdd, 1, 360, 1);
  const addMs = safeMins * 60 * 1000;

  return saveFocusModeState({
    startedAtMs: currentlyActive && prev.startedAtMs > 0 ? prev.startedAtMs : now,
    expiresAtMs: currentlyActive ? prev.expiresAtMs + addMs : now + addMs,
    durationMinutes: currentlyActive
      ? prev.durationMinutes + safeMins
      : safeMins,
    goalLabel: goalLabel.trim() || prev.goalLabel || 'Deep Study',
    coinsSpent: currentlyActive ? prev.coinsSpent + coinsCost : coinsCost,
    dateKey: getLocalDateKey(),
    focusedMinutesToday: prev.focusedMinutesToday + safeMins,
    sessionsToday: currentlyActive
      ? Math.max(1, prev.sessionsToday)
      : prev.sessionsToday + 1,
  });
}

export function endFocusModeSession(): FocusModeState {
  const prev = loadFocusModeState();
  return saveFocusModeState({
    startedAtMs: 0,
    expiresAtMs: 0,
    durationMinutes: 0,
    goalLabel: prev.goalLabel,
    coinsSpent: 0,
    dateKey: getLocalDateKey(),
    focusedMinutesToday: prev.focusedMinutesToday,
    sessionsToday: prev.sessionsToday,
  });
}

export function formatMinutesAsHoursAndMinutes(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}

export function formatCountdownHMS(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
    2,
    '0'
  )}:${String(secs).padStart(2, '0')}`;
}

export function formatCompactCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}

export function formatClockTimeWithDay(targetMs: number): string {
  if (!targetMs || !Number.isFinite(targetMs)) return '--:--';
  const target = new Date(targetMs);
  const now = new Date();
  const timeStr = target.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const sameDay =
    target.getFullYear() === now.getFullYear() &&
    target.getMonth() === now.getMonth() &&
    target.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    target.getFullYear() === tomorrow.getFullYear() &&
    target.getMonth() === tomorrow.getMonth() &&
    target.getDate() === tomorrow.getDate();

  if (sameDay) return `${timeStr} (Aaj)`;
  if (isTomorrow) return `${timeStr} (Kal)`;
  const dateStr = target.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
  return `${timeStr} (${dateStr})`;
}

export function useFocusMode(): {
  config: FocusModeConfig;
  state: FocusModeState;
  isActive: boolean;
  remainingMs: number;
  nowMs: number;
} {
  const [config, setConfig] = useState<FocusModeConfig>(() =>
    loadFocusModeConfig()
  );
  const [state, setState] = useState<FocusModeState>(() =>
    loadFocusModeState()
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const syncAll = () => {
      setConfig(loadFocusModeConfig());
      setState(loadFocusModeState());
      setNowMs(Date.now());
    };
    const onStorage = (ev: StorageEvent) => {
      if (
        ev.key === FOCUS_MODE_CONFIG_KEY ||
        ev.key === FOCUS_MODE_STATE_KEY
      ) {
        syncAll();
      }
    };
    window.addEventListener(FOCUS_MODE_EVENT, syncAll);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(FOCUS_MODE_EVENT, syncAll);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const remainingMs = Math.max(0, state.expiresAtMs - nowMs);
  const isActive = remainingMs > 0;

  useEffect(() => {
    // Keep clock fresh every second while active (or every 30s when idle so expiry preview stays accurate)
    const intervalMs = isActive ? 1000 : 30000;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isActive]);

  return { config, state, isActive, remainingMs, nowMs };
}
