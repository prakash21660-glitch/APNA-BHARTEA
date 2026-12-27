import {
  BookOpen,
  Check,
  Crop,
  FileText,
  Gamepad2,
  ImagePlus,
  Maximize2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createThreeBookImages,
  DEFAULT_STORE_BOOKS,
  getBookSlides,
} from '../data/storeBooks';
import { AppProgressState, StoreBookCategory, StoreBookItem } from '../types';
import { saveBookPdfToDb } from '../utils/pdfStorage';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';
import { CoinBalanceBox } from './SharedChrome';

export interface CropQueueItem {
  id: string;
  originalSrc: string;
  fileName?: string;
}

interface BookImageCropperModalProps {
  queue: CropQueueItem[];
  currentIndex: number;
  onConfirmCurrent: (croppedDataUrl: string) => void;
  onSkipCurrent?: () => void;
  onClose: () => void;
}

const CROP_OUTPUT_WIDTH = 720;
const CROP_OUTPUT_HEIGHT = 540;

function exportCroppedCanvas(
  img: HTMLImageElement,
  frameWidth: number,
  frameHeight: number,
  zoom: number,
  offsetX: number,
  offsetY: number
): string {
  const nw = img.naturalWidth || CROP_OUTPUT_WIDTH;
  const nh = img.naturalHeight || CROP_OUTPUT_HEIGHT;

  const baseScale = Math.max(frameWidth / nw, frameHeight / nh);
  const totalScale = baseScale * zoom;
  const dispW = nw * totalScale;
  const dispH = nh * totalScale;

  const imgLeft = frameWidth / 2 + offsetX - dispW / 2;
  const imgTop = frameHeight / 2 + offsetY - dispH / 2;

  const sx = Math.max(0, -imgLeft / totalScale);
  const sy = Math.max(0, -imgTop / totalScale);
  const sw = Math.min(nw - sx, frameWidth / totalScale);
  const sh = Math.min(nh - sy, frameHeight / totalScale);

  const canvas = document.createElement('canvas');
  canvas.width = CROP_OUTPUT_WIDTH;
  canvas.height = CROP_OUTPUT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img.src;

  ctx.fillStyle = '#080B14';
  ctx.fillRect(0, 0, CROP_OUTPUT_WIDTH, CROP_OUTPUT_HEIGHT);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, CROP_OUTPUT_WIDTH, CROP_OUTPUT_HEIGHT);

  const webp = canvas.toDataURL('image/webp', 0.84);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', 0.86);
}

