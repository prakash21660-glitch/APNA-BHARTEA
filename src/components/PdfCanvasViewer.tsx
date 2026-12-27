import { ZoomIn, ZoomOut } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import React, { useEffect, useRef, useState } from 'react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const LOCKED_VIEWPORT =
  'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
const PDF_ZOOM_VIEWPORT =
  'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes';

let activePdfViewerCount = 0;

function setViewportContent(content: string) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (meta) {
    meta.setAttribute('content', content);
  }
}

const PDF_ZOOM_LEVELS = [100, 125, 150, 200, 250] as const;
const PDF_ZOOM_WIDTH_CLASSES = [
  'w-full',
  'w-[125%]',
  'w-[150%]',
  'w-[200%]',
  'w-[250%]',
] as const;

interface PdfCanvasViewerProps {
  pdfBytes: Uint8Array;
  onContentClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  showZoomControls?: boolean;
  darkBackdrop?: boolean;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  pdfBytes,
  onContentClick,
  showZoomControls = true,
  darkBackdrop = false,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 390
  );
  const [zoomIdx, setZoomIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});

  // Unlock browser pinch-zoom ONLY while a PDF viewer is mounted, then restore strict lock
  useEffect(() => {
    activePdfViewerCount += 1;
    if (activePdfViewerCount === 1) {
      setViewportContent(PDF_ZOOM_VIEWPORT);
    }
    return () => {
      activePdfViewerCount = Math.max(0, activePdfViewerCount - 1);
      if (activePdfViewerCount === 0) {
        setViewportContent(LOCKED_VIEWPORT);
      }
    };
  }, []);

  // Reset zoom level when switching to a different PDF document
  useEffect(() => {
    setZoomIdx(0);
  }, [pdfBytes]);

  // Allow Ctrl/Cmd + Mouse Wheel zoom directly over the PDF surface
  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const handleWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.deltaY < 0) {
        setZoomIdx((prev) =>
          Math.min(PDF_ZOOM_LEVELS.length - 1, prev + 1)
        );
      } else if (e.deltaY > 0) {
        setZoomIdx((prev) => Math.max(0, prev - 1));
      }
    };
    outer.addEventListener('wheel', handleWheel, { passive: false });
    return () => outer.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setErrorMsg(null);
    setPdfDoc(null);
    setPageCount(0);

    const cloned = new Uint8Array(pdfBytes.length);
    cloned.set(pdfBytes);

    const task = pdfjsLib.getDocument({ data: cloned });
    task.promise
      .then((doc) => {
        if (cancelled) {
          void task.destroy();
          return;
        }
        setPdfDoc(doc);
        setPageCount(doc.numPages);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('PDF load karne mein samasya aayi.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      void task.destroy();
    };
  }, [pdfBytes]);

  useEffect(() => {
    if (!pdfDoc || pageCount === 0 || containerWidth <= 0) return;
    let cancelled = false;
    const activeTasks: Array<{ cancel: () => void }> = [];

    const renderPages = async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
        if (cancelled) return;
        const canvas = canvasRefs.current[pageNum];
        if (!canvas) continue;

        try {
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const cssScale = containerWidth / baseViewport.width;
          const renderViewport = page.getViewport({ scale: cssScale * dpr });

          canvas.width = Math.floor(renderViewport.width);
          canvas.height = Math.floor(renderViewport.height);
          canvas.style.width = '100%';
          canvas.style.height = 'auto';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          const renderTask = page.render({
            canvas,
            canvasContext: ctx,
            viewport: renderViewport,
          });
          activeTasks.push(renderTask);
          await renderTask.promise;
        } catch {
          // Ignore cancelled render tasks cleanly
        }
      }
    };

    void renderPages();

    return () => {
      cancelled = true;
      for (const task of activeTasks) {
        try {
          task.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [pdfDoc, pageCount, containerWidth]);

  const backdropCls = darkBackdrop ? 'bg-black' : 'bg-[#FFFFFF]';
  const loadingBgCls = darkBackdrop ? 'bg-black' : 'bg-[#06080F]';
  const canvasBorderCls = darkBackdrop
    ? 'border-b-4 border-black'
    : 'border-b border-stone-200';

  return (
    <div
      ref={outerRef}
      data-pdf-zoom-surface="true"
      data-pdf-zoomed={zoomIdx > 0 ? 'true' : 'false'}
      className={`w-full min-h-screen overflow-x-auto ${backdropCls} relative`}
    >
      <div
        ref={containerRef}
        onClick={onContentClick}
        className={`${PDF_ZOOM_WIDTH_CLASSES[zoomIdx]} min-h-screen ${backdropCls} flex flex-col select-text cursor-pointer transition-[width] duration-150 ease-out`}
      >
        {loading && (
          <div className={`w-full min-h-screen ${loadingBgCls} flex items-center justify-center p-6 text-sm font-bold text-amber-300`}>
            Loading PDF...
          </div>
        )}

        {errorMsg && !loading && (
          <div className={`w-full min-h-screen ${loadingBgCls} flex items-center justify-center p-6 text-sm font-bold text-rose-300 text-center`}>
            {errorMsg}
          </div>
        )}

        {!loading &&
          !errorMsg &&
          Array.from({ length: pageCount }, (_, i) => i + 1).map((pageNum) => (
            <canvas
              key={pageNum}
              ref={(el) => {
                canvasRefs.current[pageNum] = el;
              }}
              className={`w-full block ${canvasBorderCls} bg-white`}
            />
          ))}
      </div>

      {showZoomControls && !loading && !errorMsg && pageCount > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed bottom-4 right-3 sm:right-5 z-30 flex items-center gap-1 rounded-full bg-[#131B32] border border-amber-400/50 px-1.5 py-1 shadow-[0_6px_20px_rgba(0,0,0,0.55)]"
        >
          <button
            type="button"
            disabled={zoomIdx <= 0}
            onClick={() => setZoomIdx((prev) => Math.max(0, prev - 1))}
            aria-label="Zoom out PDF"
            className="w-7 h-7 rounded-full flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setZoomIdx(0)}
            aria-label="Reset PDF zoom"
            className="px-1.5 h-7 rounded-full font-mono-tabular text-[11px] font-bold text-amber-300 hover:bg-white/10 cursor-pointer transition-colors"
          >
            {PDF_ZOOM_LEVELS[zoomIdx]}%
          </button>

          <button
            type="button"
            disabled={zoomIdx >= PDF_ZOOM_LEVELS.length - 1}
            onClick={() =>
              setZoomIdx((prev) =>
                Math.min(PDF_ZOOM_LEVELS.length - 1, prev + 1)
              )
            }
            aria-label="Zoom in PDF"
            className="w-7 h-7 rounded-full flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
