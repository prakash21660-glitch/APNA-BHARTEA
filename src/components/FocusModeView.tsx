import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Gamepad2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Unlock,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  calculateFocusModeCost,
  endFocusModeSession,
  FOCUS_GOAL_OPTIONS,
  formatClockTimeWithDay,
  formatCountdownHMS,
  formatMinutesAsHoursAndMinutes,
  startOrExtendFocusMode,
  useFocusMode,
} from '../utils/focusModeStore';
import { useAdminFloatingEnabled } from './FloatingSectionAdminButton';
import { FocusModeAdminModal } from './FocusModeAdminModal';
import { CoinBalanceBox } from './SharedChrome';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface FocusModeViewProps {
  coins: number;
  onSpendCoins: (amount: number) => boolean;
  onOpenCoinGame: () => void;
  onBack: () => void;
}

const TOP_BAR_KEY = 'topbar:focus-mode';
const QUICK_PRESETS = [15, 30, 60, 120, 180, 360];
const SCALE_TICKS = [1, 60, 120, 180, 240, 300, 360];

export const FocusModeView: React.FC<FocusModeViewProps> = ({
  coins,
  onSpendCoins,
  onOpenCoinGame,
  onBack,
}) => {
  const { config, state, isActive, remainingMs, nowMs } = useFocusMode();
  const adminEnabled = useAdminFloatingEnabled();
  const { headerStyle: topBarStyle } = useTopBarTheme(TOP_BAR_KEY);

  const [selectedMinutes, setSelectedMinutes] = useState<number>(() =>
    Math.min(config.maxMinutes, Math.max(config.minMinutes, 60))
  );
  const [selectedGoal, setSelectedGoal] = useState<string>(
    state.goalLabel || 'Deep Study'
  );
  const [adminOpen, setAdminOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  // Clamp selectedMinutes if admin changes min/max range
  useEffect(() => {
    setSelectedMinutes((prev) =>
      Math.min(config.maxMinutes, Math.max(config.minMinutes, prev))
    );
  }, [config.minMinutes, config.maxMinutes]);

  useEffect(() => {
    if (!statusBanner) return;
    const t = window.setTimeout(() => setStatusBanner(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusBanner]);

  const cost = useMemo(
    () => calculateFocusModeCost(selectedMinutes, config),
    [selectedMinutes, config]
  );

  const canAfford = coins >= cost.finalCoins;
  const missingCoins = Math.max(0, cost.finalCoins - coins);

  const projectedExpiryMs = isActive
    ? state.expiresAtMs + selectedMinutes * 60 * 1000
    : nowMs + selectedMinutes * 60 * 1000;

  const totalSessionMs = Math.max(
    1,
    state.expiresAtMs - state.startedAtMs || state.durationMinutes * 60 * 1000
  );
  const sessionProgressPct = isActive
    ? Math.min(100, Math.max(0, (remainingMs / totalSessionMs) * 100))
    : 0;

  const sliderSpan = Math.max(1, config.maxMinutes - config.minMinutes);
  const sliderFillPct = Math.min(
    100,
    Math.max(0, ((selectedMinutes - config.minMinutes) / sliderSpan) * 100)
  );

  const handleUnlockOrExtend = () => {
    if (!canAfford) {
      setStatusBanner({
        kind: 'error',
        text: `Aapko ${missingCoins} coins aur chahiye. Game khel kar coins kamayein!`,
      });
      return;
    }

    const ok = onSpendCoins(cost.finalCoins);
    if (!ok) {
      setStatusBanner({
        kind: 'error',
        text: 'Coin balance kam hai. Kripya pehle coins earn karein.',
      });
      return;
    }

    const next = startOrExtendFocusMode(
      selectedMinutes,
      cost.finalCoins,
      selectedGoal
    );
    setConfirmEndOpen(false);
    setStatusBanner({
      kind: 'success',
      text: isActive
        ? `Session extend ho gaya! Dobara lock: ${formatClockTimeWithDay(next.expiresAtMs)}`
        : `Focus Mode ON! Dobara lock: ${formatClockTimeWithDay(next.expiresAtMs)}`,
    });
  };

  const handleConfirmEndEarly = () => {
    endFocusModeSession();
    setConfirmEndOpen(false);
    setStatusBanner({
      kind: 'success',
      text: 'Focus Mode band kar diya gaya hai.',
    });
  };

  const visiblePresets = QUICK_PRESETS.filter(
    (m) => m >= config.minMinutes && m <= config.maxMinutes
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#05070E] text-slate-100 flex flex-col">
      {/* Dedicated Top Navigation Bar for Focus Mode Page */}
      <header
        style={topBarStyle}
        className="sticky top-0 z-40 w-full pt-[env(safe-area-inset-top,0px)] bg-gradient-to-r from-[#071A1C] via-[#0B232B] to-[#08151E] border-b border-cyan-400/25 shadow-[0_6px_24px_rgba(0,0,0,0.65)] shrink-0"
      >
        <div className="app-bar-safe-x w-full h-14 sm:h-16 px-2.5 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-cyan-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-black tracking-wide text-white truncate">
                  FOCUS MODE
                </h1>
                {isActive && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 text-[9px] font-black uppercase tracking-wider shrink-0">
                    ON
                  </span>
                )}
              </div>
              <p className="text-[10.5px] text-cyan-200/75 truncate hidden min-[380px]:block">
                Deep Study · Distraction-Free Timer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <CoinBalanceBox coins={coins} size="topbar" />

            <TopBarColorButton
              barKey={TOP_BAR_KEY}
              barLabel="Focus Mode Top Bar"
              previewTitle="FOCUS MODE"
            />

            {adminEnabled && (
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                aria-label="Open Focus Mode Admin Panel"
                title="Focus Mode Admin Panel"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/55 text-amber-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
              >
                <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-3 sm:px-5 pt-4 pb-16 space-y-4">
        {/* Inline Feedback Toast */}
        {statusBanner && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
              statusBanner.kind === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
                : 'bg-rose-500/15 border-rose-400/50 text-rose-100'
            }`}
          >
            {statusBanner.kind === 'success' ? (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-300 shrink-0" />
            ) : (
              <Lock className="w-4.5 h-4.5 text-rose-300 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
        )}

        {/* Active Focus Mode Live Countdown Hero Card */}
        {isActive ? (
          <section className="rounded-3xl bg-gradient-to-br from-[#062920] via-[#081F26] to-[#06111B] border border-emerald-400/55 p-5 sm:p-6 shadow-[0_14px_40px_rgba(16,185,129,0.2)] space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/55 text-emerald-200 text-[11px] font-black uppercase tracking-wider">
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Focus Mode Active</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-cyan-200">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{state.goalLabel}</span>
              </span>
            </div>

            <div className="text-center py-2 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-200/80">
                Bacha Hua Samay (Countdown)
              </div>
              <div className="text-4xl sm:text-5xl font-black tracking-tight text-white tabular-nums drop-shadow">
                {formatCountdownHMS(remainingMs)}
              </div>
            </div>

            {/* Live Progress Bar */}
            <div className="w-full h-3 rounded-full bg-black/60 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-300 to-teal-400 transition-all duration-700 ease-linear"
                style={{ width: `${sessionProgressPct}%` }}
              />
            </div>

            {/* Original Expiry Time & Start Time */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-black/50 border border-white/10 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Start Hua Tha
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                  {formatClockTimeWithDay(state.startedAtMs)}
                </div>
              </div>
              <div className="rounded-2xl bg-black/50 border border-emerald-400/35 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Dobara Lock Hoga
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-emerald-200 mt-0.5">
                  {formatClockTimeWithDay(state.expiresAtMs)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <p className="text-[11px] text-emerald-100/80">
                Banner &amp; Native Ads hide hain (Game rules alag rahenge).
              </p>

              {!confirmEndOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(true)}
                  className="h-8 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                >
                  End Early
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleConfirmEndEarly}
                    className="h-8 px-3 rounded-lg bg-rose-500 text-white text-[11px] font-extrabold cursor-pointer"
                  >
                    Confirm End
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmEndOpen(false)}
                    className="h-8 px-2.5 rounded-lg bg-white/10 text-slate-200 text-[11px] font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-gradient-to-br from-[#0F1B33] via-[#0C1426] to-[#080C17] border border-cyan-400/35 p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-12 h-12 rounded-2xl bg-cyan-400/15 border border-cyan-400/45 text-cyan-300 flex items-center justify-center shrink-0">
                  <Target className="w-6 h-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                    Deep Study Focus Unlock Karein
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                    Apne game coins se manchaha samay chunein aur bina banner /
                    native ads ke padhai karein.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Today's Discipline Strip */}
        <section className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              <Coins className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Balance</span>
            </div>
            <div className="text-base sm:text-lg font-black text-white mt-0.5 tabular-nums">
              {coins}
            </div>
          </div>
          <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Today</span>
            </div>
            <div className="text-sm sm:text-base font-black text-white mt-1 truncate">
              {formatMinutesAsHoursAndMinutes(state.focusedMinutesToday)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#0D1322] border border-white/10 p-3 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-orange-300">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sessions</span>
            </div>
            <div className="text-base sm:text-lg font-black text-white mt-0.5 tabular-nums">
              {state.sessionsToday}
            </div>
          </div>
        </section>

        {/* Study Goal Picker */}
        <section className="rounded-3xl bg-[#0D1322] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-300" aria-hidden="true" />
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
              Aaj Ka Study Target
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {FOCUS_GOAL_OPTIONS.map((goal) => {
              const active = selectedGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setSelectedGoal(goal)}
                  className={`h-8 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-400/20 border-cyan-300/70 text-cyan-100'
                      : 'bg-black/40 border-white/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </section>

        {/* Custom Time Scale Slider Card (1 min to 360 min) */}
        <section className="rounded-3xl bg-gradient-to-b from-[#11192E] to-[#0A0F1D] border border-white/12 p-4 sm:p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="w-4.5 h-4.5 text-amber-300" aria-hidden="true" />
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                {isActive ? 'Samay Badhayein (Extend)' : 'Custom Time Select Karein'}
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {config.minMinutes}m – {config.maxMinutes}m
            </span>
          </div>

          {/* Big Hours + Minutes Readout with Fine-Tune Buttons */}
          <div className="flex items-center justify-between gap-3 bg-black/50 border border-white/10 rounded-2xl p-3 sm:p-4">
            <button
              type="button"
              onClick={() =>
                setSelectedMinutes((prev) =>
                  Math.max(config.minMinutes, prev - 1)
                )
              }
              aria-label="Decrease 1 minute"
              className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
            >
              <Minus className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="text-center min-w-0">
              <div className="text-2xl sm:text-3xl font-black text-white tabular-nums leading-tight">
                {formatMinutesAsHoursAndMinutes(selectedMinutes)}
              </div>
              <div className="text-xs font-semibold text-cyan-200/85 mt-0.5 tabular-nums">
                ({selectedMinutes} Minutes Total)
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setSelectedMinutes((prev) =>
                  Math.min(config.maxMinutes, prev + 1)
                )
              }
              aria-label="Increase 1 minute"
              className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive Range Scale */}
          <div className="space-y-2">
            <div className="relative h-8 flex items-center">
              <div className="absolute inset-x-0 h-3 rounded-full bg-black/80 border border-white/10 overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-400"
                  style={{ width: `${sliderFillPct}%` }}
                />
              </div>
              <input
                type="range"
                min={config.minMinutes}
                max={config.maxMinutes}
                step={1}
                value={selectedMinutes}
                onChange={(e) => setSelectedMinutes(Number(e.target.value))}
                aria-label="Select Focus Mode duration in minutes"
                className="relative z-10 w-full h-8 appearance-none bg-transparent cursor-pointer accent-amber-400"
              />
            </div>

            {/* Tick Labels */}
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 tabular-nums px-0.5">
              {SCALE_TICKS.filter(
                (t) => t >= config.minMinutes && t <= config.maxMinutes
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedMinutes(t)}
                  className={`cursor-pointer hover:text-amber-300 transition-colors ${
                    selectedMinutes === t ? 'text-amber-300 font-black' : ''
                  }`}
                >
                  {t >= 60 ? `${t / 60}h` : `${t}m`}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Preset Chips */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {visiblePresets.map((mins) => {
              const selected = selectedMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSelectedMinutes(mins)}
                  className={`h-9 rounded-xl text-xs font-extrabold border cursor-pointer transition-all tabular-nums ${
                    selected
                      ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-md'
                      : 'bg-black/45 border-white/12 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {mins >= 60 ? `${mins / 60} hr` : `${mins}m`}
                </button>
              );
            })}
          </div>

          {/* Live Coin Cost Breakdown Box */}
          <div className="rounded-2xl bg-black/60 border border-amber-400/35 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Required Coins
                </div>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span className="text-3xl font-black text-amber-300 tabular-nums">
                    {cost.finalCoins}
                  </span>
                  <span className="text-xs font-bold text-amber-200/80">
                    Coins
                  </span>
                  {cost.discountPercent > 0 && (
                    <span className="text-sm font-bold text-slate-500 line-through tabular-nums">
                      {cost.rawCoins}
                    </span>
                  )}
                </div>
              </div>

              {cost.discountPercent > 0 ? (
                <div className="text-right">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black">
                    -{cost.discountPercent}% OFF
                  </span>
                  <div className="text-[11px] font-semibold text-emerald-300 mt-1 tabular-nums">
                    {cost.savingsCoins} Coins Bachat!
                  </div>
                </div>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-slate-300">
                  Base: {config.baseCoinsPerMinute}/min
                </span>
              )}
            </div>

            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11.5px] flex-wrap">
              <span className="text-slate-300 tabular-nums">
                Effective rate:{' '}
                <strong className="text-white">
                  {cost.effectiveRatePerMin.toFixed(1)} coins/min
                </strong>
              </span>
              <span className="text-cyan-200 font-semibold">
                Dobara lock hoga:{' '}
                <strong className="text-white">
                  {formatClockTimeWithDay(projectedExpiryMs)}
                </strong>
              </span>
            </div>
          </div>

          {/* Insufficient Coins Banner + Direct Earn Coins Button */}
          {!canAfford && (
            <div className="rounded-2xl bg-gradient-to-r from-[#2E1119] to-[#1A132B] border border-rose-400/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs sm:text-sm font-black text-rose-100">
                  Coins Kam Hain! ({missingCoins} coins aur chahiye)
                </div>
                <p className="text-[11.5px] text-rose-200/80">
                  Spin &amp; Coin Game khel kar turant free coins kamayein.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCoinGame}
                className="h-11 px-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 active:scale-95 transition-transform shadow-lg"
              >
                <Gamepad2 className="w-4.5 h-4.5" aria-hidden="true" />
                <span>Coin Earn Karein</span>
              </button>
            </div>
          )}

          {/* Primary Unlock / Extend Button */}
          <button
            type="button"
            onClick={handleUnlockOrExtend}
            disabled={!canAfford}
            className={`w-full h-13 rounded-2xl text-sm sm:text-base font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.985] ${
              canAfford
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 text-slate-950 shadow-[0_12px_30px_rgba(251,191,36,0.3)]'
                : 'bg-white/10 border border-white/15 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Unlock className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            <span>
              {isActive
                ? `Extend +${selectedMinutes}m · ${cost.finalCoins} Coins`
                : `Focus Mode ON Karein · ${cost.finalCoins} Coins`}
            </span>
          </button>

          {/* Subtle Secondary Link to Earn More Coins Anytime */}
          {canAfford && (
            <button
              type="button"
              onClick={onOpenCoinGame}
              className="w-full h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              <span>Aur Coins Kamayein (Game Kholein)</span>
            </button>
          )}
        </section>
      </main>

      {/* Dedicated Full-Screen Focus Mode Admin Panel */}
      <FocusModeAdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
      />
    </div>
  );
};
