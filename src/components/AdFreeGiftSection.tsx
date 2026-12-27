import {
  CheckCircle2,
  Clock,
  Gift,
  Play,
  ShieldCheck,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  formatDurationLabel,
  formatRemainingAdFree,
  recordGiftRewardedAdWatched,
  useAdFreeGift,
} from '../utils/adFreeGiftStore';
import { AdFreeGiftAdminModal } from './AdFreeGiftAdminModal';
import { useAdminFloatingEnabled } from './FloatingSectionAdminButton';

/**
 * 100% offline animated SVG Gift Box illustration (zero network/external assets).
 */
const AnimatedGiftBoxArtwork: React.FC<{ size?: 'lg' | 'sm' }> = ({
  size = 'lg',
}) => {
  const wrapClass =
    size === 'lg' ? 'w-32 h-32 sm:w-40 sm:h-40' : 'w-16 h-16 sm:w-20 sm:h-20';

  return (
    <div
      className={`relative ${wrapClass} flex items-center justify-center shrink-0 select-none`}
      aria-hidden="true"
    >
      {/* Ambient pulsing glow behind the box */}
      <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-amber-400/55 via-rose-500/45 to-yellow-200/50 blur-xl animate-gift-glow pointer-events-none" />

      {/* Offline CSS sparkles */}
      <span className="absolute -top-1 left-3 text-amber-200 animate-gift-sparkle pointer-events-none">
        <Sparkles className={size === 'lg' ? 'w-6 h-6' : 'w-3.5 h-3.5'} />
      </span>
      <span className="absolute top-3 -right-1 text-yellow-200 animate-gift-sparkle-delay pointer-events-none">
        <Sparkles className={size === 'lg' ? 'w-5 h-5' : 'w-3 h-3'} />
      </span>
      <span className="absolute bottom-2 -left-1 text-rose-200 animate-gift-sparkle-delay pointer-events-none">
        <Sparkles className={size === 'lg' ? 'w-4 h-4' : 'w-2.5 h-2.5'} />
      </span>

      {/* Floating + wiggling vector gift box */}
      <div className="relative w-full h-full animate-gift-float flex items-center justify-center">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.55)] animate-gift-wiggle"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id="giftBodyGrad"
              x1="18"
              y1="52"
              x2="102"
              y2="108"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="50%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
            <linearGradient
              id="giftLidGrad"
              x1="12"
              y1="36"
              x2="108"
              y2="56"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="55%" stopColor="#F43F5E" />
              <stop offset="100%" stopColor="#BE123C" />
            </linearGradient>
            <linearGradient
              id="giftRibbonGrad"
              x1="0"
              y1="0"
              x2="120"
              y2="120"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>

          {/* Ground shadow */}
          <ellipse cx="60" cy="110" rx="34" ry="6" fill="rgba(0,0,0,0.35)" />

          {/* Main Box Body */}
          <rect
            x="22"
            y="54"
            width="76"
            height="52"
            rx="9"
            fill="url(#giftBodyGrad)"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="2"
          />

          {/* Vertical Gold Ribbon on Body */}
          <rect
            x="52"
            y="54"
            width="16"
            height="52"
            fill="url(#giftRibbonGrad)"
          />
          {/* Horizontal Subtle Band */}
          <rect
            x="22"
            y="76"
            width="76"
            height="9"
            fill="url(#giftRibbonGrad)"
            opacity="0.9"
          />

          {/* Inner Lid Shadow */}
          <rect
            x="22"
            y="54"
            width="76"
            height="6"
            fill="rgba(0,0,0,0.22)"
          />

          {/* Top Lid */}
          <rect
            x="14"
            y="38"
            width="92"
            height="20"
            rx="6"
            fill="url(#giftLidGrad)"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="2"
          />

          {/* Ribbon on Lid */}
          <rect
            x="51"
            y="38"
            width="18"
            height="20"
            fill="url(#giftRibbonGrad)"
          />

          {/* Left Bow Loop */}
          <path
            d="M58 38 C48 16, 26 16, 30 30 C33 38, 48 38, 58 38 Z"
            fill="url(#giftRibbonGrad)"
            stroke="#FEF9C3"
            strokeWidth="1.5"
          />
          {/* Right Bow Loop */}
          <path
            d="M62 38 C72 16, 94 16, 90 30 C87 38, 72 38, 62 38 Z"
            fill="url(#giftRibbonGrad)"
            stroke="#FEF9C3"
            strokeWidth="1.5"
          />
          {/* Center Bow Knot */}
          <circle
            cx="60"
            cy="37"
            r="8"
            fill="#FDE047"
            stroke="#B45309"
            strokeWidth="1.5"
          />
          {/* Gloss Highlights */}
          <rect
            x="28"
            y="63"
            width="8"
            height="28"
            rx="4"
            fill="rgba(255,255,255,0.18)"
          />
          <rect
            x="20"
            y="42"
            width="24"
            height="4"
            rx="2"
            fill="rgba(255,255,255,0.28)"
          />
        </svg>
      </div>
    </div>
  );
};