const BookImageCropperModal: React.FC<BookImageCropperModalProps> = ({
  queue,
  currentIndex,
  onConfirmCurrent,
  onSkipCurrent,
  onClose,
}) => {
  const item = queue[currentIndex];
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  const [frameSize, setFrameSize] = useState({ width: 320, height: 240 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const updateSize = () => {
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [item?.id]);

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize({ width: 0, height: 0 });
  }, [item?.id]);

  const clampOffset = useCallback(
    (rawX: number, rawY: number, targetZoom: number) => {
      if (naturalSize.width === 0 || naturalSize.height === 0) {
        return { x: 0, y: 0 };
      }
      const baseScale = Math.max(
        frameSize.width / naturalSize.width,
        frameSize.height / naturalSize.height
      );
      const dispW = naturalSize.width * baseScale * targetZoom;
      const dispH = naturalSize.height * baseScale * targetZoom;
      const maxX = Math.max(0, (dispW - frameSize.width) / 2);
      const maxY = Math.max(0, (dispH - frameSize.height) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, rawX)),
        y: Math.max(-maxY, Math.min(maxY, rawY)),
      };
    },
    [frameSize.height, frameSize.width, naturalSize.height, naturalSize.width]
  );

  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom));
  }, [zoom, clampOffset]);

  if (!item) return null;

  const baseScale =
    naturalSize.width > 0 && naturalSize.height > 0
      ? Math.max(
          frameSize.width / naturalSize.width,
          frameSize.height / naturalSize.height
        )
      : 1;
  const dispW = naturalSize.width * baseScale * zoom;
  const dispH = naturalSize.height * baseScale * zoom;
  const maxOffsetX = Math.max(0, (dispW - frameSize.width) / 2);
  const maxOffsetY = Math.max(0, (dispH - frameSize.height) / 2);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: offset.x,
      origOffsetY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setOffset(clampOffset(drag.origOffsetX + dx, drag.origOffsetY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img || naturalSize.width === 0) {
      onConfirmCurrent(item.originalSrc);
      return;
    }
    const cropped = exportCroppedCanvas(
      img,
      frameSize.width,
      frameSize.height,
      zoom,
      offset.x,
      offset.y
    );
    onConfirmCurrent(cropped);
  };

  return (
    <div
      className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-[70] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Select Important Book Area For Store"
    >
      <div
        className="fixed inset-x-0 top-14 sm:top-16 bottom-0 bg-black/45"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1A2544] to-[#131C34] border-2 border-amber-400/75 p-4 sm:p-5 space-y-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Crop className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                Store Preview Crop ({currentIndex + 1}/{queue.length})
              </h3>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Drag &amp; zoom to select the important part students see on Store
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel crop"
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-300/90 px-1">
            <span>Student Store View (4:3)</span>
            <span className="font-mono-tabular text-slate-400">
              Zoom {zoom.toFixed(1)}x
            </span>
          </div>

          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#06080F] border-2 border-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.2)] touch-none select-none cursor-grab active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={item.originalSrc}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({
                  width: el.naturalWidth,
                  height: el.naturalHeight,
                });
              }}
              style={
                naturalSize.width > 0
                  ? {
                      width: `${dispW}px`,
                      height: `${dispH}px`,
                      transform: `translate3d(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px), 0)`,
                      left: '50%',
                      top: '50%',
                    }
                  : undefined
              }
              className="absolute max-w-none pointer-events-none select-none"
            />

            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none transition-opacity duration-150 ${
                isDragging ? 'opacity-80' : 'opacity-35'
              }`}
            >
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
            </div>
          </div>
        </div>

        <div className="space-y-2.5 bg-white/[0.03] border border-white/10 rounded-2xl p-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))
              }
              aria-label="Zoom out"
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <input
              type="range"
              min={1}
              max={3.5}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Zoom image"
              className="flex-1 accent-amber-400 cursor-pointer h-1.5"
            />

            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))
              }
              aria-label="Zoom in"
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setOffset(clampOffset(offset.x, maxOffsetY, zoom))
                }
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => setOffset({ x: 0, y: 0 })}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3 text-amber-300" />
                <span>Center</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setOffset(clampOffset(offset.x, -maxOffsetY, zoom))
                }
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
              >
                Bottom
              </button>
              {maxOffsetX > 4 && (
                <button
                  type="button"
                  onClick={() =>
                    setOffset(clampOffset(maxOffsetX, offset.y, zoom))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                >
                  Left
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          {onSkipCurrent ? (
            <button
              type="button"
              onClick={onSkipCurrent}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Skip
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_6px_20px_rgba(251,191,36,0.28)]"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>
              {currentIndex + 1 < queue.length
                ? 'Save Part & Next'
                : 'Use This Area'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DraftBookImage {
  id: string;
  originalSrc: string;
  croppedSrc: string;
}

const BookPhotoCarousel: React.FC<{
  images: string[];
  alt: string;
  syncTick: number;
  isPaused: boolean;
}> = memo(({ images, alt, syncTick, isPaused }) => {
  const [index, setIndex] = useState(0);
  const prevTickRef = useRef(syncTick);
  const safeImages = images.length > 0 ? images : [];

  useEffect(() => {
    if (prevTickRef.current === syncTick) return;
    prevTickRef.current = syncTick;
    if (!isPaused && safeImages.length > 1) {
      setIndex((prev) => (prev + 1) % safeImages.length);
    }
  }, [syncTick, isPaused, safeImages.length]);

  const safeIndex = safeImages.length > 0 ? index % safeImages.length : 0;

  return (
    <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#080B14]">
      <div
        style={{ transform: `translate3d(-${safeIndex * 100}%, 0, 0)` }}
        className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
      >
        {safeImages.map((src, i) => (
          <img
            key={`${i}-${src.slice(0, 32)}`}
            src={src}
            alt={alt}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            className="w-full h-full shrink-0 object-cover select-none"
          />
        ))}
      </div>

      {safeImages.length > 1 && (
        <div
          aria-hidden="true"
          className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-1 z-10 pointer-events-none"
        >
          {safeImages.map((_, i) => (
            <span
              key={i}
              className={`h-[2px] rounded-[1px] transition-[width,background-color] duration-300 ${
                i === safeIndex
                  ? 'w-4 bg-amber-400'
                  : 'w-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

BookPhotoCarousel.displayName = 'BookPhotoCarousel';

const SpinningCoin3D: React.FC<{ active?: boolean }> = memo(
  ({ active = true }) => (
    <span
      aria-hidden="true"
      className="[perspective:240px] w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center shrink-0"
    >
      <span
        className={`[transform-style:preserve-3d] animate-coin-spin ${
          active ? '' : 'coin-paused'
        } relative w-6 h-6 sm:w-7 sm:h-7 block`}
      >
        <span className="absolute inset-0 rounded-full bg-gradient-to-b from-amber-600 via-yellow-500 to-amber-800 border border-amber-900/75" />

        <span className="[transform:translateZ(2px)] [backface-visibility:hidden] absolute inset-0 rounded-full bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-600 border border-yellow-200/90 shadow-[inset_0_0_4px_rgba(120,53,15,0.6),0_0_8px_rgba(251,191,36,0.4)] flex items-center justify-center text-amber-950 font-black text-xs sm:text-sm">
          ₹
        </span>

        <span className="[transform:rotateY(180deg)_translateZ(2px)] [backface-visibility:hidden] absolute inset-0 rounded-full bg-gradient-to-br from-yellow-100 via-amber-400 to-amber-600 border border-yellow-200/90 shadow-[inset_0_0_4px_rgba(120,53,15,0.6),0_0_8px_rgba(251,191,36,0.4)] flex items-center justify-center text-amber-950 font-black text-xs sm:text-sm">
          ₹
        </span>
      </span>
    </span>
  )
);

SpinningCoin3D.displayName = 'SpinningCoin3D';

interface StoreBookCardProps {
  book: StoreBookItem;
  owned: boolean;
  syncTick: number;
  isPaused: boolean;
  onPauseChange: (bookId: string | null) => void;
  onOpenBookDetail: (bookId: string) => void;
  onDeleteCustomBook: (bookId: string) => void;
}

const StoreBookCard: React.FC<StoreBookCardProps> = memo(
  ({
    book,
    owned,
    syncTick,
    isPaused,
    onPauseChange,
    onOpenBookDetail,
    onDeleteCustomBook,
  }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [isNearViewport, setIsNearViewport] = useState(false);

    useEffect(() => {
      const el = cardRef.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        setIsNearViewport(true);
        return;
      }
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsNearViewport(entry.isIntersecting);
          }
        },
        { rootMargin: '220px 0px' }
      );
      io.observe(el);
      return () => io.disconnect();
    }, []);

    const slides = useMemo(
      () => (isNearViewport ? getBookSlides(book) : []),
      [book, isNearViewport]
    );
    const pressStartRef = useRef<number>(0);
    const suppressNextClickRef = useRef<boolean>(false);

    return (
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (suppressNextClickRef.current) {
            suppressNextClickRef.current = false;
            return;
          }
          onOpenBookDetail(book.id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenBookDetail(book.id);
          }
        }}
        aria-label={`View ${book.title}`}
        className="cv-auto-store-card w-full rounded-2xl bg-[#0D101B] border border-amber-500/35 hover:border-amber-400/75 overflow-hidden flex flex-col shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        {/* BOX 1: Book Photo Box (Synced GPU Slide + Hold to Pause) */}
        <div
          onPointerDown={() => {
            pressStartRef.current = Date.now();
            suppressNextClickRef.current = false;
            onPauseChange(book.id);
          }}
          onPointerUp={() => {
            if (Date.now() - pressStartRef.current >= 250) {
              suppressNextClickRef.current = true;
            }
            onPauseChange(null);
          }}
          onPointerLeave={() => onPauseChange(null)}
          onPointerCancel={() => onPauseChange(null)}
          onContextMenu={(e) => e.preventDefault()}
          className="w-full block"
        >
          {slides.length > 0 ? (
            <BookPhotoCarousel
              images={slides}
              alt={book.title}
              syncTick={syncTick}
              isPaused={isPaused || !isNearViewport}
            />
          ) : (
            <div
              aria-hidden="true"
              className={`w-full aspect-[4/3] bg-gradient-to-br ${book.coverGradient}`}
            />
          )}
        </div>

        {/* BOX 2: Title & Metadata Strip + 3D Spinning Golden Coin & Price */}
        <div className="w-full bg-[#130C08] border-t border-amber-500/30 px-2.5 sm:px-3.5 pt-2.5 pb-2.5 flex-1 flex flex-col justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">
              {book.title}
            </h2>
            <p className="text-[10px] sm:text-[11px] font-medium text-amber-200/75 truncate">
              {book.author} · {book.pageCount || book.storySections?.length || 15} Pages · Visual PDF
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <SpinningCoin3D active={isNearViewport} />

              <span className="text-base sm:text-lg font-extrabold text-emerald-400 font-mono-tabular leading-none">
                ₹{book.priceRupees}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {owned && (
                <span className="text-[11px] font-bold text-emerald-300">
                  Unlocked
                </span>
              )}

              {book.isCustom && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteCustomBook(book.id);
                  }}
                  aria-label={`Delete ${book.title}`}
                  className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

