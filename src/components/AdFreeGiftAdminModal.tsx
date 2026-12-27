import {
  Check,
  Clock,
  Gift,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  AdFreeGiftConfig,
  clearAdFreeGiftProgress,
  DEFAULT_AD_FREE_GIFT_CONFIG,
  formatDurationLabel,
  formatRemainingAdFree,
  saveAdFreeGiftConfig,
  useAdFreeGift,
} from '../utils/adFreeGiftStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface AdFreeGiftAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADMIN_BAR_KEY = 'admin-panel:ad-free-gift';

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export const AdFreeGiftAdminModal: React.FC<AdFreeGiftAdminModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { config, state, isActive, remainingMs } = useAdFreeGift();
  const [draft, setDraft] = useState<AdFreeGiftConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const { headerStyle: adminBarStyle } = useTopBarTheme(ADMIN_BAR_KEY);

  useEffect(() => {
    if (isOpen) {
      setDraft({ ...config });
      setSavedNotice(false);
      setResetNotice(false);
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

  if (!isOpen) return null;

  const updateField = <K extends keyof AdFreeGiftConfig>(
    key: K,
    value: AdFreeGiftConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    const saved = saveAdFreeGiftConfig(draft);
    setDraft(saved);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_AD_FREE_GIFT_CONFIG });
    setSavedNotice(false);
  };

  const handleResetProgress = () => {
    clearAdFreeGiftProgress();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gift Reward Admin Panel"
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
                Gift Reward · Admin Panel
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-300/80 truncate leading-tight mt-0.5">
                Ad-Free Popup, Duration &amp; Rewarded Ad Rules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <TopBarColorButton
              barKey={ADMIN_BAR_KEY}
              barLabel="Gift Reward Admin Top Bar"
              previewTitle="Gift Reward · Admin Panel"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Gift Admin Panel and Go Back"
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
                <span className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Aaj Ka Live Status
                  </h3>
                  <p className="text-[11px] text-slate-300/80">
                    Game section ke ad rules par iska koi asar nahi padega.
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
                  ? `Active · ${formatRemainingAdFree(remainingMs)}`
                  : 'Inactive'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-black/60 border border-white/10 rounded-xl p-3">
                <div className="text-[10.5px] text-slate-400 uppercase font-bold tracking-wider">
                  Watched Today
                </div>
                <div className="text-lg font-black text-white mt-0.5 tabular-nums">
                  {state.adsWatchedToday} / {draft.requiredAds}
                </div>
              </div>
              <div className="bg-black/60 border border-white/10 rounded-xl p-3">
                <div className="text-[10.5px] text-slate-400 uppercase font-bold tracking-wider">
                  Ad-Free Target
                </div>
                <div className="text-sm font-extrabold text-amber-300 mt-1 truncate">
                  {formatDurationLabel(draft)}
                </div>
              </div>
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 col-span-2 sm:col-span-1 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10.5px] text-slate-400 uppercase font-bold tracking-wider">
                    Reset
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {resetNotice ? 'Cleared!' : 'Clear unlock'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="h-9 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 transition-transform"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </section>

          {/* Visibility Toggle Card */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white">
                  Screen 1025 Gift Box Show / Hide
                </h3>
                <p className="text-[11.5px] text-slate-300/80">
                  Off karne par gift icon students ko nahi dikhega.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              onClick={() => updateField('enabled', !draft.enabled)}
              className={`h-9 px-4 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer shrink-0 ${
                draft.enabled
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                  : 'bg-black/60 border-white/20 text-slate-300'
              }`}
            >
              {draft.enabled ? 'ON' : 'OFF'}
            </button>
          </section>

          {/* Gift Box Labels */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              Gift Box Text (Screen 1025)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-200">
                  Gift Box Title
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.giftBoxTitle}
                  onChange={(e) => updateField('giftBoxTitle', e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                  placeholder="SPECIAL GIFT"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-200">
                  Gift Box Subtitle
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.giftBoxSubtitle}
                  onChange={(e) =>
                    updateField('giftBoxSubtitle', e.target.value)
                  }
                  className="w-full h-11 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                  placeholder="Ad-Free Padhai Unlock Karein"
                />
              </label>
            </div>
          </section>

          {/* Popup Content Card */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              Popup Message &amp; Button Settings
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-200">
                  Popup Title
                </span>
                <input
                  type="text"
                  maxLength={60}
                  value={draft.popupTitle}
                  onChange={(e) => updateField('popupTitle', e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                  placeholder="Ad-Free Gift Reward!"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-200">
                  Button Label
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={draft.buttonLabel}
                  onChange={(e) => updateField('buttonLabel', e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-black/60 border border-white/15 text-sm font-bold text-amber-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                  placeholder="OPEN"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-200">
                Popup Information / Message
              </span>
              <textarea
                rows={4}
                maxLength={500}
                value={draft.popupMessage}
                onChange={(e) => updateField('popupMessage', e.target.value)}
                className="w-full p-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white leading-relaxed placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70 resize-y"
                placeholder="Yahan students ko dikhne wali information likhein..."
              />
              <span className="block text-right text-[10.5px] text-slate-400 tabular-nums">
                {draft.popupMessage.length} / 500
              </span>
            </label>
          </section>

          {/* Reward Duration & Rules Card */}
          <section className="bg-[rgba(66,66,66,0.6)] border border-white/10 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4.5 h-4.5 text-amber-300" aria-hidden="true" />
              <h3 className="text-sm font-extrabold text-white">
                Ad-Free Duration &amp; Rewarded Ad Rules
              </h3>
            </div>

            {/* Mode Selector */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => updateField('durationMode', 'hours')}
                className={`h-11 rounded-xl border text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
                  draft.durationMode === 'hours'
                    ? 'bg-amber-400/20 border-amber-400/70 text-amber-100'
                    : 'bg-black/60 border-white/15 text-slate-300 hover:bg-black/80'
                }`}
              >
                Custom Ghante (Hours)
              </button>
              <button
                type="button"
                onClick={() => updateField('durationMode', 'full-day')}
                className={`h-11 rounded-xl border text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
                  draft.durationMode === 'full-day'
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100'
                    : 'bg-black/60 border-white/15 text-slate-300 hover:bg-black/80'
                }`}
              >
                Aaj Poora Din (Midnight)
              </button>
            </div>

            {/* Steppers */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Duration Hours */}
              <div
                className={`bg-black/60 border border-white/10 rounded-xl p-3 space-y-2 ${
                  draft.durationMode === 'full-day' ? 'opacity-45' : ''
                }`}
              >
                <div className="text-xs font-bold text-slate-200">
                  Kitne Ghante (1–48)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={draft.durationMode === 'full-day'}
                    onClick={() =>
                      updateField(
                        'durationHours',
                        clampInt(draft.durationHours - 1, 1, 48)
                      )
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease duration hours"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-lg font-black text-white tabular-nums">
                    {draft.durationHours}h
                  </span>
                  <button
                    type="button"
                    disabled={draft.durationMode === 'full-day'}
                    onClick={() =>
                      updateField(
                        'durationHours',
                        clampInt(draft.durationHours + 1, 1, 48)
                      )
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label="Increase duration hours"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Required Ads Count */}
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  Rewarded Ads (1–20)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'requiredAds',
                        clampInt(draft.requiredAds - 1, 1, 20)
                      )
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease required ads"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-lg font-black text-white tabular-nums">
                    {draft.requiredAds}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'requiredAds',
                        clampInt(draft.requiredAds + 1, 1, 20)
                      )
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Increase required ads"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Demo Ad Duration */}
              <div className="bg-black/60 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  Demo Ad Time (5–30s)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'demoAdDurationSec',
                        clampInt(draft.demoAdDurationSec - 1, 5, 30)
                      )
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease demo ad duration"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-lg font-black text-white tabular-nums">
                    {draft.demoAdDurationSec}s
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'demoAdDurationSec',
                        clampInt(draft.demoAdDurationSec + 1, 5, 30)
                      )
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Increase demo ad duration"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Pinned Bottom Action Footer */}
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
