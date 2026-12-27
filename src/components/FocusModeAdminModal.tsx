import {
  Check,
  Coins,
  Minus,
  Percent,
  Plus,
  RotateCcw,
  ShieldCheck,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  calculateFocusModeCost,
  DEFAULT_FOCUS_MODE_CONFIG,
  endFocusModeSession,
  FocusModeConfig,
  formatClockTimeWithDay,
  formatCompactCountdown,
  formatMinutesAsHoursAndMinutes,
  saveFocusModeConfig,
  useFocusMode,
} from '../utils/focusModeStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface FocusModeAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADMIN_BAR_KEY = 'admin-panel:focus-mode';
const PREVIEW_MINUTES = [1, 2, 3, 15, 30, 60, 120, 180, 360];

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export const FocusModeAdminModal: React.FC<FocusModeAdminModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { config, state, isActive, remainingMs } = useFocusMode();
  const [draft, setDraft] = useState<FocusModeConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);
  const [endedNotice, setEndedNotice] = useState(false);

  const { headerStyle: adminBarStyle } = useTopBarTheme(ADMIN_BAR_KEY);

  useEffect(() => {
    if (isOpen) {
      setDraft({ ...config });
      setSavedNotice(false);
      setEndedNotice(false);
    }
  }, [isOpen, config]);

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

  const previewRows = useMemo(
    () =>
      PREVIEW_MINUTES.filter(
        (m) => m >= draft.minMinutes && m <= draft.maxMinutes
      ).map((m) => calculateFocusModeCost(m, draft)),
    [draft]
  );

  if (!isOpen) return null;

  const updateField = <K extends keyof FocusModeConfig>(
    key: K,
    value: FocusModeConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    const saved = saveFocusModeConfig(draft);
    setDraft(saved);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_FOCUS_MODE_CONFIG });
    setSavedNotice(false);
  };

  const handleEndActive = () => {
    endFocusModeSession();
    setEndedNotice(true);
    window.setTimeout(() => setEndedNotice(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus Mode Admin Panel"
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
                Focus Mode · Admin Panel
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-300/80 truncate leading-tight mt-0.5">
                Coin Rate, Discount % &amp; Time Scale Rules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <TopBarColorButton
              barKey={ADMIN_BAR_KEY}
              barLabel="Focus Mode Admin Top Bar"
              previewTitle="Focus Mode · Admin Panel"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Focus Mode Admin Panel and Go Back"
              title="Band karein aur back jayein"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-4 sm:py-5">
        <div className="max-w-3xl mx-auto space-y-4 pb-6">
          {/* Live Status Card */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 flex items-center justify-center shrink-0">
                  <Timer className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Live Focus Mode Status
                  </h3>
                  <p className="text-[11px] text-slate-300/80">
                    {isActive
                      ? `Expires: ${formatClockTimeWithDay(state.expiresAtMs)}`
                      : 'Abhi koi active session nahi chal raha hai.'}
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border ${
                  isActive
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-black/60 border-white/15 text-slate-300'
                }`}
              >
                {isActive
                  ? `Active · ${formatCompactCountdown(remainingMs)}`
                  : 'Locked'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-black/60 border border-white/10 rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Focused Today
                </div>
                <div className="text-base font-black text-white mt-0.5 tabular-nums">
                  {formatMinutesAsHoursAndMinutes(state.focusedMinutesToday)}
                </div>
              </div>
              <div className="bg-black/60 border border-white/10 rounded-xl p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sessions Today
                </div>
                <div className="text-base font-black text-amber-300 mt-0.5 tabular-nums">
                  {state.sessionsToday}
                </div>
              </div>
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 col-span-2 sm:col-span-1 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Control
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {endedNotice ? 'Ended!' : 'Lock now'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isActive}
                  onClick={handleEndActive}
                  className="h-9 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 disabled:opacity-35 border border-rose-400/45 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>End</span>
                </button>
              </div>
            </div>
          </section>

          {/* Base Coin Rate */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Coins className="w-4.5 h-4.5 text-amber-300" aria-hidden="true" />
              <h3 className="text-sm font-extrabold text-white">
                1 Minute Ka Base Coin Rate
              </h3>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-black/60 border border-white/15 rounded-xl p-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      'baseCoinsPerMinute',
                      clampInt(draft.baseCoinsPerMinute - 1, 1, 1000)
                    )
                  }
                  aria-label="Decrease base coins per minute"
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={draft.baseCoinsPerMinute}
                  onChange={(e) =>
                    updateField(
                      'baseCoinsPerMinute',
                      clampInt(Number(e.target.value), 1, 1000)
                    )
                  }
                  className="w-20 h-9 text-center bg-transparent text-lg font-black text-amber-300 focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      'baseCoinsPerMinute',
                      clampInt(draft.baseCoinsPerMinute + 1, 1, 1000)
                    )
                  }
                  aria-label="Increase base coins per minute"
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[5, 10, 20, 50].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateField('baseCoinsPerMinute', preset)}
                    className={`h-9 px-3 rounded-xl text-xs font-extrabold border cursor-pointer ${
                      draft.baseCoinsPerMinute === preset
                        ? 'bg-amber-400/25 border-amber-400/70 text-amber-100'
                        : 'bg-black/60 border-white/15 text-slate-300'
                    }`}
                  >
                    {preset} / min
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Discount Rule */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Percent
                className="w-4.5 h-4.5 text-emerald-300"
                aria-hidden="true"
              />
              <h3 className="text-sm font-extrabold text-white">
                Discount % Rule (2 min se {draft.maxMinutes} min tak)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => updateField('discountMode', 'flat-after-1min')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  draft.discountMode === 'flat-after-1min'
                    ? 'bg-amber-400/20 border-amber-400/70 text-white'
                    : 'bg-black/60 border-white/15 text-slate-300'
                }`}
              >
                <div className="text-xs font-extrabold">
                  Flat Discount (2+ min)
                </div>
                <div className="text-[11px] text-slate-300/85 mt-0.5">
                  1 min full rate, 2 se {draft.maxMinutes} min par same{' '}
                  {draft.discountPercent}% minus.
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateField('discountMode', 'progressive-hourly')
                }
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  draft.discountMode === 'progressive-hourly'
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-white'
                    : 'bg-black/60 border-white/15 text-slate-300'
                }`}
              >
                <div className="text-xs font-extrabold">
                  Progressive Hourly Bonus
                </div>
                <div className="text-[11px] text-slate-300/85 mt-0.5">
                  Har extra ghante +{draft.extraDiscountPerHour}% aur chhoot
                  (max {draft.maxDiscountPercent}%).
                </div>
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-200">
                  Main Discount % (0% – 90%)
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[0, 10, 20, 30, 40].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => updateField('discountPercent', pct)}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                        draft.discountPercent === pct
                          ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                          : 'bg-black/60 border-white/15 text-slate-300'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={1}
                  value={draft.discountPercent}
                  onChange={(e) =>
                    updateField('discountPercent', Number(e.target.value))
                  }
                  className="flex-1 accent-emerald-400 cursor-pointer"
                />
                <span className="w-16 text-right text-base font-black text-emerald-300 tabular-nums">
                  -{draft.discountPercent}%
                </span>
              </div>
            </div>

            {draft.discountMode === 'progressive-hourly' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-2">
                  <div className="text-xs font-bold text-slate-200">
                    Extra % Per Hour (0–25%)
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'extraDiscountPerHour',
                          clampInt(draft.extraDiscountPerHour - 1, 0, 25)
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span className="text-base font-black text-white tabular-nums">
                      +{draft.extraDiscountPerHour}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'extraDiscountPerHour',
                          clampInt(draft.extraDiscountPerHour + 1, 0, 25)
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-2">
                  <div className="text-xs font-bold text-slate-200">
                    Max Discount Cap (0–90%)
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'maxDiscountPercent',
                          clampInt(
                            draft.maxDiscountPercent - 5,
                            draft.discountPercent,
                            90
                          )
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span className="text-base font-black text-white tabular-nums">
                      {Math.max(draft.discountPercent, draft.maxDiscountPercent)}
                      %
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'maxDiscountPercent',
                          clampInt(
                            draft.maxDiscountPercent + 5,
                            draft.discountPercent,
                            90
                          )
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Scale Min/Max */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              Time Scale Limit (Minutes)
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  Min Minutes (1–60)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'minMinutes',
                        clampInt(draft.minMinutes - 1, 1, 60)
                      )
                    }
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-base font-black text-white tabular-nums">
                    {draft.minMinutes}m
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'minMinutes',
                        clampInt(draft.minMinutes + 1, 1, 60)
                      )
                    }
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  Max Minutes (60–360)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'maxMinutes',
                        clampInt(
                          draft.maxMinutes - 30,
                          Math.max(draft.minMinutes, 60),
                          360
                        )
                      )
                    }
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-base font-black text-white tabular-nums">
                    {draft.maxMinutes}m
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'maxMinutes',
                        clampInt(draft.maxMinutes + 30, 60, 360)
                      )
                    }
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Live Price Preview Table */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              Live Coin Price Preview Table
            </h3>
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/60">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3 text-right">Raw</th>
                    <th className="py-2.5 px-3 text-right">Off</th>
                    <th className="py-2.5 px-3 text-right">Final Coins</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {previewRows.map((row) => (
                    <tr key={row.minutes}>
                      <td className="py-2 px-3 font-bold text-white whitespace-nowrap">
                        {row.minutes}m ({formatMinutesAsHoursAndMinutes(row.minutes)})
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400">
                        {row.rawCoins}
                      </td>
                      <td className="py-2 px-3 text-right text-emerald-300 font-semibold">
                        {row.discountPercent > 0
                          ? `-${row.discountPercent}%`
                          : '0%'}
                      </td>
                      <td className="py-2 px-3 text-right font-black text-amber-300">
                        {row.finalCoins}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {/* Pinned Footer */}
      <footer className="w-full shrink-0 bg-black border-t border-white/15 px-3 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-11 px-4 rounded-xl bg-[rgba(66,66,66,0.6)] hover:bg-[rgba(86,86,86,0.7)] border border-white/15 text-slate-200 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className={`h-11 px-6 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-all shadow-lg ${
              savedNotice
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <Check className="w-4.5 h-4.5 stroke-[2.5]" aria-hidden="true" />
            <span>{savedNotice ? 'Saved!' : 'Save & Apply'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
