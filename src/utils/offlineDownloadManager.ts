import {
  CloudMediaKind,
  CloudMediaMeta,
  computeSha256Hex,
  deletePartialDownload,
  detectCloudMediaKind,
  formatBytesCompact,
  getCloudMediaAsset,
  getCloudMediaStats,
  getPartialDownload,
  hasValidMediaHeader,
  listPartialDownloads,
  saveCloudMediaAsset,
  savePartialDownload,
} from './cloudMediaCache';
import {
  CloudMediaItem,
  CloudMediaSystemConfig,
  resolveMediaDownloadUrl,
} from './cloudMediaSystem';

export interface OfflineDownloadPrefs {
  /** Automatically download study files when opened for the first time while online. */
  autoDownloadOnOpen: boolean;
  /** Restrict automatic and queued downloads to Wi-Fi / unmetered connections. */
  wifiOnlyDownloads: boolean;
  /** Warn and require confirmation before downloading files larger than this size in MB (0 = disabled). */
  largeFileWarningMb: number;
}

export type DownloadTaskStatus =
  | 'queued'
  | 'downloading'
  | 'paused'
  | 'awaiting-confirm'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface DownloadTaskSnapshot {
  id: string;
  item: CloudMediaItem;
  status: DownloadTaskStatus;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  errorMessage?: string;
  attempts: number;
  updatedAt: number;
}

export interface DeviceStorageInfo {
  supported: boolean;
  usageBytes: number;
  quotaBytes: number;
  availableBytes: number;
  percentUsed: number;
  isPersisted: boolean;
  offlineMediaCount: number;
  offlineMediaBytes: number;
  partialCount: number;
  partialBytes: number;
  formattedUsage: string;
  formattedQuota: string;
  formattedAvailable: string;
  formattedOfflineMedia: string;
  formattedPartial: string;
}

const PREFS_STORAGE_KEY = 'bhartea_offline_download_prefs_v1';
const QUEUE_STORAGE_KEY = 'bhartea_offline_download_queue_v1';
const PARTIAL_FLUSH_INTERVAL_BYTES = 128 * 1024;
const MIN_STORAGE_CUSHION_BYTES = 5 * 1024 * 1024; // 5 MB safety reserve

export const DEFAULT_OFFLINE_DOWNLOAD_PREFS: OfflineDownloadPrefs = {
  autoDownloadOnOpen: true,
  wifiOnlyDownloads: false,
  largeFileWarningMb: 25,
};

export function loadOfflineDownloadPrefs(): OfflineDownloadPrefs {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_OFFLINE_DOWNLOAD_PREFS };
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_OFFLINE_DOWNLOAD_PREFS };
    const parsed = JSON.parse(raw) as Partial<OfflineDownloadPrefs>;
    return {
      autoDownloadOnOpen:
        typeof parsed.autoDownloadOnOpen === 'boolean'
          ? parsed.autoDownloadOnOpen
          : true,
      wifiOnlyDownloads:
        typeof parsed.wifiOnlyDownloads === 'boolean'
          ? parsed.wifiOnlyDownloads
          : false,
      largeFileWarningMb:
        typeof parsed.largeFileWarningMb === 'number' &&
        Number.isFinite(parsed.largeFileWarningMb) &&
        parsed.largeFileWarningMb >= 0
          ? Math.round(parsed.largeFileWarningMb)
          : 25,
    };
  } catch {
    return { ...DEFAULT_OFFLINE_DOWNLOAD_PREFS };
  }
}

export function saveOfflineDownloadPrefs(
  patch: Partial<OfflineDownloadPrefs>
): OfflineDownloadPrefs {
  const current = loadOfflineDownloadPrefs();
  const next: OfflineDownloadPrefs = {
    autoDownloadOnOpen:
      patch.autoDownloadOnOpen !== undefined
        ? patch.autoDownloadOnOpen
        : current.autoDownloadOnOpen,
    wifiOnlyDownloads:
      patch.wifiOnlyDownloads !== undefined
        ? patch.wifiOnlyDownloads
        : current.wifiOnlyDownloads,
    largeFileWarningMb:
      patch.largeFileWarningMb !== undefined &&
      Number.isFinite(patch.largeFileWarningMb) &&
      patch.largeFileWarningMb >= 0
        ? Math.round(patch.largeFileWarningMb)
        : current.largeFileWarningMb,
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage write errors
  }
  return next;
}

