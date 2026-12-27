import {
  Award,
  BookOpen,
  Check,
  ExternalLink,
  GraduationCap,
  Info,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAdFreeGift } from '../utils/adFreeGiftStore';
import { useFocusMode } from '../utils/focusModeStore';
import {
  AdAdapter,
  AdCreativePayload,
  AdOfflineBehavior,
  AdPlacementConfig,
  AdProviderId,
  AdRewardResult,
  AdRuntimeContext,
  AdSlotSize,
  adSystem,
  sanitizeExternalAdUrl,
} from '../utils/adSystem';
import { useNetworkState } from '../utils/network';
import { ENABLE_TEST_ADS, googleAdMobTestAdapter } from '../utils/testAdProvider';

if (ENABLE_TEST_ADS && adSystem.getConfig().activeProvider === 'none') {
  adSystem.registerAdapter(googleAdMobTestAdapter);
  adSystem.setActiveProvider('custom-sponsor');
}

interface AdContextValue {
  isOnline: boolean;
  adsAllowed: boolean;
  activeProvider: AdProviderId;
  runtimeContext: AdRuntimeContext;
  setProvider: (providerId: AdProviderId) => void;
  registerAdapter: (adapter: AdAdapter) => void;
  registerPlacement: (placement: AdPlacementConfig) => void;
  triggerInterstitial: (
    slotId: string,
    overrides?: Partial<AdPlacementConfig>
  ) => Promise<boolean>;
  triggerRewarded: (
    slotId: string,
    overrides?: Partial<AdPlacementConfig>
  ) => Promise<AdRewardResult>;
}

const AdSystemContext = createContext<AdContextValue | null>(null);

interface AdSystemProviderProps {
  lowDataMode?: boolean;
  children: React.ReactNode;
}

export const AdSystemProvider: React.FC<AdSystemProviderProps> = ({
  lowDataMode = false,
  children,
}) => {
  const { isOnline, isWeakConnection } = useNetworkState();
  const [, setVersion] = useState(0);

  useEffect(() => {
    return adSystem.subscribe(() => {
      setVersion((v) => v + 1);
    });
  }, []);

  const runtimeContext = useMemo<AdRuntimeContext>(
    () => ({
      isOnline,
      lowDataMode,
      isWeakConnection,
    }),
    [isOnline, lowDataMode, isWeakConnection]
  );

  // Automatically initialize active ad provider ONLY when internet is available
  useEffect(() => {
    if (!isOnline) return;
    adSystem.initializeForNetwork(runtimeContext).catch(() => {});
  }, [isOnline, runtimeContext]);

  const setProvider = useCallback((providerId: AdProviderId) => {
    adSystem.setActiveProvider(providerId);
  }, []);

  const registerAdapter = useCallback((adapter: AdAdapter) => {
    adSystem.registerAdapter(adapter);
  }, []);

  const registerPlacement = useCallback((placement: AdPlacementConfig) => {
    adSystem.registerPlacement(placement);
  }, []);

  const triggerInterstitial = useCallback(
    (slotId: string, overrides?: Partial<AdPlacementConfig>) => {
      return adSystem.showInterstitial(slotId, runtimeContext, overrides);
    },
    [runtimeContext]
  );

  const triggerRewarded = useCallback(
    (slotId: string, overrides?: Partial<AdPlacementConfig>) => {
      return adSystem.showRewarded(slotId, runtimeContext, overrides);
    },
    [runtimeContext]
  );

  const config = adSystem.getConfig();
  const adsAllowed =
    isOnline && config.enabled && config.activeProvider !== 'none';

  const value = useMemo<AdContextValue>(
    () => ({
      isOnline,
      adsAllowed,
      activeProvider: config.activeProvider,
      runtimeContext,
      setProvider,
      registerAdapter,
      registerPlacement,
      triggerInterstitial,
      triggerRewarded,
    }),
    [
      isOnline,
      adsAllowed,
      config.activeProvider,
      runtimeContext,
      setProvider,
      registerAdapter,
      registerPlacement,
      triggerInterstitial,
      triggerRewarded,
    ]
  );

  return (
    <AdSystemContext.Provider value={value}>
      {children}
    </AdSystemContext.Provider>
  );
};

