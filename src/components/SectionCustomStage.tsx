import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Megaphone,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ActiveRoute } from '../types';
import {
  SectionAdminConfig,
  SectionBannerTarget,
} from '../utils/sectionAdminStore';

interface SectionCustomStageProps {
  config: SectionAdminConfig;
  onNavigate: (route: ActiveRoute) => void;
}

function sanitizeSafeUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function runBannerTargetAction(
  targetType: SectionBannerTarget,
  externalUrl: string | undefined,
  onNavigate: (route: ActiveRoute) => void
) {
  if (targetType === 'none') return;
  if (targetType === 'external') {
    const safe = sanitizeSafeUrl(externalUrl);
    if (safe && typeof window !== 'undefined') {
      const a = document.createElement('a');
      a.href = safe;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
    return;
  }
  onNavigate({ view: targetType } as ActiveRoute);
}

export const AbcZoneStage: React.FC<SectionCustomStageProps> = ({
  config,
  onNavigate,
}) => {
  const activeTiles = config.abcTiles.filter((t) => t.enabled);
  const gridClass =
    config.abcGridCols === 1
      ? 'grid-cols-1'
      : config.abcGridCols === 3
        ? 'grid-cols-2 sm:grid-cols-3'
        : 'grid-cols-2';

  return (
    <main
      aria-label={config.abcTitle || 'ABC Zone'}
      className="w-full min-h-[calc(100dvh-7rem)] px-3 sm:px-5 lg:px-6 pt-3 pb-24 app-footer-pad space-y-4"
    >
      {activeTiles.length > 0 && (
        <section className="space-y-3">
          {config.abcTitle.trim() && (
            <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white uppercase px-0.5">
              {config.abcTitle}
            </h2>
          )}
          <div className={`grid ${gridClass} gap-3 sm:gap-4`}>
            {activeTiles.map((tile) => {
              const clickable = tile.targetType !== 'none';
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={!clickable}
                  onClick={() =>
                    runBannerTargetAction(
                      tile.targetType,
                      tile.externalUrl,
                      onNavigate
                    )
                  }
                  style={{
                    backgroundColor: tile.bgColor || '#111C3D',
                    borderColor: tile.accentColor || '#38BDF8',
                  }}
                  className={`rounded-2xl border p-4 text-left space-y-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.4)] transition-transform ${
                    clickable
                      ? 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]'
                      : 'cursor-default'
                  }`}
                >
                  {tile.badge.trim() && (
                    <span
                      style={{
                        color: tile.accentColor || '#38BDF8',
                        borderColor: `${tile.accentColor || '#38BDF8'}55`,
                      }}
                      className="inline-block px-2 py-0.5 rounded-md bg-black/30 border text-[10px] font-extrabold uppercase tracking-wider"
                    >
                      {tile.badge}
                    </span>
                  )}
                  <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                    {tile.title}
                  </h3>
                  {tile.subtitle.trim() && (
                    <p className="text-xs text-slate-300/90 leading-snug">
                      {tile.subtitle}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
};

export const SectionCustomStage: React.FC<SectionCustomStageProps> = ({
  config,
  onNavigate,
}) => {
  const activeBanners = config.customBanners.filter((b) => b.enabled);
  const activeCards = config.customCards.filter((c) => c.enabled);
  const showHeader =
    config.headerNoticeEnabled &&
    Boolean(config.headerTitle.trim() || config.headerSubtitle.trim());
  const showNote = Boolean(config.customNoteText.trim());

  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setSlideIdx((prev) => (prev + 1) % activeBanners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [activeBanners.length]);

  if (!showHeader && activeBanners.length === 0 && activeCards.length === 0 && !showNote) {
    return null;
  }

  const safeIdx =
    activeBanners.length > 0 ? slideIdx % activeBanners.length : 0;

  return (
    <div className="w-full px-3 sm:px-5 lg:px-6 pt-3 pb-1 space-y-3">
      {/* Custom Header Notice */}
      {showHeader && (
        <div
          style={{
            backgroundColor: config.headerBgColor || '#111A33',
            color: config.headerTextColor || '#F8FAFC',
            borderColor: config.accentColor || 'rgba(251, 191, 36, 0.45)',
          }}
          className="w-full rounded-2xl border px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.4)] flex items-start gap-3"
        >
          <span
            style={{
              backgroundColor: config.accentColor
                ? `${config.accentColor}26`
                : 'rgba(251, 191, 36, 0.16)',
              color: config.accentColor || '#FCD34D',
            }}
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          >
            <Megaphone className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            {config.headerTitle.trim() && (
              <h2 className="text-sm sm:text-base font-extrabold leading-snug">
                {config.headerTitle}
              </h2>
            )}
            {config.headerSubtitle.trim() && (
              <p className="text-xs sm:text-sm opacity-90 leading-snug mt-0.5">
                {config.headerSubtitle}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Unlimited Custom Banners Carousel */}
      {activeBanners.length > 0 && (
        <section aria-label="Custom Section Banners" className="w-full space-y-2">
          <div className="relative w-full overflow-hidden rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
            <div
              style={{ transform: `translate3d(-${safeIdx * 100}%, 0, 0)` }}
              className="flex w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              {activeBanners.map((banner) => {
                const isClickable = banner.targetType !== 'none';
                return (
                  <div
                    key={banner.id}
                    style={{
                      backgroundColor: banner.bgColor || '#111C3D',
                      color: banner.textColor || '#FFFFFF',
                      borderColor: banner.accentColor || '#FACC15',
                    }}
                    className="w-full shrink-0 border rounded-2xl p-4 sm:p-6 flex items-center justify-between gap-3 sm:gap-6"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      {banner.kicker.trim() && (
                        <span
                          style={{
                            borderColor: `${banner.accentColor || '#FACC15'}66`,
                            color: banner.accentColor || '#FACC15',
                          }}
                          className="inline-block px-2.5 py-0.5 rounded-md bg-black/35 border text-[10px] font-extrabold uppercase tracking-wider"
                        >
                          {banner.kicker}
                        </span>
                      )}
                      <h3 className="text-sm sm:text-xl font-extrabold leading-tight">
                        {banner.title}
                      </h3>
                      {banner.subtitle.trim() && (
                        <p className="text-xs sm:text-sm opacity-85 line-clamp-2 leading-snug">
                          {banner.subtitle}
                        </p>
                      )}
                      {banner.ctaLabel.trim() && (
                        <div className="pt-1">
                          <button
                            type="button"
                            disabled={!isClickable}
                            onClick={() =>
                              runBannerTargetAction(
                                banner.targetType,
                                banner.externalUrl,
                                onNavigate
                              )
                            }
                            style={{
                              backgroundColor: banner.accentColor || '#FACC15',
                            }}
                            className="min-h-[32px] px-3.5 py-1 rounded-xl text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default shadow-md active:scale-95 transition-transform"
                          >
                            <span>{banner.ctaLabel}</span>
                            {banner.targetType === 'external' ? (
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {(banner.rightTop.trim() ||
                      banner.rightMid.trim() ||
                      banner.rightBottom.trim()) && (
                      <div
                        style={{
                          borderColor: `${banner.accentColor || '#FACC15'}55`,
                        }}
                        className="w-24 sm:w-44 shrink-0 rounded-xl bg-black/35 border px-2.5 py-2.5 text-center space-y-0.5"
                      >
                        {banner.rightTop.trim() && (
                          <div className="text-[9px] sm:text-[11px] font-semibold opacity-80 truncate">
                            {banner.rightTop}
                          </div>
                        )}
                        {banner.rightMid.trim() && (
                          <div
                            style={{ color: banner.accentColor || '#FACC15' }}
                            className="text-xs sm:text-base font-extrabold truncate"
                          >
                            {banner.rightMid}
                          </div>
                        )}
                        {banner.rightBottom.trim() && (
                          <div className="text-[10px] sm:text-xs font-bold truncate">
                            {banner.rightBottom}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {activeBanners.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous custom banner"
                  onClick={() =>
                    setSlideIdx(
                      (prev) =>
                        (prev - 1 + activeBanners.length) % activeBanners.length
                    )
                  }
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next custom banner"
                  onClick={() =>
                    setSlideIdx((prev) => (prev + 1) % activeBanners.length)
                  }
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {activeBanners.length > 1 && (
            <div className="flex items-center justify-center gap-1.5">
              {activeBanners.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Show banner ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeIdx
                      ? 'w-5 bg-amber-400'
                      : 'w-1.5 bg-slate-600 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Unlimited Custom Content Cards */}
      {activeCards.length > 0 && (
        <section
          aria-label="Custom Section Cards"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3"
        >
          {activeCards.map((card) => (
            <article
              key={card.id}
              style={{
                backgroundColor: card.bgColor || '#0E162E',
                color: card.textColor || '#F8FAFC',
                borderColor: `${card.accentColor || '#38BDF8'}88`,
              }}
              className="rounded-2xl border p-3.5 sm:p-4 space-y-2 shadow-[0_8px_22px_rgba(0,0,0,0.4)]"
            >
              {card.badge.trim() && (
                <span
                  style={{
                    backgroundColor: `${card.accentColor || '#38BDF8'}24`,
                    color: card.accentColor || '#38BDF8',
                  }}
                  className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider"
                >
                  {card.badge}
                </span>
              )}
              <h4 className="text-sm sm:text-base font-extrabold leading-snug">
                {card.title}
              </h4>
              {card.body.trim() && (
                <p className="text-xs sm:text-sm opacity-85 leading-relaxed whitespace-pre-line">
                  {card.body}
                </p>
              )}
              {card.actionLabel.trim() && card.targetType !== 'none' && (
                <button
                  type="button"
                  onClick={() =>
                    runBannerTargetAction(
                      card.targetType,
                      card.externalUrl,
                      onNavigate
                    )
                  }
                  style={{
                    backgroundColor: card.accentColor || '#38BDF8',
                  }}
                  className="px-3 py-1.5 rounded-xl text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer active:scale-95"
                >
                  <span>{card.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </article>
          ))}
        </section>
      )}

      {/* Optional Custom Admin Note */}
      {showNote && (
        <div
          style={{
            borderColor: config.accentColor || 'rgba(148, 163, 184, 0.25)',
          }}
          className="rounded-2xl bg-[#0D1428]/90 border px-4 py-3 text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line"
        >
          {config.customNoteText}
        </div>
      )}
    </div>
  );
};
