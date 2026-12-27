import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Film,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CloudMediaCacheStats,
  CloudMediaMeta,
  clearCloudMediaCache,
  compressImageFileForCache,
  createCloudMediaBlobUrl,
  deleteCloudMediaAsset,
  detectCloudMediaKind,
  formatBytesCompact,
  getCloudMediaStats,
  listCloudMediaAssets,
  MediaIntegrityReport,
  removeCorruptedAssets,
  saveCloudMediaAsset,
  verifyCloudMediaIntegrity,
} from '../utils/cloudMediaCache';
import {
  buildDriveFolderEmbedUrl,
  CloudMediaItem,
  CloudMediaSystemConfig,
  detectDriveBridgeMode,
  DriveBridgeMode,
  extractDriveFolderOrFileId,
  FolderSyncOutcome,
  loadCloudMediaConfig,
  LoadMediaOptions,
  LoadMediaOutcome,
  loadOrDownloadMediaItem,
  prefetchFolderItemsOffline,
  resolveSlotFolderId,
  saveCloudMediaConfig,
  syncCloudFolder,
  syncRemoteSlotManifest,
} from '../utils/cloudMediaSystem';
import {
  DeviceStorageInfo,
  DownloadTaskSnapshot,
  getDeviceStorageInfo,
  loadOfflineDownloadPrefs,
  OfflineDownloadPrefs,
  offlineDownloadManager,
  saveOfflineDownloadPrefs,
} from '../utils/offlineDownloadManager';
import { lazyWithRetry, useNetworkState } from '../utils/network';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

const PdfCanvasViewer = lazyWithRetry(() =>
  import('./PdfCanvasViewer').then((m) => ({
    default: m.PdfCanvasViewer,
  }))
);

interface ActiveViewerState {
  item: CloudMediaItem;
  loading: boolean;
  outcome: LoadMediaOutcome | null;
  imageObjectUrl: string | null;
}

interface FolderCrumb {
  folderId: string;
  title: string;
}

interface ActiveFolderModalState {
  stack: FolderCrumb[];
  loading: boolean;
  outcome: FolderSyncOutcome | null;
  embedActive: boolean;
  batchProgress: string | null;
}

interface CloudMediaContextValue {
  isOnline: boolean;
  config: CloudMediaSystemConfig;
  bridgeMode: DriveBridgeMode;
  stats: CloudMediaCacheStats;
  storageInfo: DeviceStorageInfo;
  cachedItems: CloudMediaMeta[];
  cachedIdSet: Set<string>;
  downloadPrefs: OfflineDownloadPrefs;
  downloadTasks: DownloadTaskSnapshot[];
  lastIntegrityReport: MediaIntegrityReport | null;
  updateConfig: (patch: Partial<CloudMediaSystemConfig>) => void;
  updateDownloadPrefs: (patch: Partial<OfflineDownloadPrefs>) => void;
  setSlotBinding: (
    slotId: string,
    folderUrlOrId: string,
    label?: string
  ) => void;
  removeSlotBinding: (slotId: string) => void;
  getSlotFolder: (
    slotId: string
  ) => { folderId: string; label?: string } | null;
  openSlot: (slotId: string, fallbackTitle?: string) => boolean;
  openFolder: (folderIdOrUrl: string, title?: string) => Promise<void>;
  openMedia: (item: CloudMediaItem, options?: LoadMediaOptions) => Promise<void>;
  enqueueDownload: (
    item: CloudMediaItem,
    opts?: {
      forceUpdate?: boolean;
      allowMeteredOverride?: boolean;
      allowLargeFileOverride?: boolean;
    }
  ) => void;
  enqueueBatchDownloads: (
    items: CloudMediaItem[],
    opts?: {
      forceUpdate?: boolean;
      allowMeteredOverride?: boolean;
      allowLargeFileOverride?: boolean;
    }
  ) => void;
  confirmLargeDownload: (id: string, allowMeteredOverride?: boolean) => void;
  pauseDownload: (id: string) => void;
  resumeDownload: (id: string, allowMeteredOverride?: boolean) => void;
  retryDownload: (id: string, allowMeteredOverride?: boolean) => void;
  cancelDownload: (id: string) => void;
  pauseAllDownloads: () => void;
  resumeAllDownloads: (allowMeteredOverride?: boolean) => void;
  retryAllFailedDownloads: () => void;
  clearCompletedDownloads: () => void;
  verifyDownloads: () => Promise<MediaIntegrityReport>;
  cleanCorruptedDownloads: (ids: string[]) => Promise<void>;
  saveLocalFileToVault: (
    file: File,
    customTitle?: string,
    folderId?: string
  ) => Promise<CloudMediaMeta | null>;
  saveFolderOffline: (
    items: CloudMediaItem[],
    onProgress?: (completed: number, total: number) => void
  ) => Promise<{ cachedCount: number; total: number }>;
  syncRemoteManifest: (forceRefresh?: boolean) => Promise<boolean>;
  removeCachedMedia: (id: string) => Promise<void>;
  clearCache: () => Promise<void>;
  refreshVault: () => Promise<void>;
}

const CloudMediaContext = createContext<CloudMediaContextValue | null>(null);

const IMAGE_ZOOM_CLASSES = [
  'w-full',
  'w-[150%]',
  'w-[200%]',
  'w-[260%]',
] as const;