StoreBookCard.displayName = 'StoreBookCard';

interface StoreViewProps {
  progress: AppProgressState;
  onSubScreenChange?: (subId: string | null) => void;
  onOpenBookDetail: (bookId: string) => void;
  onOpenCoinGame: () => void;
  onAddCustomBook: (book: StoreBookItem) => void;
  onDeleteCustomBook: (bookId: string) => void;
}

const STORE_BATCH_SIZE = 16;

export const StoreView: React.FC<StoreViewProps> = ({
  progress,
  onSubScreenChange,
  onOpenBookDetail,
  onOpenCoinGame,
  onAddCustomBook,
  onDeleteCustomBook,
}) => {
  const storeAdmin = useSectionAdminConfig('store');
  const [filter, setFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [renderLimit, setRenderLimit] = useState(STORE_BATCH_SIZE);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [syncTick, setSyncTick] = useState(0);
  const [pausedBookId, setPausedBookId] = useState<string | null>(null);
  const storeSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setSyncTick((prev) => prev + 1);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  // Add custom book form state
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] =
    useState<StoreBookCategory>('IIT JEE');
  const [newPrice, setNewPrice] = useState('5');
  const [newSummary, setNewSummary] = useState('');
  const [newContent, setNewContent] = useState('');
  const [draftImages, setDraftImages] = useState<DraftBookImage[]>([]);
  const [cropQueue, setCropQueue] = useState<CropQueueItem[]>([]);
  const [cropIndex, setCropIndex] = useState(0);
  const [recropTargetId, setRecropTargetId] = useState<string | null>(null);
  const [newPdfBytes, setNewPdfBytes] = useState<Uint8Array | null>(null);
  const [newPdfDataUrl, setNewPdfDataUrl] = useState<string | undefined>(
    undefined
  );
  const [newPdfName, setNewPdfName] = useState<string>('');

  useEffect(() => {
    if (cropQueue.length > 0) {
      onSubScreenChange?.('store-image-cropper');
    } else if (addModalOpen) {
      onSubScreenChange?.('store-add-book');
    } else {
      onSubScreenChange?.(null);
    }
  }, [addModalOpen, cropQueue.length, onSubScreenChange]);

  const activeStoreCategories = useMemo(
    () => storeAdmin.storeCategories.filter((c) => c.enabled),
    [storeAdmin.storeCategories]
  );

  useEffect(() => {
    if (
      activeStoreCategories.length > 0 &&
      !activeStoreCategories.some((c) => c.id === filter)
    ) {
      setFilter(activeStoreCategories[0].id);
    }
  }, [activeStoreCategories, filter]);

  const allBooks = useMemo(
    () => [...progress.customStoreBooks, ...DEFAULT_STORE_BOOKS],
    [progress.customStoreBooks]
  );

  const visibleBooks = useMemo(() => {
    const byCategory =
      filter === 'All'
        ? allBooks
        : allBooks.filter(
            (b) =>
              b.category === filter ||
              b.category.toLowerCase() === filter.toLowerCase()
          );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q)
    );
  }, [allBooks, filter, searchQuery]);

  const unlockedSet = useMemo(
    () => new Set(progress.unlockedBookIds),
    [progress.unlockedBookIds]
  );

  useEffect(() => {
    setRenderLimit(STORE_BATCH_SIZE);
  }, [filter, searchQuery]);

  const renderedBooks = useMemo(
    () => visibleBooks.slice(0, renderLimit),
    [renderLimit, visibleBooks]
  );
  const hasMoreBooks = renderLimit < visibleBooks.length;

  useEffect(() => {
    if (!hasMoreBooks) return;
    const el = storeSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRenderLimit(visibleBooks.length);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRenderLimit((prev) =>
            Math.min(visibleBooks.length, prev + STORE_BATCH_SIZE)
          );
        }
      },
      { rootMargin: '420px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMoreBooks, visibleBooks.length]);

  const handlePauseChange = useCallback((bookId: string | null) => {
    setPausedBookId(bookId);
  }, []);

  const handleCoverImagesPick = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const picked = Array.from(files);
    e.target.value = '';

    const loadedItems: CropQueueItem[] = await Promise.all(
      picked.map(
        (file, idx) =>
          new Promise<CropQueueItem>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
                originalSrc:
                  typeof reader.result === 'string' ? reader.result : '',
                fileName: file.name,
              });
            };
            reader.onerror = () =>
              resolve({
                id: `img-${Date.now()}-${idx}`,
                originalSrc: '',
              });
            reader.readAsDataURL(file);
          })
      )
    );

    const validQueue = loadedItems.filter((item) => Boolean(item.originalSrc));
    if (validQueue.length > 0) {
      setRecropTargetId(null);
      setCropQueue(validQueue);
      setCropIndex(0);
    }
  };

  const handleConfirmCrop = (croppedDataUrl: string) => {
    const currentItem = cropQueue[cropIndex];
    if (!currentItem) {
      setCropQueue([]);
      return;
    }

    if (recropTargetId) {
      setDraftImages((prev) =>
        prev.map((img) =>
          img.id === recropTargetId
            ? { ...img, croppedSrc: croppedDataUrl }
            : img
        )
      );
      setRecropTargetId(null);
      setCropQueue([]);
      setCropIndex(0);
      return;
    }

    setDraftImages((prev) => [
      ...prev,
      {
        id: currentItem.id,
        originalSrc: currentItem.originalSrc,
        croppedSrc: croppedDataUrl,
      },
    ]);

    if (cropIndex + 1 < cropQueue.length) {
      setCropIndex((prev) => prev + 1);
    } else {
      setCropQueue([]);
      setCropIndex(0);
    }
  };

  const handleSkipCrop = () => {
    if (cropIndex + 1 < cropQueue.length) {
      setCropIndex((prev) => prev + 1);
    } else {
      setCropQueue([]);
      setCropIndex(0);
    }
  };

  const handleOpenRecrop = (draft: DraftBookImage) => {
    setRecropTargetId(draft.id);
    setCropQueue([{ id: draft.id, originalSrc: draft.originalSrc }]);
    setCropIndex(0);
  };

  const handlePdfPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      setNewPdfBytes(new Uint8Array(buffer));
      setNewPdfName(file.name);
      if (file.size <= 150 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setNewPdfDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(file);
      } else {
        setNewPdfDataUrl(undefined);
      }
    } catch {
      // Ignore file read failure
    }
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const maxPrice = Math.max(0, storeAdmin.storeMaxPriceLimit || 9);
    const parsedPrice = Math.min(
      maxPrice,
      Math.max(0, Math.floor(Number(newPrice) || 0))
    );
    const title = newTitle.trim();
    const author = newAuthor.trim() || 'My Bhartea Book';
    const summary =
      newSummary.trim() ||
      'Personal study & motivational book added to your Bhartea library.';
    const contentPreview =
      newContent.trim() ||
      newSummary.trim() ||
      'Open anytime to read your saved notes and chapters.';

    const fallbackSlides = createThreeBookImages({
      title,
      author,
      category: newCategory,
      summary,
      contentPreview,
      primaryColor: newCategory === 'IIT JEE' ? '#1D4ED8' : '#B45309',
      secondaryColor: newCategory === 'IIT JEE' ? '#0B173D' : '#271104',
      accentColor: newCategory === 'IIT JEE' ? '#93C5FD' : '#FCD34D',
    });

    const createdId = `custom-book-${Date.now()}`;
    if (newPdfBytes) {
      void saveBookPdfToDb(createdId, newPdfBytes);
    }

    const croppedCoverUrls = draftImages.map((img) => img.croppedSrc);

    const created: StoreBookItem = {
      id: createdId,
      title,
      author,
      category: newCategory,
      priceRupees: parsedPrice,
      coverGradient:
        newCategory === 'IIT JEE'
          ? 'from-[#1D4ED8] via-[#1E3A8A] to-[#0B173D]'
          : 'from-[#B45309] via-[#78350F] to-[#271104]',
      badgeColor:
        newCategory === 'IIT JEE'
          ? 'bg-blue-500/25 text-blue-200 border-blue-400/50'
          : 'bg-amber-500/25 text-amber-200 border-amber-400/50',
      summary,
      contentPreview,
      coverImages:
        croppedCoverUrls.length > 0 ? croppedCoverUrls : fallbackSlides,
      pdfDataUrl: newPdfDataUrl,
      isCustom: true,
    };
    onAddCustomBook(created);
    setNewTitle('');
    setNewAuthor('');
    setNewPrice('5');
    setNewSummary('');
    setNewContent('');
    setDraftImages([]);
    setCropQueue([]);
    setCropIndex(0);
    setRecropTargetId(null);
    setNewPdfBytes(null);
    setNewPdfDataUrl(undefined);
    setNewPdfName('');
    setAddModalOpen(false);
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 pb-28 space-y-4">
      {/* Store Header + Virtual ₹ Balance + Add Book Button */}
      <section className="w-full rounded-2xl bg-[#130B07]/95 border border-amber-500/35 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold text-white tracking-wide flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <span>{storeAdmin.storeHeaderTitle || 'BHARTEA BOOK STORE'}</span>
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
            {storeAdmin.storeHeaderSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <CoinBalanceBox coins={progress.coins} size="topbar" />

          {storeAdmin.storeShowEarnCoinBtn && (
            <button
              type="button"
              onClick={onOpenCoinGame}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/55 text-emerald-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Gamepad2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Earn Coin</span>
            </button>
          )}

          {storeAdmin.storeShowAddBookBtn && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Book</span>
            </button>
          )}
        </div>
      </section>

      {/* Filter Tabs + Book Search */}
      {(activeStoreCategories.length > 0 || storeAdmin.storeShowSearch) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-0.5">
          {activeStoreCategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {activeStoreCategories.map((tab) => {
                const active = filter === tab.id;
                const count =
                  tab.id === 'All'
                    ? allBooks.length
                    : allBooks.filter(
                        (b) =>
                          b.category === tab.id ||
                          b.category.toLowerCase() === tab.id.toLowerCase()
                      ).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    style={
                      active && tab.accentColor
                        ? { borderColor: tab.accentColor }
                        : undefined
                    }
                    className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      active
                        ? 'bg-[#261409] border-2 border-amber-500 text-white shadow-[0_0_12px_rgba(249,115,22,0.3)]'
                        : 'bg-[#130B07] border border-amber-500/20 text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {storeAdmin.storeShowSearch && (
            <div className="relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-amber-300/75 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="किताब या विषय खोजें..."
                aria-label="Search store books"
                className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-xl bg-[#130B07] border border-amber-500/25 focus:border-amber-400 focus:outline-none text-xs text-white placeholder:text-slate-400"
              />
            </div>
          )}
        </div>
      )}

      {/* Books Grid — Entire Book Card Opens Book Detail Page */}
      {renderedBooks.length > 0 ? (
        <>
          <section
            aria-label="Books Grid"
            className={`w-full grid ${
              storeAdmin.storeGridCols === 3
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                : 'grid-cols-2 landscape:grid-cols-3 lg:grid-cols-4'
            } gap-3 sm:gap-4`}
          >
            {renderedBooks.map((book) => (
              <StoreBookCard
                key={book.id}
                book={book}
                owned={unlockedSet.has(book.id)}
                syncTick={syncTick}
                isPaused={pausedBookId === book.id}
                onPauseChange={handlePauseChange}
                onOpenBookDetail={onOpenBookDetail}
                onDeleteCustomBook={onDeleteCustomBook}
              />
            ))}
          </section>
          {hasMoreBooks && (
            <div
              ref={storeSentinelRef}
              aria-hidden="true"
              className="h-6 w-full"
            />
          )}
        </>
      ) : (
        <div className="rounded-2xl bg-[#130B07] border border-amber-500/25 p-6 text-center space-y-2">
          <p className="text-sm font-bold text-white">कोई किताब नहीं मिली</p>
          <p className="text-xs text-slate-400">
            कृपया कोई दूसरा शब्द खोजें या All फ़िल्टर चुनें।
          </p>
        </div>
      )}

      {/* Add Your Own Book Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Add Book To Store"
        >
          <div
            className="fixed inset-x-0 top-14 sm:top-16 bottom-0 bg-black/45"
            onClick={() => setAddModalOpen(false)}
          />

          <form
            onSubmit={handleCreateBook}
            className="relative z-10 w-full max-w-lg max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1A2544] to-[#131C34] border-2 border-amber-400/75 p-5 space-y-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-bold text-white">
                Add Book (Virtual ₹ Format)
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close Add Book"
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Book Title"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="Author / Subject"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
              />

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-300 font-bold text-sm">
                  ₹
                </span>
                <input
                  type="number"
                  min={0}
                  max={storeAdmin.storeMaxPriceLimit || 9}
                  value={newPrice}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                    setNewPrice(digits);
                  }}
                  placeholder={`0-${storeAdmin.storeMaxPriceLimit || 9}`}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeStoreCategories
                .filter((cat) => cat.id !== 'All')
                .map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewCategory(cat.id as StoreBookCategory)}
                    className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                      newCategory === cat.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
            </div>

            <textarea
              rows={2}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Short description..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />

            <textarea
              rows={3}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Book story / study chapters text..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />

            {draftImages.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-amber-300/90">
                  Store Card Preview (Tap crop icon to adjust important part)
                </p>
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {draftImages.map((img, i) => (
                    <div
                      key={img.id}
                      className="relative w-24 aspect-[4/3] rounded-xl overflow-hidden border border-amber-400/50 shrink-0 bg-black"
                    >
                      <img
                        src={img.croppedSrc}
                        alt={`Slide ${i + 1}`}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleOpenRecrop(img)}
                        aria-label={`Adjust visible part of image ${i + 1}`}
                        className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-bold text-[9px] inline-flex items-center gap-0.5 cursor-pointer shadow"
                      >
                        <Crop className="w-2.5 h-2.5" />
                        <span>Crop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftImages((prev) =>
                            prev.filter((item) => item.id !== img.id)
                          )
                        }
                        aria-label={`Remove image ${i + 1}`}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-amber-300" />
                  <span>
                    {draftImages.length > 0
                      ? `Images (${draftImages.length})`
                      : 'Upload Images'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleCoverImagesPick}
                    className="hidden"
                  />
                </label>

                <label className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer">
                  <FileText className="w-4 h-4 text-cyan-300" />
                  <span className="max-w-[120px] truncate">
                    {newPdfName || 'Attach PDF'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfPick}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer ml-auto"
              >
                Save Book
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive 4:3 Book Image Crop & Framing Selector */}
      {cropQueue.length > 0 && (
        <BookImageCropperModal
          queue={cropQueue}
          currentIndex={cropIndex}
          onConfirmCurrent={handleConfirmCrop}
          onSkipCurrent={
            !recropTargetId && cropQueue.length > 1 ? handleSkipCrop : undefined
          }
          onClose={() => {
            setCropQueue([]);
            setCropIndex(0);
            setRecropTargetId(null);
          }}
        />
      )}
    </main>
  );
};
