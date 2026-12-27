import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  File,
  FileSpreadsheet,
  FileText,
  Film,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Music,
  Presentation,
  RefreshCw,
  WifiOff,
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
  readLocalDriveFolderCache,
  writeLocalDriveFolderCache,
} from '../data/subjectTeacherProfiles';
import {
  createCloudMediaBlobUrl,
  getCloudMediaAsset,
  saveCloudMediaAsset,
} from '../utils/cloudMediaCache';
import { buildBackendApiUrl } from '../utils/apiBase';
import {
  buildDriveEmbedPreviewUrl,
  loadCloudMediaConfig,
  parseCloudDriveLink,
  sanitizeCloudHttpsUrl,
} from '../utils/cloudMediaSystem';
import { isLowDataActive, useNetworkState } from '../utils/network';
import { CloudMediaBrowserCard, useCloudMedia } from './CloudMediaVault';
import { PdfCanvasViewer } from './PdfCanvasViewer';

export type DriveNodeKind =
  | 'folder'
  | 'pdf'
  | 'video'
  | 'image'
  | 'doc'
  | 'sheet'
  | 'slides'
  | 'audio'
  | 'file';

export interface InAppDriveItem {
  id: string;
  title: string;
  kind: DriveNodeKind;
  previewUrl: string;
  openUrl: string;
  thumbnailUrl?: string;
}

interface FolderBreadcrumb {
  folderId: string;
  title: string;
}

interface DriveFolderApiResponse {
  ok: boolean;
  folderId?: string;
  folderTitle?: string;
  items?: InAppDriveItem[];
  reason?: string;
  message?: string;
}

type LoadedFileRenderState =
  | { status: 'loading' }
  | { status: 'pdf'; bytes: Uint8Array }
  | { status: 'image'; objectUrl: string }
  | { status: 'video'; streamUrl: string }
  | { status: 'audio'; streamUrl: string }
  | { status: 'iframe'; embedUrl: string }
  | { status: 'offline-uncached' };

export interface ActiveFileStatePayload {
  activeFile: InAppDriveItem | null;
  activeFileIndex: number;
  totalFiles: number;
  onPrev: () => void;
  onNext: () => void;
  onReload: () => void;
  onBackToList: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface InAppDriveExplorerProps {
  driveUrl: string;
  slotId: string;
  ownerTitle: string;
  onOpenAdminSetup?: () => void;
  onNestedStateChange?: (isNested: boolean) => void;
  navigateBackSignal?: number;
  onActiveFileStateChange?: (state: ActiveFileStatePayload) => void;
}

function getKindMeta(kind: DriveNodeKind): {
  label: string;
  badgeClass: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  switch (kind) {
    case 'folder':
      return {
        label: 'Folder',
        badgeClass: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
        Icon: Folder,
      };
    case 'pdf':
      return {
        label: 'PDF',
        badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
        Icon: FileText,
      };
    case 'video':
      return {
        label: 'Video',
        badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
        Icon: Film,
      };
    case 'image':
      return {
        label: 'Image',
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
        Icon: ImageIcon,
      };
    case 'doc':
      return {
        label: 'Doc',
        badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-400/35',
        Icon: FileText,
      };
    case 'sheet':
      return {
        label: 'Sheet',
        badgeClass: 'bg-green-500/15 text-green-300 border-green-400/35',
        Icon: FileSpreadsheet,
      };
    case 'slides':
      return {
        label: 'Slides',
        badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-400/35',
        Icon: Presentation,
      };
    case 'audio':
      return {
        label: 'Audio',
        badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/35',
        Icon: Music,
      };
    default:
      return {
        label: 'File',
        badgeClass: 'bg-slate-500/20 text-slate-200 border-white/20',
        Icon: File,
      };
  }
}

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  );
}

function detectImageMimeFromMagicBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return 'image/gif';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function makeDriveCacheKey(fileId: string, kindHint: DriveNodeKind): string {
  const suffix =
    kindHint === 'doc' || kindHint === 'sheet' || kindHint === 'slides'
      ? kindHint
      : 'raw';
  return `drive-shared-${fileId}-${suffix}`;
}

async function fetchWithRetry(
  url: string,
  signal: AbortSignal,
  timeoutMs = 12_000,
  retries = 1
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const attemptController = new AbortController();
    const timer = window.setTimeout(() => attemptController.abort(), timeoutMs);
    const onOuterAbort = () => attemptController.abort();
    signal.addEventListener('abort', onOuterAbort, { once: true });

    try {
      const res = await fetch(url, { signal: attemptController.signal });
      window.clearTimeout(timer);
      signal.removeEventListener('abort', onOuterAbort);
      if (res.ok || attempt === retries || res.status < 500) {
        return res;
      }
    } catch (err) {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', onOuterAbort);
      lastError = err;
      if (signal.aborted || attempt === retries) {
        throw err;
      }
    }

    await new Promise<void>((resolve) => window.setTimeout(resolve, 350));
  }
  throw lastError instanceof Error ? lastError : new Error('Request failed');
}

