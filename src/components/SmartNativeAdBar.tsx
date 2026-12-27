import { ExternalLink, Info, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  AdCreativePayload,
  adSystem,
  sanitizeExternalAdUrl,
} from '../utils/adSystem';
import {
  getSmartNativeAdConfig,
  resolveSmartNativeAdHeight,
  SmartNativeAdPlacementConfig,
} from '../utils/smartNativeAdConfig';
import { useAdSystem } from './AdSlot';
import { useAdFreeGift } from '../utils/adFreeGiftStore';
import { useFocusMode } from '../utils/focusModeStore';

function readAvailableWindowWidth(): number {
  if (typeof window === 'undefined') return 390;
  return window.visualViewport?.width || window.innerWidth || 390;
}

export interface SmartNativeAdBarProps {
  placementId: string;
  configOverride?: Partial<SmartNativeAdPlacementConfig>;
  className?: string;
}

/**
 * Reusable, fixed, zero-CLS Smart Native Ad Bar.
 * Must ALWAYS be rendered OUTSIDE scrollable content containers inside a flex-col viewport shell
 * so scrolling content never overlaps or moves behind the reserved ad area.
 *
 * - Demo Mode (`mode: 'demo'`): Renders an unmistakable non-clickable DEMO AD preview card.
 * - Real Mode (`mode: 'real'`): Loads real provider creative when online; stays silently blank while
 *   loading, offline, or unfilled — keeping the exact reserved height unchanged.
 */