export function useAdSystem(): AdContextValue {
  const ctx = useContext(AdSystemContext);
  if (ctx) return ctx;
  const offlineFallback: AdRuntimeContext = {
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : false,
    lowDataMode: false,
    isWeakConnection: false,
  };
  return {
    isOnline: offlineFallback.isOnline,
    adsAllowed: false,
    activeProvider: 'none',
    runtimeContext: offlineFallback,
    setProvider: (id) => adSystem.setActiveProvider(id),
    registerAdapter: (adapter) => adSystem.registerAdapter(adapter),
    registerPlacement: (placement) => adSystem.registerPlacement(placement),
    triggerInterstitial: (slotId, overrides) =>
      adSystem.showInterstitial(slotId, offlineFallback, overrides),
    triggerRewarded: (slotId, overrides) =>
      adSystem.showRewarded(slotId, offlineFallback, overrides),
  };
}

const SLOT_SIZE_CLASSES: Record<AdSlotSize, string> = {
  compact: 'min-h-[56px]',
  standard: 'min-h-[80px]',
  large: 'min-h-[112px]',
  card: 'min-h-[132px]',
};

export interface AdSlotProps {
  slotId: string;
  format?: 'banner' | 'inline';
  size?: AdSlotSize;
  offlineBehavior?: AdOfflineBehavior;
  enabled?: boolean;
  className?: string;
  adUnitIds?: AdPlacementConfig['adUnitIds'];
}

/**
 * Drop-in placement container for any future screen.
 * - Offline (or no active provider yet): renders a silent dark-colored blank surface (or collapses).
 * - Online (when an adapter/creative is active): loads and displays automatically.
 */
export const AdSlot: React.FC<AdSlotProps> = ({
  slotId,
  format = 'banner',
  size = 'standard',
  offlineBehavior = 'dark-blank',
  enabled = true,
  className = '',
  adUnitIds,
}) => {
  const { isOnline, activeProvider, runtimeContext } = useAdSystem();
  const { isActive: isAdFreeActive } = useAdFreeGift();
  const { isActive: isFocusModeActive } = useFocusMode();
  const isCoinGameSlot = slotId.toLowerCase().includes('coin-game');
  const hiddenByAdFree =
    !isCoinGameSlot && (isAdFreeActive || isFocusModeActive);
  const [creative, setCreative] = useState<AdCreativePayload | null>(null);

  useEffect(() => {
    if (!enabled || hiddenByAdFree || !isOnline || activeProvider === 'none') {
      setCreative(null);
      adSystem.destroySlot(slotId);
      return;
    }

    let cancelled = false;
    adSystem
      .loadSlotCreative(slotId, runtimeContext, {
        format,
        size,
        offlineBehavior,
        enabled,
        adUnitIds,
      })
      .then((result) => {
        if (!cancelled) {
          setCreative(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCreative(null);
        }
      });

    return () => {
      cancelled = true;
      adSystem.destroySlot(slotId);
    };
  }, [
    slotId,
    format,
    size,
    offlineBehavior,
    enabled,
    hiddenByAdFree,
    isOnline,
    activeProvider,
    runtimeContext,
    adUnitIds,
  ]);

  if (!enabled || hiddenByAdFree) {
    return null;
  }

  const sizeClass = SLOT_SIZE_CLASSES[size];

  // Offline or blank state: render silent dark-colored blank area (or collapse if opted in)
  if (!isOnline || !creative) {
    if (offlineBehavior === 'collapse') {
      return null;
    }
    return (
      <div
        aria-hidden="true"
        data-ad-slot={slotId}
        data-ad-state={isOnline ? 'idle-blank' : 'offline-blank'}
        className={`w-full ${sizeClass} rounded-2xl bg-[#070B14] border border-white/[0.04] ${className}`}
      />
    );
  }

  const safeHref = sanitizeExternalAdUrl(creative.targetUrl);
  const safeImg = sanitizeExternalAdUrl(creative.imageUrl);

  const cardInner = (
    <div className="w-full h-full flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        {safeImg && (
          <img
            src={safeImg}
            alt={creative.title || 'Sponsored'}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-xl object-cover bg-[#050811] shrink-0"
          />
        )}
        <div className="min-w-0">
          {creative.sponsorLabel && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300/80">
              {creative.sponsorLabel}
            </div>
          )}
          {creative.title && (
            <div className="text-sm font-bold text-white truncate">
              {creative.title}
            </div>
          )}
          {creative.subtitle && (
            <div className="text-xs text-slate-300/85 line-clamp-2 mt-0.5">
              {creative.subtitle}
            </div>
          )}
        </div>
      </div>

      {creative.ctaLabel && (
        <span className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0">
          {creative.ctaLabel}
        </span>
      )}
    </div>
  );

  if (safeHref) {
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        data-ad-slot={slotId}
        data-ad-state="online-active"
        className={`block w-full ${sizeClass} rounded-2xl bg-[#0B1120] hover:bg-[#10182E] border border-white/10 transition-colors overflow-hidden ${className}`}
      >
        {cardInner}
      </a>
    );
  }

  return (
    <div
      data-ad-slot={slotId}
      data-ad-state="online-active"
      className={`w-full ${sizeClass} rounded-2xl bg-[#0B1120] border border-white/10 overflow-hidden ${className}`}
    >
      {cardInner}
    </div>
  );
};

