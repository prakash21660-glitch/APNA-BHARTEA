import {
  BookOpen,
  ChevronDown,
  EyeOff,
  FileText,
  ListOrdered,
  MoveVertical,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DISCIPLINE_VIDEO_STORIES,
  DisciplineVideoStory,
  drawDisciplineStoryFrame,
  StoryCategory,
} from '../data/disciplineVideoStories';
import { ActiveRoute } from '../types';
import {
  getOrCreateDoubleClickVideoSheet,
  prefetchDoubleClickVideoContent,
} from '../utils/doubleClickMediaDb';
import { drawDropOldHabitFrame } from './DisciplinePushAnimation';
import { SmartNativeAdBar } from './SmartNativeAdBar';

export interface DoubleClickVideoItem {
  id: string;
  number: string;
  title: string;
  category: StoryCategory;
  durationSec: number;
  durationMs: number;
  lesson: string;
  drawFrame: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    elapsedMs: number
  ) => void;
}

const OLD_SHADOW_PRIMARY: DoubleClickVideoItem = {
  id: 'vid-old-shadow-01',
  number: '02',
  title: 'Leave Old Version Shadow Behind',
  category: 'Discipline',
  durationSec: 15,
  durationMs: 15000,
  lesson:
    'Shuruat mein purani aadat aage rehti hai, par lagatar chalne se aap use peeche chhod kar naye version mein aage nikal jaate ho.',
  drawFrame: (ctx, w, h, elapsedMs) =>
    drawDropOldHabitFrame(ctx, w, h, elapsedMs, false, 15000),
};

function toDoubleClickItem(
  story: DisciplineVideoStory,
  displayNum: string
): DoubleClickVideoItem {
  return {
    id: story.id,
    number: displayNum,
    title: story.title,
    category: story.category,
    durationSec: story.durationSec,
    durationMs: story.durationMs,
    lesson: story.lesson,
    drawFrame: (ctx, w, h, elapsedMs) =>
      drawDisciplineStoryFrame(story, ctx, w, h, elapsedMs),
  };
}

// 50 total videos for the Double Click section covering motivation, inspiration, hard work, struggle, dedication, discipline, consistency, focus & life lessons
export const DOUBLE_CLICK_VIDEO_SCREENS: DoubleClickVideoItem[] = (() => {
  const first = DISCIPLINE_VIDEO_STORIES[0];
  const rest = DISCIPLINE_VIDEO_STORIES.slice(1, 49);
  const combined: DoubleClickVideoItem[] = [];

  if (first) {
    combined.push(toDoubleClickItem(first, '01'));
  }
  combined.push(OLD_SHADOW_PRIMARY);

  rest.forEach((story, idx) => {
    combined.push(
      toDoubleClickItem(story, String(idx + 3).padStart(2, '0'))
    );
  });

  return combined.slice(0, 50);
})();

// ---------- PER-VIDEO HEIGHT & EMPTY-SPACE DETECTION (16:4 MIN TO 16:9 MAX) ----------

interface VideoHeightSetting {
  ratio: number; // 4..9 (representing 16:4 to 16:9)
  topBias: number; // 0 = remove from bottom first, 0.5 = both, 1 = remove from top first
}

interface VideoSafeBounds {
  maxSafeTopCrop: number;
  maxSafeBottomCrop: number;
}

const DEFAULT_VIDEO_HEIGHT: VideoHeightSetting = { ratio: 9, topBias: 0.5 };
const HEIGHT_RATIOS = [4, 5, 6, 7, 8, 9] as const;
const VIDEO_HEIGHTS_STORAGE_KEY = 'bhartea_1087_video_heights_v1';
const SAFE_BOUNDS_CACHE = new Map<string, VideoSafeBounds>();