interface DemoAdResult {
  unlockedNow: boolean;
  adsWatchedToday: number;
}

export const AdFreeGiftSection: React.FC = () => {
  const { config, state, isActive, remainingMs } = useAdFreeGift();
  const adminEnabled = useAdminFloatingEnabled();

  const [popupOpen, setPopupOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  // Demo Rewarded Ad state
  const [demoAdOpen, setDemoAdOpen] = useState(false);
  const [demoSecondsLeft, setDemoSecondsLeft] = useState(0);
  const [demoResult, setDemoResult] = useState<DemoAdResult | null>(null);
  const rewardedRecordedRef = useRef(false);

  // Lock body scroll while popup or demo ad is open
  useEffect(() => {
    if (!popupOpen && !demoAdOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (demoAdOpen && demoSecondsLeft === 0) {
          setDemoAdOpen(false);
        } else if (!demoAdOpen && popupOpen) {
          setPopupOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [popupOpen, demoAdOpen, demoSecondsLeft]);

  // Countdown timer for the Demo Rewarded Ad
  useEffect(() => {
    if (!demoAdOpen) return;
    if (demoSecondsLeft <= 0) {
      if (!rewardedRecordedRef.current) {
        rewardedRecordedRef.current = true;
        const result = recordGiftRewardedAdWatched();
        setDemoResult({
          unlockedNow: result.unlockedNow,
          adsWatchedToday: result.state.adsWatchedToday,
        });
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setDemoSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [demoAdOpen, demoSecondsLeft]);

  const startDemoRewardedAd = () => {
    rewardedRecordedRef.current = false;
    setDemoResult(null);
    setDemoSecondsLeft(config.demoAdDurationSec);
    setPopupOpen(false);
    setDemoAdOpen(true);
  };

  const handleCloseDemoAd = () => {
    setDemoAdOpen(false);
    setDemoResult(null);
  };

  const handleWatchAnotherDemoAd = () => {
    rewardedRecordedRef.current = false;
    setDemoResult(null);
    setDemoSecondsLeft(config.demoAdDurationSec);
  };

  const durationSec = Math.max(1, config.demoAdDurationSec);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((durationSec - demoSecondsLeft) / durationSec) * 100))
  );

  // If gift box is disabled in Admin Panel
  if (!config.enabled) {
    if (!adminEnabled) return null;
    return (
      <>
        <div className="w-full pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="h-9 px-4 rounded-xl bg-black/70 border border-dashed border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-black/90"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Gift Hidden (Open Gift Admin)</span>
          </button>
        </div>
        <AdFreeGiftAdminModal
          isOpen={adminOpen}
          onClose={() => setAdminOpen(false)}
        />
      </>
    );
  }

  return (
    <>
      {/* Very Big 100% Offline Animated Gift Icon Card directly below ATTENDANCE */}
      <div className="w-full pt-2 sm:pt-3">
        <button
          type="button"
          onClick={() => setPopupOpen(true)}
          aria-label={`${config.giftBoxTitle} - Open Ad-Free Gift Popup`}
          className={`group relative w-full rounded-3xl border-2 px-4 sm:px-6 py-6 sm:py-8 overflow-hidden flex flex-col items-center justify-center text-center gap-3 cursor-pointer active:scale-[0.985] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shadow-[0_14px_38px_rgba(244,63,94,0.25)] ${
            isActive
              ? 'bg-gradient-to-b from-[#072B1D] via-[#0B3B28] to-[#041A11] border-emerald-400/70'
              : 'bg-gradient-to-b from-[#3A0C1D] via-[#240919] to-[#120612] border-amber-400/65 hover:border-amber-300'
          }`}
        >
          {/* Decorative offline radial shine */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(251,191,36,0.2),transparent_62%)] pointer-events-none"
          />

          {/* Top subtle badge */}
          <span
            className={`relative z-10 px-3 py-1 rounded-full text-[10.5px] sm:text-xs font-extrabold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
              isActive
                ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                : 'bg-amber-400/15 border-amber-400/55 text-amber-200'
            }`}
          >
            {isActive ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ad-Free Active · {formatRemainingAdFree(remainingMs)}</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {state.adsWatchedToday} / {config.requiredAds} Ads ·{' '}
                  {formatDurationLabel(config)}
                </span>
              </>
            )}
          </span>

          {/* Very Big Animated SVG Gift Icon */}
          <div className="relative z-10 py-1 group-hover:scale-105 transition-transform duration-200">
            <AnimatedGiftBoxArtwork size="lg" />
          </div>

          {/* Title & Subtitle */}
          <div className="relative z-10 space-y-1 max-w-md">
            <div className="text-xl sm:text-2xl font-black tracking-wide text-white uppercase drop-shadow">
              {config.giftBoxTitle}
            </div>
            {config.giftBoxSubtitle && (
              <p className="text-xs sm:text-sm font-semibold text-amber-100/90 leading-snug">
                {config.giftBoxSubtitle}
              </p>
            )}
          </div>

          {/* Tap hint */}
          <span className="relative z-10 mt-1 h-9 px-5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-md group-hover:bg-amber-300 transition-colors">
            <Gift className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
            <span>{isActive ? 'View Status' : 'Tap To Open'}</span>
          </span>
        </button>
      </div>

      {/* Gift Reward Popup Modal */}
      {popupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={config.popupTitle}
          className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPopupOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#1F1224] via-[#12131F] to-[#0A0C14] border border-amber-400/50 shadow-[0_24px_70px_rgba(0,0,0,0.8)] overflow-hidden">
            {/* Popup Top Bar */}
            <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
                  <Gift className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200 truncate">
                  Special Gift Offer
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {adminEnabled && (
                  <button
                    type="button"
                    onClick={() => setAdminOpen(true)}
                    className="h-8 px-2.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/55 text-amber-100 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Admin Panel</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPopupOpen(false)}
                  aria-label="Close Gift Popup"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <X className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Popup Body */}
            <div className="px-5 py-5 flex flex-col items-center text-center space-y-4">
              <AnimatedGiftBoxArtwork size="sm" />

              <div className="space-y-2 w-full">
                <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                  {config.popupTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed whitespace-pre-line bg-black/45 border border-white/10 rounded-2xl p-3.5 text-left">
                  {config.popupMessage}
                </p>
              </div>

              {/* Status Summary Strip */}
              <div className="w-full grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-black/55 border border-white/10 p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Progress
                  </div>
                  <div className="text-sm font-black text-white mt-0.5 tabular-nums">
                    {state.adsWatchedToday} / {config.requiredAds} Ads
                  </div>
                </div>
                <div className="rounded-xl bg-black/55 border border-white/10 p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {isActive ? 'Remaining' : 'Reward'}
                  </div>
                  <div
                    className={`text-sm font-black mt-0.5 truncate ${
                      isActive ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {isActive
                      ? formatRemainingAdFree(remainingMs)
                      : formatDurationLabel(config)}
                  </div>
                </div>
              </div>

              {/* Bottom OPEN Button */}
              <button
                type="button"
                onClick={startDemoRewardedAd}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 text-slate-950 text-sm sm:text-base font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(251,191,36,0.35)] cursor-pointer active:scale-[0.985] transition-transform"
              >
                <Play className="w-4.5 h-4.5 fill-slate-950" aria-hidden="true" />
                <span>{config.buttonLabel || 'OPEN'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen 100% Offline Demo Rewarded Video Ad Overlay */}
      {demoAdOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo Rewarded Ad"
          className="fixed inset-0 z-[130] w-screen h-[100dvh] bg-[#04060D] flex flex-col justify-between p-4 sm:p-6 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] text-white select-none"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider">
                DEMO REWARDED AD
              </span>
              <span className="text-xs font-semibold text-slate-300 hidden sm:inline">
                100% Offline Preview
              </span>
            </div>

            {demoSecondsLeft > 0 ? (
              <button
                type="button"
                onClick={handleCloseDemoAd}
                className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Cancel ({demoSecondsLeft}s)
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCloseDemoAd}
                aria-label="Close Demo Rewarded Ad"
                className="w-9 h-9 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Center Animated Video Stage */}
          <div className="max-w-md w-full mx-auto rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#191528] via-[#0E1324] to-[#080B14] p-6 sm:p-8 flex flex-col items-center text-center space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
            {demoSecondsLeft > 0 ? (
              <>
                <div className="relative w-24 h-24 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center animate-gift-glow">
                  <Tv className="w-12 h-12 text-amber-300" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-lg sm:text-xl font-black text-white">
                    Rewarded Video Chal Raha Hai...
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Yeh ek demo rewarded ad preview hai. Complete hone par aapka
                    reward count ho jayega.
                  </p>
                </div>
                <div className="w-full space-y-2">
                  <div className="w-full h-3 rounded-full bg-black/70 border border-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700 ease-linear"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="text-xs font-extrabold text-amber-200 tabular-nums">
                    Reward milne mein {demoSecondsLeft} second baaki...
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center">
                  <CheckCircle2
                    className="w-12 h-12 text-emerald-300"
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-xl font-black text-emerald-200">
                    {demoResult?.unlockedNow
                      ? 'Ad-Free Unlock Ho Gaya!'
                      : '1 Rewarded Ad Complete!'}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {demoResult?.unlockedNow
                      ? `${formatDurationLabel(
                          config
                        )} ke liye banner aur native ads hide ho gaye hain. (Game section ke rules alag rahenge.)`
                      : `Progress: ${
                          demoResult?.adsWatchedToday ?? state.adsWatchedToday
                        } / ${
                          config.requiredAds
                        } ads dekhe gaye. Unlock karne ke liye baaki ad dekhein.`}
                  </p>
                </div>

                <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-1">
                  {!demoResult?.unlockedNow &&
                    (demoResult?.adsWatchedToday ?? state.adsWatchedToday) <
                      config.requiredAds && (
                      <button
                        type="button"
                        onClick={handleWatchAnotherDemoAd}
                        className="flex-1 h-12 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-black uppercase tracking-wider cursor-pointer"
                      >
                        Next Ad Dekhein
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={handleCloseDemoAd}
                    className="flex-1 h-12 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-black uppercase tracking-wider cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Bottom Safe Note */}
          <p className="text-center text-[11px] text-slate-400">
            Demo preview only · Real rewarded video baad mein connect hoga.
          </p>
        </div>
      )}

      {/* Full-Screen Dedicated Gift Admin Panel */}
      <AdFreeGiftAdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
      />
    </>
  );
};