const memoryBlobUrlCache = new Map<string, string>();
const memoryPdfBytesCache = new Map<string, Uint8Array>();

function registerMemoryImage(
  cacheKey: string,
  bytes: Uint8Array,
  mime: string
): string {
  const existing = memoryBlobUrlCache.get(cacheKey);
  if (existing) return existing;
  const url = createCloudMediaBlobUrl(bytes, mime);
  memoryBlobUrlCache.set(cacheKey, url);
  if (typeof window !== 'undefined') {
    const img = new Image();
    img.src = url;
    if ('decode' in img) {
      img.decode().catch(() => {});
    }
  }
  return url;
}

function registerMemoryPdf(cacheKey: string, bytes: Uint8Array): void {
  if (!memoryPdfBytesCache.has(cacheKey)) {
    memoryPdfBytesCache.set(cacheKey, bytes);
  }
}

async function prefetchDriveItemQuietly(
  item: InAppDriveItem,
  signal: AbortSignal
): Promise<void> {
  if (
    item.kind === 'folder' ||
    item.kind === 'video' ||
    item.kind === 'audio'
  ) {
    return;
  }
  const cacheKey = makeDriveCacheKey(item.id, item.kind);

  if (memoryBlobUrlCache.has(cacheKey) || memoryPdfBytesCache.has(cacheKey)) {
    return;
  }

  const existing = await getCloudMediaAsset(cacheKey);
  if (existing) {
    if (existing.meta.kind === 'image') {
      registerMemoryImage(
        cacheKey,
        existing.bytes,
        existing.meta.mimeType || 'image/jpeg'
      );
    } else if (existing.meta.kind === 'pdf') {
      registerMemoryPdf(cacheKey, existing.bytes);
    }
    return;
  }
  if (signal.aborted) return;

  try {
    const proxyBase = loadCloudMediaConfig().proxyBaseUrl;
    const apiFileUrl = buildBackendApiUrl(
      `/api/drive-file/${encodeURIComponent(item.id)}?kind=${encodeURIComponent(item.kind)}`,
      proxyBase
    );
    if (!apiFileUrl) return;
    const res = await fetchWithRetry(apiFileUrl, signal, 14_000, 0);
    if (!res.ok || signal.aborted) return;

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.startsWith('video/') || contentType.startsWith('audio/')) {
      return;
    }

    const buf = await res.arrayBuffer();
    if (signal.aborted) return;
    const bytes = new Uint8Array(buf);
    if (bytes.byteLength === 0) return;

    if (hasPdfMagicBytes(bytes)) {
      registerMemoryPdf(cacheKey, bytes);
      await saveCloudMediaAsset(
        {
          id: cacheKey,
          title: item.title,
          kind: 'pdf',
          mimeType: 'application/pdf',
          byteSize: bytes.byteLength,
          driveFileId: item.id,
          savedAt: new Date().toISOString(),
        },
        bytes
      );
      return;
    }

    const imgMime =
      detectImageMimeFromMagicBytes(bytes) ||
      (contentType.startsWith('image/') ? contentType.split(';')[0] : null);
    if (imgMime) {
      registerMemoryImage(cacheKey, bytes, imgMime);
      await saveCloudMediaAsset(
        {
          id: cacheKey,
          title: item.title,
          kind: 'image',
          mimeType: imgMime,
          byteSize: bytes.byteLength,
          driveFileId: item.id,
          savedAt: new Date().toISOString(),
        },
        bytes
      );
    }
  } catch {
    // Ignore silent prefetch errors
  }
}

/**
 * Pure black 100%-width viewer with 0ms transition smoothness, IndexedDB cache,
 * and seamless smooth swiping across files.
 */
