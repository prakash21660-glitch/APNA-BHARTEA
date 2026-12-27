import {
  Check,
  Coins,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  RgbColorTrigger,
  TopBarColorButton,
  useTopBarTheme,
} from './TopBarThemeSystem';

export const COIN_GAME_ADMIN_STORAGE_KEY =
  'bhartea_coin_game_admin_config_v3';
export const COIN_GAME_DAILY_PROGRESS_STORAGE_KEY =
  'bhartea_coin_game_daily_progress_v1';

export interface CoinGameAdminConfig {
  enabled: boolean;
  /** Custom display name shown on this section's floating Admin Panel icon */
  panelName: string;
  /** Optional custom background hex for Coin Game screen */
  pageBgColor: string;
  /** Exact START click numbers (1-based) on which each full-screen ad triggers today */
  clickTriggers: number[];
}

export interface CoinGameDailyProgress {
  dateKey: string;
  startClicks: number;
  adsShown: number;
}

export const DEFAULT_COIN_GAME_ADMIN_CONFIG: CoinGameAdminConfig = {
  enabled: true,
  panelName: 'Coin Game',
  pageBgColor: '',
  clickTriggers: [5, 7, 12],
};

export function getTodayDateKey(): string {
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

export function normalizeCoinGameAdminConfig(
  raw: Partial<CoinGameAdminConfig> | null | undefined
): CoinGameAdminConfig {
  const base = DEFAULT_COIN_GAME_ADMIN_CONFIG;
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      clickTriggers: [...base.clickTriggers],
    };
  }

  const rawTriggers = Array.isArray(raw.clickTriggers)
    ? raw.clickTriggers
    : base.clickTriggers;

  const cleaned: number[] = [];
  for (let i = 0; i < rawTriggers.length && cleaned.length < 100; i++) {
    const prev = cleaned.length > 0 ? cleaned[cleaned.length - 1] : 0;
    const minAllowed = prev + 1;
    const parsed = clampInt(rawTriggers[i], minAllowed, 999, minAllowed + 2);
    cleaned.push(parsed);
  }

  const cleanedName =
    typeof raw.panelName === 'string' && raw.panelName.trim()
      ? raw.panelName.trim().slice(0, 28)
      : base.panelName;

  const cleanedBg =
    typeof raw.pageBgColor === 'string' &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw.pageBgColor.trim())
      ? raw.pageBgColor.trim()
      : '';

  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : base.enabled,
    panelName: cleanedName,
    pageBgColor: cleanedBg,
    clickTriggers: cleaned,
  };
}

export function loadCoinGameAdminConfig(): CoinGameAdminConfig {
  try {
    if (typeof window === 'undefined') {
      return normalizeCoinGameAdminConfig(null);
    }
    const raw = window.localStorage.getItem(COIN_GAME_ADMIN_STORAGE_KEY);
    if (!raw) return normalizeCoinGameAdminConfig(null);
    return normalizeCoinGameAdminConfig(
      JSON.parse(raw) as Partial<CoinGameAdminConfig>
    );
  } catch {
    return normalizeCoinGameAdminConfig(null);
  }
}

export function saveCoinGameAdminConfig(
  config: CoinGameAdminConfig
): CoinGameAdminConfig {
  const normalized = normalizeCoinGameAdminConfig(config);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        COIN_GAME_ADMIN_STORAGE_KEY,
        JSON.stringify(normalized)
      );
    }
  } catch {
    // Ignore storage/quota errors
  }
  return normalized;
}

export function loadCoinGameDailyProgress(): CoinGameDailyProgress {
  const today = getTodayDateKey();
  try {
    if (typeof window === 'undefined') {
      return { dateKey: today, startClicks: 0, adsShown: 0 };
    }
    const raw = window.localStorage.getItem(
      COIN_GAME_DAILY_PROGRESS_STORAGE_KEY
    );
    if (!raw) return { dateKey: today, startClicks: 0, adsShown: 0 };
    const parsed = JSON.parse(raw) as Partial<CoinGameDailyProgress>;
    if (!parsed || parsed.dateKey !== today) {
      return { dateKey: today, startClicks: 0, adsShown: 0 };
    }
    return {
      dateKey: today,
      startClicks: clampInt(parsed.startClicks, 0, 100000, 0),
      adsShown: clampInt(parsed.adsShown, 0, 1000, 0),
    };
  } catch {
    return { dateKey: today, startClicks: 0, adsShown: 0 };
  }
}

