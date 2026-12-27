import {
  CloudMediaKind,
  CloudMediaMeta,
  detectCloudMediaKind,
  getCloudMediaAsset,
  hasValidMediaHeader,
  saveCloudMediaAsset,
} from './cloudMediaCache';

export type CloudNodeKind = 'folder' | CloudMediaKind;

export interface CloudMediaItem {
  id: string;
  title: string;
  kind: CloudNodeKind;
  sourceUrl?: string;
  driveFileId?: string;
  folderId?: string;
  parentFolderId?: string;
  chapterId?: string;
  subjectId?: string;
  mimeType?: string;
  byteSize?: number;
  subtitle?: string;
  itemCount?: number;
}

export interface DriveSlotBinding {
  slotId: string;
  label?: string;
  folderUrlOrId: string;
  updatedAt: string;
}

export type DriveBridgeMode =
  | 'backblaze-cloudflare'
  | 'cloudflare-worker'
  | 'apps-script'
  | 'drive-api-v3'
  | 'none';

export interface CloudMediaSystemConfig {
  /**
   * Cloudflare CDN Domain (e.g. https://cdn.yoursite.com), Cloudflare Worker URL
   * (e.g. https://bhartea-cdn.yourname.workers.dev), or Google Apps Script URL.
   * When paired with Backblaze B2, Bandwidth Alliance makes egress ₹0.
   */
  proxyBaseUrl: string;
  /**
   * Optional Backblaze B2 Public Friendly URL or Bucket Name
   * (e.g. https://f005.backblazeb2.com/file/bhartea-notes or bhartea-notes).
   */
  b2PublicBaseUrl: string;
  /**
   * Optional root folder ID, public Drive folder link, or B2 prefix (e.g. b2:physics).
   */
  rootFolderId: string;
  /**
   * Optional remote JSON manifest URL (hosted free on B2+Cloudflare, GitHub Pages, or jsDelivr)
   * to sync all subject/icon folders & slot bindings across 1,000+ students at ₹0.
   */
  remoteIndexUrl: string;
  /**
   * Optional public read-only Google Drive API v3 key (never hardcode; set via config/env).
   */
  driveApiKey: string;
  /**
   * Map of UI Icon / Subject slotId -> Drive Folder ID or B2 folder prefix (e.g. b2:physics).
   */
  slotBindings: Record<string, DriveSlotBinding>;
}

export type ParsedDriveLink =
  | { type: 'drive-folder'; folderId: string; originalUrl: string }
  | { type: 'drive-file'; fileId: string; originalUrl: string }
  | { type: 'b2-prefix'; prefix: string }
  | { type: 'direct-url'; url: string }
  | { type: 'invalid' };

const CONFIG_STORAGE_KEY = 'bhartea_cloud_media_config_v1';
const FOLDER_MANIFEST_STORAGE_KEY = 'bhartea_cloud_folder_cache_v1';
const REMOTE_MANIFEST_META_KEY = 'bhartea_cloud_remote_sync_meta_v1';

/**
 * 6-hour zero-cost cooldown so 1,000+ students opening the app multiple times a day
 * reuse cached folder lists & manifests without hitting free-tier request quotas.
 */
const MANIFEST_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export const DEFAULT_CLOUD_MEDIA_CONFIG: CloudMediaSystemConfig = {
  proxyBaseUrl: '',
  b2PublicBaseUrl: '',
  rootFolderId: '',
  remoteIndexUrl: '',
  driveApiKey: '',
  slotBindings: {},
};

interface CachedFolderRecord {
  items: CloudMediaItem[];
  cachedAt: number;
}

export function sanitizeCloudHttpsUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function normalizeSlotBindings(
  raw: unknown
): Record<string, DriveSlotBinding> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, DriveSlotBinding> = {};
  for (const [slotId, entry] of Object.entries(
    raw as Record<string, unknown>
  )) {
    const cleanSlotId = slotId.trim();
    if (!cleanSlotId) continue;
    if (typeof entry === 'string' && entry.trim()) {
      result[cleanSlotId] = {
        slotId: cleanSlotId,
        folderUrlOrId: entry.trim(),
        updatedAt: new Date().toISOString(),
      };
    } else if (entry && typeof entry === 'object') {
      const obj = entry as Partial<DriveSlotBinding>;
      if (typeof obj.folderUrlOrId === 'string' && obj.folderUrlOrId.trim()) {
        result[cleanSlotId] = {
          slotId: cleanSlotId,
          label: typeof obj.label === 'string' ? obj.label.trim() : undefined,
          folderUrlOrId: obj.folderUrlOrId.trim(),
          updatedAt:
            typeof obj.updatedAt === 'string'
              ? obj.updatedAt
              : new Date().toISOString(),
        };
      }
    }
  }
  return result;
}