export interface NativeBannerAd300x250Props {
  slotId: string;
  variantIndex?: number;
  enabled?: boolean;
  className?: string;
  adUnitIds?: AdPlacementConfig['adUnitIds'];
}

/**
 * Google AdMob-compliant 300x250 Native / Medium Rectangle banner unit.
 * - Offline or unfilled: renders a clean silent blank 300x250 space (CLS = 0, no house promo ads).
 * - Online when Google/active ad provider supplies a creative: displays the live ad with "Advertisement" label above.
 * - Provides generous separation padding around neighboring feed items to prevent accidental clicks.
 */
function getNativeTheme(slotId: string, creativeId: string) {
  const key = `${slotId} ${creativeId}`.toLowerCase();
  if (key.includes('coin-game') || key.includes('top-300x250')) {
    return {
      heroBg: 'from-[#2A1142] via-[#51207A] to-[#1E0F36]',
      iconBg: 'from-amber-400 to-orange-500',
      ctaBg: 'bg-[#0B57D0] hover:bg-[#0842A0]',
      rating: '4.6',
      tag: 'Educational Games',
      Icon: Trophy,
    };
  }
  if (key.includes('post-2')) {
    return {
      heroBg: 'from-[#0B1E40] via-[#123A78] to-[#0A1F3D]',
      iconBg: 'from-sky-400 to-indigo-600',
      ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
      rating: '4.8',
      tag: 'Video Prep',
      Icon: BookOpen,
    };
  }
  if (key.includes('post-3')) {
    return {
      heroBg: 'from-[#082F26] via-[#0B5A47] to-[#072A22]',
      iconBg: 'from-emerald-400 to-teal-600',
      ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
      rating: '4.7',
      tag: 'Mock Tests',
      Icon: Award,
    };
  }
  if (key.includes('post-4')) {
    return {
      heroBg: 'from-[#1F163B] via-[#3A2875] to-[#16102B]',
      iconBg: 'from-violet-400 to-fuchsia-600',
      ctaBg: 'bg-[#0B57D0] hover:bg-[#0842A0]',
      rating: '4.7',
      tag: 'Daily Quiz',
      Icon: Sparkles,
    };
  }
  return {
    heroBg: 'from-[#161E3A] via-[#273873] to-[#0F172A]',
    iconBg: 'from-cyan-400 to-blue-600',
    ctaBg: 'bg-[#01875F] hover:bg-[#017350]',
    rating: '4.8',
    tag: 'Education',
    Icon: GraduationCap,
  };
}