function loadSavedVideoHeights(): Record<string, VideoHeightSetting> {
  try {
    const raw = window.localStorage.getItem(VIDEO_HEIGHTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<VideoHeightSetting>>;
    const clean: Record<string, VideoHeightSetting> = {};
    for (const [id, val] of Object.entries(parsed)) {
      if (val && typeof val.ratio === 'number') {
        clean[id] = {
          ratio: Math.max(4, Math.min(9, Math.round(val.ratio))),
          topBias:
            typeof val.topBias === 'number'
              ? Math.max(0, Math.min(1, val.topBias))
              : 0.5,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveVideoHeights(map: Record<string, VideoHeightSetting>): void {
  try {
    window.localStorage.setItem(VIDEO_HEIGHTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function measureVideoSafeBounds(video: DoubleClickVideoItem): VideoSafeBounds {
  const cached = SAFE_BOUNDS_CACHE.get(video.id);
  if (cached) return cached;

  const fallback: VideoSafeBounds = {
    maxSafeTopCrop: 0.44,
    maxSafeBottomCrop: 0.08,
  };

  if (typeof document === 'undefined') {
    SAFE_BOUNDS_CACHE.set(video.id, fallback);
    return fallback;
  }

  try {
    const probeW = 320;
    const probeH = 180;
    const canvas = document.createElement('canvas');
    canvas.width = probeW;
    canvas.height = probeH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      SAFE_BOUNDS_CACHE.set(video.id, fallback);
      return fallback;
    }

    let minActiveY = probeH;
    let maxActiveY = 0;
    const sampleFractions = [0.02, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 0.96];

    for (const frac of sampleFractions) {
      video.drawFrame(ctx, probeW, probeH, video.durationMs * frac);
      const { data } = ctx.getImageData(0, 0, probeW, probeH);
      for (let y = 0; y < probeH; y++) {
        let rowHasContent = false;
        const rowOffset = y * probeW * 4;
        // Skip outer 20px edge portal glow gradients so only actual scene work counts
        for (let x = 20; x < probeW - 20; x += 2) {
          const idx = rowOffset + x * 4;
          if (data[idx] > 28 || data[idx + 1] > 28 || data[idx + 2] > 28) {
            rowHasContent = true;
            break;
          }
        }
        if (rowHasContent) {
          if (y < minActiveY) minActiveY = y;
          if (y > maxActiveY) maxActiveY = y;
        }
      }
    }

    if (minActiveY >= maxActiveY) {
      SAFE_BOUNDS_CACHE.set(video.id, fallback);
      return fallback;
    }

    const padPx = 4;
    const safeTopFrac = Math.max(0, Math.min(0.75, (minActiveY - padPx) / probeH));
    const safeBottomFrac = Math.max(
      safeTopFrac + 0.16,
      Math.min(1, (maxActiveY + padPx) / probeH)
    );

    const measured: VideoSafeBounds = {
      maxSafeTopCrop: safeTopFrac,
      maxSafeBottomCrop: Math.max(0, 1 - safeBottomFrac),
    };
    SAFE_BOUNDS_CACHE.set(video.id, measured);
    return measured;
  } catch {
    SAFE_BOUNDS_CACHE.set(video.id, fallback);
    return fallback;
  }
}

function computeSafeVideoCrop(
  setting: VideoHeightSetting,
  bounds: VideoSafeBounds
) {
  const clampedRatio = Math.max(4, Math.min(9, setting.ratio));
  const desiredTotalCrop = Math.max(0, Math.min(5 / 9, (9 - clampedRatio) / 9));
  const maxTotalSafeCrop = bounds.maxSafeTopCrop + bounds.maxSafeBottomCrop;
  const actualTotalCrop = Math.min(desiredTotalCrop, maxTotalSafeCrop);

  const topBias = Math.max(0, Math.min(1, setting.topBias));
  const wantTop = actualTotalCrop * topBias;
  const wantBottom = actualTotalCrop * (1 - topBias);

  let topCrop = Math.min(wantTop, bounds.maxSafeTopCrop);
  let bottomCrop = Math.min(wantBottom, bounds.maxSafeBottomCrop);
  let leftover = actualTotalCrop - (topCrop + bottomCrop);

  if (leftover > 0.0001) {
    const addTop = Math.min(leftover, bounds.maxSafeTopCrop - topCrop);
    topCrop += addTop;
    leftover -= addTop;
    const addBottom = Math.min(leftover, bounds.maxSafeBottomCrop - bottomCrop);
    bottomCrop += addBottom;
  }

  const visibleFrac = Math.max(4 / 9, 1 - (topCrop + bottomCrop));
  const effectiveRatio =
    Math.round(visibleFrac * 9 * 10) / 10;
  const minSafeRatio = Math.max(
    4,
    Math.min(9, Math.ceil((1 - maxTotalSafeCrop) * 9 * 10) / 10)
  );
  const isProtectedLimit = desiredTotalCrop > maxTotalSafeCrop + 0.004;

  return {
    topCrop,
    bottomCrop,
    visibleFrac,
    effectiveRatio,
    minSafeRatio,
    isProtectedLimit,
  };
}

// ---------- PURE VIDEO CANVAS + TOP-LEFT DROPDOWN + SEEK BAR + HEIGHT CONTROLS ----------

interface PureVideoPlayerProps {
  video: DoubleClickVideoItem;
  heightSetting: VideoHeightSetting;
  onChangeHeightSetting: (next: VideoHeightSetting) => void;
  showNumbering?: boolean;
  controlsVisible?: boolean;
  onToggleNumbering?: () => void;
  onOpenPdf: () => void;
  onNavigate?: (route: ActiveRoute) => void;
}

const PureVideoPlayer: React.FC<PureVideoPlayerProps> = memo(
  ({
    video,
    heightSetting,
    onChangeHeightSetting,
    showNumbering = false,
    controlsVisible = true,
    onToggleNumbering,
    onOpenPdf,
    onNavigate,
  }) => {
    const [isPlaying, setIsPlaying] = useState<boolean>(true);
    const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
    const [heightPanelOpen, setHeightPanelOpen] = useState<boolean>(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const progressFillRef = useRef<HTMLDivElement | null>(null);
    const progressThumbRef = useRef<HTMLDivElement | null>(null);
    const rangeInputRef = useRef<HTMLInputElement | null>(null);
    const menuWrapperRef = useRef<HTMLDivElement | null>(null);

    const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
    const suppressClickRef = useRef<boolean>(false);

    const elapsedAccRef = useRef<number>(0);
    const drawFnRef = useRef<((ms: number) => void) | null>(null);

    const safeBounds = useMemo(() => measureVideoSafeBounds(video), [video]);
    const cropInfo = useMemo(
      () => computeSafeVideoCrop(heightSetting, safeBounds),
      [heightSetting, safeBounds]
    );

    // Close dropdown on outside tap/click
    useEffect(() => {
      if (!dropdownOpen) return;
      const handleOutside = (e: MouseEvent | TouchEvent) => {
        if (
          menuWrapperRef.current &&
          e.target instanceof Node &&
          !menuWrapperRef.current.contains(e.target)
        ) {
          setDropdownOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
      };
    }, [dropdownOpen]);

    useEffect(() => {
      if (!controlsVisible) {
        setDropdownOpen(false);
      }
    }, [controlsVisible]);

    const syncTimelineDom = useCallback(
      (ms: number) => {
        const clampedMs = Math.max(0, Math.min(video.durationMs, ms));
        const pct = Math.min(
          100,
          (clampedMs / Math.max(1, video.durationMs)) * 100
        );
        if (progressFillRef.current) {
          progressFillRef.current.style.width = `${pct}%`;
        }
        if (progressThumbRef.current) {
          progressThumbRef.current.style.left = `${pct}%`;
        }
        if (rangeInputRef.current) {
          rangeInputRef.current.value = String(Math.round(clampedMs));
        }
      },
      [video.durationMs]
    );

    // Smooth 60fps isolated animation loop (renders at true 16:9 internally, cropping only empty top/bottom space)
    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let w = container.clientWidth || 320;
      let h = container.clientHeight || 180;
      let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      const drawAt = (ms: number) => {
        const fullH = (w * 9) / 16;
        const topCropPx = fullH * cropInfo.topCrop;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.scale(dpr, dpr);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        ctx.translate(0, -topCropPx);
        video.drawFrame(ctx, w, fullH, ms);
        ctx.restore();
      };
      drawFnRef.current = drawAt;

      const resize = () => {
        w = Math.max(180, container.clientWidth);
        h = Math.max(40, container.clientHeight);
        dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        drawAt(elapsedAccRef.current);
      };

      resize();
      syncTimelineDom(elapsedAccRef.current);
      const ro = new ResizeObserver(resize);
      ro.observe(container);

      if (!isPlaying) {
        return () => {
          drawFnRef.current = null;
          ro.disconnect();
        };
      }

      let rafId = 0;
      let lastTs: number | null = null;

      const frame = (ts: number) => {
        if (lastTs !== null) {
          const delta = Math.min(ts - lastTs, 50);
          elapsedAccRef.current =
            (elapsedAccRef.current + delta) % video.durationMs;
        }
        lastTs = ts;
        drawAt(elapsedAccRef.current);
        syncTimelineDom(elapsedAccRef.current);
        rafId = window.requestAnimationFrame(frame);
      };

      rafId = window.requestAnimationFrame(frame);

      return () => {
        drawFnRef.current = null;
        window.cancelAnimationFrame(rafId);
        ro.disconnect();
      };
    }, [cropInfo.topCrop, cropInfo.effectiveRatio, isPlaying, syncTimelineDom, video]);

    const handleTogglePlay = useCallback(() => {
      setIsPlaying((prev) => !prev);
    }, []);

    const handleVideoPointerDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        suppressClickRef.current = false;
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
      },
      []
    );

    const handleVideoPointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!pointerStartRef.current) return;
        const dx = e.clientX - pointerStartRef.current.x;
        const dy = e.clientY - pointerStartRef.current.y;
        if (Math.hypot(dx, dy) > 10) {
          suppressClickRef.current = true;
        }
      },
      []
    );

    const handleVideoPointerUp = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!pointerStartRef.current) return;
        const dx = e.clientX - pointerStartRef.current.x;
        const dy = e.clientY - pointerStartRef.current.y;
        if (Math.hypot(dx, dy) > 10) {
          suppressClickRef.current = true;
        }
        pointerStartRef.current = null;
      },
      []
    );

    const handleVideoClick = useCallback(() => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      if (dropdownOpen) {
        setDropdownOpen(false);
        return;
      }
      handleTogglePlay();
    }, [dropdownOpen, handleTogglePlay]);

    const handleSeek = useCallback(
      (targetMs: number) => {
        const clampedUiMs = Math.max(0, Math.min(video.durationMs, targetMs));
        const frameMs = Math.min(video.durationMs - 1, clampedUiMs);
        elapsedAccRef.current = frameMs;
        drawFnRef.current?.(frameMs);
        syncTimelineDom(clampedUiMs);
      },
      [syncTimelineDom, video.durationMs]
    );

    const dropdownItems = [
      {
        id: 'pdf',
        label: 'PDF',
        Icon: FileText,
        className:
          'bg-amber-400/20 hover:bg-amber-400/35 border-amber-300/65 text-amber-200',
        onClick: () => {
          setDropdownOpen(false);
          onOpenPdf();
        },
      },
      {
        id: 'playback',
        label: isPlaying ? 'Pause' : 'Play',
        Icon: isPlaying ? Pause : Play,
        className:
          'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-300/65 text-emerald-200',
        onClick: () => {
          setDropdownOpen(false);
          handleTogglePlay();
        },
      },
      {
        id: 'restart',
        label: 'Restart',
        Icon: RotateCcw,
        className:
          'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-300/65 text-cyan-200',
        onClick: () => {
          setDropdownOpen(false);
          handleSeek(0);
          setIsPlaying(true);
        },
      },
      {
        id: 'numbering',
        label: showNumbering ? 'Hide 123' : 'Show 123',
        Icon: ListOrdered,
        className: showNumbering
          ? 'bg-amber-400 border-amber-100 text-slate-950'
          : 'bg-sky-500/20 hover:bg-sky-500/35 border-sky-300/65 text-sky-200',
        onClick: () => {
          setDropdownOpen(false);
          onToggleNumbering?.();
        },
      },
      {
        id: 'test',
        label: 'Test',
        Icon: Target,
        className:
          'bg-rose-500/20 hover:bg-rose-500/35 border-rose-300/65 text-rose-200',
        onClick: () => {
          setDropdownOpen(false);
          onNavigate?.({ view: 'test' });
        },
      },
      {
        id: 'books',
        label: 'Books',
        Icon: BookOpen,
        className:
          'bg-violet-500/20 hover:bg-violet-500/35 border-violet-300/65 text-violet-200',
        onClick: () => {
          setDropdownOpen(false);
          onNavigate?.({ view: 'store' });
        },
      },
    ];

    const isCustomHeight = heightSetting.ratio !== 9;
    const formatRatioNum = (val: number) =>
      Number.isInteger(val) ? String(val) : val.toFixed(1);

    return (
      <section
        data-video-surface="true"
        aria-label={`Video ${video.number}`}
        className="w-full bg-black border-y border-amber-400/25 flex flex-col relative"
      >
        {/* Top-Left Dropdown Trigger + 7-Option Panel (6 Icons + Height Icon) */}
        <div
          ref={menuWrapperRef}
          data-pdf-toggle="true"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-2 left-2 z-30"
        >
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-label="Video options"
            aria-haspopup="menu"
            aria-expanded={dropdownOpen}
            className="w-9 h-9 bg-transparent border-0 text-white hover:text-amber-300 flex items-center justify-center cursor-pointer active:scale-90 transition-transform drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-md"
          >
            <ChevronDown
              className={`w-5 h-5 stroke-[2.6] transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180 text-amber-300' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {dropdownOpen && (
            <div
              role="menu"
              aria-label="Video menu options"
              className="mt-1.5 w-[min(calc(100vw-1rem),316px)] rounded-2xl bg-[#14254A] border-2 border-cyan-400/80 p-3 shadow-[0_16px_38px_rgba(0,0,0,0.85)] grid grid-cols-3 gap-2.5"
            >
              {dropdownItems.map(({ id, label, Icon, className, onClick }) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  onClick={onClick}
                  className={`min-h-[56px] px-2 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${className}`}
                >
                  <Icon className="w-4.5 h-4.5 stroke-[2.2]" aria-hidden="true" />
                  <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                    {label}
                  </span>
                </button>
              ))}

              {/* 7th Icon: Height Adjuster (16:4 to 16:9) */}
              <button
                type="button"
                role="menuitem"
                aria-label="Adjust video height"
                aria-pressed={heightPanelOpen}
                onClick={() => {
                  setDropdownOpen(false);
                  setHeightPanelOpen((prev) => !prev);
                }}
                className={`col-span-3 min-h-[46px] px-3 py-2 rounded-xl border flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  heightPanelOpen || isCustomHeight
                    ? 'bg-amber-400 border-amber-100 text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                    : 'bg-indigo-500/25 hover:bg-indigo-500/40 border-indigo-300/65 text-indigo-100'
                }`}
              >
                <MoveVertical className="w-4.5 h-4.5 stroke-[2.3]" aria-hidden="true" />
                <span className="text-xs font-extrabold tracking-wide leading-none">
                  Height
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold font-mono-tabular ${
                    heightPanelOpen || isCustomHeight
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-white/10 text-cyan-200'
                  }`}
                >
                  16:{formatRatioNum(cropInfo.effectiveRatio)}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Adjustable Video Canvas (16:4 min to 16:9 max, keeping active work protected) */}
        <div
          ref={containerRef}
          role="button"
          tabIndex={0}
          onPointerDown={handleVideoPointerDown}
          onPointerMove={handleVideoPointerMove}
          onPointerUp={handleVideoPointerUp}
          onPointerCancel={() => {
            pointerStartRef.current = null;
            suppressClickRef.current = false;
          }}
          onClick={handleVideoClick}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              handleTogglePlay();
            }
          }}
          style={{ aspectRatio: `16 / ${cropInfo.effectiveRatio}` }}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          className="w-full max-h-[calc(100dvh-5.5rem)] landscape:max-w-3xl landscape:mx-auto bg-black relative overflow-hidden cursor-pointer select-none touch-pan-y transition-[aspect-ratio] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300"
        >
          <canvas ref={canvasRef} className="block w-full h-full" />

          {!isPlaying && (
            <div className="absolute inset-0 bg-black/35 flex items-center justify-center pointer-events-none">
              <span className="w-12 h-12 rounded-full bg-amber-400/95 text-slate-950 flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.65)]">
                <Play
                  className="w-5 h-5 fill-slate-950 ml-0.5"
                  aria-hidden="true"
                />
              </span>
            </div>
          )}
        </div>

        {/* Interactive Seek Bar Only — Zero Duration/Time Numbers (Toggles With Top Navigation On Blank Tap) */}
        <div
          data-scrubber="true"
          aria-hidden={!controlsVisible}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className={`w-full bg-[#0B1020] px-3 sm:px-5 flex items-center select-none overflow-hidden transition-all duration-200 ${
            controlsVisible
              ? 'h-8 opacity-100 pointer-events-auto'
              : 'h-0 opacity-0 pointer-events-none'
          }`}
        >
          <div className="relative w-full h-6 flex items-center">
            <div className="relative w-full h-1.5 rounded-full bg-white/15 pointer-events-none">
              <div
                ref={progressFillRef}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                style={{ width: '0%' }}
              />
              <div
                ref={progressThumbRef}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)] border border-slate-950"
                style={{ left: '0%' }}
              />
            </div>
            <input
              ref={rangeInputRef}
              type="range"
              min={0}
              max={video.durationMs}
              step={40}
              defaultValue={0}
              tabIndex={controlsVisible ? 0 : -1}
              onInput={(e) => handleSeek(Number(e.currentTarget.value))}
              onChange={(e) => handleSeek(Number(e.currentTarget.value))}
              aria-label="Adjust video position"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-pan-x"
            />
          </div>
        </div>

        {/* Per-Video Height Control Panel (Numbering 4..9, Top/Bottom Split Cursor, Safe Guard & Default Reset) */}
        {heightPanelOpen && (
          <div
            data-height-panel="true"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-[#0F172E] border-t border-cyan-400/35 px-3 sm:px-5 py-3 space-y-3 select-none"
          >
            {/* Header Row: Current Ratio + Default Icon + Close */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-300/60 text-amber-300 flex items-center justify-center">
                  <MoveVertical className="w-4 h-4 stroke-[2.3]" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <span>Video {video.number} Height</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/50 text-amber-200 font-mono-tabular text-[10.5px]">
                      16:{formatRatioNum(cropInfo.effectiveRatio)}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-300">
                    Khali part: Top {Math.round(safeBounds.maxSafeTopCrop * 100)}% · Bottom {Math.round(safeBounds.maxSafeBottomCrop * 100)}% · Safe Min 16:{formatRatioNum(cropInfo.minSafeRatio)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeHeightSetting(DEFAULT_VIDEO_HEIGHT)}
                  aria-label="Reset to default 16:9 height"
                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    !isCustomHeight
                      ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                      : 'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-300/70 text-cyan-100'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.3]" aria-hidden="true" />
                  <span>Default</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHeightPanelOpen(false)}
                  aria-label="Close height panel"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer active:scale-95 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <X className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Numbering Buttons 4 to 9 (16:4 Min -> 16:9 Max) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-300">
                <span>Height Ratio (16:4 Min — 16:9 Max)</span>
                <span className="text-amber-300 font-mono-tabular">
                  {heightSetting.ratio === 9
                    ? 'Actual 16:9'
                    : `Selected 16:${heightSetting.ratio}`}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                {HEIGHT_RATIOS.map((num) => {
                  const isSelected = heightSetting.ratio === num;
                  const belowSafe = num + 0.05 < cropInfo.minSafeRatio;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        onChangeHeightSetting({
                          ...heightSetting,
                          ratio: num,
                        })
                      }
                      aria-label={`Set aspect ratio 16:${num}`}
                      aria-pressed={isSelected}
                      className={`h-10 rounded-xl border font-extrabold text-sm font-mono-tabular flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                        isSelected
                          ? 'bg-amber-400 border-amber-100 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                          : belowSafe
                            ? 'bg-slate-800/75 hover:bg-slate-700/80 border-amber-400/35 text-slate-300'
                            : 'bg-[#172447] hover:bg-[#1E315E] border-cyan-400/45 text-white'
                      }`}
                    >
                      <span className="leading-none">{num}</span>
                      {belowSafe && (
                        <span
                          className={`text-[8px] leading-none mt-0.5 font-bold ${
                            isSelected ? 'text-slate-900' : 'text-amber-300/90'
                          }`}
                        >
                          Safe
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Top vs Bottom Empty-Space Removal Cursor */}
            <div className="rounded-xl bg-black/35 border border-white/10 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                <span className="text-slate-200">
                  Remove Cursor (Niche ↔ Upar)
                </span>
                <span className="text-cyan-300 font-mono-tabular">
                  Top -{Math.round(cropInfo.topCrop * 100)}% · Bottom -{Math.round(cropInfo.bottomCrop * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeHeightSetting({ ...heightSetting, topBias: 0 })
                  }
                  className={`px-2 py-1 rounded-md text-[10px] font-extrabold border cursor-pointer transition-colors ${
                    heightSetting.topBias <= 0.15
                      ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Niche Se
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(heightSetting.topBias * 100)}
                  onChange={(e) =>
                    onChangeHeightSetting({
                      ...heightSetting,
                      topBias: Number(e.currentTarget.value) / 100,
                    })
                  }
                  aria-label="Choose whether to remove empty space from bottom or top"
                  className="flex-1 accent-amber-400 cursor-pointer touch-pan-x"
                />

                <button
                  type="button"
                  onClick={() =>
                    onChangeHeightSetting({ ...heightSetting, topBias: 1 })
                  }
                  className={`px-2 py-1 rounded-md text-[10px] font-extrabold border cursor-pointer transition-colors ${
                    heightSetting.topBias >= 0.85
                      ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                      : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Upar Se
                </button>
              </div>
            </div>

            {/* Active-Work Protection Notice */}
            {cropInfo.isProtectedLimit && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/45 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>
                  Is video mein kaam wala hissa safe hai — sirf khali jagah hi hide ki gayi hai (Safe min 16:{formatRatioNum(cropInfo.minSafeRatio)}).
                </span>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }
);

PureVideoPlayer.displayName = 'PureVideoPlayer';

// ---------- MAIN DOUBLE-CLICK SCREEN (VIDEO + TOP-LEFT 6-ICON DROPDOWN -> FULL-SCREEN PDF OVERLAY) ----------

interface PostDoubleClickVideosProps {
  screenIndex: number;
  showNumbering?: boolean;
  controlsVisible?: boolean;
  topPaddingClass?: string;
  onToggleNumbering?: () => void;
  onNavigate?: (route: ActiveRoute) => void;
  onPdfVisibilityChange?: (isOpen: boolean) => void;
  onBlankSpaceTap?: () => void;
  onContentScroll?: (scrollTop: number) => void;
}

export const PostDoubleClickVideos: React.FC<PostDoubleClickVideosProps> = memo(
  ({
    screenIndex,
    showNumbering = false,
    controlsVisible = true,
    topPaddingClass = 'pt-[100px] sm:pt-[108px]',
    onToggleNumbering,
    onNavigate,
    onPdfVisibilityChange,
    onBlankSpaceTap,
    onContentScroll,
  }) => {
    const videoScrollRef = useRef<HTMLDivElement | null>(null);
    const safeIndex = Math.max(
      0,
      Math.min(screenIndex, DOUBLE_CLICK_VIDEO_SCREENS.length - 1)
    );
    const video = DOUBLE_CLICK_VIDEO_SCREENS[safeIndex];
    const [showPdf, setShowPdf] = useState<boolean>(false);
    const [videoHeights, setVideoHeights] = useState<
      Record<string, VideoHeightSetting>
    >(() => loadSavedVideoHeights());
    const blankTapStartRef = useRef<{ x: number; y: number } | null>(null);

    const currentHeightSetting =
      videoHeights[video.id] ?? DEFAULT_VIDEO_HEIGHT;

    const handleChangeHeightSetting = useCallback(
      (next: VideoHeightSetting) => {
        setVideoHeights((prev) => {
          const isDefault =
            next.ratio === DEFAULT_VIDEO_HEIGHT.ratio &&
            Math.abs(next.topBias - DEFAULT_VIDEO_HEIGHT.topBias) < 0.001;
          let updated: Record<string, VideoHeightSetting>;
          if (isDefault) {
            updated = { ...prev };
            delete updated[video.id];
          } else {
            updated = { ...prev, [video.id]: next };
          }
          saveVideoHeights(updated);
          return updated;
        });
      },
      [video.id]
    );

    // Reset PDF visibility and scroll position whenever switching videos
    useEffect(() => {
      setShowPdf(false);
      videoScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    }, [video.id]);

    // Generate learning-points PDF pages only when PDF overlay is actually opened
    const learningSheet = useMemo(() => {
      if (!showPdf) return null;
      return getOrCreateDoubleClickVideoSheet(video, safeIndex);
    }, [showPdf, video, safeIndex]);

    // Gently warm only immediate next/prev video JIT draw paths during idle time
    useEffect(() => {
      let cancelled = false;
      const total = DOUBLE_CLICK_VIDEO_SCREENS.length;
      const queue: number[] = [];
      if (safeIndex + 1 < total) queue.push(safeIndex + 1);
      if (safeIndex - 1 >= 0) queue.push(safeIndex - 1);

      let cursor = 0;
      let timerId: number | null = null;
      const win = window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      let idleId: number | null = null;

      const stepPreload = () => {
        if (cancelled || cursor >= queue.length) return;
        const idxToWarm = queue[cursor++];
        const targetVideo = DOUBLE_CLICK_VIDEO_SCREENS[idxToWarm];
        if (targetVideo) {
          void prefetchDoubleClickVideoContent(targetVideo, idxToWarm).finally(
            () => {
              if (!cancelled && cursor < queue.length) {
                timerId = window.setTimeout(stepPreload, 120);
              }
            }
          );
        }
      };

      const startId = window.setTimeout(() => {
        if (cancelled) return;
        if (typeof win.requestIdleCallback === 'function') {
          idleId = win.requestIdleCallback(stepPreload, { timeout: 1200 });
        } else {
          stepPreload();
        }
      }, 250);

      return () => {
        cancelled = true;
        window.clearTimeout(startId);
        if (timerId !== null) window.clearTimeout(timerId);
        if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleId);
        }
      };
    }, [safeIndex]);

    const handleOpenPdf = useCallback(() => {
      setShowPdf(true);
      onPdfVisibilityChange?.(true);
    }, [onPdfVisibilityChange]);

    const handleHidePdf = useCallback(() => {
      setShowPdf(false);
      onPdfVisibilityChange?.(false);
    }, [onPdfVisibilityChange]);

    const handleBlankPointerDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (
          e.target instanceof Element &&
          e.target.closest(
            '[data-video-surface="true"], [data-pdf-overlay="true"], button, a, input'
          )
        ) {
          blankTapStartRef.current = null;
          return;
        }
        blankTapStartRef.current = { x: e.clientX, y: e.clientY };
      },
      []
    );

    const handleBlankPointerUp = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const start = blankTapStartRef.current;
        blankTapStartRef.current = null;
        if (!start) return;
        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
        if (dist <= 10) {
          onBlankSpaceTap?.();
        }
      },
      [onBlankSpaceTap]
    );

    return (
      <div
        aria-label={`Double Click Video ${safeIndex + 1} of ${DOUBLE_CLICK_VIDEO_SCREENS.length}`}
        onPointerDown={handleBlankPointerDown}
        onPointerUp={handleBlankPointerUp}
        onPointerCancel={() => {
          blankTapStartRef.current = null;
        }}
        className="w-full flex-1 min-h-0 bg-[#06080F] flex flex-col relative overflow-hidden"
      >
        {/* 1. SCROLLABLE VIDEO AREA (SEPARATE FROM FIXED BOTTOM AD) */}
        <div
          ref={videoScrollRef}
          onScroll={(e) => {
            onContentScroll?.(e.currentTarget.scrollTop);
          }}
          className={`w-full flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y ${topPaddingClass} pb-4 flex flex-col`}
        >
          <PureVideoPlayer
            key={video.id}
            video={video}
            heightSetting={currentHeightSetting}
            onChangeHeightSetting={handleChangeHeightSetting}
            showNumbering={showNumbering}
            controlsVisible={controlsVisible}
            onToggleNumbering={onToggleNumbering}
            onOpenPdf={handleOpenPdf}
            onNavigate={onNavigate}
          />
        </div>

        {/* FIXED BOTTOM AD FOR DOUBLE CLICK / ANIMATION VIDEO (150px RESERVED, 100% WIDTH) */}
        <SmartNativeAdBar placementId="animation-video-bottom" />

        {/* 2. OVER-VIDEO FULL-SCREEN PDF OVERLAY WITH SEPARATE FIXED BOTTOM AD */}
        {showPdf && (
          <section
            data-pdf-overlay="true"
            aria-label={`Video ${video.number} PDF Notes`}
            className="fixed inset-0 z-50 bg-[#06080F] flex flex-col overflow-hidden"
          >
            {/* Scrollable PDF Content Container (Cannot overlap or move behind fixed bottom ad) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y relative">
              {/* Sticky Top-Left Red Eye Close Icon */}
              <div className="sticky top-0 z-40 h-0 overflow-visible pointer-events-none">
                <button
                  type="button"
                  data-pdf-toggle="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onTouchEnd={(e) => e.stopPropagation()}
                  onClick={handleHidePdf}
                  aria-label="Hide PDF"
                  title="Hide PDF"
                  className="pointer-events-auto mt-2 ml-2 w-9 h-9 bg-transparent border-0 text-red-600 hover:text-red-500 flex items-center justify-center cursor-pointer active:scale-90 transition-transform drop-shadow-[0_1px_3px_rgba(255,255,255,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-md"
                >
                  <EyeOff className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                </button>
              </div>

              <div className="w-full max-w-3xl mx-auto px-2 sm:px-4 pt-2 pb-6 flex flex-col gap-3">
                <div
                  aria-label={`Learning Points PDF for ${video.title}`}
                  className="w-full rounded-2xl overflow-hidden border border-amber-400/35 bg-white shadow-xl flex flex-col"
                >
                  {learningSheet?.pageDataUrls.map((pageUrl, pageIdx) => (
                    <img
                      key={`${video.id}-sheet-${pageIdx}`}
                      src={pageUrl}
                      alt={`${video.title} Learning Notes Page ${pageIdx + 1}`}
                      decoding="sync"
                      className="w-full block border-b border-stone-200 last:border-b-0 bg-white select-none"
                    />
                  ))}
                </div>

                {/* Bottom Red Hide Button at the Very End of PDF */}
                <div className="w-full flex justify-center pt-1 pb-2">
                  <button
                    type="button"
                    data-pdf-toggle="true"
                    onClick={handleHidePdf}
                    aria-label="Hide PDF"
                    className="w-full sm:w-auto min-h-[44px] px-7 rounded-xl bg-red-600 hover:bg-red-500 active:bg-red-700 border border-red-300/70 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <EyeOff className="w-4 h-4 stroke-[2.35]" aria-hidden="true" />
                    <span>Hide</span>
                  </button>
                </div>
              </div>
            </div>

            {/* FIXED BOTTOM AD FOR PDF NOTES (150px RESERVED, 100% WIDTH) */}
            <SmartNativeAdBar placementId="post-pdf-bottom" />
          </section>
        )}
      </div>
    );
  }
);

PostDoubleClickVideos.displayName = 'PostDoubleClickVideos';