export function loadCloudMediaConfig(): CloudMediaSystemConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CLOUD_MEDIA_CONFIG };
    const parsed = JSON.parse(raw) as Partial<CloudMediaSystemConfig>;
    return {
      proxyBaseUrl:
        typeof parsed.proxyBaseUrl === 'string'
          ? parsed.proxyBaseUrl.trim()
          : '',
      b2PublicBaseUrl:
        typeof parsed.b2PublicBaseUrl === 'string'
          ? parsed.b2PublicBaseUrl.trim()
          : '',
      rootFolderId:
        typeof parsed.rootFolderId === 'string'
          ? parsed.rootFolderId.trim()
          : '',
      remoteIndexUrl:
        typeof parsed.remoteIndexUrl === 'string'
          ? parsed.remoteIndexUrl.trim()
          : '',
      driveApiKey:
        typeof parsed.driveApiKey === 'string' ? parsed.driveApiKey.trim() : '',
      slotBindings: normalizeSlotBindings(parsed.slotBindings),
    };
  } catch {
    return { ...DEFAULT_CLOUD_MEDIA_CONFIG };
  }
}

export function saveCloudMediaConfig(
  patch: Partial<CloudMediaSystemConfig>
): CloudMediaSystemConfig {
  const current = loadCloudMediaConfig();
  const next: CloudMediaSystemConfig = {
    proxyBaseUrl:
      patch.proxyBaseUrl !== undefined
        ? patch.proxyBaseUrl.trim().replace(/\/+$/, '')
        : current.proxyBaseUrl,
    b2PublicBaseUrl:
      patch.b2PublicBaseUrl !== undefined
        ? patch.b2PublicBaseUrl.trim().replace(/\/+$/, '')
        : current.b2PublicBaseUrl,
    rootFolderId:
      patch.rootFolderId !== undefined
        ? extractDriveFolderOrFileId(patch.rootFolderId) ||
          patch.rootFolderId.trim()
        : current.rootFolderId,
    remoteIndexUrl:
      patch.remoteIndexUrl !== undefined
        ? patch.remoteIndexUrl.trim()
        : current.remoteIndexUrl,
    driveApiKey:
      patch.driveApiKey !== undefined
        ? patch.driveApiKey.trim()
        : current.driveApiKey,
    slotBindings:
      patch.slotBindings !== undefined
        ? normalizeSlotBindings(patch.slotBindings)
        : current.slotBindings,
  };
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function extractDriveFolderOrFileId(raw: string): string | null {
  const parsed = parseCloudDriveLink(raw);
  if (parsed.type === 'drive-folder') return parsed.folderId;
  if (parsed.type === 'drive-file') return parsed.fileId;
  if (parsed.type === 'b2-prefix') return `b2:${parsed.prefix}`;
  return null;
}

/**
 * Parses Backblaze B2 prefixes (`b2:physics/kinematics`), Google Drive links/IDs, or direct HTTPS URLs.
 */
export function parseCloudDriveLink(rawInput: string): ParsedDriveLink {
  const trimmed = rawInput.trim();
  if (!trimmed) return { type: 'invalid' };

  if (trimmed.toLowerCase().startsWith('b2:')) {
    const cleanPrefix = trimmed.slice(3).replace(/^\/+|\/+$/g, '');
    return cleanPrefix
      ? { type: 'b2-prefix', prefix: cleanPrefix }
      : { type: 'b2-prefix', prefix: 'root' };
  }

  if (/^[a-zA-Z0-9_-]{15,60}$/.test(trimmed)) {
    return {
      type: 'drive-file',
      fileId: trimmed,
      originalUrl: `https://drive.google.com/file/d/${trimmed}/view`,
    };
  }

  const normalized = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { type: 'invalid' };
    }

    const host = parsed.hostname.toLowerCase();
    const isDriveHost =
      host === 'drive.google.com' ||
      host === 'docs.google.com' ||
      host.endsWith('.drive.google.com');

    if (isDriveHost) {
      const folderMatch = parsed.pathname.match(
        /\/drive\/(?:mobile\/|u\/\d+\/)*folders\/([a-zA-Z0-9_-]+)/
      );
      if (folderMatch?.[1]) {
        return {
          type: 'drive-folder',
          folderId: folderMatch[1],
          originalUrl: parsed.toString(),
        };
      }

      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch?.[1]) {
        return {
          type: 'drive-file',
          fileId: fileMatch[1],
          originalUrl: parsed.toString(),
        };
      }

      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
        if (parsed.pathname.toLowerCase().includes('folder')) {
          return {
            type: 'drive-folder',
            folderId: idParam,
            originalUrl: parsed.toString(),
          };
        }
        return {
          type: 'drive-file',
          fileId: idParam,
          originalUrl: parsed.toString(),
        };
      }
    }

    return { type: 'direct-url', url: parsed.toString() };
  } catch {
    return { type: 'invalid' };
  }
}

function isAppsScriptUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return (
      host === 'script.google.com' || host.endsWith('.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

function isCloudflareWorkerUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.endsWith('.workers.dev');
  } catch {
    return false;
  }
}

export function detectDriveBridgeMode(
  config: CloudMediaSystemConfig
): DriveBridgeMode {
  const safeProxy = sanitizeCloudHttpsUrl(config.proxyBaseUrl);
  if (safeProxy && isAppsScriptUrl(safeProxy)) {
    return 'apps-script';
  }
  if (config.b2PublicBaseUrl.trim()) {
    return 'backblaze-cloudflare';
  }
  if (safeProxy) {
    return 'cloudflare-worker';
  }
  if (config.driveApiKey.trim()) {
    return 'drive-api-v3';
  }
  return 'none';
}

export function buildDriveEmbedPreviewUrl(driveFileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/preview`;
}

export function buildDriveFolderEmbedUrl(driveFolderId: string): string {
  return `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(driveFolderId)}#list`;
}

export function resolveSlotFolderId(
  slotId: string,
  config: CloudMediaSystemConfig
): { folderId: string; label?: string } | null {
  const binding = config.slotBindings[slotId];
  if (!binding?.folderUrlOrId) return null;
  const folderId =
    extractDriveFolderOrFileId(binding.folderUrlOrId) ||
    binding.folderUrlOrId.trim();
  if (!folderId) return null;
  return { folderId, label: binding.label };
}

/**
 * Rewrites Backblaze B2 URLs or relative object keys through Cloudflare CDN / Worker
 * so Bandwidth Alliance gives ₹0 egress fees and Edge Caching prevents B2 quota hits.
 */
function resolveBackblazeCloudflareUrl(
  rawSource: string,
  config: CloudMediaSystemConfig
): string | null {
  const trimmed = rawSource.trim();
  if (!trimmed) return null;

  const safeProxy = sanitizeCloudHttpsUrl(config.proxyBaseUrl)?.replace(
    /\/+$/,
    ''
  );
  const nonScriptProxy =
    safeProxy && !isAppsScriptUrl(safeProxy) ? safeProxy : undefined;

  const b2ConfigRaw = config.b2PublicBaseUrl.trim().replace(/\/+$/, '');
  const b2SafeUrl = b2ConfigRaw.startsWith('http')
    ? sanitizeCloudHttpsUrl(b2ConfigRaw)?.replace(/\/+$/, '')
    : undefined;
  const b2BucketName =
    b2ConfigRaw && !b2ConfigRaw.startsWith('http')
      ? b2ConfigRaw.replace(/^\/+|\/+$/g, '')
      : (() => {
          if (!b2SafeUrl) return '';
          try {
            const m = new URL(b2SafeUrl).pathname.match(/^\/file\/([^/]+)/);
            return m?.[1] ?? '';
          } catch {
            return '';
          }
        })();

  // Case 1: Full Backblaze B2 URL (e.g. https://f005.backblazeb2.com/file/bucket/key.pdf)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname.toLowerCase().includes('backblazeb2.com')) {
        if (nonScriptProxy) {
          if (isCloudflareWorkerUrl(nonScriptProxy)) {
            const cleanPath = parsed.pathname.replace(/^\/file\//, '');
            return `${nonScriptProxy}/b2/${cleanPath}`;
          }
          return `${nonScriptProxy}${parsed.pathname}`;
        }
      }
      return parsed.toString();
    } catch {
      return null;
    }
  }

  // Case 2: Relative object key (e.g. "physics/kinematics/notes.pdf" or "b2:physics/notes.pdf")
  const cleanKey = trimmed.replace(/^b2:/i, '').replace(/^\/+/, '');
  if (!cleanKey) return null;

  if (nonScriptProxy) {
    if (isCloudflareWorkerUrl(nonScriptProxy)) {
      const bucketPrefix = b2BucketName ? `${b2BucketName}/` : '';
      return `${nonScriptProxy}/b2/${bucketPrefix}${cleanKey}`;
    }
    if (b2BucketName) {
      return `${nonScriptProxy}/file/${b2BucketName}/${cleanKey}`;
    }
    return `${nonScriptProxy}/${cleanKey}`;
  }

  if (b2SafeUrl) {
    return `${b2SafeUrl}/${cleanKey}`;
  }

  return null;
}