export function saveCoinGameDailyProgress(
  progress: CoinGameDailyProgress
): CoinGameDailyProgress {
  const today = getTodayDateKey();
  const safe: CoinGameDailyProgress = {
    dateKey: today,
    startClicks: clampInt(progress.startClicks, 0, 100000, 0),
    adsShown: clampInt(progress.adsShown, 0, 1000, 0),
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        COIN_GAME_DAILY_PROGRESS_STORAGE_KEY,
        JSON.stringify(safe)
      );
    }
  } catch {
    // Ignore storage/quota errors
  }
  return safe;
}

/**
 * Returns the next START click number on which a full-screen ad must trigger today,
 * or null if ads are OFF or today's configured total ads are all finished.
 */
export function getNextAdClickTarget(
  config: CoinGameAdminConfig,
  adsShownToday: number
): number | null {
  if (!config.enabled || config.clickTriggers.length === 0) return null;
  if (adsShownToday >= config.clickTriggers.length) return null;
  return config.clickTriggers[adsShownToday];
}

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

interface NumberStepperInputProps {
  value: number;
  min: number;
  max: number;
  ariaLabel: string;
  onCommit: (num: number) => void;
  onBlurCommit?: () => void;
  className?: string;
}

const NumberStepperInput: React.FC<NumberStepperInputProps> = ({
  value,
  min,
  max,
  ariaLabel,
  onCommit,
  onBlurCommit,
  className = '',
}) => {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={text}
      aria-label={ariaLabel}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^0-9]/g, '');
        setText(digits);
        if (digits !== '') {
          const parsed = parseInt(digits, 10);
          if (Number.isFinite(parsed)) {
            onCommit(clampInt(parsed, 0, max, min));
          }
        }
      }}
      onBlur={() => {
        const parsed = parseInt(text, 10);
        const finalVal = Number.isFinite(parsed)
          ? clampInt(parsed, min, max, value)
          : value;
        setText(String(finalVal));
        onCommit(finalVal);
        onBlurCommit?.();
      }}
      className={className}
    />
  );
};

interface CoinGameAdminModalProps {
  isOpen: boolean;
  config: CoinGameAdminConfig;
  coins?: number;
  todayStartClicks: number;
  todayAdsShown: number;
  nextAdClickTarget: number | null;
  onSetCoins?: (nextCoins: number) => void;
  onClose: () => void;
  onApplyConfig: (next: CoinGameAdminConfig) => void;
  onResetTodayProgress: () => void;
}