interface NetworkConnInfo {
  type?: string;
  saveData?: boolean;
}

function readConnectionInfo(): NetworkConnInfo | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as {
    connection?: NetworkConnInfo;
    mozConnection?: NetworkConnInfo;
    webkitConnection?: NetworkConnInfo;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
}

export function isOnWifiOrUnmetered(): boolean {
  const conn = readConnectionInfo();
  if (!conn) return true;
  if (conn.saveData) return false;
  if (!conn.type || conn.type === 'unknown') return true;
  return conn.type === 'wifi' || conn.type === 'ethernet';
}

export function checkDownloadAllowed(
  prefs: OfflineDownloadPrefs,
  isOnline: boolean,
  allowMeteredOverride = false
): { allowed: true } | { allowed: false; reason: 'offline' | 'wifi-only' } {
  if (!isOnline) {
    return { allowed: false, reason: 'offline' };
  }
  if (prefs.wifiOnlyDownloads && !allowMeteredOverride && !isOnWifiOrUnmetered()) {
    return { allowed: false, reason: 'wifi-only' };
  }
  return { allowed: true };
}

export async function getDeviceStorageInfo(): Promise<DeviceStorageInfo> {
  const [mediaStats, partials] = await Promise.all([
    getCloudMediaStats(),
    listPartialDownloads(),
  ]);
  const partialBytes = partials.reduce(
    (sum, item) => sum + (item.loadedBytes || 0),
    0
  );

  let supported = false;
  let usageBytes = mediaStats.totalBytes + partialBytes;
  let quotaBytes = 0;
  let isPersisted = false;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.persisted === 'function') {
        isPersisted = await navigator.storage.persisted();
      }
      if (typeof navigator.storage.estimate === 'function') {
        const estimate = await navigator.storage.estimate();
        if (typeof estimate.usage === 'number') usageBytes = estimate.usage;
        if (typeof estimate.quota === 'number') quotaBytes = estimate.quota;
        supported = quotaBytes > 0;
      }
    } catch {
      // Gracefully fall back to IndexedDB stats
    }
  }

  const availableBytes =
    quotaBytes > 0 ? Math.max(0, quotaBytes - usageBytes) : 0;
  const percentUsed =
    quotaBytes > 0
      ? Math.min(100, Math.round((usageBytes / quotaBytes) * 1000) / 10)
      : 0;

  return {
    supported,
    usageBytes,
    quotaBytes,
    availableBytes,
    percentUsed,
    isPersisted,
    offlineMediaCount: mediaStats.count,
    offlineMediaBytes: mediaStats.totalBytes,
    partialCount: partials.length,
    partialBytes,
    formattedUsage: formatBytesCompact(usageBytes),
    formattedQuota: quotaBytes > 0 ? formatBytesCompact(quotaBytes) : 'Unknown',
    formattedAvailable:
      quotaBytes > 0 ? formatBytesCompact(availableBytes) : 'Unknown',
    formattedOfflineMedia: mediaStats.formattedSize,
    formattedPartial: formatBytesCompact(partialBytes),
  };
}