const CachedDriveFileSurface: React.FC<{
  fileId: string;
  title: string;
  kindHint: DriveNodeKind;
  fallbackPreviewUrl: string;
  refreshNonce: number;
  isOnline: boolean;
  onManualRetry: () => void;
}> = memo(
  ({
    fileId,
    title,
    kindHint,
    fallbackPreviewUrl,
    refreshNonce,
    isOnline,
    onManualRetry,
  }) => {
    const [renderState, setRenderState] = useState<LoadedFileRenderState>(() => {
      const cacheKey = makeDriveCacheKey(fileId, kindHint);
      const memUrl = memoryBlobUrlCache.get(cacheKey);
      if (memUrl) {
        return { status: 'image', objectUrl: memUrl };
      }
      const memPdf = memoryPdfBytesCache.get(cacheKey);
      if (memPdf) {
        return { status: 'pdf', bytes: memPdf };
      }
      return { status: 'loading' };
    });
    const [fitImageWidth, setFitImageWidth] = useState(true);

    useEffect(() => {
      let cancelled = false;
      let createdObjectUrl: string | null = null;
      const controller = new AbortController();

      const cacheKey = makeDriveCacheKey(fileId, kindHint);
      const apiFileUrl = buildBackendApiUrl(
        `/api/drive-file/${encodeURIComponent(fileId)}?kind=${encodeURIComponent(
          kindHint
        )}${refreshNonce > 0 ? `&refresh=1&v=${refreshNonce}` : ''}`,
        loadCloudMediaConfig().proxyBaseUrl
      );

      const run = async () => {
        if (refreshNonce === 0) {
          const memUrl = memoryBlobUrlCache.get(cacheKey);
          if (memUrl) {
            setRenderState({ status: 'image', objectUrl: memUrl });
            return;
          }
          const memPdf = memoryPdfBytesCache.get(cacheKey);
          if (memPdf) {
            setRenderState({ status: 'pdf', bytes: memPdf });
            return;
          }
        }

        setRenderState((prev) => (prev.status === 'loading' ? prev : { status: 'loading' }));

        if (refreshNonce === 0) {
          const localCached = await getCloudMediaAsset(cacheKey);
          if (cancelled) return;
          if (localCached) {
            if (localCached.meta.kind === 'pdf') {
              registerMemoryPdf(cacheKey, localCached.bytes);
              setRenderState({ status: 'pdf', bytes: localCached.bytes });
              return;
            }
            if (localCached.meta.kind === 'image') {
              const url = registerMemoryImage(
                cacheKey,
                localCached.bytes,
                localCached.meta.mimeType || 'image/jpeg'
              );
              setRenderState({ status: 'image', objectUrl: url });
              return;
            }
            if (localCached.meta.kind === 'video') {
              createdObjectUrl = createCloudMediaBlobUrl(
                localCached.bytes,
                localCached.meta.mimeType || 'video/mp4'
              );
              setRenderState({ status: 'video', streamUrl: createdObjectUrl });
              return;
            }
            if (localCached.meta.kind === 'audio') {
              createdObjectUrl = createCloudMediaBlobUrl(
                localCached.bytes,
                localCached.meta.mimeType || 'audio/mpeg'
              );
              setRenderState({ status: 'audio', streamUrl: createdObjectUrl });
              return;
            }
          }
        }

        if (!isOnline) {
          setRenderState({ status: 'offline-uncached' });
          return;
        }

        if (!apiFileUrl) {
          setRenderState(
            isOnline
              ? { status: 'iframe', embedUrl: fallbackPreviewUrl }
              : { status: 'offline-uncached' }
          );
          return;
        }

        if (kindHint === 'video') {
          setRenderState({ status: 'video', streamUrl: apiFileUrl });
          return;
        }
        if (kindHint === 'audio') {
          setRenderState({ status: 'audio', streamUrl: apiFileUrl });
          return;
        }

        try {
          const res = await fetchWithRetry(
            apiFileUrl,
            controller.signal,
            15_000,
            1
          );
          if (cancelled) return;

          if (!res.ok) {
            if (!isOnline) {
              setRenderState({ status: 'offline-uncached' });
            } else {
              setRenderState({ status: 'iframe', embedUrl: fallbackPreviewUrl });
            }
            return;
          }

          const contentType = (
            res.headers.get('content-type') || ''
          ).toLowerCase();

          if (contentType.startsWith('video/')) {
            controller.abort();
            setRenderState({ status: 'video', streamUrl: apiFileUrl });
            return;
          }
          if (contentType.startsWith('audio/')) {
            controller.abort();
            setRenderState({ status: 'audio', streamUrl: apiFileUrl });
            return;
          }

          const buffer = await res.arrayBuffer();
          if (cancelled) return;
          const bytes = new Uint8Array(buffer);

          if (bytes.byteLength === 0) {
            setRenderState({ status: 'iframe', embedUrl: fallbackPreviewUrl });
            return;
          }

          const isPdf =
            contentType.includes('pdf') ||
            kindHint === 'pdf' ||
            kindHint === 'doc' ||
            kindHint === 'sheet' ||
            kindHint === 'slides' ||
            hasPdfMagicBytes(bytes);

          if (isPdf && hasPdfMagicBytes(bytes)) {
            registerMemoryPdf(cacheKey, bytes);
            void saveCloudMediaAsset(
              {
                id: cacheKey,
                title,
                kind: 'pdf',
                mimeType: 'application/pdf',
                byteSize: bytes.byteLength,
                driveFileId: fileId,
                savedAt: new Date().toISOString(),
              },
              bytes
            );
            setRenderState({ status: 'pdf', bytes });
            return;
          }

          const magicImageMime = detectImageMimeFromMagicBytes(bytes);
          const isImage =
            contentType.startsWith('image/') ||
            kindHint === 'image' ||
            magicImageMime !== null;
          if (isImage) {
            const cleanMime = contentType.startsWith('image/')
              ? contentType.split(';')[0]
              : magicImageMime || 'image/jpeg';
            const url = registerMemoryImage(cacheKey, bytes, cleanMime);
            void saveCloudMediaAsset(
              {
                id: cacheKey,
                title,
                kind: 'image',
                mimeType: cleanMime,
                byteSize: bytes.byteLength,
                driveFileId: fileId,
                savedAt: new Date().toISOString(),
              },
              bytes
            );
            setRenderState({ status: 'image', objectUrl: url });
            return;
          }

          setRenderState({ status: 'iframe', embedUrl: fallbackPreviewUrl });
        } catch (err) {
          if (cancelled) return;
          if (err instanceof Error && err.name === 'AbortError') return;
          if (!isOnline) {
            setRenderState({ status: 'offline-uncached' });
          } else {
            setRenderState({ status: 'iframe', embedUrl: fallbackPreviewUrl });
          }
        }
      };

      void run();

      return () => {
        cancelled = true;
        controller.abort();
        if (createdObjectUrl) {
          URL.revokeObjectURL(createdObjectUrl);
        }
      };
    }, [
      fileId,
      title,
      kindHint,
      fallbackPreviewUrl,
      refreshNonce,
      isOnline,
    ]);

    if (renderState.status === 'loading') {
      return (
        <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center bg-black p-6 gap-3 transition-opacity duration-200">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400/35 border-t-amber-400 animate-spin" />
          <p className="text-xs font-medium text-amber-200/90 tracking-wide">
            Loading...
          </p>
        </div>
      );
    }

    if (renderState.status === 'offline-uncached') {
      return (
        <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center bg-black p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center">
            <WifiOff className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">Internet Slow Hai</h3>
          <p className="text-xs text-slate-300 max-w-md leading-relaxed">
            Pehli baar load karne ke baad yeh file bina internet ke bhi chalegi.
          </p>
          <button
            type="button"
            onClick={onManualRetry}
            className="min-h-[40px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    if (renderState.status === 'pdf') {
      return (
        <div className="w-full flex-1 min-h-0 overflow-y-auto bg-black animate-fade-in pt-1">
          <PdfCanvasViewer
            pdfBytes={renderState.bytes}
            showZoomControls
            darkBackdrop
          />
        </div>
      );
    }

    if (renderState.status === 'image') {
      return (
        <div
          onClick={() => setFitImageWidth((prev) => !prev)}
          className="w-full flex-1 min-h-0 overflow-auto bg-black flex flex-col items-center justify-start pt-1 sm:pt-2 cursor-pointer animate-fade-in"
        >
          <img
            src={renderState.objectUrl}
            alt={title}
            className={
              fitImageWidth
                ? 'w-full h-auto max-w-full object-contain block'
                : 'max-w-full h-auto object-contain block'
            }
          />
        </div>
      );
    }

    if (renderState.status === 'video') {
      return (
        <div className="w-full flex-1 min-h-0 bg-black flex items-center justify-center animate-fade-in">
          <video
            src={renderState.streamUrl}
            controls
            playsInline
            preload="metadata"
            onError={() =>
              setRenderState(
                isOnline
                  ? { status: 'iframe', embedUrl: fallbackPreviewUrl }
                  : { status: 'offline-uncached' }
              )
            }
            className="w-full h-full max-h-full object-contain bg-black"
          />
        </div>
      );
    }

    if (renderState.status === 'audio') {
      return (
        <div className="w-full flex-1 min-h-0 bg-black flex flex-col items-center justify-center p-6 gap-4 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-400/35 text-purple-300 flex items-center justify-center">
            <Music className="w-8 h-8" />
          </div>
          <p className="text-sm font-bold text-white text-center max-w-md">
            {title}
          </p>
          <audio
            src={renderState.streamUrl}
            controls
            onError={() =>
              setRenderState(
                isOnline
                  ? { status: 'iframe', embedUrl: fallbackPreviewUrl }
                  : { status: 'offline-uncached' }
              )
            }
            className="w-full max-w-lg"
          />
        </div>
      );
    }

    return (
      <div className="relative w-full flex-1 min-h-0 bg-black flex flex-col animate-fade-in">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-16 h-14 bg-black z-10 pointer-events-auto"
        />
        <iframe
          src={renderState.embedUrl}
          title={title}
          sandbox="allow-scripts allow-same-origin allow-forms"
          className="w-full flex-1 min-h-0 border-0 bg-black block"
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
);

CachedDriveFileSurface.displayName = 'CachedDriveFileSurface';

export const InAppDriveExplorer: React.FC<InAppDriveExplorerProps> = memo(
  ({
    driveUrl,
    slotId,
    ownerTitle,
    onOpenAdminSetup,
    onNestedStateChange,
    navigateBackSignal = 0,
    onActiveFileStateChange,
  }) => {
    const { isOnline, isWeakConnection } = useNetworkState();
    const { bridgeMode } = useCloudMedia();
    const parsedLink = useMemo(() => parseCloudDriveLink(driveUrl), [driveUrl]);

    const rootFolderId =
      parsedLink.type === 'drive-folder' ? parsedLink.folderId : null;

    const [folderStack, setFolderStack] = useState<FolderBreadcrumb[]>(() =>
      rootFolderId ? [{ folderId: rootFolderId, title: ownerTitle }] : []
    );
    const [items, setItems] = useState<InAppDriveItem[]>(() =>
      rootFolderId ? readLocalDriveFolderCache(rootFolderId)?.items || [] : []
    );
    const [loading, setLoading] = useState(false);
    const [fetchError, setFetchError] = useState<{
      reason?: string;
      message: string;
    } | null>(null);
    const [activeFile, setActiveFile] = useState<InAppDriveItem | null>(null);
    const [viewLayout, setViewLayout] = useState<'list' | 'grid'>('list');
    const [refreshNonce, setRefreshNonce] = useState(0);

    const swipeTouchStartRef = useRef<{
      x: number;
      y: number;
      time: number;
      zoomed: boolean;
    } | null>(null);

    const viewableFiles = useMemo(
      () => items.filter((item) => item.kind !== 'folder'),
      [items]
    );

    const activeFileIndex = useMemo(() => {
      if (!activeFile) return -1;
      return viewableFiles.findIndex((item) => item.id === activeFile.id);
    }, [activeFile, viewableFiles]);

    const hasPrevFile = activeFileIndex > 0;
    const hasNextFile =
      activeFileIndex >= 0 && activeFileIndex < viewableFiles.length - 1;

    const goToPrevFile = useCallback(() => {
      if (!hasPrevFile) return;
      setActiveFile(viewableFiles[activeFileIndex - 1]);
    }, [activeFileIndex, hasPrevFile, viewableFiles]);

    const goToNextFile = useCallback(() => {
      if (!hasNextFile) return;
      setActiveFile(viewableFiles[activeFileIndex + 1]);
    }, [activeFileIndex, hasNextFile, viewableFiles]);

    useEffect(() => {
      if (rootFolderId) {
        setFolderStack([{ folderId: rootFolderId, title: ownerTitle }]);
        const cachedRoot = readLocalDriveFolderCache(rootFolderId);
        setItems(cachedRoot?.items || []);
      } else {
        setFolderStack([]);
        setItems([]);
      }
      setActiveFile(null);
      setFetchError(null);
    }, [rootFolderId, ownerTitle, driveUrl]);

    const currentFolder =
      folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;

    useEffect(() => {
      onActiveFileStateChange?.({
        activeFile,
        activeFileIndex,
        totalFiles: viewableFiles.length,
        onPrev: goToPrevFile,
        onNext: goToNextFile,
        onReload: () => setRefreshNonce((n) => n + 1),
        onBackToList: () => setActiveFile(null),
        hasPrev: hasPrevFile,
        hasNext: hasNextFile,
      });
    }, [
      activeFile,
      activeFileIndex,
      viewableFiles.length,
      goToPrevFile,
      goToNextFile,
      hasPrevFile,
      hasNextFile,
      onActiveFileStateChange,
    ]);

    useEffect(() => {
      onNestedStateChange?.(Boolean(activeFile || folderStack.length > 1));
    }, [activeFile, folderStack.length, onNestedStateChange]);

    useEffect(() => {
      if (navigateBackSignal === 0) return;
      if (activeFile) {
        setActiveFile(null);
        return;
      }
      if (folderStack.length > 1) {
        setFolderStack((prev) => prev.slice(0, -1));
      }
    }, [navigateBackSignal]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      if (!activeFile) return;
      const handleKey = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.key === 'ArrowLeft') {
          goToPrevFile();
        } else if (e.key === 'ArrowRight') {
          goToNextFile();
        }
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }, [activeFile, goToNextFile, goToPrevFile]);

    // Pre-warm the first items in the current folder for instant zero-lag opening (skipped in dev / low-data mode)
    useEffect(() => {
      if (
        items.length === 0 ||
        !isOnline ||
        isWeakConnection ||
        isLowDataActive()
      ) {
        return;
      }
      const controller = new AbortController();
      const initialBatch = items
        .filter((item) => item.kind === 'image' || item.kind === 'pdf')
        .slice(0, 6);

      void (async () => {
        for (const item of initialBatch) {
          if (controller.signal.aborted) break;
          await prefetchDriveItemQuietly(item, controller.signal);
        }
      })();

      return () => controller.abort();
    }, [items, isOnline, isWeakConnection]);

    // When viewing an active file, immediately pre-warm previous 2 and next 3 items (skipped in dev / low-data mode)
    useEffect(() => {
      if (
        !activeFile ||
        !isOnline ||
        isWeakConnection ||
        isLowDataActive()
      ) {
        return;
      }
      const controller = new AbortController();
      const neighbors: InAppDriveItem[] = [];
      for (let i = 1; i <= 3; i++) {
        if (activeFileIndex + i < viewableFiles.length) {
          neighbors.push(viewableFiles[activeFileIndex + i]);
        }
      }
      for (let i = 1; i <= 2; i++) {
        if (activeFileIndex - i >= 0) {
          neighbors.push(viewableFiles[activeFileIndex - i]);
        }
      }

      void (async () => {
        for (const neighbor of neighbors) {
          if (controller.signal.aborted) break;
          await prefetchDriveItemQuietly(neighbor, controller.signal);
        }
      })();

      return () => controller.abort();
    }, [
      activeFile,
      activeFileIndex,
      viewableFiles,
      isOnline,
      isWeakConnection,
    ]);

    useEffect(() => {
      if (!currentFolder || bridgeMode !== 'none') {
        return;
      }
      const controller = new AbortController();
      const folderIdToLoad = currentFolder.folderId;
      const cachedEntry = readLocalDriveFolderCache(folderIdToLoad);
      const hasCachedItems = Boolean(
        cachedEntry && cachedEntry.items.length > 0
      );

      setFetchError(null);

      if (hasCachedItems && cachedEntry) {
        setItems(cachedEntry.items);
        setLoading(false);
      } else {
        setItems([]);
        setLoading(true);
      }

      if (!isOnline) {
        setLoading(false);
        if (!hasCachedItems) {
          setFetchError({
            reason: 'offline',
            message:
              'Internet slow ya offline hai. Ek baar open hone ke baad yeh folder bina internet ke bhi khulega.',
          });
        }
        return () => controller.abort();
      }

      const query = refreshNonce > 0 ? '?refresh=1' : '';
      const apiFolderUrl = buildBackendApiUrl(
        `/api/drive-folder/${encodeURIComponent(folderIdToLoad)}${query}`,
        loadCloudMediaConfig().proxyBaseUrl
      );
      if (!apiFolderUrl) {
        setLoading(false);
        if (!hasCachedItems) {
          setFetchError({
            reason: 'backend-unconfigured',
            message:
              'Native Android cloud downloads ke liye Settings mein HTTPS Backend / Proxy URL set karein.',
          });
        }
        return () => controller.abort();
      }
      fetchWithRetry(
        apiFolderUrl,
        controller.signal,
        10_000,
        1
      )
        .then(async (res) => {
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            throw new Error('non-json-response');
          }
          return (await res.json()) as DriveFolderApiResponse;
        })
        .then((data) => {
          if (controller.signal.aborted) return;
          if (!data.ok) {
            if (!hasCachedItems) {
              setItems([]);
              setFetchError({
                reason: data.reason,
                message:
                  data.message ||
                  'Folder content load nahi ho paya. Kripya dubara try karein.',
              });
            }
            return;
          }

          const nextItems = Array.isArray(data.items) ? data.items : [];
          setItems(nextItems);
          writeLocalDriveFolderCache({
            folderId: folderIdToLoad,
            folderTitle: data.folderTitle || currentFolder.title,
            items: nextItems,
            updatedAt: Date.now(),
          });

          if (
            data.folderTitle &&
            data.folderTitle !== 'Drive Folder' &&
            folderStack.length > 1
          ) {
            setFolderStack((prev) =>
              prev.map((crumb, idx) =>
                idx === prev.length - 1 && crumb.folderId === folderIdToLoad
                  ? { ...crumb, title: data.folderTitle || crumb.title }
                  : crumb
              )
            );
          }
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          if (err instanceof Error && err.name === 'AbortError') return;
          if (!hasCachedItems) {
            setFetchError({
              reason: 'network-error',
              message:
                'Network slow hone ke karan content load nahi ho paya. Retry par tap karein.',
            });
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });

      return () => controller.abort();
    }, [currentFolder?.folderId, isOnline, bridgeMode, refreshNonce]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleOpenItem = useCallback((item: InAppDriveItem) => {
      if (item.kind === 'folder') {
        setActiveFile(null);
        setFolderStack((prev) => [
          ...prev,
          { folderId: item.id, title: item.title },
        ]);
      } else {
        setActiveFile(item);
      }
    }, []);

    const handleBreadcrumbClick = useCallback((index: number) => {
      setActiveFile(null);
      setFolderStack((prev) => prev.slice(0, index + 1));
    }, []);

    const [dragX, setDragX] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const handleViewerTouchStart = useCallback(
      (e: React.TouchEvent<HTMLDivElement>) => {
        if (e.touches.length !== 1) {
          swipeTouchStartRef.current = null;
          setDragX(0);
          setIsDragging(false);
          return;
        }
        const zoomedEl = (e.target as HTMLElement | null)?.closest(
          '[data-pdf-zoomed="true"]'
        );
        const touch = e.touches[0];
        swipeTouchStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: Date.now(),
          zoomed: Boolean(zoomedEl),
        };
        setIsDragging(false);
      },
      []
    );

    const handleViewerTouchMove = useCallback(
      (e: React.TouchEvent<HTMLDivElement>) => {
        const start = swipeTouchStartRef.current;
        if (!start || start.zoomed || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;

        // Only lock into horizontal swipe if horizontal movement is dominant
        if (Math.abs(dx) > Math.abs(dy) * 1.15 && Math.abs(dx) > 10) {
          setIsDragging(true);
          const atStart = !hasPrevFile && dx > 0;
          const atEnd = !hasNextFile && dx < 0;
          const damped = atStart || atEnd ? dx * 0.25 : dx * 0.78;
          setDragX(damped);
        }
      },
      [hasNextFile, hasPrevFile]
    );

    const handleViewerTouchEnd = useCallback(
      (e: React.TouchEvent<HTMLDivElement>) => {
        const start = swipeTouchStartRef.current;
        swipeTouchStartRef.current = null;
        const currentDrag = dragX;
        setDragX(0);
        setIsDragging(false);

        if (!start || start.zoomed || e.changedTouches.length !== 1) return;

        const touch = e.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        const dt = Date.now() - start.time;

        const isQuickFlick = dt < 380 && Math.abs(dx) > 28;
        const isDragSwipe = Math.abs(dx) > 45 || Math.abs(currentDrag) > 35;

        if ((isQuickFlick || isDragSwipe) && Math.abs(dx) > Math.abs(dy) * 1.1) {
          if (dx < 0 && hasNextFile) {
            goToNextFile();
          } else if (dx > 0 && hasPrevFile) {
            goToPrevFile();
          }
        }
      },
      [dragX, goToNextFile, goToPrevFile, hasNextFile, hasPrevFile]
    );

    // 1. Bridge mode
    if (bridgeMode !== 'none') {
      return (
        <div className="w-full flex-1 min-h-0 overflow-y-auto bg-black">
          <CloudMediaBrowserCard
            key={`teacher-bridge-${slotId}-${driveUrl}`}
            slotId={slotId}
            folderIdOrUrl={driveUrl}
            title={ownerTitle}
            allowLocalUpload
          />
        </div>
      );
    }

    // 2. Direct Drive File URL
    if (parsedLink.type === 'drive-file') {
      const previewUrl = buildDriveEmbedPreviewUrl(parsedLink.fileId);
      return (
        <div className="w-full flex-1 min-h-0 flex flex-col bg-black">
          <div className="w-full shrink-0 px-3 sm:px-4 py-2 bg-black border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-white truncate">
                {ownerTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload</span>
            </button>
          </div>
          <CachedDriveFileSurface
            fileId={parsedLink.fileId}
            title={ownerTitle}
            kindHint="file"
            fallbackPreviewUrl={previewUrl}
            refreshNonce={refreshNonce}
            isOnline={isOnline}
            onManualRetry={() => setRefreshNonce((n) => n + 1)}
          />
        </div>
      );
    }

    // 3. Direct HTTPS URL
    if (parsedLink.type === 'direct-url') {
      const safeUrl = sanitizeCloudHttpsUrl(parsedLink.url) || '';
      return (
        <div className="w-full flex-1 min-h-0 flex flex-col bg-black">
          <div className="w-full shrink-0 px-3 sm:px-4 py-2 bg-black border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-white truncate">
                {ownerTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload</span>
            </button>
          </div>
          {safeUrl && (
            <iframe
              key={`${safeUrl}-${refreshNonce}`}
              src={safeUrl}
              title={ownerTitle}
              sandbox="allow-scripts allow-same-origin allow-forms"
              className="w-full flex-1 min-h-0 border-0 bg-black block"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          )}
        </div>
      );
    }

    // 4. Opened File Viewer — Smooth Transition + Swipe Across Items
    if (activeFile) {
      const meta = getKindMeta(activeFile.kind);
      const IconComp = meta.Icon;

      return (
        <div
          onTouchStart={handleViewerTouchStart}
          onTouchMove={handleViewerTouchMove}
          onTouchEnd={handleViewerTouchEnd}
          style={{ touchAction: 'pan-y' }}
          className="w-full flex-1 min-h-0 flex flex-col bg-black select-none overflow-hidden"
        >
          {!onActiveFileStateChange && (
            <div className="w-full shrink-0 px-2.5 sm:px-4 py-2 bg-black border-b border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveFile(null)}
                  aria-label="Back to list"
                  className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>List</span>
                </button>
                <IconComp className="w-4 h-4 text-amber-300 shrink-0 hidden sm:block" />
                <span className="text-xs sm:text-sm font-bold text-white truncate">
                  {activeFile.title}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {viewableFiles.length > 1 && (
                  <div className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 px-1 py-0.5 mr-0.5">
                    <button
                      type="button"
                      disabled={!hasPrevFile}
                      onClick={goToPrevFile}
                      aria-label="Previous item"
                      className="min-w-[30px] min-h-[30px] rounded-md flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-1.5 font-mono-tabular text-[11px] font-bold text-amber-300">
                      {activeFileIndex + 1}/{viewableFiles.length}
                    </span>
                    <button
                      type="button"
                      disabled={!hasNextFile}
                      onClick={goToNextFile}
                      aria-label="Next item"
                      className="min-w-[30px] min-h-[30px] rounded-md flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setRefreshNonce((n) => n + 1)}
                  aria-label="Reload file"
                  className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div
            style={{
              transform: dragX !== 0 ? `translate3d(${dragX}px, 0, 0)` : undefined,
              transition: isDragging
                ? 'none'
                : 'transform 0.22s cubic-bezier(0.2, 0.9, 0.4, 1)',
              willChange: 'transform',
            }}
            className="w-full flex-1 min-h-0 flex flex-col"
          >
            <CachedDriveFileSurface
              key={activeFile.id}
              fileId={activeFile.id}
              title={activeFile.title}
              kindHint={activeFile.kind}
              fallbackPreviewUrl={activeFile.previewUrl}
              refreshNonce={refreshNonce}
              isOnline={isOnline}
              onManualRetry={() => setRefreshNonce((n) => n + 1)}
            />
          </div>
        </div>
      );
    }

    // 5. Pure Black Folder Explorer (No search bar, no redundant sub-header line, seamless list/grid)
    return (
      <div className="w-full flex-1 min-h-0 flex flex-col bg-black transition-all duration-200">
        <div className="w-full shrink-0 px-3 sm:px-4 py-2.5 bg-black border-b border-white/10 flex items-center justify-between gap-2">
          <nav
            aria-label="Folder path"
            className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar"
          >
            {folderStack.length > 1 && (
              <button
                type="button"
                onClick={() => handleBreadcrumbClick(folderStack.length - 2)}
                aria-label="Up one folder"
                className="min-w-[34px] min-h-[34px] rounded-lg bg-white/10 hover:bg-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer mr-1"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            {folderStack.map((crumb, idx) => {
              const isLast = idx === folderStack.length - 1;
              return (
                <React.Fragment key={`${crumb.folderId}-${idx}`}>
                  {idx > 0 && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => handleBreadcrumbClick(idx)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold whitespace-nowrap truncate max-w-[160px] sm:max-w-[220px] ${
                      isLast
                        ? 'text-amber-300 bg-amber-400/10'
                        : 'text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer'
                    }`}
                  >
                    {crumb.title}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg bg-[#0A0A0A] border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setViewLayout('list')}
                aria-label="List view"
                className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  viewLayout === 'list'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('grid')}
                aria-label="Grid view"
                className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  viewLayout === 'grid'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              aria-label="Refresh content"
              title="Refresh"
              className="min-w-[34px] min-h-[34px] rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Pure Black Scrollable List / Grid */}
        <div className="w-full flex-1 min-h-0 overflow-y-auto bg-black">
          {loading ? (
            <div className="w-full p-4 space-y-2.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="w-full h-14 rounded-xl bg-white/[0.05] animate-pulse border border-white/5"
                />
              ))}
            </div>
          ) : fetchError ? (
            <div className="w-full p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center mx-auto">
                {fetchError.reason === 'offline' ? (
                  <WifiOff className="w-6 h-6" />
                ) : (
                  <FolderOpen className="w-6 h-6" />
                )}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {fetchError.reason === 'private'
                  ? 'Folder Private Hai'
                  : fetchError.reason === 'offline'
                    ? 'Internet Slow ya Offline Hai'
                    : 'Content Load Nahi Hua'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                {fetchError.message}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRefreshNonce((n) => n + 1)}
                  className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  Retry
                </button>
                {onOpenAdminSetup && (
                  <button
                    type="button"
                    onClick={onOpenAdminSetup}
                    className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-amber-200 font-bold text-xs cursor-pointer"
                  >
                    Change Link
                  </button>
                )}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="w-full p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 text-slate-300 flex items-center justify-center mx-auto">
                <FolderOpen className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-white">
                Is folder me abhi koi content nahi hai
              </p>
              <button
                type="button"
                onClick={() => setRefreshNonce((n) => n + 1)}
                className="min-h-[38px] px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Reload
              </button>
            </div>
          ) : viewLayout === 'list' ? (
            <div className="w-full divide-y divide-white/10">
              {items.map((item) => {
                const meta = getKindMeta(item.kind);
                const IconComp = meta.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="w-full min-h-[58px] px-3 sm:px-5 py-3 bg-black hover:bg-white/[0.04] active:bg-white/[0.07] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                      >
                        <IconComp className="w-5 h-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {item.kind === 'folder'
                            ? 'Folder · Tap to open'
                            : `${meta.label} · Swipe ya tap karke padhein`}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 p-3 sm:p-4">
              {items.map((item) => {
                const meta = getKindMeta(item.kind);
                const IconComp = meta.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="w-full rounded-xl bg-[#0A0A0A] hover:bg-[#141414] border border-white/10 p-3 flex flex-col items-start gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div className="w-full flex items-center justify-between gap-2">
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white line-clamp-2 w-full">
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }
);

InAppDriveExplorer.displayName = 'InAppDriveExplorer';
