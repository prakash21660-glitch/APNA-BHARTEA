import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Film,
  ListOrdered,
  Menu,
  Play,
  Sparkles,
} from 'lucide-react';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StoryCategory } from '../data/disciplineVideoStories';
import { ActiveRoute, MentorTrack } from '../types';
import {
  DOUBLE_CLICK_VIDEO_SCREENS,
  DoubleClickVideoItem,
  PostDoubleClickVideos,
} from './PostDoubleClickVideos';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

const SAVED_ANIMATIONS_KEY = 'bhartea_saved_animations_v1';
const SHOW_NUM_KEY = 'bhartea_animation_show_numbers_v1';

// Module-level cache of rendered 16:9 canvas snapshot data URLs (100% offline)
const THUMB_CACHE = new Map<string, string>();

function renderVideoSnapshot(
  video: DoubleClickVideoItem,
  width = 480,
  height = 270
): string | null {
  const cacheKey = `${video.id}:${width}x${height}`;
  const existing = THUMB_CACHE.get(cacheKey);
  if (existing) return existing;

  if (typeof document === 'undefined') return null;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#06080F';
    ctx.fillRect(0, 0, width, height);
    // Capture a lively representative mid-story frame (~46% into the animation)
    const sampleMs = Math.min(
      Math.max(500, video.durationMs * 0.46),
      Math.max(0, video.durationMs - 120)
    );
    video.drawFrame(ctx, width, height, sampleMs);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    THUMB_CACHE.set(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
}

function loadSavedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_ANIMATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveSavedIds(ids: string[]): void {
  try {
    window.localStorage.setItem(SAVED_ANIMATIONS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

function loadShowNumbering(): boolean {
  try {
    return window.localStorage.getItem(SHOW_NUM_KEY) === 'true';
  } catch {
    return false;
  }
}

const AnimationThumbnail: React.FC<{
  video: DoubleClickVideoItem;
  eager?: boolean;
  width?: number;
  height?: number;
  className?: string;
}> = memo(({ video, eager = false, width = 480, height = 270, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cacheKey = `${video.id}:${width}x${height}`;
  const [src, setSrc] = useState<string | null>(() => {
    const cached = THUMB_CACHE.get(cacheKey);
    if (cached) return cached;
    return eager ? renderVideoSnapshot(video, width, height) : null;
  });

  useEffect(() => {
    const cached = THUMB_CACHE.get(cacheKey);
    if (cached) {
      setSrc(cached);
      return;
    }

    if (eager) {
      setSrc(renderVideoSnapshot(video, width, height));
      return;
    }

    const node = containerRef.current;
    if (!node) return;

    let cancelled = false;
    const generate = () => {
      if (cancelled) return;
      const url = renderVideoSnapshot(video, width, height);
      if (!cancelled && url) setSrc(url);
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            window.requestAnimationFrame(generate);
          }
        },
        { rootMargin: '220px 0px' }
      );
      observer.observe(node);
      return () => {
        cancelled = true;
        observer.disconnect();
      };
    }

    const timer = window.setTimeout(generate, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cacheKey, eager, height, video, width]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-gradient-to-br from-[#0F172A] via-[#090D1A] to-[#05070E] overflow-hidden ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={video.title}
          decoding="async"
          className="w-full h-full object-cover block select-none"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Film className="w-7 h-7 text-cyan-400/35" aria-hidden="true" />
        </div>
      )}
    </div>
  );
});

AnimationThumbnail.displayName = 'AnimationThumbnail';

interface AnimationCardProps {
  video: DoubleClickVideoItem;
  index: number;
  showNumbering: boolean;
  isSaved: boolean;
  onOpen: (index: number) => void;
  onToggleSave: (videoId: string) => void;
}

const AnimationGridCard: React.FC<AnimationCardProps> = memo(
  ({ video, index, showNumbering, isSaved, onOpen, onToggleSave }) => {
    return (
      <article className="group w-full flex flex-col bg-[#0B1020] rounded-xl overflow-hidden border border-white/10 hover:border-cyan-400/50 transition-colors shadow-[0_6px_18px_rgba(0,0,0,0.4)]">
        <button
          type="button"
          onClick={() => onOpen(index)}
          aria-label={`Play animation ${video.number}: ${video.title}`}
          className="relative w-full aspect-video bg-black overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 text-left block"
        >
          <AnimationThumbnail video={video} eager={index < 4} />

          {/* Subtle bottom gradient scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25 pointer-events-none" />

          {/* Optional 123 badge */}
          {showNumbering && (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-extrabold font-mono-tabular shadow">
              #{video.number}
            </span>
          )}

          {/* Duration pill */}
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/80 border border-white/15 text-white text-[10px] font-bold font-mono-tabular">
            {video.durationSec}s
          </span>

          {/* Center play badge */}
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="w-10 h-10 rounded-full bg-black/60 group-hover:bg-cyan-400 border border-white/40 group-hover:border-cyan-100 text-white group-hover:text-slate-950 flex items-center justify-center shadow-lg transition-all duration-150 group-hover:scale-110">
              <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
            </span>
          </span>
        </button>

        {/* Card Footer: Title + Category + Save */}
        <div className="px-2.5 py-2 flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(index)}
            className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none"
          >
            <h3 className="text-xs sm:text-[13px] font-extrabold text-white leading-snug line-clamp-2 group-hover:text-cyan-200 transition-colors">
              {video.title}
            </h3>
            <p className="text-[10px] sm:text-[11px] font-semibold text-cyan-300/85 mt-0.5 truncate">
              {video.category}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(video.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save animation'}
            aria-pressed={isSaved}
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors cursor-pointer active:scale-90 ${
              isSaved
                ? 'bg-amber-400/20 border-amber-300/70 text-amber-300'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-300' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </article>
    );
  }
);

AnimationGridCard.displayName = 'AnimationGridCard';

interface FeaturedBannerItem {
  videoIndex: number;
  video: DoubleClickVideoItem;
  badge: string;
}

const FeaturedAnimationBanner: React.FC<{
  items: FeaturedBannerItem[];
  onOpenVideo: (index: number) => void;
}> = memo(({ items, onOpenVideo }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (items.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [items.length]);

  const current = items[activeSlide] ?? items[0];
  if (!current) return null;

  const goPrev = () => {
    setActiveSlide((prev) => (prev - 1 + items.length) % items.length);
  };
  const goNext = () => {
    setActiveSlide((prev) => (prev + 1) % items.length);
  };

  return (
    <section
      aria-label="Featured Animation Banners"
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current;
        touchStartXRef.current = null;
        if (startX === null) return;
        const endX = e.changedTouches[0]?.clientX ?? startX;
        const dx = endX - startX;
        if (Math.abs(dx) > 42) {
          if (dx < 0) goNext();
          else goPrev();
        }
      }}
      className="relative w-full rounded-2xl overflow-hidden border border-cyan-400/40 bg-[#0A1020] shadow-[0_14px_34px_rgba(0,0,0,0.55)]"
    >
      <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] max-h-[300px] overflow-hidden">
        {/* Live-cached offline canvas thumbnail as full banner visual */}
        <button
          type="button"
          onClick={() => onOpenVideo(current.videoIndex)}
          aria-label={`Play featured animation: ${current.video.title}`}
          className="w-full h-full block relative cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300"
        >
          <AnimationThumbnail
            key={current.video.id}
            video={current.video}
            eager
            width={640}
            height={360}
          />

          {/* Cinematic gradient overlay for crisp text readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#050811]/95 via-[#050811]/65 to-[#050811]/15 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/95 via-transparent to-black/25 pointer-events-none" />

          {/* Banner Copy + CTA */}
          <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-end sm:justify-center max-w-xl">
            <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-cyan-400/20 border border-cyan-300/60 text-cyan-200 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider mb-2">
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{current.badge}</span>
            </div>

            <h2 className="text-lg sm:text-2xl font-extrabold text-white leading-tight line-clamp-2 drop-shadow">
              {current.video.title}
            </h2>

            <p className="text-xs sm:text-sm text-slate-200/90 mt-1 line-clamp-2 max-w-md">
              {current.video.lesson}
            </p>

            <div className="mt-3 flex items-center gap-2.5 flex-wrap">
              <span className="h-9 sm:h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-[0_6px_18px_rgba(34,211,238,0.35)]">
                <Play className="w-4 h-4 fill-slate-950" aria-hidden="true" />
                <span>Play Video</span>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-black/55 border border-white/15 text-[11px] font-bold text-slate-200 font-mono-tabular">
                {current.video.category} · {current.video.durationSec}s
              </span>
            </div>
          </div>
        </button>

        {/* Left / Right slide arrows */}
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous featured banner"
              className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/25 text-white items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next featured banner"
              className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/25 text-white items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Slide Indicator Dots */}
        {items.length > 1 && (
          <div
            className="absolute bottom-2.5 right-3 sm:right-5 flex items-center gap-1.5 z-10"
            role="tablist"
            aria-label="Featured banner slides"
          >
            {items.map((item, idx) => (
              <button
                key={item.video.id}
                type="button"
                role="tab"
                aria-selected={idx === activeSlide}
                aria-label={`Banner ${idx + 1}: ${item.video.title}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeSlide
                    ? 'w-5 bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                    : 'w-1.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
});

FeaturedAnimationBanner.displayName = 'FeaturedAnimationBanner';

type AnimationFilterCategory = 'ALL' | 'SAVED' | StoryCategory;

export interface MentorAnimationViewProps {
  track: MentorTrack;
  initialVideoIndex?: number;
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  onNavigate?: (route: ActiveRoute) => void;
  onSubScreenChange?: (subId: string | null) => void;
  onBack: () => void;
}

export const MentorAnimationView: React.FC<MentorAnimationViewProps> = memo(
  ({
    track,
    initialVideoIndex,
    menuOpen = false,
    onOpenMenu,
    onNavigate,
    onSubScreenChange,
    onBack,
  }) => {
    const { headerStyle: homeHeaderStyle } = useTopBarTheme('mentor:animation');
    const { headerStyle: playerHeaderStyle } = useTopBarTheme(
      'mentor:animation-player'
    );

    const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(
      typeof initialVideoIndex === 'number' &&
        initialVideoIndex >= 0 &&
        initialVideoIndex < DOUBLE_CLICK_VIDEO_SCREENS.length
        ? initialVideoIndex
        : null
    );
    const [activeCategory, setActiveCategory] =
      useState<AnimationFilterCategory>('ALL');
    const [savedIds, setSavedIds] = useState<string[]>(loadSavedIds);
    const [showNumbering, setShowNumbering] = useState<boolean>(
      loadShowNumbering
    );
    const [playerControlsVisible, setPlayerControlsVisible] =
      useState<boolean>(true);
    const [isPdfOpen, setIsPdfOpen] = useState<boolean>(false);
    const [isCategoryHidden, setIsCategoryHidden] = useState<boolean>(false);
    const lastScrollYRef = useRef(0);
    const lastPlayerScrollRef = useRef(0);

    const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

    const categories = useMemo<StoryCategory[]>(() => {
      const seen = new Set<StoryCategory>();
      const ordered: StoryCategory[] = [];
      for (const vid of DOUBLE_CLICK_VIDEO_SCREENS) {
        if (!seen.has(vid.category)) {
          seen.add(vid.category);
          ordered.push(vid.category);
        }
      }
      return ordered;
    }, []);

    const featuredItems = useMemo<FeaturedBannerItem[]>(() => {
      const picks: { idx: number; badge: string }[] = [
        { idx: 0, badge: 'Featured Animation' },
        { idx: 1, badge: 'Top Discipline Pick' },
        { idx: 2, badge: 'Must Watch' },
        { idx: 4, badge: 'Daily Consistency' },
        { idx: 7, badge: 'Focus Booster' },
      ];
      return picks
        .filter((p) => Boolean(DOUBLE_CLICK_VIDEO_SCREENS[p.idx]))
        .map((p) => ({
          videoIndex: p.idx,
          video: DOUBLE_CLICK_VIDEO_SCREENS[p.idx],
          badge: p.badge,
        }));
    }, []);

    const filteredVideos = useMemo(() => {
      return DOUBLE_CLICK_VIDEO_SCREENS.map((video, originalIndex) => ({
        video,
        originalIndex,
      })).filter(({ video }) => {
        if (activeCategory === 'ALL') return true;
        if (activeCategory === 'SAVED') return savedSet.has(video.id);
        return video.category === activeCategory;
      });
    }, [activeCategory, savedSet]);

    useEffect(() => {
      if (activeVideoIndex !== null) {
        onSubScreenChange?.('mentor-animation-player');
      } else {
        onSubScreenChange?.(null);
      }
    }, [activeVideoIndex, onSubScreenChange]);

    // Auto-hide category strip smoothly while scrolling the home screen grid
    useEffect(() => {
      if (activeVideoIndex !== null) {
        setIsCategoryHidden(false);
        return;
      }
      const handleScroll = () => {
        const y = window.scrollY;
        if (y < 60) {
          setIsCategoryHidden(false);
        } else if (y > lastScrollYRef.current + 12) {
          setIsCategoryHidden(true);
        } else if (y < lastScrollYRef.current - 12) {
          setIsCategoryHidden(false);
        }
        lastScrollYRef.current = y;
      };
      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => window.removeEventListener('scroll', handleScroll);
    }, [activeVideoIndex]);

    // Keyboard Escape closes player back to Animation Home Screen
    useEffect(() => {
      if (activeVideoIndex === null || isPdfOpen) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setActiveVideoIndex(null);
          setPlayerControlsVisible(true);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeVideoIndex, isPdfOpen]);

    const handleToggleNumbering = useCallback(() => {
      setShowNumbering((prev) => {
        const next = !prev;
        try {
          window.localStorage.setItem(SHOW_NUM_KEY, String(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    }, []);

    const handleToggleSave = useCallback((videoId: string) => {
      setSavedIds((prev) => {
        const next = prev.includes(videoId)
          ? prev.filter((id) => id !== videoId)
          : [videoId, ...prev];
        saveSavedIds(next);
        return next;
      });
    }, []);

    const handleOpenVideo = useCallback((index: number) => {
      setActiveVideoIndex(index);
      setPlayerControlsVisible(true);
      setIsPdfOpen(false);
      lastPlayerScrollRef.current = 0;
    }, []);

    const handleClosePlayer = useCallback(() => {
      setActiveVideoIndex(null);
      setPlayerControlsVisible(true);
      setIsPdfOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, []);

    const handleStepVideo = useCallback((delta: number) => {
      setActiveVideoIndex((prev) => {
        if (prev === null) return null;
        const total = DOUBLE_CLICK_VIDEO_SCREENS.length;
        return (prev + delta + total) % total;
      });
      setPlayerControlsVisible(true);
    }, []);

    const handlePlayerBlankTap = useCallback(() => {
      setPlayerControlsVisible((prev) => !prev);
    }, []);

    const handlePlayerScroll = useCallback((scrollTop: number) => {
      if (scrollTop < 40) {
        setPlayerControlsVisible(true);
      } else if (scrollTop > lastPlayerScrollRef.current + 16) {
        setPlayerControlsVisible(false);
      } else if (scrollTop < lastPlayerScrollRef.current - 16) {
        setPlayerControlsVisible(true);
      }
      lastPlayerScrollRef.current = scrollTop;
    }, []);

    // ---------------- VIDEO PLAYER MODE (DOUBLE CLICK PLAYER + 150px BOTTOM AD) ----------------
    if (activeVideoIndex !== null) {
      const currentVideo = DOUBLE_CLICK_VIDEO_SCREENS[activeVideoIndex];
      const isCurrentSaved = savedSet.has(currentVideo.id);

      return (
        <div className="fixed inset-0 z-30 h-[100dvh] w-full bg-[#06080F] text-slate-100 flex flex-col overflow-hidden">
          {/* Compact Top Navigation Bar (Hides smoothly on blank tap / scroll) */}
          <header
            style={playerHeaderStyle}
            aria-hidden={!playerControlsVisible && !isPdfOpen}
            className={`fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full z-40 h-14 sm:h-16 bg-gradient-to-r from-[#071625] via-[#0B2238] to-[#06121F] border-b border-cyan-400/30 shadow-[0_6px_22px_rgba(0,0,0,0.65)] transition-[transform,opacity] duration-200 select-none ${
              playerControlsVisible
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : '-translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            <div className="w-full h-full px-2 sm:px-4 app-topbar-inner app-bar-safe-x flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  aria-label="Back to Animation Home"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 text-[10px] font-extrabold font-mono-tabular shrink-0">
                      #{currentVideo.number}
                    </span>
                    <h1 className="text-xs sm:text-sm font-extrabold text-white truncate">
                      {currentVideo.title}
                    </h1>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-cyan-200/80 font-semibold truncate">
                    {currentVideo.category} · {activeVideoIndex + 1}/
                    {DOUBLE_CLICK_VIDEO_SCREENS.length}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStepVideo(-1)}
                  aria-label="Previous animation video"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepVideo(1)}
                  aria-label="Next animation video"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSave(currentVideo.id)}
                  aria-label={isCurrentSaved ? 'Remove bookmark' : 'Save video'}
                  aria-pressed={isCurrentSaved}
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center active:scale-90 transition-colors cursor-pointer ${
                    isCurrentSaved
                      ? 'bg-amber-400/20 border-amber-300/70 text-amber-300'
                      : 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-200'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${isCurrentSaved ? 'fill-amber-300' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <TopBarColorButton
                  barKey="mentor:animation-player"
                  barLabel="Animation Player Top Bar"
                  previewTitle="ANIMATION"
                />
              </div>
            </div>
          </header>

          {/* Reuse full Double-Click Video Player + PDF Notes + Fixed 150px Bottom Native Ads */}
          <PostDoubleClickVideos
            screenIndex={activeVideoIndex}
            showNumbering={showNumbering}
            controlsVisible={playerControlsVisible}
            topPaddingClass="pt-[60px] sm:pt-[68px]"
            onToggleNumbering={handleToggleNumbering}
            onNavigate={onNavigate}
            onPdfVisibilityChange={setIsPdfOpen}
            onBlankSpaceTap={handlePlayerBlankTap}
            onContentScroll={handlePlayerScroll}
          />
        </div>
      );
    }

    // ---------------- ANIMATION HOME SCREEN (TOP BAR + BANNERS + GRID) ----------------
    return (
      <div className="min-h-[100dvh] w-full bg-[#06080F] text-slate-100 pb-14 app-footer-pad">
        {/* FIXED TOP NAVIGATION BAR */}
        <header
          style={homeHeaderStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full z-40 bg-gradient-to-r from-[#071625] via-[#0B2238] to-[#06121F] border-b border-cyan-400/30 shadow-[0_6px_22px_rgba(0,0,0,0.6)] select-none [&_button]:touch-manipulation"
        >
          <div className="w-full pl-1 pr-2.5 sm:pl-1.5 sm:pr-5 h-14 sm:h-16 app-topbar-inner app-bar-safe-x flex items-center justify-between gap-1.5 touch-none">
            {/* Left: Menu + Back */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label="Open Side Navigation Menu"
                aria-expanded={menuOpen}
                aria-haspopup="dialog"
                className="-ml-1.5 w-8 h-9 sm:w-9 sm:h-10 rounded-lg hover:bg-white/10 active:scale-95 text-cyan-300 flex items-center justify-start transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Menu className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-[transform,background-color] active:scale-90 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <ArrowLeft
                  className="w-4 h-4 stroke-[2.5] animate-back-nudge"
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Center: ANIMATION Title */}
            <div className="flex-1 min-w-0 flex items-center justify-center gap-2 px-1">
              <Film className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
              <h1 className="text-sm sm:text-base font-extrabold tracking-[0.14em] text-cyan-200 uppercase truncate">
                ANIMATION
              </h1>
              <span className="hidden min-[380px]:inline px-2 py-0.5 rounded-full bg-cyan-400/15 border border-cyan-300/35 text-[10px] font-bold text-cyan-200 shrink-0">
                {track}
              </span>
            </div>

            {/* Right: TopBarColorButton + 123 Toggle */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <TopBarColorButton
                barKey="mentor:animation"
                barLabel="Animation Top Bar"
                previewTitle="ANIMATION"
              />
              <button
                type="button"
                onClick={handleToggleNumbering}
                aria-label={showNumbering ? 'Hide video numbers' : 'Show video numbers'}
                aria-pressed={showNumbering}
                className={`h-9 px-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 active:scale-95 ${
                  showNumbering
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : 'bg-white/10 hover:bg-white/15 border-white/20 text-slate-200'
                }`}
              >
                <ListOrdered className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">123</span>
              </button>
            </div>
          </div>
        </header>

        {/* CATEGORY FILTER STRIP BELOW TOP BAR (HIDES SMOOTHLY ON SCROLL) */}
        <nav
          aria-label="Animation Categories"
          className={`fixed top-[calc(var(--vv-top,0px)+3.5rem)] sm:top-[calc(var(--vv-top,0px)+4rem)] left-[var(--vv-left,0px)] w-full z-30 h-11 app-bar-safe-x px-2.5 sm:px-5 border-b border-cyan-400/20 bg-[#06121F]/95 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x select-none [&_button]:touch-manipulation transition-[transform,opacity] duration-200 ease-out will-change-transform ${
            isCategoryHidden
              ? '-translate-y-full opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100 pointer-events-auto'
          }`}
        >
          <button
            type="button"
            aria-pressed={activeCategory === 'ALL'}
            onClick={() => setActiveCategory('ALL')}
            className={`h-8 px-3 rounded-lg border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeCategory === 'ALL'
                ? 'bg-cyan-400 border-cyan-200 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.35)]'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
            }`}
          >
            <span>All ({DOUBLE_CLICK_VIDEO_SCREENS.length})</span>
          </button>

          <button
            type="button"
            aria-pressed={activeCategory === 'SAVED'}
            onClick={() => setActiveCategory('SAVED')}
            className={`h-8 px-3 rounded-lg border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeCategory === 'SAVED'
                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${activeCategory === 'SAVED' ? 'fill-slate-950' : ''}`}
              aria-hidden="true"
            />
            <span>Saved ({savedIds.length})</span>
          </button>

          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveCategory(cat)}
                className={`h-8 px-3 rounded-lg border text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-400 border-emerald-200 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.35)]'
                    : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>

        {/* MAIN HOME SCREEN CONTENT: TOP BANNER CAROUSEL + ANIMATION CARDS GRID */}
        <main className="w-full px-3 sm:px-5 lg:px-6 pt-[112px] sm:pt-[122px] pb-12 space-y-5 sm:space-y-6">
          {/* Featured Animation Banners at the Top */}
          {activeCategory === 'ALL' && (
            <FeaturedAnimationBanner
              items={featuredItems}
              onOpenVideo={handleOpenVideo}
            />
          )}

          {/* Section Heading */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-white tracking-wide">
              {activeCategory === 'ALL'
                ? 'All Animation Videos'
                : activeCategory === 'SAVED'
                  ? 'Saved Animations'
                  : activeCategory}
            </h2>
            <span className="text-[11px] sm:text-xs font-bold text-cyan-300/90 font-mono-tabular">
              {filteredVideos.length} videos
            </span>
          </div>

          {/* Animation Banner Grid */}
          {filteredVideos.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0B1020] px-6 py-14 text-center space-y-3">
              <p className="text-sm text-slate-300 font-medium">
                Abhi koi saved animation nahi hai. Kisi bhi video par bookmark icon dabayein.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('ALL')}
                className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                All Animations Dekhein
              </button>
            </div>
          ) : (
            <div className="w-full grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
              {filteredVideos.map(({ video, originalIndex }) => (
                <AnimationGridCard
                  key={video.id}
                  video={video}
                  index={originalIndex}
                  showNumbering={showNumbering}
                  isSaved={savedSet.has(video.id)}
                  onOpen={handleOpenVideo}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }
);

MentorAnimationView.displayName = 'MentorAnimationView';