function concatChunks(chunks: Uint8Array[], totalLength: number): Uint8Array {
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const clean = b64.includes(',') ? b64.split(',')[1] : b64;
  const binary = window.atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function parseTotalBytesFromHeaders(
  res: Response,
  startOffset: number
): number {
  const contentRange = res.headers.get('content-range');
  if (contentRange) {
    const match = contentRange.match(/\/(\d+)$/);
    if (match) return Number(match[1]) || 0;
  }
  const len = Number(res.headers.get('content-length') || 0);
  if (len > 0) {
    return res.status === 206 ? startOffset + len : len;
  }
  return 0;
}

interface InternalTaskRecord extends DownloadTaskSnapshot {
  controller?: AbortController;
  pauseRequested?: boolean;
  cancelRequested?: boolean;
  forceUpdate?: boolean;
  allowMeteredOverride?: boolean;
  allowLargeFileOverride?: boolean;
}

type QueueListener = (tasks: DownloadTaskSnapshot[]) => void;

class OfflineDownloadManager {
  private tasks = new Map<string, InternalTaskRecord>();
  private listeners = new Set<QueueListener>();
  private running = false;
  private latestConfig: CloudMediaSystemConfig | null = null;
  private latestIsOnline = true;
  private onAssetCommitted: (() => void) | null = null;

  subscribe(listener: QueueListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  setRuntimeContext(
    config: CloudMediaSystemConfig,
    isOnline: boolean,
    onAssetCommitted?: () => void
  ): void {
    this.latestConfig = config;
    this.latestIsOnline = isOnline;
    if (onAssetCommitted) {
      this.onAssetCommitted = onAssetCommitted;
    }
  }

  getSnapshot(): DownloadTaskSnapshot[] {
    return Array.from(this.tasks.values()).map((t) => ({
      id: t.id,
      item: t.item,
      status: t.status,
      loadedBytes: t.loadedBytes,
      totalBytes: t.totalBytes,
      percent: t.percent,
      errorMessage: t.errorMessage,
      attempts: t.attempts,
      updatedAt: t.updatedAt,
    }));
  }

  getTask(id: string): DownloadTaskSnapshot | undefined {
    const t = this.tasks.get(id);
    if (!t) return undefined;
    return {
      id: t.id,
      item: t.item,
      status: t.status,
      loadedBytes: t.loadedBytes,
      totalBytes: t.totalBytes,
      percent: t.percent,
      errorMessage: t.errorMessage,
      attempts: t.attempts,
      updatedAt: t.updatedAt,
    };
  }

  private persistQueue(): void {
    if (typeof window === 'undefined') return;
    try {
      const serializable = Array.from(this.tasks.values())
        .filter(
          (t) =>
            t.status === 'queued' ||
            t.status === 'downloading' ||
            t.status === 'paused' ||
            t.status === 'awaiting-confirm' ||
            t.status === 'failed'
        )
        .map((t) => ({
          id: t.id,
          item: t.item,
          status: t.status === 'downloading' ? 'paused' : t.status,
          loadedBytes: t.loadedBytes,
          totalBytes: t.totalBytes,
          percent: t.percent,
          errorMessage: t.errorMessage,
          attempts: t.attempts,
          updatedAt: t.updatedAt,
          forceUpdate: t.forceUpdate,
          allowMeteredOverride: t.allowMeteredOverride,
          allowLargeFileOverride: t.allowLargeFileOverride,
        }));
      window.localStorage.setItem(
        QUEUE_STORAGE_KEY,
        JSON.stringify(serializable)
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  private lastPersistAt = 0;

  private emit(forcePersist = true): void {
    const now = Date.now();
    if (forcePersist || now - this.lastPersistAt >= 450) {
      this.persistQueue();
      this.lastPersistAt = now;
    }
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  /** Restores saved queue tasks and incomplete IndexedDB downloads across app restarts. */
  async restoreIncompleteDownloads(): Promise<void> {
    let changed = false;

    // 1. Restore persisted queue metadata (queued, paused, awaiting-confirm, failed)
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Array<Partial<InternalTaskRecord>>;
          if (Array.isArray(parsed)) {
            for (const entry of parsed) {
              if (!entry || !entry.id || !entry.item || this.tasks.has(entry.id)) {
                continue;
              }
              const restoredStatus: DownloadTaskStatus =
                entry.status === 'awaiting-confirm'
                  ? 'awaiting-confirm'
                  : entry.status === 'failed'
                    ? 'failed'
                    : 'paused';
              this.tasks.set(entry.id, {
                id: entry.id,
                item: entry.item,
                status: restoredStatus,
                loadedBytes: entry.loadedBytes ?? 0,
                totalBytes: entry.totalBytes ?? entry.item.byteSize ?? 0,
                percent: entry.percent ?? 0,
                errorMessage: entry.errorMessage,
                attempts: entry.attempts ?? 0,
                updatedAt: entry.updatedAt ?? Date.now(),
                forceUpdate: Boolean(entry.forceUpdate),
                allowMeteredOverride: Boolean(entry.allowMeteredOverride),
                allowLargeFileOverride: Boolean(entry.allowLargeFileOverride),
              });
              changed = true;
            }
          }
        }
      } catch {
        // Ignore corrupt queue JSON
      }
    }

    // 2. Restore any orphaned partial IndexedDB downloads
    const partials = await listPartialDownloads();
    for (const p of partials) {
      if (this.tasks.has(p.id)) {
        const existing = this.tasks.get(p.id)!;
        if (p.loadedBytes > existing.loadedBytes) {
          existing.loadedBytes = p.loadedBytes;
          existing.totalBytes = p.totalBytes || existing.totalBytes;
          existing.percent =
            existing.totalBytes > 0
              ? Math.min(99, Math.round((p.loadedBytes / existing.totalBytes) * 100))
              : existing.percent;
          changed = true;
        }
        continue;
      }
      const pct =
        p.totalBytes > 0
          ? Math.min(99, Math.round((p.loadedBytes / p.totalBytes) * 100))
          : 0;
      this.tasks.set(p.id, {
        id: p.id,
        item: {
          id: p.id,
          title: p.title,
          kind: p.kind,
          mimeType: p.mimeType,
          sourceUrl: p.sourceUrl,
          driveFileId: p.driveFileId,
          folderId: p.folderId,
          chapterId: p.chapterId,
          subjectId: p.subjectId,
          byteSize: p.totalBytes || undefined,
        },
        status: 'paused',
        loadedBytes: p.loadedBytes,
        totalBytes: p.totalBytes,
        percent: pct,
        attempts: 1,
        updatedAt: Date.now(),
      });
      changed = true;
    }
    if (changed) this.emit();
  }

  enqueue(
    item: CloudMediaItem,
    opts?: {
      forceUpdate?: boolean;
      allowMeteredOverride?: boolean;
      allowLargeFileOverride?: boolean;
    }
  ): void {
    if (item.kind === 'folder') return;
    const existing = this.tasks.get(item.id);
    if (
      existing &&
      (existing.status === 'queued' || existing.status === 'downloading')
    ) {
      return;
    }
    this.tasks.set(item.id, {
      id: item.id,
      item,
      status: 'queued',
      loadedBytes: existing?.status === 'paused' ? existing.loadedBytes : 0,
      totalBytes: existing?.totalBytes || item.byteSize || 0,
      percent: existing?.status === 'paused' ? existing.percent : 0,
      attempts: existing?.attempts || 0,
      updatedAt: Date.now(),
      forceUpdate: Boolean(opts?.forceUpdate),
      allowMeteredOverride: Boolean(opts?.allowMeteredOverride),
      allowLargeFileOverride: Boolean(opts?.allowLargeFileOverride),
    });
    this.emit();
    void this.pump();
  }

  enqueueBatch(
    items: CloudMediaItem[],
    opts?: {
      forceUpdate?: boolean;
      allowMeteredOverride?: boolean;
      allowLargeFileOverride?: boolean;
    }
  ): void {
    let added = false;
    for (const item of items) {
      if (item.kind === 'folder') continue;
      const existing = this.tasks.get(item.id);
      if (
        existing &&
        (existing.status === 'queued' || existing.status === 'downloading')
      ) {
        continue;
      }
      this.tasks.set(item.id, {
        id: item.id,
        item,
        status: 'queued',
        loadedBytes: existing?.status === 'paused' ? existing.loadedBytes : 0,
        totalBytes: existing?.totalBytes || item.byteSize || 0,
        percent: existing?.status === 'paused' ? existing.percent : 0,
        attempts: existing?.attempts || 0,
        updatedAt: Date.now(),
        forceUpdate: Boolean(opts?.forceUpdate),
        allowMeteredOverride: Boolean(opts?.allowMeteredOverride),
        allowLargeFileOverride: Boolean(opts?.allowLargeFileOverride),
      });
      added = true;
    }
    if (added) {
      this.emit();
      void this.pump();
    }
  }

  confirmLargeDownload(id: string, allowMeteredOverride = false): void {
    const task = this.tasks.get(id);
    if (!task) return;
    task.allowLargeFileOverride = true;
    if (allowMeteredOverride) task.allowMeteredOverride = true;
    task.status = 'queued';
    task.errorMessage = undefined;
    task.updatedAt = Date.now();
    this.emit();
    void this.pump();
  }

  pauseTask(id: string): void {
    const task = this.tasks.get(id);
    if (!task) return;
    if (task.status === 'queued') {
      task.status = 'paused';
      task.updatedAt = Date.now();
      this.emit();
      return;
    }
    if (task.status === 'downloading') {
      task.pauseRequested = true;
      task.controller?.abort();
    }
  }

  resumeTask(id: string, allowMeteredOverride = false): void {
    const task = this.tasks.get(id);
    if (!task) return;
    if (task.status === 'paused' || task.status === 'failed') {
      task.status = 'queued';
      task.errorMessage = undefined;
      task.pauseRequested = false;
      task.cancelRequested = false;
      task.allowMeteredOverride =
        allowMeteredOverride || Boolean(task.allowMeteredOverride);
      task.updatedAt = Date.now();
      this.emit();
      void this.pump();
    }
  }

  retryTask(id: string, allowMeteredOverride = false): void {
    this.resumeTask(id, allowMeteredOverride);
  }

  cancelTask(id: string): void {
    const task = this.tasks.get(id);
    if (!task) return;
    if (task.status === 'downloading') {
      task.cancelRequested = true;
      task.controller?.abort();
    }
    task.status = 'cancelled';
    task.updatedAt = Date.now();
    this.tasks.delete(id);
    void deletePartialDownload(id);
    this.emit();
  }

  pauseAll(): void {
    for (const task of this.tasks.values()) {
      if (task.status === 'queued') {
        task.status = 'paused';
        task.updatedAt = Date.now();
      } else if (task.status === 'downloading') {
        task.pauseRequested = true;
        task.controller?.abort();
      }
    }
    this.emit();
  }

  resumeAll(allowMeteredOverride = false): void {
    let touched = false;
    for (const task of this.tasks.values()) {
      if (task.status === 'paused' || task.status === 'failed') {
        task.status = 'queued';
        task.errorMessage = undefined;
        task.pauseRequested = false;
        task.cancelRequested = false;
        if (allowMeteredOverride) task.allowMeteredOverride = true;
        task.updatedAt = Date.now();
        touched = true;
      }
    }
    if (touched) {
      this.emit();
      void this.pump();
    }
  }

  retryAllFailed(): void {
    let touched = false;
    for (const task of this.tasks.values()) {
      if (task.status === 'failed') {
        task.status = 'queued';
        task.errorMessage = undefined;
        task.updatedAt = Date.now();
        touched = true;
      }
    }
    if (touched) {
      this.emit();
      void this.pump();
    }
  }

  handleNetworkOffline(): void {
    let changed = false;
    for (const task of this.tasks.values()) {
      if (task.status === 'downloading') {
        task.pauseRequested = true;
        task.controller?.abort();
        changed = true;
      } else if (task.status === 'queued') {
        task.status = 'paused';
        task.errorMessage = 'Internet band hai. Online hote hi download resume karein.';
        task.updatedAt = Date.now();
        changed = true;
      }
    }
    if (changed) this.emit(true);
  }

  flushActiveProgressOnBackground(): void {
    this.persistQueue();
    this.lastPersistAt = Date.now();
  }

  clearCompleted(): void {
    let changed = false;
    for (const [id, task] of this.tasks.entries()) {
      if (task.status === 'completed' || task.status === 'cancelled') {
        this.tasks.delete(id);
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  private async pump(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      while (true) {
        const nextTask = Array.from(this.tasks.values()).find(
          (t) => t.status === 'queued'
        );
        if (!nextTask) break;
        await this.executeTask(nextTask);
      }
    } finally {
      this.running = false;
    }
  }

  private async executeTask(task: InternalTaskRecord): Promise<void> {
    const config = this.latestConfig;
    const isOnline = this.latestIsOnline;
    const prefs = loadOfflineDownloadPrefs();

    if (!config) {
      task.status = 'failed';
      task.errorMessage = 'Download configuration missing.';
      this.emit();
      return;
    }

    // Never re-download already verified local material unless forceUpdate is requested
    if (!task.forceUpdate) {
      const existing = await getCloudMediaAsset(task.id);
      if (existing && hasValidMediaHeader(existing.bytes, existing.meta.kind)) {
        task.status = 'completed';
        task.loadedBytes = existing.bytes.byteLength;
        task.totalBytes = existing.bytes.byteLength;
        task.percent = 100;
        task.updatedAt = Date.now();
        await deletePartialDownload(task.id);
        this.emit();
        return;
      }
    }

    const permission = checkDownloadAllowed(
      prefs,
      isOnline,
      Boolean(task.allowMeteredOverride)
    );
    if (!permission.allowed) {
      task.status = 'paused';
      task.errorMessage =
        permission.reason === 'wifi-only'
          ? 'Wi-Fi-only mode ON hai. Wi-Fi connect karein ya manual override dabayein.'
          : 'Internet band hai. Online hote hi download resume karein.';
      task.updatedAt = Date.now();
      this.emit();
      return;
    }

    const thresholdBytes =
      prefs.largeFileWarningMb > 0
        ? prefs.largeFileWarningMb * 1024 * 1024
        : 0;
    const knownSize = task.totalBytes || task.item.byteSize || 0;

    // Ask confirmation before downloading unusually large files
    if (
      thresholdBytes > 0 &&
      !task.allowLargeFileOverride &&
      knownSize >= thresholdBytes
    ) {
      task.status = 'awaiting-confirm';
      task.totalBytes = knownSize;
      task.errorMessage = `Large file (${formatBytesCompact(knownSize)}). Download confirm karein.`;
      task.updatedAt = Date.now();
      this.emit();
      return;
    }

    // Check available device storage before starting download
    const storageSnapshot = await getDeviceStorageInfo();
    if (
      storageSnapshot.supported &&
      storageSnapshot.quotaBytes > 0 &&
      knownSize > 0 &&
      storageSnapshot.availableBytes < knownSize + MIN_STORAGE_CUSHION_BYTES
    ) {
      task.status = 'failed';
      task.errorMessage = `Storage kam hai (${storageSnapshot.formattedAvailable} free). Purani files saaf karein.`;
      task.updatedAt = Date.now();
      this.emit();
      return;
    }

    const downloadUrl = resolveMediaDownloadUrl(task.item, config);
    if (!downloadUrl) {
      task.status = 'failed';
      task.errorMessage = 'Download link configured nahi hai.';
      task.updatedAt = Date.now();
      this.emit();
      return;
    }

    const controller = new AbortController();
    task.controller = controller;
    task.pauseRequested = false;
    task.cancelRequested = false;
    task.status = 'downloading';
    task.attempts += 1;
    task.errorMessage = undefined;
    task.updatedAt = Date.now();
    this.emit();

    let partial = task.forceUpdate ? null : await getPartialDownload(task.id);
    let existingBytes = partial?.bytes ?? new Uint8Array(0);
    let startOffset = existingBytes.byteLength;
    let totalBytes = partial?.totalBytes || task.totalBytes || 0;
    const partialKindHint: CloudMediaKind =
      task.item.kind !== 'folder' ? task.item.kind : 'pdf';
    let mimeType =
      task.item.mimeType ||
      (partialKindHint === 'pdf'
        ? 'application/pdf'
        : partialKindHint === 'video'
          ? 'video/mp4'
          : partialKindHint === 'audio'
            ? 'audio/mpeg'
            : 'image/webp');
    let chunks: Uint8Array[] = startOffset > 0 ? [existingBytes] : [];
    let loadedBytes = startOffset;
    let lastFlushedAt = startOffset;
    let latestEtag: string | undefined = partial?.etag;

    try {
      const headers: HeadersInit = {};
      if (startOffset > 0) {
        headers.Range = `bytes=${startOffset}-`;
        if (partial?.etag) {
          headers['If-Range'] = partial.etag;
        }
      }

      const res = await fetch(downloadUrl, {
        headers,
        signal: controller.signal,
      });

      // Handle server not supporting Range or resource modified (reset cleanly)
      if (res.status === 200 && startOffset > 0) {
        chunks = [];
        existingBytes = new Uint8Array(0);
        startOffset = 0;
        loadedBytes = 0;
        lastFlushedAt = 0;
        await deletePartialDownload(task.id);
      }

      // Handle server rejecting stale byte offset (416 Range Not Satisfiable)
      if (res.status === 416 && startOffset > 0) {
        chunks = [];
        existingBytes = new Uint8Array(0);
        startOffset = 0;
        loadedBytes = 0;
        lastFlushedAt = 0;
        await deletePartialDownload(task.id);
        throw new Error('Server file badal gayi — dobara Retry dabayein.');
      }

      if (!res.ok && res.status !== 206) {
        throw new Error(`Server status ${res.status}`);
      }

      const contentType = res.headers.get('content-type') || '';
      const etag = res.headers.get('etag') || undefined;
      latestEtag = etag ?? latestEtag;
      let finalBytes: Uint8Array;

      if (contentType.includes('application/json')) {
        const json = (await res.json()) as {
          base64?: string;
          mimeType?: string;
          error?: string;
        };
        if (json.error || !json.base64) {
          throw new Error(json.error || 'Invalid file payload');
        }
        finalBytes = decodeBase64ToBytes(json.base64);
        if (json.mimeType) mimeType = json.mimeType;
        loadedBytes = finalBytes.byteLength;
        totalBytes = finalBytes.byteLength;
      } else {
        if (contentType && !contentType.includes('octet-stream')) {
          mimeType = contentType.split(';')[0].trim();
        }
        totalBytes = parseTotalBytesFromHeaders(res, startOffset) || totalBytes;
        task.totalBytes = totalBytes;

        // Post-header large file check (when server did not advertise size in listing)
        if (
          thresholdBytes > 0 &&
          !task.allowLargeFileOverride &&
          startOffset === 0 &&
          totalBytes >= thresholdBytes
        ) {
          controller.abort();
          task.controller = undefined;
          task.status = 'awaiting-confirm';
          task.loadedBytes = 0;
          task.totalBytes = totalBytes;
          task.percent = 0;
          task.errorMessage = `Large file (${formatBytesCompact(totalBytes)}). Download confirm karein.`;
          task.updatedAt = Date.now();
          this.emit();
          return;
        }

        // Post-header low storage safety check
        if (
          storageSnapshot.supported &&
          storageSnapshot.quotaBytes > 0 &&
          totalBytes > startOffset &&
          storageSnapshot.availableBytes <
            totalBytes - startOffset + MIN_STORAGE_CUSHION_BYTES
        ) {
          controller.abort();
          throw new Error(
            `Storage kam hai (${storageSnapshot.formattedAvailable} free, ${formatBytesCompact(totalBytes)} chahiye).`
          );
        }

        if (res.body && typeof res.body.getReader === 'function') {
          const reader = res.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.byteLength > 0) {
              chunks.push(value);
              loadedBytes += value.byteLength;
              task.loadedBytes = loadedBytes;
              task.totalBytes = totalBytes;
              task.percent =
                totalBytes > 0
                  ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
                  : 0;
              task.updatedAt = Date.now();
              this.emit(false);

              if (loadedBytes - lastFlushedAt >= PARTIAL_FLUSH_INTERVAL_BYTES) {
                const snapshotBytes = concatChunks(chunks, loadedBytes);
                await savePartialDownload({
                  id: task.id,
                  title: task.item.title,
                  kind: detectCloudMediaKind(
                    mimeType,
                    task.item.title,
                    undefined,
                    partialKindHint
                  ),
                  mimeType,
                  loadedBytes,
                  totalBytes,
                  sourceUrl: task.item.sourceUrl,
                  driveFileId: task.item.driveFileId,
                  folderId: task.item.folderId ?? task.item.parentFolderId,
                  chapterId: task.item.chapterId,
                  subjectId: task.item.subjectId,
                  etag: latestEtag,
                  updatedAt: new Date().toISOString(),
                  bytes: snapshotBytes,
                });
                lastFlushedAt = loadedBytes;
              }
            }
          }
          finalBytes = concatChunks(chunks, loadedBytes);
        } else {
          const buf = await res.arrayBuffer();
          finalBytes = new Uint8Array(buf);
          loadedBytes = finalBytes.byteLength;
          totalBytes = finalBytes.byteLength;
        }
      }

      if (finalBytes.byteLength === 0) {
        throw new Error('Downloaded file is empty.');
      }

      if (totalBytes > 0 && finalBytes.byteLength !== totalBytes) {
        await savePartialDownload({
          id: task.id,
          title: task.item.title,
          kind: detectCloudMediaKind(
            mimeType,
            task.item.title,
            undefined,
            partialKindHint
          ),
          mimeType,
          loadedBytes: finalBytes.byteLength,
          totalBytes,
          sourceUrl: task.item.sourceUrl,
          driveFileId: task.item.driveFileId,
          folderId: task.item.folderId ?? task.item.parentFolderId,
          chapterId: task.item.chapterId,
          subjectId: task.item.subjectId,
          etag: latestEtag,
          updatedAt: new Date().toISOString(),
          bytes: finalBytes,
        });
        throw new Error('Incomplete download — tap Resume to continue.');
      }

      const detectedKind: CloudMediaKind = detectCloudMediaKind(
        mimeType,
        task.item.title || task.item.sourceUrl || '',
        finalBytes,
        partialKindHint
      );

      if (!hasValidMediaHeader(finalBytes, detectedKind)) {
        await deletePartialDownload(task.id);
        throw new Error(
          `File valid ${detectedKind.toUpperCase()} format mein nahi mili.`
        );
      }

      const fallbackMimeByKind: Record<CloudMediaKind, string> = {
        pdf: 'application/pdf',
        image: 'image/webp',
        audio: 'audio/mpeg',
        video: 'video/mp4',
      };

      const sha256 = await computeSha256Hex(finalBytes);
      const meta: CloudMediaMeta = {
        id: task.id,
        title: task.item.title,
        kind: detectedKind,
        mimeType:
          mimeType &&
          mimeType !== 'application/octet-stream' &&
          !mimeType.includes('json')
            ? mimeType
            : fallbackMimeByKind[detectedKind],
        byteSize: finalBytes.byteLength,
        sourceUrl: task.item.sourceUrl,
        driveFileId: task.item.driveFileId,
        folderId: task.item.folderId ?? task.item.parentFolderId,
        chapterId: task.item.chapterId,
        subjectId: task.item.subjectId,
        sha256,
        verifiedAt: new Date().toISOString(),
        savedAt: new Date().toISOString(),
      };

      const committed = await saveCloudMediaAsset(meta, finalBytes);
      if (!committed) {
        throw new Error('Phone storage full ya write error.');
      }
      await deletePartialDownload(task.id);

      task.status = 'completed';
      task.loadedBytes = finalBytes.byteLength;
      task.totalBytes = finalBytes.byteLength;
      task.percent = 100;
      task.errorMessage = undefined;
      task.forceUpdate = false;
      task.controller = undefined;
      task.updatedAt = Date.now();
      this.emit();
      this.onAssetCommitted?.();
    } catch (err) {
      task.controller = undefined;
      if (task.cancelRequested) {
        await deletePartialDownload(task.id);
        this.tasks.delete(task.id);
        this.emit();
        return;
      }

      // Persist partial buffer safely so resume picks up right where it left off
      if (loadedBytes > 0 && chunks.length > 0) {
        const safeBytes = concatChunks(chunks, loadedBytes);
        await savePartialDownload({
          id: task.id,
          title: task.item.title,
          kind: detectCloudMediaKind(
            mimeType,
            task.item.title,
            undefined,
            partialKindHint
          ),
          mimeType,
          loadedBytes,
          totalBytes,
          sourceUrl: task.item.sourceUrl,
          driveFileId: task.item.driveFileId,
          folderId: task.item.folderId ?? task.item.parentFolderId,
          chapterId: task.item.chapterId,
          subjectId: task.item.subjectId,
          etag: latestEtag,
          updatedAt: new Date().toISOString(),
          bytes: safeBytes,
        });
      }

      if (task.pauseRequested) {
        task.status = 'paused';
        task.loadedBytes = loadedBytes;
        task.totalBytes = totalBytes;
        task.percent =
          totalBytes > 0
            ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
            : task.percent;
        task.errorMessage = undefined;
      } else {
        task.status = 'failed';
        task.loadedBytes = loadedBytes;
        task.totalBytes = totalBytes;
        task.errorMessage =
          err instanceof Error && err.message
            ? err.message
            : 'Network error — tap Retry to resume.';
      }
      task.updatedAt = Date.now();
      this.emit();
    }
  }
}

export const offlineDownloadManager = new OfflineDownloadManager();