export function resolveMediaDownloadUrl(
  item: CloudMediaItem,
  config: CloudMediaSystemConfig
): string | null {
  if (item.kind === 'folder') return null;

  const mode = detectDriveBridgeMode(config);
  const safeProxy = sanitizeCloudHttpsUrl(config.proxyBaseUrl)?.replace(
    /\/+$/,
    ''
  );

  // 1. Check relative object keys or Backblaze B2 URLs first
  if (item.sourceUrl) {
    const trimmed = item.sourceUrl.trim();
    const looksRelativeOrB2 =
      !/^https?:\/\//i.test(trimmed) ||
      trimmed.toLowerCase().includes('backblazeb2.com') ||
      trimmed.toLowerCase().startsWith('b2:');
    if (looksRelativeOrB2) {
      const b2Resolved = resolveBackblazeCloudflareUrl(trimmed, config);
      if (b2Resolved) return b2Resolved;
    }
  }

  // 2. Google Drive File ID via configured Bridge
  const driveFileId =
    item.driveFileId ||
    (item.sourceUrl
      ? (() => {
          const parsed = parseCloudDriveLink(item.sourceUrl);
          return parsed.type === 'drive-file' ? parsed.fileId : undefined;
        })()
      : undefined);

  if (driveFileId) {
    if (mode === 'apps-script' && safeProxy) {
      const sep = safeProxy.includes('?') ? '&' : '?';
      return `${safeProxy}${sep}action=file&fileId=${encodeURIComponent(driveFileId)}`;
    }
    if (safeProxy && !isAppsScriptUrl(safeProxy)) {
      return `${safeProxy}/file/${encodeURIComponent(driveFileId)}`;
    }
    if (config.driveApiKey.trim()) {
      return `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        driveFileId
      )}?alt=media&key=${encodeURIComponent(config.driveApiKey.trim())}`;
    }
  }

  // 3. Direct HTTPS fallback (non-Drive, non-B2 CDN link)
  if (item.sourceUrl) {
    const parsed = parseCloudDriveLink(item.sourceUrl);
    if (parsed.type === 'direct-url') {
      return parsed.url;
    }
  }

  return null;
}

export type LoadMediaOutcome =
  | {
      status: 'ready';
      meta: CloudMediaMeta;
      bytes: Uint8Array;
      fromCache: boolean;
    }
  | { status: 'offline-required' }
  | { status: 'wifi-only-blocked' }
  | { status: 'manual-download-required' }
  | { status: 'embed-fallback'; previewUrl: string }
  | { status: 'error'; message: string };