export const CoinGameAdminModal: React.FC<CoinGameAdminModalProps> = ({
  isOpen,
  config,
  coins = 0,
  todayStartClicks,
  todayAdsShown,
  nextAdClickTarget,
  onSetCoins,
  onClose,
  onApplyConfig,
  onResetTodayProgress,
}) => {
  const [draft, setDraft] = useState<CoinGameAdminConfig>(config);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [activeTab, setActiveTab] = useState<'ads' | 'theme'>('ads');
  const [coinsDraft, setCoinsDraft] = useState(String(coins));

  const adminBarKey = 'admin-panel:coin-game';
  const adminBarLabel = `${draft.panelName.trim() || 'Coin Game'} Admin Top Bar`;
  const { headerStyle: adminBarStyle } = useTopBarTheme(adminBarKey);

  useEffect(() => {
    if (isOpen) {
      setDraft({
        ...config,
        clickTriggers: [...config.clickTriggers],
      });
      setCoinsDraft(String(coins));
      setSavedFeedback(false);
      setActiveTab('ads');
    }
  }, [isOpen, config, coins]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const setTotalAdsToday = (rawCount: number) => {
    const targetCount = clampInt(rawCount, 0, 100, 0);
    setDraft((prev) => {
      const current = [...prev.clickTriggers];
      if (targetCount === current.length) return prev;
      if (targetCount < current.length) {
        return {
          ...prev,
          clickTriggers: current.slice(0, targetCount),
        };
      }
      const next = [...current];
      while (next.length < targetCount) {
        const last = next.length > 0 ? next[next.length - 1] : 0;
        next.push(Math.min(999, last === 0 ? 5 : last + 3));
      }
      return { ...prev, clickTriggers: next };
    });
  };

  const updateClickTriggerRaw = (idx: number, rawValue: number) => {
    if (!Number.isFinite(rawValue)) return;
    const clamped = clampInt(rawValue, 1, 999, 1);
    setDraft((prev) => {
      const next = [...prev.clickTriggers];
      next[idx] = clamped;
      return { ...prev, clickTriggers: next };
    });
  };

  const enforceOrderAndStep = (idx: number, delta: number) => {
    setDraft((prev) => {
      const next = [...prev.clickTriggers];
      const prevVal = idx > 0 ? next[idx - 1] : 0;
      const minVal = prevVal + 1;
      next[idx] = clampInt(next[idx] + delta, minVal, 999, minVal);
      for (let i = idx + 1; i < next.length; i++) {
        if (next[i] <= next[i - 1]) {
          next[i] = Math.min(999, next[i - 1] + 1);
        }
      }
      return { ...prev, clickTriggers: next };
    });
  };

  const normalizeDraftOrder = () => {
    setDraft((prev) => normalizeCoinGameAdminConfig(prev));
  };

  const removeAdRow = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      clickTriggers: prev.clickTriggers.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = () => {
    const saved = saveCoinGameAdminConfig(draft);
    onApplyConfig(saved);
    setDraft({
      ...saved,
      clickTriggers: [...saved.clickTriggers],
    });
    setSavedFeedback(true);
    window.setTimeout(() => {
      setSavedFeedback(false);
    }, 1500);
  };

  const handleResetDefault = () => {
    const resetCfg = saveCoinGameAdminConfig(DEFAULT_COIN_GAME_ADMIN_CONFIG);
    setDraft({
      ...resetCfg,
      clickTriggers: [...resetCfg.clickTriggers],
    });
    onApplyConfig(resetCfg);
  };

  const totalConfiguredToday = config.enabled ? config.clickTriggers.length : 0;
  const remainingClicks =
    nextAdClickTarget === null
      ? null
      : Math.max(1, nextAdClickTarget - todayStartClicks);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Ad Admin Panel"
      className="fixed inset-0 z-[120] w-screen h-[100dvh] bg-black flex flex-col overflow-hidden text-slate-100"
    >
      {/* Dedicated Per-Admin-Panel Top Navigation Bar */}
      <header
        style={adminBarStyle}
        className="relative w-full pt-[env(safe-area-inset-top,0px)] border-b border-white/15 bg-black shadow-[0_6px_22px_rgba(0,0,0,0.65)] shrink-0"
      >
        <div className="app-bar-safe-x w-full h-14 sm:h-16 px-3 sm:px-5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white truncate leading-tight">
                {draft.panelName.trim() || 'Coin Game'} · Admin Panel
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-300/80 truncate leading-tight mt-0.5">
                Daily Full-Screen Ad &amp; Start Click Schedule
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <TopBarColorButton
              barKey={adminBarKey}
              barLabel={adminBarLabel}
              previewTitle={`${draft.panelName.trim() || 'Coin Game'} · Admin Panel`}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel and Go Back"
              title="Band karein aur back jayein"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Clean 2-Tab Bar */}
      <div
        role="tablist"
        aria-label="Coin Game Admin Tabs"
        className="px-3 sm:px-5 py-2 border-b border-white/10 bg-black shrink-0"
      >
        <div className="max-w-3xl mx-auto flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ads'}
            onClick={() => setActiveTab('ads')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
              activeTab === 'ads'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[rgba(66,66,66,0.6)] text-slate-200 hover:bg-[rgba(86,86,86,0.7)] border border-white/10'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ad Timing</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'theme'}
            onClick={() => setActiveTab('theme')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
              activeTab === 'theme'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[rgba(66,66,66,0.6)] text-slate-200 hover:bg-[rgba(86,86,86,0.7)] border border-white/10'
            }`}
          >
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Balance &amp; Color</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 bg-black">
        <div className="max-w-3xl mx-auto space-y-3.5 pb-4">
          {activeTab === 'theme' ? (
            <>
              {onSetCoins && (
                <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      <span className="text-xs sm:text-sm font-extrabold text-white">
                        Coins / Balance Control
                      </span>
                    </div>
                    <span className="text-xs font-extrabold font-mono-tabular text-amber-300">
                      {coins} Coins
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={9999999}
                      value={coinsDraft}
                      onChange={(e) => setCoinsDraft(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-sm font-bold font-mono-tabular text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = parseInt(coinsDraft, 10);
                        if (Number.isFinite(val)) {
                          const clamped = Math.max(0, Math.min(9999999, Math.round(val)));
                          setCoinsDraft(String(clamped));
                          onSetCoins(clamped);
                        }
                      }}
                      className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Set Balance
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[100, 500, 2000, -100].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => {
                          const next = Math.max(0, coins + delta);
                          setCoinsDraft(String(next));
                          onSetCoins(next);
                        }}
                        className="py-1.5 rounded-lg bg-black/60 hover:bg-white/10 border border-white/10 text-[11px] font-extrabold font-mono-tabular text-slate-200 cursor-pointer"
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                <div className="text-xs sm:text-sm font-extrabold text-white">
                  Game Background Color
                </div>
                <RgbColorTrigger
                  label="Screen Background"
                  subtitle={`${draft.panelName.trim() || 'Coin Game'} · Background`}
                  value={draft.pageBgColor}
                  fallbackHex="#060913"
                  resetValue=""
                  placeholder="Default (#060913)"
                  onChange={(nextHex) =>
                    setDraft((prev) => ({ ...prev, pageBgColor: nextHex }))
                  }
                />
              </div>
            </>
          ) : (
            <>
              {/* Today's Live Status */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div>
                    <div className="text-[10px] font-semibold text-slate-300 uppercase">
                      Today Clicks
                    </div>
                    <div className="text-sm font-extrabold font-mono-tabular text-white">
                      {todayStartClicks}
                    </div>
                  </div>
                  <div className="w-px h-7 bg-white/15" />
                  <div>
                    <div className="text-[10px] font-semibold text-slate-300 uppercase">
                      Today Ads
                    </div>
                    <div className="text-sm font-extrabold font-mono-tabular text-amber-300">
                      {todayAdsShown} / {totalConfiguredToday}
                    </div>
                  </div>
                  <div className="w-px h-7 bg-white/15" />
                  <div>
                    <div className="text-[10px] font-semibold text-slate-300 uppercase">
                      Next Ad
                    </div>
                    <div className="text-sm font-extrabold font-mono-tabular text-emerald-300">
                      {!config.enabled || totalConfiguredToday === 0
                        ? 'OFF'
                        : nextAdClickTarget === null
                          ? 'Done'
                          : remainingClicks === 1
                            ? `Click #${nextAdClickTarget} (Now)`
                            : `Click #${nextAdClickTarget}`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onResetTodayProgress}
                  aria-label="Reset today's click and ad counters"
                  className="px-2.5 py-1.5 rounded-xl bg-black/50 hover:bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Admin Panel Custom Name (Updates Floating Button Label) */}
              <label className="block rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 px-3.5 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    Admin Panel Ka Naam
                  </span>
                  <span className="text-[10.5px] text-slate-300">
                    Floating icon par dikhega
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={28}
                  value={draft.panelName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, panelName: e.target.value }))
                  }
                  placeholder="Coin Game"
                  className="w-full h-9 px-3 rounded-xl bg-black/60 border border-amber-400/35 focus:border-amber-400 focus:outline-none text-xs sm:text-sm font-bold text-white placeholder:text-slate-400"
                />
              </label>

              {/* Master ON / OFF Switch */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 px-3.5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    Full-Screen Ads
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Start button click par full-screen prachar ON ya OFF karein
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.enabled}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))
                  }
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors shrink-0 ${
                    draft.enabled
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {draft.enabled ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Today's Total Ads Quota */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    Aaj Total Kitne Prachar
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Poore hone ke baad aaj koi prachar nahi aayega
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Decrease today's total ads"
                    onClick={() => setTotalAdsToday(draft.clickTriggers.length - 1)}
                    className="w-8 h-8 rounded-lg bg-black/55 hover:bg-white/15 border border-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <NumberStepperInput
                    min={0}
                    max={100}
                    value={draft.clickTriggers.length}
                    ariaLabel="Today's total ads count"
                    onCommit={(val) => setTotalAdsToday(val)}
                    className="w-12 h-8 rounded-lg bg-black/60 border border-amber-400/50 text-center text-sm font-extrabold font-mono-tabular text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    aria-label="Increase today's total ads"
                    onClick={() => setTotalAdsToday(draft.clickTriggers.length + 1)}
                    className="w-8 h-8 rounded-lg bg-black/55 hover:bg-white/15 border border-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Click Number Schedule List */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Kis Start Click Par Prachar Aaye
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Har prachar ke liye exact click number set karein
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTotalAdsToday(draft.clickTriggers.length + 1)}
                    disabled={draft.clickTriggers.length >= 100}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Ad</span>
                  </button>
                </div>

                {draft.clickTriggers.length === 0 ? (
                  <div className="rounded-xl bg-black/60 border border-white/10 px-3 py-4 text-center text-xs text-slate-300">
                    Aaj 0 prachar set hai — student ko koi full-screen prachar nahi dikhega.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {draft.clickTriggers.map((clickNum, idx) => {
                      const isDoneToday = idx < todayAdsShown;
                      const isUpNext =
                        config.enabled &&
                        idx === todayAdsShown &&
                        idx < config.clickTriggers.length;

                      return (
                        <div
                          key={idx}
                          className={`rounded-xl bg-black/60 border px-3 py-2.5 flex items-center justify-between gap-2 ${
                            isUpNext
                              ? 'border-amber-400/50'
                              : isDoneToday
                                ? 'border-emerald-400/30 opacity-80'
                                : 'border-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-extrabold text-amber-200">
                                {formatOrdinal(idx + 1)} Prachar
                              </span>
                              {isDoneToday && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold uppercase">
                                  Shown
                                </span>
                              )}
                              {isUpNext && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-extrabold uppercase">
                                  Next
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-slate-300">
                              {formatOrdinal(clickNum)} START click par dikhega
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              aria-label={`Decrease click number for ${formatOrdinal(idx + 1)} ad`}
                              onClick={() => enforceOrderAndStep(idx, -1)}
                              className="w-8 h-8 rounded-lg bg-[rgba(66,66,66,0.6)] hover:bg-white/20 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <NumberStepperInput
                              min={idx === 0 ? 1 : draft.clickTriggers[idx - 1] + 1}
                              max={999}
                              value={clickNum}
                              ariaLabel={`Click number for ${formatOrdinal(idx + 1)} ad`}
                              onCommit={(val) => updateClickTriggerRaw(idx, val)}
                              onBlurCommit={normalizeDraftOrder}
                              className="w-12 h-8 rounded-lg bg-[rgba(66,66,66,0.6)] border border-amber-400/40 text-center text-sm font-extrabold font-mono-tabular text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                            />
                            <button
                              type="button"
                              aria-label={`Increase click number for ${formatOrdinal(idx + 1)} ad`}
                              onClick={() => enforceOrderAndStep(idx, 1)}
                              className="w-8 h-8 rounded-lg bg-[rgba(66,66,66,0.6)] hover:bg-white/20 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${formatOrdinal(idx + 1)} ad`}
                              onClick={() => removeAdRow(idx)}
                              className="w-8 h-8 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <footer className="px-3 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-white/10 bg-black shrink-0">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3.5 py-2.5 rounded-xl bg-[rgba(66,66,66,0.6)] hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 shadow-[0_4px_18px_rgba(251,191,36,0.35)] cursor-pointer active:scale-[0.99]"
          >
            <Check className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
            <span>{savedFeedback ? 'Saved!' : 'Save & Apply'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