export const SmartNativeAdBar: React.FC<SmartNativeAdBarProps> = ({
  placementId,
  configOverride,
  className = '',
}) => {
  const baseConfig = getSmartNativeAdConfig(placementId);
  const config: SmartNativeAdPlacementConfig | null = baseConfig
    ? { ...baseConfig, ...configOverride }
    : null;

  const [windowWidth, setWindowWidth] = useState<number>(() =>
    readAvailableWindowWidth()
  );
  const { isOnline, activeProvider, runtimeContext } = useAdSystem();
  const { isActive: isAdFreeActive } = useAdFreeGift();
  const { isActive: isFocusModeActive } = useFocusMode();
  const [creative, setCreative] = useState<AdCreativePayload | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setWindowWidth(readAvailableWindowWidth());
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      vv?.removeEventListener('resize', handleResize);
    };
  }, []);

  const enabled = Boolean(config?.enabled);
  const isRealMode = config?.mode === 'real';
  const isAlwaysOnPlacement =
    config?.id === 'coin-game-top' ||
    config?.id === 'attendance-google-form-bottom';
  const hiddenByAdFree =
    !isAlwaysOnPlacement && (isAdFreeActive || isFocusModeActive);

  useEffect(() => {
    if (!config || !enabled || !isRealMode || hiddenByAdFree) {
      setCreative(null);
      if (config && hiddenByAdFree) {
        adSystem.destroySlot(config.id);
      }
      return;
    }
    if (!isOnline || activeProvider === 'none') {
      setCreative(null);
      adSystem.destroySlot(config.id);
      return;
    }

    let cancelled = false;
    adSystem
      .loadSlotCreative(config.id, runtimeContext, {
        format: 'inline',
        size: 'card',
        offlineBehavior: 'dark-blank',
        enabled: true,
        adUnitIds: config.adUnitIds,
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
      adSystem.destroySlot(config.id);
    };
  }, [
    config?.id,
    config?.adUnitIds,
    enabled,
    isRealMode,
    hiddenByAdFree,
    isOnline,
    activeProvider,
    runtimeContext,
  ]);

  if (!config || !config.enabled || hiddenByAdFree) {
    return null;
  }

  const reservedHeight = resolveSmartNativeAdHeight(config, windowWidth);
  const isBottom = config.position === 'bottom';
  const safeAreaClass = isBottom
    ? 'pb-[env(safe-area-inset-bottom,0px)] border-t border-white/12'
    : 'pt-[env(safe-area-inset-top,0px)] border-b border-white/12';

  const innerStyle: React.CSSProperties = {
    height: `${reservedHeight}px`,
    maxWidth: config.maxWidthPx ? `${config.maxWidthPx}px` : undefined,
  };

  return (
    <aside
      role="region"
      aria-label={
        config.mode === 'demo'
          ? `Demo Advertisement (${config.screenName})`
          : `Advertisement (${config.screenName})`
      }
      data-smart-ad-placement={config.id}
      data-smart-ad-position={config.position}
      data-smart-ad-mode={config.mode}
      className={`w-full shrink-0 relative z-30 bg-[#05070D] ${safeAreaClass} select-none ${className}`}
    >
      <div
        style={innerStyle}
        className="w-full mx-auto px-2.5 sm:px-4 py-2 flex items-center justify-center overflow-hidden"
      >
        {config.mode === 'demo' ? (
          /* NON-CLICKABLE DEMO AD PREVIEW (SEPARATE FROM REAL AD MODE) */
          <div
            data-ad-state="demo-preview"
            className="w-full h-full rounded-2xl border-2 border-dashed border-amber-400/75 bg-gradient-to-br from-[#1A1610] via-[#121520] to-[#0B0F1A] px-3 sm:px-4 py-2.5 flex flex-col justify-between overflow-hidden"
          >
            {/* Top Attribution Row */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black tracking-wider uppercase shrink-0">
                  DEMO AD
                </span>
                <span className="text-[11px] font-semibold text-amber-200/90 truncate">
                  {config.screenName} · {config.position.toUpperCase()}
                </span>
              </div>
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-300 shrink-0"
              >
                <Info className="w-3.5 h-3.5 text-amber-300" />
                <span>AdChoices</span>
              </span>
            </div>

            {/* Middle Sample Native Asset Anatomy */}
            <div className="flex items-center gap-3 min-w-0 my-auto py-1">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center shrink-0"
              >
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs sm:text-sm font-extrabold text-white truncate leading-tight">
                  Reserved Native Ad Space (Non-Clickable Demo)
                </p>
                <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                  Width: 100% responsive · Height: {reservedHeight}px reserved · Scroll content stays above/separate.
                </p>
              </div>
            </div>

            {/* Bottom Non-Clickable Preview CTA */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <span className="text-[10px] font-mono-tabular text-slate-400 truncate">
                {config.mode.toUpperCase()} MODE · {reservedHeight}px
              </span>
              <span
                aria-hidden="true"
                className="h-7 px-3.5 rounded-lg bg-white/10 border border-white/20 text-slate-200 text-[11px] font-bold inline-flex items-center justify-center shrink-0"
              >
                CTA Preview
              </span>
            </div>
          </div>
        ) : creative && isOnline ? (
          /* REAL AD MODE — ONLY RENDERS WHEN LIVE CREATIVE IS AVAILABLE */
          (() => {
            const safeHref = sanitizeExternalAdUrl(creative.targetUrl);
            const safeImg = sanitizeExternalAdUrl(creative.imageUrl);
            return (
              <div
                data-ad-state="real-active"
                className="w-full h-full rounded-2xl bg-[#0D1322] border border-white/15 px-3 sm:px-4 py-2.5 flex flex-col justify-between overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-[#FBBC04] text-[#202124] text-[9px] font-black uppercase tracking-wider shrink-0">
                      Ad
                    </span>
                    {creative.sponsorLabel && (
                      <span className="text-[10.5px] font-semibold text-slate-300 truncate">
                        {creative.sponsorLabel}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 shrink-0">
                    <Info className="w-3 h-3" aria-hidden="true" />
                    <span>AdChoices</span>
                  </span>
                </div>

                <div className="flex items-center gap-3 min-w-0 my-auto py-1">
                  {safeImg && (
                    <img
                      src={safeImg}
                      alt={creative.title || 'Advertiser'}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover bg-black shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    {creative.title && (
                      <p className="text-xs sm:text-sm font-extrabold text-white truncate leading-tight">
                        {creative.title}
                      </p>
                    )}
                    {creative.subtitle && (
                      <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                        {creative.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                {creative.ctaLabel &&
                  (safeHref ? (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-8 rounded-full bg-[#01875F] hover:bg-[#017350] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <span>{creative.ctaLabel}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <div className="w-full h-8 rounded-full bg-[#01875F] text-white text-xs font-extrabold inline-flex items-center justify-center shrink-0">
                      {creative.ctaLabel}
                    </div>
                  ))}
              </div>
            );
          })()
        ) : (
          /* REAL AD MODE — LOADING / OFFLINE / NO FILL: EMPTY RESERVED SPACE (CLS = 0) */
          <div
            aria-hidden="true"
            data-ad-state={isOnline ? 'real-empty' : 'real-offline-empty'}
            className="w-full h-full rounded-2xl bg-[#070B14] border border-white/[0.04]"
          />
        )}
      </div>
    </aside>
  );
};