export interface LoadMediaOptions {
  /** If false and item isn't cached yet, prompts manual download instead of auto-downloading. */
  allowAutoDownload?: boolean;
  /** Enforce Wi-Fi-only rule when enabled. */
  wifiOnly?: boolean;
  /** Manual user bypass for Wi-Fi-only restriction. */
  allowMeteredOverride?: boolean;
  /** Force re-download from server even if a local verified copy exists. */
  forceUpdate?: boolean;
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

function isConnectionMetered(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as unknown as {
    connection?: { type?: string; saveData?: boolean };
    mozConnection?: { type?: string; saveData?: boolean };
    webkitConnection?: { type?: string; saveData?: boolean };
  };
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
  if (!conn) return false;
  if (conn.saveData) return true;
  if (!conn.type || conn.type === 'unknown') return false;
  return conn.type !== 'wifi' && conn.type !== 'ethernet';
}

/**
 * "Once-Download, Forever Offline" loader for PDFs & Images:
 * 1. Always reads IndexedDB first (0 network requests, works offline, ₹0 cost).
 * 2. If offline and uncached -> returns 'offline-required'.
 * 3. Respects manual-download & Wi-Fi-only preferences.
 * 4. If online -> fetches from server, validates magic bytes, stores SHA-256 + bytes atomically in IndexedDB.
 */
export async function loadOrDownloadMediaItem(
  item: CloudMediaItem,
  isOnline: boolean,
  config: CloudMediaSystemConfig,
  options?: LoadMediaOptions
): Promise<LoadMediaOutcome> {
  if (item.kind === 'folder') {
    return {
      status: 'error',
      message: 'Yeh ek folder hai, file nahi.',
    };
  }

  if (!options?.forceUpdate) {
    const cached = await getCloudMediaAsset(item.id);
    if (cached && cached.bytes.byteLength > 0) {
      const valid = hasValidMediaHeader(cached.bytes, cached.meta.kind);
      if (valid) {
        return {
          status: 'ready',
          meta: cached.meta,
          bytes: cached.bytes,
          fromCache: true,
        };
      }
    }
  }

  if (!isOnline) {
    return { status: 'offline-required' };
  }

  if (options?.allowAutoDownload === false) {
    return { status: 'manual-download-required' };
  }

  if (
    options?.wifiOnly &&
    !options?.allowMeteredOverride &&
    isConnectionMetered()
  ) {
    return { status: 'wifi-only-blocked' };
  }

  const downloadUrl = resolveMediaDownloadUrl(item, config);
  if (!downloadUrl) {
    if (item.driveFileId) {
      return {
        status: 'embed-fallback',
        previewUrl: buildDriveEmbedPreviewUrl(item.driveFileId),
      };
    }
    return {
      status: 'error',
      message:
        'Valid Cloudflare/Backblaze CDN URL ya Drive Bridge URL set nahi hai.',
    };
  }

  try {
    const res = await fetch(downloadUrl);
    if (!res.ok) {
      return {
        status: 'error',
        message: `File load nahi hui (Status ${res.status}).`,
      };
    }

    let contentType = res.headers.get('content-type') || '';
    let bytes: Uint8Array;

    if (contentType.includes('application/json')) {
      const json = (await res.json()) as {
        base64?: string;
        mimeType?: string;
        error?: string;
      };
      if (json.error || !json.base64) {
        return {
          status: 'error',
          message: json.error || 'Bridge se file data nahi mila.',
        };
      }
      bytes = decodeBase64ToBytes(json.base64);
      if (json.mimeType) contentType = json.mimeType;
    } else {
      const buf = await res.arrayBuffer();
      bytes = new Uint8Array(buf);
    }

    if (bytes.byteLength === 0) {
      return { status: 'error', message: 'File khali hai.' };
    }

    const hintKind: CloudMediaKind = item.kind;
    const detectedKind: CloudMediaKind = detectCloudMediaKind(
      contentType || item.mimeType || '',
      item.title || item.sourceUrl || '',
      bytes,
      hintKind
    );

    if (!hasValidMediaHeader(bytes, detectedKind)) {
      if (detectedKind === 'pdf' && item.driveFileId) {
        return {
          status: 'embed-fallback',
          previewUrl: buildDriveEmbedPreviewUrl(item.driveFileId),
        };
      }
      return {
        status: 'error',
        message: `Yeh link valid ${detectedKind.toUpperCase()} file return nahi kar raha.`,
      };
    }

    const fallbackMimeByKind: Record<CloudMediaKind, string> = {
      pdf: 'application/pdf',
      image: 'image/webp',
      audio: 'audio/mpeg',
      video: 'video/mp4',
    };
    const cleanHeaderMime = contentType.split(';')[0].trim();

    const meta: CloudMediaMeta = {
      id: item.id,
      title: item.title,
      kind: detectedKind,
      mimeType:
        item.mimeType ||
        (cleanHeaderMime &&
        cleanHeaderMime !== 'application/octet-stream' &&
        !cleanHeaderMime.includes('json')
          ? cleanHeaderMime
          : fallbackMimeByKind[detectedKind]),
      byteSize: bytes.byteLength,
      sourceUrl: item.sourceUrl,
      driveFileId: item.driveFileId,
      folderId: item.folderId ?? item.parentFolderId,
      chapterId: item.chapterId,
      subjectId: item.subjectId,
      verifiedAt: new Date().toISOString(),
      savedAt: new Date().toISOString(),
    };

    await saveCloudMediaAsset(meta, bytes);

    return {
      status: 'ready',
      meta,
      bytes,
      fromCache: false,
    };
  } catch {
    if (item.driveFileId) {
      return {
        status: 'embed-fallback',
        previewUrl: buildDriveEmbedPreviewUrl(item.driveFileId),
      };
    }
    return {
      status: 'error',
      message: 'Network ya CORS ki wajah se file download nahi ho payi.',
    };
  }
}

export interface FolderSyncOutcome {
  folderId: string;
  items: CloudMediaItem[];
  fromCache: boolean;
  bridgeMode: DriveBridgeMode;
  folderEmbedUrl?: string;
  error?: string;
}

function readCachedFolderRecord(folderId: string): CachedFolderRecord | null {
  try {
    const raw = window.localStorage.getItem(FOLDER_MANIFEST_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<
      string,
      CachedFolderRecord | CloudMediaItem[]
    >;
    const entry = map[folderId];
    if (!entry) return null;
    if (Array.isArray(entry)) {
      return { items: entry, cachedAt: 0 };
    }
    if (Array.isArray(entry.items)) {
      return {
        items: entry.items,
        cachedAt: typeof entry.cachedAt === 'number' ? entry.cachedAt : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeCachedFolderManifest(
  folderId: string,
  items: CloudMediaItem[]
): void {
  try {
    const raw = window.localStorage.getItem(FOLDER_MANIFEST_STORAGE_KEY);
    const map = raw
      ? (JSON.parse(raw) as Record<string, CachedFolderRecord | CloudMediaItem[]>)
      : {};
    map[folderId] = {
      items,
      cachedAt: Date.now(),
    };
    window.localStorage.setItem(FOLDER_MANIFEST_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}

function normalizeListedItems(
  rawItems: unknown[],
  parentFolderId: string
): CloudMediaItem[] {
  const isB2Parent = parentFolderId.toLowerCase().startsWith('b2:');
  const normalized: CloudMediaItem[] = [];

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
    const title =
      (typeof obj.title === 'string' && obj.title.trim()) ||
      (typeof obj.name === 'string' && obj.name.trim()) ||
      '';
    if (!rawId || !title) continue;

    const mimeType =
      typeof obj.mimeType === 'string' ? obj.mimeType.trim() : undefined;
    const explicitKind = typeof obj.kind === 'string' ? obj.kind : '';

    let kind: CloudNodeKind | null = null;
    if (
      explicitKind === 'folder' ||
      mimeType === 'application/vnd.google-apps.folder' ||
      rawId.toLowerCase().startsWith('b2:')
    ) {
      kind = 'folder';
    } else if (
      explicitKind === 'pdf' ||
      mimeType === 'application/pdf' ||
      title.toLowerCase().endsWith('.pdf')
    ) {
      kind = 'pdf';
    } else if (
      explicitKind === 'image' ||
      (mimeType && mimeType.startsWith('image/')) ||
      /\.(png|jpe?g|webp|gif|bmp)$/i.test(title)
    ) {
      kind = 'image';
    } else if (
      explicitKind === 'video' ||
      (mimeType && mimeType.startsWith('video/')) ||
      /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(title)
    ) {
      kind = 'video';
    } else if (
      explicitKind === 'audio' ||
      (mimeType && mimeType.startsWith('audio/')) ||
      /\.(mp3|wav|ogg|opus|m4a|flac|aac)$/i.test(title)
    ) {
      kind = 'audio';
    }

    if (!kind) continue;

    const sizeNum = Number(obj.byteSize ?? obj.size);
    const byteSize =
      Number.isFinite(sizeNum) && sizeNum > 0 ? sizeNum : undefined;

    const sourceUrl =
      typeof obj.sourceUrl === 'string'
        ? obj.sourceUrl.trim()
        : typeof obj.path === 'string'
          ? obj.path.trim()
          : undefined;

    const folderId =
      kind === 'folder'
        ? typeof obj.folderId === 'string'
          ? obj.folderId
          : rawId
        : parentFolderId;

    const driveFileId =
      kind !== 'folder' && !isB2Parent && !sourceUrl
        ? typeof obj.driveFileId === 'string'
          ? obj.driveFileId
          : rawId
        : typeof obj.driveFileId === 'string'
          ? obj.driveFileId
          : undefined;

    normalized.push({
      id: rawId,
      title,
      kind,
      mimeType,
      byteSize,
      sourceUrl,
      folderId,
      driveFileId,
      parentFolderId,
      subtitle: typeof obj.subtitle === 'string' ? obj.subtitle : undefined,
      itemCount: typeof obj.itemCount === 'number' ? obj.itemCount : undefined,
    });
  }

  normalized.sort((a, b) => {
    if (a.kind === 'folder' && b.kind !== 'folder') return -1;
    if (a.kind !== 'folder' && b.kind === 'folder') return 1;
    return a.title.localeCompare(b.title, undefined, { numeric: true });
  });

  return normalized;
}

/**
 * Reads nested folders, PDFs, and images from:
 * 1) Local 6-hour zero-cost cache first (saves 85%+ Edge/API calls across 1,000 students),
 * 2) Virtual `b2:` folders seeded from `remoteIndexUrl` / Worker `/b2-folder`,
 * 3) Google Drive folders via Cloudflare Worker, Apps Script, or Read-Only Drive API v3.
 */
export async function syncCloudFolder(
  folderIdOrUrl: string,
  isOnline: boolean,
  config: CloudMediaSystemConfig,
  forceRefresh = false
): Promise<FolderSyncOutcome> {
  const folderId =
    extractDriveFolderOrFileId(folderIdOrUrl) || folderIdOrUrl.trim();
  const bridgeMode = detectDriveBridgeMode(config);

  if (!folderId) {
    return {
      folderId: '',
      items: [],
      fromCache: true,
      bridgeMode,
    };
  }

  const cachedRecord = readCachedFolderRecord(folderId);
  const isCacheFresh =
    cachedRecord !== null &&
    cachedRecord.cachedAt > 0 &&
    Date.now() - cachedRecord.cachedAt < MANIFEST_CACHE_TTL_MS;

  if (!forceRefresh && isCacheFresh && cachedRecord) {
    return {
      folderId,
      items: cachedRecord.items,
      fromCache: true,
      bridgeMode,
    };
  }

  if (!isOnline) {
    return {
      folderId,
      items: cachedRecord?.items ?? [],
      fromCache: true,
      bridgeMode,
      error:
        cachedRecord && cachedRecord.items.length > 0
          ? undefined
          : 'Offline mode: Pehli baar folder kholne ke liye internet on karein.',
    };
  }

  const isVirtualB2 = folderId.toLowerCase().startsWith('b2:');
  const safeProxy = sanitizeCloudHttpsUrl(config.proxyBaseUrl)?.replace(
    /\/+$/,
    ''
  );

  // Virtual Backblaze B2 prefix folder (served via static manifest.json or Cloudflare Worker)
  if (isVirtualB2) {
    const cleanPrefix = folderId.slice(3).replace(/^\/+|\/+$/g, '');
    if (safeProxy && isCloudflareWorkerUrl(safeProxy)) {
      try {
        const res = await fetch(
          `${safeProxy}/b2-folder?prefix=${encodeURIComponent(cleanPrefix)}`
        );
        if (res.ok) {
          const payload = (await res.json()) as { items?: unknown[] };
          const items = normalizeListedItems(
            Array.isArray(payload.items) ? payload.items : [],
            folderId
          );
          writeCachedFolderManifest(folderId, items);
          return {
            folderId,
            items,
            fromCache: false,
            bridgeMode: 'backblaze-cloudflare',
          };
        }
      } catch {
        // Fall through to cached manifest
      }
    }

    if (cachedRecord) {
      return {
        folderId,
        items: cachedRecord.items,
        fromCache: true,
        bridgeMode,
      };
    }

    return {
      folderId,
      items: [],
      fromCache: true,
      bridgeMode,
      error:
        'B2 folder index load karne ke liye Remote Cloud Index JSON URL ya Cloudflare Worker URL set karein.',
    };
  }

  if (bridgeMode === 'none' || (!safeProxy && !config.driveApiKey.trim())) {
    return {
      folderId,
      items: cachedRecord?.items ?? [],
      fromCache: true,
      bridgeMode,
      folderEmbedUrl: buildDriveFolderEmbedUrl(folderId),
      error:
        cachedRecord && cachedRecord.items.length > 0
          ? undefined
          : 'Native folder & offline mode ke liye Settings mein Cloudflare CDN / Drive Bridge URL jodein — abhi online Drive preview khol sakte hain.',
    };
  }

  try {
    let listUrl = '';

    if (bridgeMode === 'apps-script' && safeProxy) {
      const sep = safeProxy.includes('?') ? '&' : '?';
      listUrl = `${safeProxy}${sep}action=folder&folderId=${encodeURIComponent(folderId)}`;
    } else if (safeProxy && !isAppsScriptUrl(safeProxy)) {
      listUrl = `${safeProxy}/folder/${encodeURIComponent(folderId)}`;
    } else if (config.driveApiKey.trim()) {
      const query = `'${folderId.replace(/'/g, "\\'")}' in parents and trashed = false`;
      listUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
        query
      )}&fields=${encodeURIComponent(
        'files(id,name,mimeType,size)'
      )}&orderBy=folder,name&pageSize=200&key=${encodeURIComponent(
        config.driveApiKey.trim()
      )}`;
    }

    const res = await fetch(listUrl);
    if (!res.ok) {
      return {
        folderId,
        items: cachedRecord?.items ?? [],
        fromCache: true,
        bridgeMode,
        folderEmbedUrl: buildDriveFolderEmbedUrl(folderId),
        error: `Folder load nahi hua (Status ${res.status}).`,
      };
    }

    const payload = (await res.json()) as {
      items?: unknown[];
      files?: unknown[];
      error?: string | { message?: string };
    };

    if (payload.error) {
      const msg =
        typeof payload.error === 'string'
          ? payload.error
          : payload.error.message || 'Folder read error.';
      return {
        folderId,
        items: cachedRecord?.items ?? [],
        fromCache: true,
        bridgeMode,
        folderEmbedUrl: buildDriveFolderEmbedUrl(folderId),
        error: msg,
      };
    }

    const rawArray = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload.files)
        ? payload.files
        : [];
    const items = normalizeListedItems(rawArray, folderId);
    writeCachedFolderManifest(folderId, items);

    return {
      folderId,
      items,
      fromCache: false,
      bridgeMode,
    };
  } catch {
    return {
      folderId,
      items: cachedRecord?.items ?? [],
      fromCache: true,
      bridgeMode,
      folderEmbedUrl: buildDriveFolderEmbedUrl(folderId),
      error: 'Folder sync nahi ho paya — cached list dikhayi ja rahi hai.',
    };
  }
}

function readLastRemoteManifestSyncAt(): number {
  try {
    const raw = window.localStorage.getItem(REMOTE_MANIFEST_META_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { syncedAt?: number };
    return typeof parsed.syncedAt === 'number' ? parsed.syncedAt : 0;
  } catch {
    return 0;
  }
}

function writeLastRemoteManifestSyncAt(ts: number): void {
  try {
    window.localStorage.setItem(
      REMOTE_MANIFEST_META_KEY,
      JSON.stringify({ syncedAt: ts })
    );
  } catch {
    // Ignore
  }
}

/**
 * Pulls remote JSON manifest (`manifest.json` on Backblaze+Cloudflare / GitHub / jsDelivr)
 * with an automatic 6-hour zero-cost cooldown so 1,000+ students stay synced for ₹0.
 */
export async function syncRemoteSlotManifest(
  isOnline: boolean,
  config: CloudMediaSystemConfig,
  forceRefresh = false
): Promise<{
  updatedConfig: CloudMediaSystemConfig;
  synced: boolean;
  error?: string;
}> {
  const safeRemoteUrl = sanitizeCloudHttpsUrl(config.remoteIndexUrl);
  if (!safeRemoteUrl || !isOnline) {
    return { updatedConfig: config, synced: false };
  }

  const lastSynced = readLastRemoteManifestSyncAt();
  if (
    !forceRefresh &&
    lastSynced > 0 &&
    Date.now() - lastSynced < MANIFEST_CACHE_TTL_MS
  ) {
    return { updatedConfig: config, synced: false };
  }

  try {
    const res = await fetch(safeRemoteUrl);
    if (!res.ok) {
      return {
        updatedConfig: config,
        synced: false,
        error: `Remote config load failed (${res.status})`,
      };
    }

    const payload = (await res.json()) as {
      cdnBaseUrl?: string;
      proxyBaseUrl?: string;
      b2PublicBaseUrl?: string;
      b2Bucket?: string;
      rootFolderId?: string;
      driveApiKey?: string;
      slots?: Record<string, unknown>;
      folders?: Record<string, unknown[]>;
    };

    if (payload.folders && typeof payload.folders === 'object') {
      for (const [fId, rawItems] of Object.entries(payload.folders)) {
        if (Array.isArray(rawItems)) {
          writeCachedFolderManifest(fId, normalizeListedItems(rawItems, fId));
        }
      }
    }

    const mergedSlots = {
      ...config.slotBindings,
      ...normalizeSlotBindings(payload.slots),
    };

    const incomingProxy =
      (typeof payload.cdnBaseUrl === 'string' && payload.cdnBaseUrl.trim()) ||
      (typeof payload.proxyBaseUrl === 'string' && payload.proxyBaseUrl.trim()) ||
      config.proxyBaseUrl;

    const incomingB2 =
      (typeof payload.b2PublicBaseUrl === 'string' &&
        payload.b2PublicBaseUrl.trim()) ||
      (typeof payload.b2Bucket === 'string' && payload.b2Bucket.trim()) ||
      config.b2PublicBaseUrl;

    const updatedConfig = saveCloudMediaConfig({
      proxyBaseUrl: incomingProxy,
      b2PublicBaseUrl: incomingB2,
      rootFolderId:
        typeof payload.rootFolderId === 'string' && payload.rootFolderId.trim()
          ? payload.rootFolderId
          : config.rootFolderId,
      driveApiKey:
        typeof payload.driveApiKey === 'string' && payload.driveApiKey.trim()
          ? payload.driveApiKey
          : config.driveApiKey,
      slotBindings: mergedSlots,
    });

    writeLastRemoteManifestSyncAt(Date.now());
    return { updatedConfig, synced: true };
  } catch {
    return {
      updatedConfig: config,
      synced: false,
      error: 'Remote manifest sync nahi ho paya.',
    };
  }
}

export async function prefetchFolderItemsOffline(
  items: CloudMediaItem[],
  isOnline: boolean,
  config: CloudMediaSystemConfig,
  onProgress?: (completed: number, total: number) => void,
  includeSubFolders = true,
  maxDepth = 2
): Promise<{ cachedCount: number; total: number }> {
  const fileQueue: CloudMediaItem[] = [];
  const visitedFolders = new Set<string>();

  const collect = async (list: CloudMediaItem[], depth: number) => {
    for (const item of list) {
      if (item.kind === 'folder') {
        const subId = item.folderId || item.id;
        if (
          includeSubFolders &&
          depth < maxDepth &&
          subId &&
          !visitedFolders.has(subId)
        ) {
          visitedFolders.add(subId);
          const subRes = await syncCloudFolder(subId, isOnline, config);
          await collect(subRes.items, depth + 1);
        }
      } else {
        fileQueue.push(item);
      }
    }
  };

  await collect(items, 0);

  // Sequential downloads protect free-tier concurrency limits across 1,000 students
  let cachedCount = 0;
  for (let i = 0; i < fileQueue.length; i++) {
    const outcome = await loadOrDownloadMediaItem(fileQueue[i], isOnline, config);
    if (outcome.status === 'ready') {
      cachedCount += 1;
    }
    onProgress?.(i + 1, fileQueue.length);
  }
  return { cachedCount, total: fileQueue.length };
}