export const GoogleAdMobNative300x250Card: React.FC<{
  payload: AdCreativePayload;
}> = ({ payload }) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [ctaClicked, setCtaClicked] = useState(false);
  const theme = getNativeTheme(payload.slotId, payload.id);
  const AppIcon = theme.Icon;

  const handleCta = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCtaClicked(true);
    window.setTimeout(() => setCtaClicked(false), 1800);
  };

  return (
    <div className="relative w-full h-full bg-white text-[#202124] flex flex-col justify-between overflow-hidden select-none text-left">
      {/* Mini AdChoices Info Overlay */}
      {infoOpen && (
        <div className="absolute inset-0 z-20 bg-white/98 p-3.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#1A73E8] inline-flex items-center gap-1">
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                AdChoices · Google Ads
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setInfoOpen(false);
                }}
                aria-label="Close ad info"
                className="w-6 h-6 rounded-full hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Yeh 300×250 Google AdMob Native format ka Test Ad preview hai. Play Store par real verified ad yahin load hoga.
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInfoOpen(false);
            }}
            className="w-full h-8 rounded-full bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
          >
            Back to Ad
          </button>
        </div>
      )}

      {/* Media Header */}
      <div
        className={`relative w-full h-[106px] bg-gradient-to-br ${theme.heroBg} flex items-center justify-center px-3 overflow-hidden shrink-0`}
      >
        <div
          aria-hidden="true"
          className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/15 blur-xl"
        />
        <span className="absolute top-2 left-2 px-1.5 py-[2px] rounded-[3px] bg-[#FBBC04] text-[#202124] font-black text-[9px] leading-none uppercase tracking-wider">
          Ad
        </span>
        <span className="absolute top-2 left-9 px-1.5 py-[2px] rounded-[3px] bg-black/45 text-emerald-200 font-bold text-[8.5px] leading-none uppercase tracking-wider border border-white/15">
          Test Ad
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setInfoOpen(true);
          }}
          aria-label="Why this ad"
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/35 hover:bg-black/55 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <Info className="w-3 h-3" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2.5">
          <div
            className={`w-11 h-11 rounded-xl bg-gradient-to-br ${theme.iconBg} border border-white/30 shadow-lg flex items-center justify-center shrink-0`}
          >
            <AppIcon className="w-5.5 h-5.5 text-white" aria-hidden={true} />
          </div>
          <div className="min-w-0 text-left">
            <span className="inline-block px-1.5 py-[1px] rounded bg-emerald-500 text-white text-[8.5px] font-extrabold uppercase tracking-wider">
              FREE
            </span>
            <p className="text-[11px] font-bold text-white leading-tight mt-0.5 truncate max-w-[175px]">
              {theme.tag} · Google Play
            </p>
          </div>
        </div>
      </div>

      {/* Advertiser Details + CTA */}
      <div className="flex-1 min-h-0 px-3 py-2.5 flex flex-col justify-between">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-extrabold text-[#202124] leading-tight truncate">
              {payload.title}
            </h4>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#01875F] shrink-0">
              {theme.rating}
              <Star className="w-2.5 h-2.5 fill-[#01875F] text-[#01875F]" aria-hidden="true" />
            </span>
          </div>
          {payload.sponsorLabel && (
            <p className="text-[10px] font-semibold text-slate-500 truncate">
              {payload.sponsorLabel}
            </p>
          )}
          {payload.subtitle && (
            <p className="text-[10.5px] text-slate-700 leading-snug line-clamp-2 pt-0.5">
              {payload.subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleCta}
          className={`w-full h-8 mt-1.5 rounded-full ${theme.ctaBg} text-white text-[11px] font-extrabold tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-transform active:scale-[0.98]`}
        >
          {ctaClicked ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
              <span>Preview Click OK</span>
            </>
          ) : (
            <>
              <span>{payload.ctaLabel || 'Install'}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export const GoogleAdMobNative360x150Card: React.FC<{
  payload: AdCreativePayload;
}> = ({ payload }) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [ctaClicked, setCtaClicked] = useState(false);
  const theme = getNativeTheme(payload.slotId, payload.id);
  const AppIcon = theme.Icon;

  const handleCta = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCtaClicked(true);
    window.setTimeout(() => setCtaClicked(false), 1800);
  };

  return (
    <div className="relative w-full h-full bg-white text-[#202124] flex flex-col justify-between p-2.5 overflow-hidden select-none text-left">
      {/* Mini AdChoices Info Overlay */}
      {infoOpen && (
        <div className="absolute inset-0 z-20 bg-white/98 p-2.5 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#1A73E8] inline-flex items-center gap-1">
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                AdChoices · Google Ads
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setInfoOpen(false);
                }}
                aria-label="Close ad info"
                className="w-6 h-6 rounded-full hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[10.5px] text-slate-600 leading-snug">
              Yeh 360×150 Google AdMob Native / Inline Adaptive format ka Demo Test Ad hai. Play Store release par real verified ad yahin load hoga.
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInfoOpen(false);
            }}
            className="w-full h-7 rounded-full bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
          >
            Back to Ad
          </button>
        </div>
      )}

      {/* Top Row: Ad + Test Ad Badges & AdChoices Info */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="px-1.5 py-[2px] rounded-[3px] bg-[#FBBC04] text-[#202124] font-black text-[9px] leading-none uppercase tracking-wider shrink-0">
            Ad
          </span>
          <span className="px-1.5 py-[2px] rounded-[3px] bg-slate-900 text-emerald-300 font-bold text-[8.5px] leading-none uppercase tracking-wider shrink-0">
            Test Ad
          </span>
          {payload.sponsorLabel && (
            <span className="text-[10px] font-semibold text-slate-500 truncate">
              {payload.sponsorLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setInfoOpen(true);
          }}
          aria-label="Why this ad"
          className="w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
        >
          <Info className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      {/* Middle Row: Compact App Icon + Ad Copy */}
      <div className="flex items-center gap-2.5 min-w-0 my-auto py-1">
        <div
          className={`w-12 h-12 rounded-xl bg-gradient-to-br ${theme.iconBg} border border-black/10 shadow-sm flex items-center justify-center shrink-0`}
        >
          <AppIcon className="w-6 h-6 text-white" aria-hidden={true} />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-extrabold text-[#202124] leading-tight truncate">
              {payload.title}
            </h4>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#01875F] shrink-0">
              {theme.rating}
              <Star className="w-2.5 h-2.5 fill-[#01875F] text-[#01875F]" aria-hidden="true" />
            </span>
          </div>
          {payload.subtitle && (
            <p className="text-[10.5px] text-slate-600 leading-snug line-clamp-2">
              {payload.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Row: Non-full-card Clickable Pill CTA */}
      <button
        type="button"
        onClick={handleCta}
        className={`w-full h-8 rounded-full ${theme.ctaBg} text-white text-[11px] font-extrabold tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-transform active:scale-[0.98] shrink-0`}
      >
        {ctaClicked ? (
          <>
            <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
            <span>Preview Click OK</span>
          </>
        ) : (
          <>
            <span>{payload.ctaLabel || 'Install'}</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </>
        )}
      </button>
    </div>
  );
};

export const NativeBannerAd300x250: React.FC<NativeBannerAd300x250Props> = ({
  slotId,
  enabled = true,
  className = '',
  adUnitIds,
}) => {
  const { isOnline, activeProvider, runtimeContext } = useAdSystem();
  const { isActive: isAdFreeActive } = useAdFreeGift();
  const { isActive: isFocusModeActive } = useFocusMode();
  const isCoinGameSlot = slotId.toLowerCase().includes('coin-game');
  const hiddenByAdFree =
    !isCoinGameSlot && (isAdFreeActive || isFocusModeActive);
  const [creative, setCreative] = useState<AdCreativePayload | null>(null);

  useEffect(() => {
    if (!enabled || hiddenByAdFree || !isOnline || activeProvider === 'none') {
      setCreative(null);
      adSystem.destroySlot(slotId);
      return;
    }

    let cancelled = false;
    adSystem
      .loadSlotCreative(slotId, runtimeContext, {
        format: 'inline',
        size: 'card',
        offlineBehavior: 'dark-blank',
        enabled,
        adUnitIds,
      })
      .then((result) => {
        if (!cancelled) {
          setCreative(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCreative(null);
        }
      });

    return () => {
      cancelled = true;
      adSystem.destroySlot(slotId);
    };
  }, [
    slotId,
    enabled,
    hiddenByAdFree,
    isOnline,
    activeProvider,
    runtimeContext,
    adUnitIds,
  ]);

  if (!enabled || hiddenByAdFree) {
    return null;
  }

  const hasLiveAd = isOnline && Boolean(creative);

  const renderLiveCreative = (payload: AdCreativePayload) => {
    const safeHref = sanitizeExternalAdUrl(payload.targetUrl);
    const safeImg = sanitizeExternalAdUrl(payload.imageUrl);
    const isTestAd = payload.id.startsWith('test-ad-');

    if (isTestAd && !safeImg && !safeHref) {
      return <GoogleAdMobNative300x250Card payload={payload} />;
    }

    const body = (
      <div className="w-full h-full flex flex-col justify-between p-4 bg-[#0B1120] text-left">
        <div className="space-y-2.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider shrink-0 border bg-amber-400/20 border-amber-300/45 text-amber-300">
              AD
            </span>
            {payload.sponsorLabel && (
              <span className="text-[10.5px] font-semibold text-slate-300 truncate">
                {payload.sponsorLabel}
              </span>
            )}
          </div>

          {safeImg && (
            <div className="w-full h-[96px] rounded-lg overflow-hidden bg-[#060913] border border-white/10">
              <img
                src={safeImg}
                alt={payload.title || 'Sponsored content'}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {payload.title && (
            <h4 className="text-[14px] font-bold text-white leading-snug line-clamp-2">
              {payload.title}
            </h4>
          )}
          {payload.subtitle && (
            <p className="text-[11px] text-slate-300/90 leading-relaxed line-clamp-2">
              {payload.subtitle}
            </p>
          )}
        </div>

        {payload.ctaLabel && (
          <div className="pt-2">
            <span className="w-full h-8 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5">
              <span>{payload.ctaLabel}</span>
              {safeHref && <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />}
            </span>
          </div>
        )}
      </div>
    );

    if (safeHref) {
      return (
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400"
        >
          {body}
        </a>
      );
    }
    return body;
  };

  return (
    <aside
      aria-label={hasLiveAd ? 'Advertisement' : undefined}
      aria-hidden={!hasLiveAd ? true : undefined}
      className={`col-span-full w-full my-3 sm:my-4 py-6 px-3 bg-[#04060C] border-y border-white/[0.06] flex flex-col items-center justify-center [overflow-anchor:none] ${className}`}
    >
      {/* Reserved label slot (prevents layout shift when Google loads an ad) */}
      <div className="w-[300px] h-4 mb-2 flex items-center justify-center select-none">
        {hasLiveAd && (
          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400">
            Advertisement
          </span>
        )}
      </div>

      {/* Exact Standard 300x250 Medium Rectangle / Native Ad Container */}
      <div
        data-ad-slot={slotId}
        data-ad-format="native"
        data-ad-size="300x250"
        data-ad-state={
          !isOnline ? 'offline-blank' : creative ? 'online-active' : 'awaiting-google-ad'
        }
        className={`relative w-[300px] h-[250px] shrink-0 rounded-xl overflow-hidden bg-[#0A0F1B] ${
          hasLiveAd
            ? 'border border-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.55)]'
            : 'border border-white/[0.04]'
        }`}
      >
        {hasLiveAd && creative ? renderLiveCreative(creative) : null}
      </div>
    </aside>
  );
};

