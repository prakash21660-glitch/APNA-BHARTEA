import {
  Award,
  BookOpen,
  Check,
  ExternalLink,
  GraduationCap,
  Info,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  AdCreativePayload,
  sanitizeExternalAdUrl,
} from '../utils/adSystem';

export const ADMOB_INTERSTITIAL_DURATION_SEC = 30;
export const ADMOB_INTERSTITIAL_CLOSE_AFTER_SEC = 5;

export interface AdMobInterstitialModalProps {
  open: boolean;
  creative: AdCreativePayload | null;
  elapsedSec: number;
  slotId?: string;
  onClose: () => void;
}

interface AdTheme {
  appName: string;
  developer: string;
  rating: string;
  reviews: string;
  category: string;
  downloads: string;
  heroBg: string;
  iconBg: string;
  ctaBg: string;
  tagline: string;
  Icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
}

function getThemeForSlot(slotId: string, creativeId: string): AdTheme {
  const key = `${slotId} ${creativeId}`.toLowerCase();
  if (key.includes('double-click')) {
    return {
      appName: 'ConceptLens Video Prep',
      developer: 'ConceptLens EdTech',
      rating: '4.8',
      reviews: '1.9L+',
      category: 'Education',
      downloads: '10L+',
      heroBg: 'from-[#0B1E40] via-[#123A78] to-[#0A1F3D]',
      iconBg: 'from-sky-400 to-indigo-600',
      ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
      tagline: 'HD Visual Concepts · Offline Notes',
      Icon: BookOpen,
    };
  }
  if (key.includes('attendance')) {
    return {
      appName: 'TopRank Daily Tracker',
      developer: 'TopRank Learning Labs',
      rating: '4.7',
      reviews: '3.2L+',
      category: 'Productivity',
      downloads: '25L+',
      heroBg: 'from-[#082F26] via-[#0B5A47] to-[#072A22]',
      iconBg: 'from-emerald-400 to-teal-600',
      ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
      tagline: 'Daily Streak · Smart Revision Plan',
      Icon: Target,
    };
  }
  if (key.includes('coin-game') || key.includes('game')) {
    return {
      appName: 'BrainMath Quiz Arena',
      developer: 'EduPlay Studios',
      rating: '4.6',
      reviews: '4.1L+',
      category: 'Educational Games',
      downloads: '50L+',
      heroBg: 'from-[#2A1142] via-[#51207A] to-[#1E0F36]',
      iconBg: 'from-amber-400 to-orange-500',
      ctaBg: 'bg-[#0B57D0] hover:bg-[#0842A0]',
      tagline: 'Fast Calculation · Daily Leaderboard',
      Icon: Trophy,
    };
  }
  if (key.includes('post-reader')) {
    return {
      appName: 'FocusNotes — JEE & NEET',
      developer: 'FocusNotes India',
      rating: '4.8',
      reviews: '2.4L+',
      category: 'Education',
      downloads: '15L+',
      heroBg: 'from-[#161E3A] via-[#273873] to-[#0F172A]',
      iconBg: 'from-cyan-400 to-blue-600',
      ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
      tagline: 'Short Revision Cards · Formula Bank',
      Icon: GraduationCap,
    };
  }
  return {
    appName: 'StudySpark Academy',
    developer: 'StudySpark Media',
    rating: '4.7',
    reviews: '1.5L+',
    category: 'Education',
    downloads: '10L+',
    heroBg: 'from-[#13203C] via-[#1C325E] to-[#0C1427]',
    iconBg: 'from-violet-400 to-fuchsia-600',
    ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
    tagline: 'Practice Tests · Instant Solutions',
    Icon: Sparkles,
  };
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const AdMobInterstitialModal: React.FC<AdMobInterstitialModalProps> = ({
  open,
  creative,
  elapsedSec,
  slotId = '',
  onClose,
}) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [ctaClicked, setCtaClicked] = useState(false);

  useEffect(() => {
    if (!open) {
      setInfoOpen(false);
      setCtaClicked(false);
    }
  }, [open]);

  const canClose = elapsedSec >= ADMOB_INTERSTITIAL_CLOSE_AFTER_SEC;
  const remainingCloseSec = Math.max(
    0,
    ADMOB_INTERSTITIAL_CLOSE_AFTER_SEC - elapsedSec
  );
  const remainingTotalSec = Math.max(
    0,
    ADMOB_INTERSTITIAL_DURATION_SEC - elapsedSec
  );
  const progressPct = Math.min(
    100,
    Math.max(0, (elapsedSec / ADMOB_INTERSTITIAL_DURATION_SEC) * 100)
  );
  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const closeRingProgress = Math.min(
    1,
    Math.max(0, elapsedSec / ADMOB_INTERSTITIAL_CLOSE_AFTER_SEC)
  );
  const ringOffset = ringCirc * (1 - closeRingProgress);

  // Support Android/keyboard Escape/Back key only after 5s unlock
  useEffect(() => {
    if (!open || !canClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canClose, onClose, open]);

  if (!open || !creative) return null;

  const isTestAd = creative.id.startsWith('test-ad-');
  const safeHref = sanitizeExternalAdUrl(creative.targetUrl);
  const safeImg = sanitizeExternalAdUrl(creative.imageUrl);
  const theme = getThemeForSlot(slotId || creative.slotId, creative.id);
  const AppIcon = theme.Icon;

  const handlePreviewCtaClick = () => {
    setCtaClicked(true);
    window.setTimeout(() => {
      setCtaClicked(false);
    }, 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Advertisement"
      data-ad-format="interstitial"
      data-ad-slot={slotId || creative.slotId}
      className="fixed inset-0 z-[120] h-[100dvh] w-full bg-[#0A0E17] text-white flex flex-col overflow-hidden select-none app-bar-safe-x"
    >
      {/* Real 30-second top progress bar */}
      <div className="w-full h-1 bg-white/15 shrink-0 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#4285F4] via-[#34A853] to-[#FBBC04] transition-[width] duration-1000 ease-linear"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Top Google AdMob Controls Strip */}
      <header className="w-full px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3 bg-[#101624]/95 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FBBC04] text-[#202124] font-black text-[10px] leading-none tracking-wider uppercase shrink-0">
            Ad
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono-tabular text-[11px] font-bold text-white shrink-0">
            {formatClock(remainingTotalSec)}
          </span>
          {isTestAd && (
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9.5px] font-bold uppercase tracking-wider text-emerald-300 shrink-0">
              Test Ad
            </span>
          )}
          <button
            type="button"
            onClick={() => setInfoOpen((prev) => !prev)}
            aria-label="Why this ad"
            className="w-6 h-6 rounded-full hover:bg-white/10 text-slate-300 hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <Info className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Right: 5s circular countdown lock -> Close (×) icon */}
        <div className="flex items-center gap-2 shrink-0">
          {!canClose ? (
            <div
              aria-label={`Close unlocks in ${remainingCloseSec} seconds`}
              className="inline-flex items-center gap-2"
            >
              <span className="text-[11px] font-semibold text-slate-300">
                Close in {remainingCloseSec}s
              </span>
              <div className="relative w-9 h-9 flex items-center justify-center">
                <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r={ringRadius}
                    fill="rgba(255,255,255,0.08)"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={ringRadius}
                    fill="none"
                    stroke="#FBBC04"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                  />
                </svg>
                <span className="absolute text-[12px] font-black font-mono-tabular text-white">
                  {remainingCloseSec}
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close advertisement"
              className="h-9 px-3 rounded-full bg-white text-[#202124] hover:bg-slate-100 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.45)] cursor-pointer transition-transform active:scale-95"
            >
              <span>Close</span>
              <X className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Main Authentic Google AdMob Full-Screen Ad Showcase */}
      <div className="relative flex-1 min-h-0 w-full overflow-y-auto flex items-center justify-center p-3.5 sm:p-6 landscape:py-2.5 bg-gradient-to-b from-[#0C1220] via-[#111827] to-[#080B12]">
        {/* AdChoices Info Sheet Popover */}
        {infoOpen && (
          <div className="absolute top-3 left-3 sm:left-5 z-20 w-[min(92vw,300px)] rounded-xl bg-white text-[#202124] shadow-2xl border border-slate-200 p-3.5 space-y-2 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#1A73E8] inline-flex items-center gap-1">
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                AdChoices · Google Ads
              </span>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                aria-label="Close ad info"
                className="w-6 h-6 rounded-full hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600">
              {isTestAd
                ? 'Yeh Google AdMob preview mode ka Test Ad hai. Asli app mein Google Play Store release ke baad real verified advertiser yahan show hoga.'
                : 'This ad is served through the configured advertising provider based on app context.'}
            </p>
          </div>
        )}

        <article className="w-full max-w-[440px] rounded-3xl bg-white text-[#202124] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)] border border-white/20 flex flex-col">
          {/* Media Hero Area */}
          {safeImg ? (
            <div className="relative w-full h-[200px] sm:h-[235px] landscape:h-[140px] bg-slate-900 overflow-hidden">
              <img
                src={safeImg}
                alt={creative.title || 'Advertisement'}
                loading="eager"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 text-[10px] font-bold text-white uppercase tracking-wider">
                Sponsored
              </span>
            </div>
          ) : (
            <div
              className={`relative w-full h-[190px] sm:h-[225px] landscape:h-[125px] bg-gradient-to-br ${theme.heroBg} flex flex-col items-center justify-center p-5 overflow-hidden`}
            >
              {/* Soft ambient lighting rings */}
              <div
                aria-hidden="true"
                className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-12 -left-10 w-44 h-44 rounded-full bg-sky-400/20 blur-2xl"
              />

              <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/35 border border-white/15 backdrop-blur-sm">
                <Award className="w-3 h-3 text-amber-300" aria-hidden="true" />
                <span className="text-[10px] font-bold text-white tracking-wide">
                  {isTestAd ? 'Google Play · Test Preview' : 'Featured'}
                </span>
              </div>

              <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-emerald-500/90 text-[9.5px] font-extrabold text-white uppercase tracking-wider">
                FREE
              </span>

              <div
                className={`relative w-16 h-16 sm:w-20 sm:h-20 landscape:w-14 landscape:h-14 rounded-2xl bg-gradient-to-br ${theme.iconBg} shadow-[0_12px_28px_rgba(0,0,0,0.45)] flex items-center justify-center mb-3 landscape:mb-1.5 border border-white/30`}
              >
                <AppIcon className="w-8 h-8 sm:w-10 sm:h-10 landscape:w-7 landscape:h-7 text-white" aria-hidden={true} />
              </div>

              <p className="relative text-sm sm:text-base font-extrabold text-white tracking-tight text-center">
                {isTestAd ? theme.tagline : creative.sponsorLabel || 'Sponsored Offer'}
              </p>
              <span className="relative mt-1 text-[11px] font-medium text-white/75">
                {isTestAd ? `${theme.downloads} downloads · Verified App` : 'Tap below to explore'}
              </span>
            </div>
          )}

          {/* Advertiser Identity + Description + Google Play Style CTA */}
          <div className="p-4 sm:p-5 landscape:p-3.5 space-y-3.5 landscape:space-y-2.5 text-left">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${theme.iconBg} shadow-md flex items-center justify-center shrink-0`}
              >
                <AppIcon className="w-6 h-6 text-white" aria-hidden={true} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="px-1 py-px rounded-[3px] bg-[#FBBC04] text-[#202124] font-black text-[9px] leading-tight shrink-0">
                    Ad
                  </span>
                  <h2 className="text-[15px] sm:text-base font-extrabold text-[#202124] leading-tight truncate">
                    {isTestAd ? theme.appName : creative.title || 'Sponsored'}
                  </h2>
                </div>
                <p className="text-[11.5px] font-medium text-slate-600 truncate mt-0.5">
                  {isTestAd ? theme.developer : creative.sponsorLabel || 'Advertiser'}
                </p>
                {isTestAd && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-700 font-semibold mt-0.5">
                    <span className="inline-flex items-center gap-0.5 text-[#01875F]">
                      {theme.rating}
                      <Star className="w-3 h-3 fill-[#01875F] text-[#01875F]" aria-hidden="true" />
                    </span>
                    <span className="text-slate-400">·</span>
                    <span>{theme.reviews}</span>
                    <span className="text-slate-400">·</span>
                    <span className="truncate">{theme.category}</span>
                  </div>
                )}
              </div>
            </div>

            {creative.subtitle && (
              <p className="text-[12.5px] sm:text-[13px] text-slate-700 leading-relaxed line-clamp-3">
                {creative.subtitle}
              </p>
            )}

            {/* Primary CTA Button */}
            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full h-11 rounded-full ${theme.ctaBg} text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-colors`}
              >
                <span>{creative.ctaLabel || 'Learn More'}</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={handlePreviewCtaClick}
                className={`w-full h-11 rounded-full ${theme.ctaBg} text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.98]`}
              >
                {ctaClicked ? (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                    <span>Preview Click Registered</span>
                  </>
                ) : (
                  <>
                    <span>{creative.ctaLabel || 'Install'}</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            )}

            {ctaClicked && (
              <p className="text-[11px] font-semibold text-emerald-700 text-center bg-emerald-50 border border-emerald-200 rounded-lg py-1.5 px-2.5">
                Preview Mode: Asli ad mein Play Store ya advertiser link yahin khulega.
              </p>
            )}
          </div>
        </article>
      </div>

      {/* Bottom Timing Status Strip */}
      <footer className="w-full px-4 py-2 bg-[#101624]/95 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-300 shrink-0">
        <span className="truncate">
          {canClose
            ? 'Close (×) button khul chuka hai — aap kabhi bhi band kar sakte hain.'
            : `Close button ${remainingCloseSec}s mein khulega · Ad ${remainingTotalSec}s baaki`}
        </span>
        <span className="font-mono-tabular font-bold text-amber-300 shrink-0">
          {Math.min(elapsedSec, ADMOB_INTERSTITIAL_DURATION_SEC)}/
          {ADMOB_INTERSTITIAL_DURATION_SEC}s
        </span>
      </footer>
    </div>
  );
};