export const CloudMediaProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isOnline } = useNetworkState();
  const { headerStyle: folderHeaderStyle } = useTopBarTheme('cloud:folder');
  const { headerStyle: viewerHeaderStyle } = useTopBarTheme('cloud:viewer');
  const [config, setConfig] = useState<CloudMediaSystemConfig>(() =>
    loadCloudMediaConfig()
  );
  const [cachedItems, setCachedItems] = useState<CloudMediaMeta[]>([]);
  const [stats, setStats] = useState<CloudMediaCacheStats>({
    count: 0,
    totalBytes: 0,
    formattedSize: '0 KB',
  });
  const [storageInfo, setStorageInfo] = useState<DeviceStorageInfo>({
    supported: false,
    usageBytes: 0,
    quotaBytes: 0,
    availableBytes: 0,
    percentUsed: 0,
    isPersisted: false,
    offlineMediaCount: 0,
    offlineMediaBytes: 0,
    partialCount: 0,
    partialBytes: 0,
    formattedUsage: '0 KB',
    formattedQuota: 'Unknown',
    formattedAvailable: 'Unknown',
    formattedOfflineMedia: '0 KB',
    formattedPartial: '0 KB',
  });
  const [downloadPrefs, setDownloadPrefs] = useState<OfflineDownloadPrefs>(() =>
    loadOfflineDownloadPrefs()
  );
  const [downloadTasks, setDownloadTasks] = useState<DownloadTaskSnapshot[]>(
    []
  );
  const [lastIntegrityReport, setLastIntegrityReport] =
    useState<MediaIntegrityReport | null>(null);
  const [viewer, setViewer] = useState<ActiveViewerState | null>(null);
  const [folderModal, setFolderModal] =
    useState<ActiveFolderModalState | null>(null);
  const [imageZoomIdx, setImageZoomIdx] = useState(0);

  const bridgeMode = useMemo(() => detectDriveBridgeMode(config), [config]);

  const refreshVault = useCallback(async () => {
    const [items, nextStats, nextStorage] = await Promise.all([
      listCloudMediaAssets(),
      getCloudMediaStats(),
      getDeviceStorageInfo(),
    ]);
    setCachedItems(items);
    setStats(nextStats);
    setStorageInfo(nextStorage);
  }, []);

  useEffect(() => {
    offlineDownloadManager.setRuntimeContext(config, isOnline, () => {
      void refreshVault();
    });
  }, [config, isOnline, refreshVault]);

  useEffect(() => {
    const unsub = offlineDownloadManager.subscribe((tasks) => {
      setDownloadTasks(tasks);
    });
    void offlineDownloadManager.restoreIncompleteDownloads();
    void refreshVault();

    const handleOffline = () => {
      offlineDownloadManager.handleNetworkOffline();
    };
    const handleBackground = () => {
      offlineDownloadManager.flushActiveProgressOnBackground();
    };
    const handleVisibility = () => {
      if (document.hidden) {
        offlineDownloadManager.flushActiveProgressOnBackground();
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('pagehide', handleBackground);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('pagehide', handleBackground);
      document.removeEventListener('visibilitychange', handleVisibility);
      unsub();
    };
  }, [refreshVault]);

  // Auto-sync remote slot manifest ONLY when explicitly configured AND online
  useEffect(() => {
    if (!isOnline || !config.remoteIndexUrl) return;
    let cancelled = false;
    void syncRemoteSlotManifest(isOnline, config).then((res) => {
      if (!cancelled && res.synced) {
        setConfig(res.updatedConfig);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOnline, config.remoteIndexUrl]);

  useEffect(() => {
    return () => {
      if (viewer?.imageObjectUrl) {
        URL.revokeObjectURL(viewer.imageObjectUrl);
      }
    };
  }, [viewer?.imageObjectUrl]);

  const closeViewer = useCallback(() => {
    setViewer((prev) => {
      if (prev?.imageObjectUrl) {
        URL.revokeObjectURL(prev.imageObjectUrl);
      }
      return null;
    });
    setImageZoomIdx(0);
  }, []);

  const updateConfig = useCallback((patch: Partial<CloudMediaSystemConfig>) => {
    const next = saveCloudMediaConfig(patch);
    setConfig(next);
  }, []);

  const updateDownloadPrefs = useCallback(
    (patch: Partial<OfflineDownloadPrefs>) => {
      const next = saveOfflineDownloadPrefs(patch);
      setDownloadPrefs(next);
    },
    []
  );

  const setSlotBinding = useCallback(
    (slotId: string, folderUrlOrId: string, label?: string) => {
      const cleanSlotId = slotId.trim();
      const cleanFolder = folderUrlOrId.trim();
      if (!cleanSlotId || !cleanFolder) return;
      const current = loadCloudMediaConfig();
      const next = saveCloudMediaConfig({
        slotBindings: {
          ...current.slotBindings,
          [cleanSlotId]: {
            slotId: cleanSlotId,
            label: label?.trim() || undefined,
            folderUrlOrId: cleanFolder,
            updatedAt: new Date().toISOString(),
          },
        },
      });
      setConfig(next);
    },
    []
  );

  const removeSlotBinding = useCallback((slotId: string) => {
    const current = loadCloudMediaConfig();
    if (!(slotId in current.slotBindings)) return;
    const copy = { ...current.slotBindings };
    delete copy[slotId];
    const next = saveCloudMediaConfig({ slotBindings: copy });
    setConfig(next);
  }, []);

  const getSlotFolder = useCallback(
    (slotId: string) => resolveSlotFolderId(slotId, config),
    [config]
  );

  const syncRemoteManifest = useCallback(
    async (forceRefresh = false) => {
      const res = await syncRemoteSlotManifest(isOnline, config, forceRefresh);
      if (res.synced) {
        setConfig(res.updatedConfig);
      }
      return res.synced;
    },
    [config, isOnline]
  );

  const openMedia = useCallback(
    async (item: CloudMediaItem, options?: LoadMediaOptions) => {
      setImageZoomIdx(0);
      setViewer({
        item,
        loading: true,
        outcome: null,
        imageObjectUrl: null,
      });

      const outcome = await loadOrDownloadMediaItem(item, isOnline, config, {
        allowAutoDownload:
          options?.allowAutoDownload !== undefined
            ? options.allowAutoDownload
            : downloadPrefs.autoDownloadOnOpen,
        wifiOnly:
          options?.wifiOnly !== undefined
            ? options.wifiOnly
            : downloadPrefs.wifiOnlyDownloads,
        allowMeteredOverride: options?.allowMeteredOverride,
        forceUpdate: options?.forceUpdate,
      });
      let imageObjectUrl: string | null = null;
      if (
        outcome.status === 'ready' &&
        (outcome.meta.kind === 'image' ||
          outcome.meta.kind === 'audio' ||
          outcome.meta.kind === 'video')
      ) {
        imageObjectUrl = createCloudMediaBlobUrl(
          outcome.bytes,
          outcome.meta.mimeType
        );
      }

      setViewer({
        item,
        loading: false,
        outcome,
        imageObjectUrl,
      });

      if (outcome.status === 'ready' && !outcome.fromCache) {
        await refreshVault();
      }
    },
    [
      config,
      downloadPrefs.autoDownloadOnOpen,
      downloadPrefs.wifiOnlyDownloads,
      isOnline,
      refreshVault,
    ]
  );

  const enqueueDownload = useCallback(
    (
      item: CloudMediaItem,
      opts?: {
        forceUpdate?: boolean;
        allowMeteredOverride?: boolean;
        allowLargeFileOverride?: boolean;
      }
    ) => {
      offlineDownloadManager.setRuntimeContext(config, isOnline, () => {
        void refreshVault();
      });
      offlineDownloadManager.enqueue(item, opts);
    },
    [config, isOnline, refreshVault]
  );

  const enqueueBatchDownloads = useCallback(
    (
      items: CloudMediaItem[],
      opts?: {
        forceUpdate?: boolean;
        allowMeteredOverride?: boolean;
        allowLargeFileOverride?: boolean;
      }
    ) => {
      offlineDownloadManager.setRuntimeContext(config, isOnline, () => {
        void refreshVault();
      });
      offlineDownloadManager.enqueueBatch(items, opts);
    },
    [config, isOnline, refreshVault]
  );

  const confirmLargeDownload = useCallback(
    (id: string, allowMeteredOverride = false) => {
      offlineDownloadManager.confirmLargeDownload(id, allowMeteredOverride);
    },
    []
  );

  const pauseDownload = useCallback((id: string) => {
    offlineDownloadManager.pauseTask(id);
  }, []);

  const resumeDownload = useCallback(
    (id: string, allowMeteredOverride = false) => {
      offlineDownloadManager.resumeTask(id, allowMeteredOverride);
    },
    []
  );

  const retryDownload = useCallback(
    (id: string, allowMeteredOverride = false) => {
      offlineDownloadManager.retryTask(id, allowMeteredOverride);
    },
    []
  );

  const cancelDownload = useCallback((id: string) => {
    offlineDownloadManager.cancelTask(id);
    void refreshVault();
  }, [refreshVault]);

  const pauseAllDownloads = useCallback(() => {
    offlineDownloadManager.pauseAll();
  }, []);

  const resumeAllDownloads = useCallback((allowMeteredOverride = false) => {
    offlineDownloadManager.resumeAll(allowMeteredOverride);
  }, []);

  const retryAllFailedDownloads = useCallback(() => {
    offlineDownloadManager.retryAllFailed();
  }, []);

  const clearCompletedDownloads = useCallback(() => {
    offlineDownloadManager.clearCompleted();
  }, []);

  const verifyDownloads = useCallback(async () => {
    const report = await verifyCloudMediaIntegrity();
    setLastIntegrityReport(report);
    await refreshVault();
    return report;
  }, [refreshVault]);

  const cleanCorruptedDownloads = useCallback(
    async (ids: string[]) => {
      await removeCorruptedAssets(ids);
      setLastIntegrityReport(null);
      await refreshVault();
    },
    [refreshVault]
  );

  const loadFolderStackLevel = useCallback(
    async (stack: FolderCrumb[]) => {
      const top = stack[stack.length - 1];
      if (!top) return;
      setFolderModal({
        stack,
        loading: true,
        outcome: null,
        embedActive: false,
        batchProgress: null,
      });
      const outcome = await syncCloudFolder(top.folderId, isOnline, config);
      setFolderModal((prev) =>
        prev
          ? {
              ...prev,
              loading: false,
              outcome,
              embedActive:
                bridgeMode === 'none' &&
                outcome.items.length === 0 &&
                Boolean(outcome.folderEmbedUrl) &&
                isOnline,
            }
          : null
      );
    },
    [bridgeMode, config, isOnline]
  );

  const openFolder = useCallback(
    async (folderIdOrUrl: string, title = 'Drive Folder') => {
      const folderId =
        extractDriveFolderOrFileId(folderIdOrUrl) || folderIdOrUrl.trim();
      if (!folderId) return;
      await loadFolderStackLevel([{ folderId, title }]);
    },
    [loadFolderStackLevel]
  );

  const openSlot = useCallback(
    (slotId: string, fallbackTitle?: string): boolean => {
      const resolved = resolveSlotFolderId(slotId, config);
      if (!resolved) return false;
      void openFolder(
        resolved.folderId,
        resolved.label || fallbackTitle || 'Study Folder'
      );
      return true;
    },
    [config, openFolder]
  );

  const saveLocalFileToVault = useCallback(
    async (
      file: File,
      customTitle?: string,
      folderId?: string
    ): Promise<CloudMediaMeta | null> => {
      const lower = file.name.toLowerCase();
      const isSupported =
        file.type === 'application/pdf' ||
        file.type.startsWith('image/') ||
        file.type.startsWith('audio/') ||
        file.type.startsWith('video/') ||
        /\.(pdf|png|jpe?g|webp|gif|mp3|wav|ogg|opus|m4a|flac|mp4|webm|mov|m4v|mkv)$/i.test(
          lower
        );
      if (!isSupported) return null;

      let bytes: Uint8Array;
      let mimeType: string;
      const isImg = file.type.startsWith('image/');

      if (isImg) {
        const compressed = await compressImageFileForCache(file);
        bytes = compressed.bytes;
        mimeType = compressed.mimeType;
      } else {
        const buf = await file.arrayBuffer();
        bytes = new Uint8Array(buf);
        mimeType = file.type || '';
      }

      const detectedKind = detectCloudMediaKind(mimeType, file.name, bytes);
      if (!mimeType) {
        mimeType =
          detectedKind === 'pdf'
            ? 'application/pdf'
            : detectedKind === 'video'
              ? 'video/mp4'
              : detectedKind === 'audio'
                ? 'audio/mpeg'
                : 'image/jpeg';
      }

      const meta: CloudMediaMeta = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: (customTitle || file.name).trim(),
        kind: detectedKind,
        mimeType,
        byteSize: bytes.byteLength,
        folderId,
        savedAt: new Date().toISOString(),
      };

      const saved = await saveCloudMediaAsset(meta, bytes);
      if (!saved) return null;
      await refreshVault();
      return meta;
    },
    [refreshVault]
  );

  const saveFolderOffline = useCallback(
    async (
      items: CloudMediaItem[],
      onProgress?: (completed: number, total: number) => void
    ) => {
      const res = await prefetchFolderItemsOffline(
        items,
        isOnline,
        config,
        onProgress
      );
      await refreshVault();
      return res;
    },
    [config, isOnline, refreshVault]
  );

  const removeCachedMedia = useCallback(
    async (id: string) => {
      await deleteCloudMediaAsset(id);
      await refreshVault();
    },
    [refreshVault]
  );

  const clearCache = useCallback(async () => {
    await clearCloudMediaCache();
    await refreshVault();
  }, [refreshVault]);

  const cachedIdSet = useMemo(
    () => new Set(cachedItems.map((i) => i.id)),
    [cachedItems]
  );

  const value = useMemo<CloudMediaContextValue>(
    () => ({
      isOnline,
      config,
      bridgeMode,
      stats,
      storageInfo,
      cachedItems,
      cachedIdSet,
      downloadPrefs,
      downloadTasks,
      lastIntegrityReport,
      updateConfig,
      updateDownloadPrefs,
      setSlotBinding,
      removeSlotBinding,
      getSlotFolder,
      openSlot,
      openFolder,
      openMedia,
      enqueueDownload,
      enqueueBatchDownloads,
      confirmLargeDownload,
      pauseDownload,
      resumeDownload,
      retryDownload,
      cancelDownload,
      pauseAllDownloads,
      resumeAllDownloads,
      retryAllFailedDownloads,
      clearCompletedDownloads,
      verifyDownloads,
      cleanCorruptedDownloads,
      saveLocalFileToVault,
      saveFolderOffline,
      syncRemoteManifest,
      removeCachedMedia,
      clearCache,
      refreshVault,
    }),
    [
      isOnline,
      config,
      bridgeMode,
      stats,
      storageInfo,
      cachedItems,
      cachedIdSet,
      downloadPrefs,
      downloadTasks,
      lastIntegrityReport,
      updateConfig,
      updateDownloadPrefs,
      setSlotBinding,
      removeSlotBinding,
      getSlotFolder,
      openSlot,
      openFolder,
      openMedia,
      enqueueDownload,
      enqueueBatchDownloads,
      confirmLargeDownload,
      pauseDownload,
      resumeDownload,
      retryDownload,
      cancelDownload,
      pauseAllDownloads,
      resumeAllDownloads,
      retryAllFailedDownloads,
      clearCompletedDownloads,
      verifyDownloads,
      cleanCorruptedDownloads,
      saveLocalFileToVault,
      saveFolderOffline,
      syncRemoteManifest,
      removeCachedMedia,
      clearCache,
      refreshVault,
    ]
  );

  const currentFolderCrumb =
    folderModal?.stack[folderModal.stack.length - 1] ?? null;

  return (
    <CloudMediaContext.Provider value={value}>
      {children}

      {/* Full-Screen Nested Drive Folder Explorer Modal */}
      {folderModal && currentFolderCrumb && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentFolderCrumb.title}
          className="fixed inset-0 z-[85] bg-[#06080F] text-slate-100 flex flex-col"
        >
          <header
            style={folderHeaderStyle}
            className="px-3 sm:px-5 py-3 bg-[#0A1020] border-b border-white/10 flex items-center justify-between gap-3 shrink-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {folderModal.stack.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    const nextStack = folderModal.stack.slice(0, -1);
                    void loadFolderStackLevel(nextStack);
                  }}
                  aria-label="Go up one folder"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                  {currentFolderCrumb.title}
                </h2>
                <div className="flex items-center gap-1 text-[11px] text-slate-400 overflow-x-auto no-scrollbar">
                  {folderModal.stack.map((crumb, idx) => (
                    <React.Fragment key={`${crumb.folderId}-${idx}`}>
                      {idx > 0 && <ChevronRight className="w-3 h-3 shrink-0" />}
                      <button
                        type="button"
                        onClick={() => {
                          if (idx < folderModal.stack.length - 1) {
                            void loadFolderStackLevel(
                              folderModal.stack.slice(0, idx + 1)
                            );
                          }
                        }}
                        className={`truncate max-w-[140px] cursor-pointer ${
                          idx === folderModal.stack.length - 1
                            ? 'text-cyan-300 font-semibold'
                            : 'hover:text-white'
                        }`}
                      >
                        {crumb.title}
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!folderModal.loading &&
                folderModal.outcome &&
                folderModal.outcome.items.some(
                  (item) => item.kind !== 'folder' && !cachedIdSet.has(item.id)
                ) &&
                isOnline && (
                  <button
                    type="button"
                    onClick={() => {
                      const uncached = (folderModal.outcome?.items ?? []).filter(
                        (item) =>
                          item.kind !== 'folder' && !cachedIdSet.has(item.id)
                      );
                      if (uncached.length === 0) return;
                      enqueueBatchDownloads(uncached, {
                        allowMeteredOverride: false,
                      });
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save All Offline</span>
                  </button>
                )}

              <TopBarColorButton
                barKey="cloud:folder"
                barLabel="Cloud Folder Top Bar"
                previewTitle={currentFolderCrumb.title}
              />

              <button
                type="button"
                onClick={() => setFolderModal(null)}
                aria-label="Close Folder"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-auto p-3 sm:p-5 max-w-4xl w-full mx-auto space-y-3">
            {folderModal.loading && (
              <div className="h-[55vh] flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="w-7 h-7 text-cyan-300 animate-spin" />
                <p className="text-sm font-semibold text-slate-200">
                  Loading folder &amp; sub-folders...
                </p>
              </div>
            )}

            {!folderModal.loading && folderModal.embedActive && (
              <div className="h-[calc(100vh-7rem)] rounded-2xl overflow-hidden border border-white/10 bg-white">
                <iframe
                  src={buildDriveFolderEmbedUrl(currentFolderCrumb.folderId)}
                  title={currentFolderCrumb.title}
                  className="w-full h-full border-0 block"
                  allow="autoplay"
                />
              </div>
            )}

            {!folderModal.loading &&
              !folderModal.embedActive &&
              folderModal.outcome && (
                <>
                  {folderModal.outcome.error && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                      <span>{folderModal.outcome.error}</span>
                      {folderModal.outcome.folderEmbedUrl && isOnline && (
                        <button
                          type="button"
                          onClick={() =>
                            setFolderModal((prev) =>
                              prev ? { ...prev, embedActive: true } : null
                            )
                          }
                          className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Drive Preview</span>
                        </button>
                      )}
                    </div>
                  )}

                  {folderModal.outcome.items.length === 0 ? (
                    <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-8 text-center space-y-2">
                      {!isOnline ? (
                        <>
                          <WifiOff className="w-8 h-8 text-amber-300 mx-auto" />
                          <p className="text-sm font-bold text-white">
                            Internet Open Karo
                          </p>
                          <p className="text-xs text-slate-400">
                            Is folder ki list abhi phone mein saved nahi hai. Pehli
                            baar load karne ke liye internet on karein.
                          </p>
                        </>
                      ) : (
                        <p className="text-sm text-slate-400">
                          Is folder mein abhi koi sub-folder ya PDF/Image nahi mila.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {folderModal.outcome.items.map((item) => {
                        const isFolder = item.kind === 'folder';
                        const isCached = !isFolder && cachedIdSet.has(item.id);

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (isFolder) {
                                const nextId = item.folderId || item.id;
                                void loadFolderStackLevel([
                                  ...folderModal.stack,
                                  { folderId: nextId, title: item.title },
                                ]);
                              } else {
                                void openMedia(item);
                              }
                            }}
                            className="w-full rounded-xl bg-[#0B0F1A] border border-white/10 hover:border-cyan-400/45 p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                                  isFolder
                                    ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                                    : item.kind === 'pdf'
                                      ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                                      : item.kind === 'video'
                                        ? 'bg-violet-500/15 border-violet-400/35 text-violet-300'
                                        : item.kind === 'audio'
                                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                          : 'bg-sky-500/15 border-sky-400/35 text-sky-300'
                                }`}
                              >
                                {isFolder ? (
                                  <Folder className="w-5 h-5" />
                                ) : item.kind === 'pdf' ? (
                                  <FileText className="w-4 h-4" />
                                ) : item.kind === 'video' ? (
                                  <Film className="w-4 h-4" />
                                ) : item.kind === 'audio' ? (
                                  <Music className="w-4 h-4" />
                                ) : (
                                  <ImageIcon className="w-4 h-4" />
                                )}
                              </span>

                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white truncate">
                                  {item.title}
                                </div>
                                <div className="text-[11px] mt-0.5 flex items-center gap-2">
                                  {isFolder ? (
                                    <span className="text-amber-300 font-semibold">
                                      Folder · Tap to open
                                    </span>
                                  ) : isCached ? (
                                    <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Saved Offline</span>
                                    </span>
                                  ) : (
                                    <span className="text-cyan-300">
                                      Tap to Download &amp; Read
                                    </span>
                                  )}
                                  {item.byteSize ? (
                                    <span className="text-slate-500 font-mono-tabular">
                                      · {formatBytesCompact(item.byteSize)}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>

                            {isFolder && (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
          </div>
        </div>
      )}

      {/* Full-Screen PDF / Image Offline Viewer Modal */}
      {viewer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={viewer.item.title}
          className="fixed inset-0 z-[95] bg-[#06080F] text-slate-100 flex flex-col"
        >
          <header
            style={viewerHeaderStyle}
            className="h-14 sm:h-16 px-3 sm:px-5 bg-[#0A1020] border-b border-white/10 flex items-center justify-between gap-3 shrink-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                {viewer.item.kind === 'pdf' ? (
                  <FileText className="w-4 h-4" aria-hidden="true" />
                ) : viewer.item.kind === 'video' ? (
                  <Film className="w-4 h-4" aria-hidden="true" />
                ) : viewer.item.kind === 'audio' ? (
                  <Music className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                  {viewer.item.title}
                </h2>
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  {viewer.outcome?.status === 'ready' ? (
                    <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>
                        Saved Offline ·{' '}
                        {formatBytesCompact(viewer.outcome.bytes.byteLength)}
                      </span>
                    </span>
                  ) : (
                    <span>Cloud Study Viewer</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <TopBarColorButton
                barKey="cloud:viewer"
                barLabel="Cloud Viewer Top Bar"
                previewTitle={viewer.item.title}
              />
              {viewer.outcome?.status === 'ready' && isOnline && (
                <button
                  type="button"
                  onClick={() => {
                    void openMedia(viewer.item, {
                      allowAutoDownload: true,
                      allowMeteredOverride: true,
                      forceUpdate: true,
                    });
                  }}
                  title="Check for updated copy from server"
                  aria-label="Update offline copy"
                  className="min-h-[36px] px-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Update</span>
                </button>
              )}

              {viewer.outcome?.status === 'ready' &&
                viewer.outcome.meta.kind === 'image' && (
                  <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/10 p-1">
                    <button
                      type="button"
                      disabled={imageZoomIdx === 0}
                      onClick={() =>
                        setImageZoomIdx((prev) => Math.max(0, prev - 1))
                      }
                      aria-label="Zoom out image"
                      className="w-8 h-8 rounded-lg hover:bg-white/10 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={imageZoomIdx === IMAGE_ZOOM_CLASSES.length - 1}
                      onClick={() =>
                        setImageZoomIdx((prev) =>
                          Math.min(IMAGE_ZOOM_CLASSES.length - 1, prev + 1)
                        )
                      }
                      aria-label="Zoom in image"
                      className="w-8 h-8 rounded-lg hover:bg-white/10 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                )}

              <button
                type="button"
                onClick={closeViewer}
                aria-label="Close Viewer"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-auto bg-[#06080F]">
            {viewer.loading && (
              <div className="h-full min-h-[55vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
                <Loader2 className="w-7 h-7 text-cyan-300 animate-spin" />
                <p className="text-sm font-semibold text-slate-200">
                  Loading &amp; saving offline copy...
                </p>
              </div>
            )}

            {!viewer.loading && viewer.outcome?.status === 'ready' && (
              <>
                {viewer.outcome.meta.kind === 'pdf' ? (
                  <Suspense
                    fallback={
                      <div className="p-8 text-center text-sm text-slate-300">
                        Opening PDF Viewer...
                      </div>
                    }
                  >
                    <PdfCanvasViewer pdfBytes={viewer.outcome.bytes} />
                  </Suspense>
                ) : viewer.outcome.meta.kind === 'audio' ? (
                  viewer.imageObjectUrl && (
                    <div className="h-full min-h-[55vh] flex flex-col items-center justify-center gap-5 p-6 text-center max-w-xl mx-auto">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                        <Music className="w-8 h-8" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">
                          {viewer.item.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          Playing locally from app-private offline storage
                        </p>
                      </div>
                      <audio
                        controls
                        src={viewer.imageObjectUrl}
                        className="w-full max-w-xl"
                      />
                    </div>
                  )
                ) : viewer.outcome.meta.kind === 'video' ? (
                  viewer.imageObjectUrl && (
                    <div className="h-full min-h-[55vh] flex flex-col items-center justify-center p-3 sm:p-6">
                      <video
                        controls
                        playsInline
                        src={viewer.imageObjectUrl}
                        className="max-h-[75dvh] w-full max-w-4xl rounded-xl border border-white/10 bg-black shadow-2xl"
                      />
                    </div>
                  )
                ) : (
                  viewer.imageObjectUrl && (
                    <div
                      data-pdf-zoom-surface="true"
                      className="min-h-full w-full overflow-auto p-3 sm:p-6 flex items-start justify-center"
                    >
                      <img
                        src={viewer.imageObjectUrl}
                        alt={viewer.item.title}
                        className={`${IMAGE_ZOOM_CLASSES[imageZoomIdx]} max-w-none h-auto rounded-xl border border-white/10 shadow-2xl object-contain transition-[width] duration-200`}
                      />
                    </div>
                  )
                )}
              </>
            )}

            {!viewer.loading &&
              viewer.outcome?.status === 'offline-required' && (
                <div className="h-full min-h-[55vh] flex flex-col items-center justify-center gap-3 p-6 text-center max-w-md mx-auto">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                    <WifiOff className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Content Abhi Downloaded Nahi Hai
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Yeh study material abhi aapke device mein save nahi hai.
                    Internet on karke ek baar download karein — uske baad yeh
                    hamesha isi chapter mein bina internet ke khulega.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void openMedia(viewer.item, {
                        allowAutoDownload: true,
                      });
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Retry Download
                  </button>
                </div>
              )}

            {!viewer.loading &&
              viewer.outcome?.status === 'wifi-only-blocked' && (
                <div className="h-full min-h-[55vh] flex flex-col items-center justify-center gap-3 p-6 text-center max-w-md mx-auto">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 flex items-center justify-center">
                    <Download className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Wi-Fi-Only Mode ON Hai
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Mobile data bachane ke liye downloads sirf Wi-Fi par set
                    hain. Wi-Fi connect karein ya sirf is file ko mobile data se
                    download karein.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void openMedia(viewer.item, {
                        allowAutoDownload: true,
                        allowMeteredOverride: true,
                      });
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Download Now (Mobile Data)
                  </button>
                </div>
              )}

            {!viewer.loading &&
              viewer.outcome?.status === 'manual-download-required' && (
                <div className="h-full min-h-[55vh] flex flex-col items-center justify-center gap-3 p-6 text-center max-w-md mx-auto">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center">
                    <Download className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Download Ready
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Automatic first-open download OFF hai. Neeche button par tap
                    karke is file ko offline padhne ke liye save karein.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void openMedia(viewer.item, {
                        allowAutoDownload: true,
                        allowMeteredOverride: true,
                      });
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Download &amp; Open Offline
                  </button>
                </div>
              )}

            {!viewer.loading &&
              viewer.outcome?.status === 'embed-fallback' && (
                <iframe
                  src={viewer.outcome.previewUrl}
                  title={viewer.item.title}
                  className="w-full h-full min-h-[calc(100vh-4rem)] border-0 bg-white block"
                  allow="autoplay"
                />
              )}

            {!viewer.loading && viewer.outcome?.status === 'error' && (
              <div className="h-full min-h-[55vh] flex flex-col items-center justify-center gap-3 p-6 text-center max-w-md mx-auto">
                <p className="text-sm font-semibold text-rose-300">
                  {viewer.outcome.message}
                </p>
                <button
                  type="button"
                  onClick={closeViewer}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </CloudMediaContext.Provider>
  );
};

export function useCloudMedia(): CloudMediaContextValue {
  const ctx = useContext(CloudMediaContext);
  if (!ctx) {
    throw new Error('useCloudMedia must be used inside CloudMediaProvider');
  }
  return ctx;
}

/**
 * Convenience hook for any Subject card or Icon in the app.
 * Later, Admin Panel or Remote Manifest binds `slotId -> Drive Folder`,
 * and clicking the icon calls `open()` to display the nested folder tree.
 */
export function useCloudSlot(slotId: string) {
  const { getSlotFolder, openSlot } = useCloudMedia();
  const binding = getSlotFolder(slotId);
  return {
    isBound: Boolean(binding),
    folderId: binding?.folderId ?? null,
    label: binding?.label,
    open: (fallbackTitle?: string) => openSlot(slotId, fallbackTitle),
  };
}

interface CloudMediaBrowserCardProps {
  title?: string;
  slotId?: string;
  folderIdOrUrl?: string;
  items?: CloudMediaItem[];
  allowLocalUpload?: boolean;
}

/**
 * Drop-in, easy-to-use Nested Cloud Folder & Offline Media Browser.
 * - Supports Main Folder -> Sub-Folders -> PDFs & Images navigation with breadcrumbs.
 * - Supports `slotId` binding (reads bound Drive folder automatically).
 * - Badges clearly show "Saved Offline" vs "Tap to Download".
 * - One-tap "Save All Offline" caches the whole folder tree into IndexedDB.
 */
export const CloudMediaBrowserCard: React.FC<CloudMediaBrowserCardProps> = ({
  title = 'Cloud Notes & PDFs',
  slotId,
  folderIdOrUrl,
  items: propItems,
  allowLocalUpload = false,
}) => {
  const {
    isOnline,
    config,
    cachedItems,
    cachedIdSet,
    downloadTasks,
    getSlotFolder,
    openFolder,
    openMedia,
    enqueueDownload,
    enqueueBatchDownloads,
    confirmLargeDownload,
    pauseDownload,
    resumeDownload,
    retryDownload,
    cancelDownload,
    saveLocalFileToVault,
    removeCachedMedia,
  } = useCloudMedia();

  const resolvedBaseFolder = useMemo(() => {
    if (folderIdOrUrl) {
      return extractDriveFolderOrFileId(folderIdOrUrl) || folderIdOrUrl.trim();
    }
    if (slotId) {
      const bound = getSlotFolder(slotId);
      if (bound) return bound.folderId;
    }
    return config.rootFolderId;
  }, [config.rootFolderId, folderIdOrUrl, getSlotFolder, slotId]);

  const [breadcrumbs, setBreadcrumbs] = useState<FolderCrumb[]>([]);
  const [syncedItems, setSyncedItems] = useState<CloudMediaItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncHint, setSyncHint] = useState<string | null>(null);
  const [embedFolderUrl, setEmbedFolderUrl] = useState<string | null>(null);

  useEffect(() => {
    if (resolvedBaseFolder) {
      setBreadcrumbs([{ folderId: resolvedBaseFolder, title }]);
    } else {
      setBreadcrumbs([]);
      setSyncedItems([]);
      setSyncHint(null);
      setEmbedFolderUrl(null);
    }
  }, [resolvedBaseFolder, title]);

  const activeFolderCrumb = breadcrumbs[breadcrumbs.length - 1] ?? null;

  const handleSyncFolder = useCallback(
    async (forceRefresh = false) => {
      if (!activeFolderCrumb?.folderId) return;
      setSyncing(true);
      const res = await syncCloudFolder(
        activeFolderCrumb.folderId,
        isOnline,
        config,
        forceRefresh
      );
      setSyncedItems(res.items);
      setSyncHint(res.error ?? null);
      setEmbedFolderUrl(res.folderEmbedUrl ?? null);
      setSyncing(false);
    },
    [activeFolderCrumb?.folderId, config, isOnline]
  );

  useEffect(() => {
    if (activeFolderCrumb?.folderId) {
      void handleSyncFolder(false);
    }
  }, [activeFolderCrumb?.folderId, handleSyncFolder]);

  const activeList = useMemo<CloudMediaItem[]>(() => {
    if (propItems && propItems.length > 0) return propItems;
    if (activeFolderCrumb) return syncedItems;
    return cachedItems.map((meta) => ({
      id: meta.id,
      title: meta.title,
      kind: meta.kind,
      mimeType: meta.mimeType,
      byteSize: meta.byteSize,
      sourceUrl: meta.sourceUrl,
      driveFileId: meta.driveFileId,
      folderId: meta.folderId,
    }));
  }, [activeFolderCrumb, propItems, syncedItems, cachedItems]);

  const taskById = useMemo(() => {
    const map = new Map<string, DownloadTaskSnapshot>();
    downloadTasks.forEach((t) => map.set(t.id, t));
    return map;
  }, [downloadTasks]);

  const activeQueueCount = useMemo(
    () =>
      activeList.filter((item) => {
        const task = taskById.get(item.id);
        return (
          task && (task.status === 'downloading' || task.status === 'queued')
        );
      }).length,
    [activeList, taskById]
  );

  const handleBatchSave = () => {
    if (!isOnline || activeList.length === 0) return;
    const uncachedFiles = activeList.filter(
      (item) => item.kind !== 'folder' && !cachedIdSet.has(item.id)
    );
    if (uncachedFiles.length === 0) return;
    enqueueBatchDownloads(uncachedFiles, { allowMeteredOverride: false });
  };

  const handleLocalUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await saveLocalFileToVault(file);
    e.target.value = '';
  };

  return (
    <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {breadcrumbs.length > 1 ? (
            <button
              type="button"
              onClick={() => setBreadcrumbs((prev) => prev.slice(0, -1))}
              aria-label="Back to parent folder"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <span className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              {activeFolderCrumb ? activeFolderCrumb.title : title}
            </h3>
            <p className="text-[11px] text-slate-400">
              {activeList.length} Items · Cached files open anytime offline
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeFolderCrumb && isOnline && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => {
                void handleSyncFolder(true);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          )}

          {activeList.some(
            (item) => item.kind !== 'folder' && !cachedIdSet.has(item.id)
          ) &&
            isOnline && (
              <button
                type="button"
                disabled={activeQueueCount > 0}
                onClick={handleBatchSave}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {activeQueueCount > 0
                    ? `Downloading (${activeQueueCount})`
                    : 'Save All Offline'}
                </span>
              </button>
            )}

          {allowLocalUpload && (
            <label className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Download className="w-3.5 h-3.5 rotate-180" />
              <span>Add Media</span>
              <input
                type="file"
                accept="application/pdf,image/*,audio/*,video/*"
                onChange={handleLocalUpload}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {breadcrumbs.length > 1 && (
        <div className="flex items-center gap-1 text-[11px] text-slate-400 overflow-x-auto no-scrollbar pb-0.5">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.folderId}-${idx}`}>
              {idx > 0 && <ChevronRight className="w-3 h-3 shrink-0" />}
              <button
                type="button"
                onClick={() => {
                  if (idx < breadcrumbs.length - 1) {
                    setBreadcrumbs(breadcrumbs.slice(0, idx + 1));
                  }
                }}
                className={`truncate max-w-[140px] cursor-pointer ${
                  idx === breadcrumbs.length - 1
                    ? 'text-cyan-300 font-semibold'
                    : 'hover:text-white'
                }`}
              >
                {crumb.title}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {syncHint && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>{syncHint}</span>
          {embedFolderUrl && activeFolderCrumb && isOnline && (
            <button
              type="button"
              onClick={() => {
                void openFolder(
                  activeFolderCrumb.folderId,
                  activeFolderCrumb.title
                );
              }}
              className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open Drive Folder</span>
            </button>
          )}
        </div>
      )}

      {activeList.length === 0 ? (
        <div className="rounded-xl bg-[#060912] border border-white/10 p-5 text-center text-xs text-slate-400">
          {activeFolderCrumb
            ? 'Is folder mein abhi koi sub-folder ya PDF/image load nahi hua.'
            : 'Abhi koi cloud PDF ya image saved nahi hai.'}
        </div>
      ) : (
        <div className="space-y-2">
          {activeList.map((item) => {
            const isFolder = item.kind === 'folder';
            const isCached = !isFolder && cachedIdSet.has(item.id);
            const task = !isFolder ? taskById.get(item.id) : undefined;
            const isDownloading = task?.status === 'downloading';
            const isQueued = task?.status === 'queued';
            const isPaused = task?.status === 'paused';
            const isAwaitingConfirm = task?.status === 'awaiting-confirm';
            const isFailed = task?.status === 'failed';
            const cachedMeta = isCached
              ? cachedItems.find((m) => m.id === item.id)
              : undefined;

            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#060912] border border-white/10 hover:border-cyan-400/40 p-3 space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (isFolder) {
                        const nextFolderId = item.folderId || item.id;
                        setBreadcrumbs((prev) => [
                          ...prev,
                          { folderId: nextFolderId, title: item.title },
                        ]);
                      } else {
                        void openMedia(item);
                      }
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                        isFolder
                          ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                          : item.kind === 'pdf'
                            ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                            : item.kind === 'video'
                              ? 'bg-violet-500/15 border-violet-400/35 text-violet-300'
                              : item.kind === 'audio'
                                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                : 'bg-sky-500/15 border-sky-400/35 text-sky-300'
                      }`}
                    >
                      {isFolder ? (
                        <Folder className="w-4 h-4" />
                      ) : item.kind === 'pdf' ? (
                        <FileText className="w-4 h-4" />
                      ) : item.kind === 'video' ? (
                        <Film className="w-4 h-4" />
                      ) : item.kind === 'audio' ? (
                        <Music className="w-4 h-4" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] flex items-center flex-wrap gap-1.5 mt-0.5">
                        {isFolder ? (
                          <span className="text-amber-300 font-semibold">
                            Sub-Folder · Tap to open
                          </span>
                        ) : isDownloading ? (
                          <span className="text-cyan-300 font-semibold">
                            Downloading {task.percent}%
                            {task.totalBytes > 0
                              ? ` (${formatBytesCompact(task.loadedBytes)} / ${formatBytesCompact(task.totalBytes)})`
                              : ''}
                          </span>
                        ) : isQueued ? (
                          <span className="text-sky-300 font-semibold">
                            Queued for download...
                          </span>
                        ) : isAwaitingConfirm ? (
                          <span className="text-amber-300 font-semibold">
                            Large file
                            {task.totalBytes > 0
                              ? ` (${formatBytesCompact(task.totalBytes)})`
                              : ''}{' '}
                            · Confirm to download
                          </span>
                        ) : isPaused ? (
                          <span className="text-amber-300 font-semibold">
                            Paused {task.percent > 0 ? `(${task.percent}%)` : ''}
                          </span>
                        ) : isFailed ? (
                          <span className="text-rose-300 font-semibold">
                            Failed · Tap Retry
                          </span>
                        ) : isCached ? (
                          <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
                            {cachedMeta?.sha256 ? (
                              <ShieldCheck className="w-3 h-3" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            <span>Saved Offline</span>
                          </span>
                        ) : (
                          <span className="text-cyan-300">
                            Tap to Open / Download
                          </span>
                        )}
                        {item.byteSize ? (
                          <span className="text-slate-500 font-mono-tabular">
                            · {formatBytesCompact(item.byteSize)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>

                  {isFolder ? (
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(isDownloading || isQueued) && (
                        <button
                          type="button"
                          onClick={() => pauseDownload(item.id)}
                          aria-label={`Pause ${item.title}`}
                          className="w-8 h-8 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 flex items-center justify-center cursor-pointer"
                        >
                          <Pause className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAwaitingConfirm && (
                        <button
                          type="button"
                          onClick={() => confirmLargeDownload(item.id, false)}
                          className="h-8 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                        >
                          Confirm
                        </button>
                      )}
                      {isPaused && (
                        <button
                          type="button"
                          onClick={() => resumeDownload(item.id, true)}
                          aria-label={`Resume ${item.title}`}
                          className="w-8 h-8 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 flex items-center justify-center cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isFailed && (
                        <button
                          type="button"
                          onClick={() => retryDownload(item.id, true)}
                          aria-label={`Retry ${item.title}`}
                          className="w-8 h-8 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 flex items-center justify-center cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {(isDownloading ||
                        isQueued ||
                        isPaused ||
                        isAwaitingConfirm ||
                        isFailed) && (
                        <button
                          type="button"
                          onClick={() => cancelDownload(item.id)}
                          aria-label={`Cancel ${item.title}`}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {!isCached && !task && isOnline && (
                        <button
                          type="button"
                          onClick={() => enqueueDownload(item)}
                          aria-label={`Download ${item.title} offline`}
                          className="w-8 h-8 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 flex items-center justify-center cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isCached && (
                        <button
                          type="button"
                          onClick={() => {
                            void removeCachedMedia(item.id);
                          }}
                          aria-label={`Remove ${item.title} from offline cache`}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {(isDownloading || isPaused || isFailed) && (
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        isFailed
                          ? 'bg-rose-400'
                          : isPaused
                            ? 'bg-amber-400'
                            : 'bg-cyan-400'
                      }`}
                      style={{ width: `${Math.max(4, task?.percent || 0)}%` }}
                    />
                  </div>
                )}

                {isFailed && task?.errorMessage && (
                  <p className="text-[11px] text-rose-300/90 leading-snug">
                    {task.errorMessage}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
