import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { isNativePlatformActive } from './apiBase';
import type {
  CloudMediaKind,
  CloudMediaMeta,
  PartialDownloadMeta,
  PartialDownloadRecord,
  StoredCloudMediaResult,
} from './cloudMediaCache';

const ROOT_DIR = 'bhartea_media';
const FILES_DIR = `${ROOT_DIR}/files`;
const PARTIALS_DIR = `${ROOT_DIR}/partials`;
const INDEX_PATH = `${ROOT_DIR}/index.json`;
const MIGRATION_FLAG_KEY = 'bhartea_native_storage_migration_v1';

interface NativeStoredEntry extends CloudMediaMeta {
  relativePath: string;
}

interface NativeIndexDocument {
  version: 1;
  updatedAt: string;
  entries: Record<string, NativeStoredEntry>;
}

export interface NativeMigrationReport {
  skipped: boolean;
  totalFound: number;
  migratedCount: number;
  alreadyPresentCount: number;
  failedCount: number;
  completedAt: string;
}

export function isNativePrivateStorageActive(): boolean {
  return isNativePlatformActive();
}

function shortStableHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function sanitizeSegment(raw: string | undefined, fallback: string): string {
  const clean = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || fallback;
}

function uniqueSafeKey(raw: string | undefined, fallback: string): string {
  const source = (raw || '').trim() || fallback;
  const prefix = sanitizeSegment(source, fallback).slice(0, 32);
  return `${prefix}_${shortStableHash(source)}`;
}

function extensionForMedia(kind: CloudMediaKind, mimeType: string): string {
  const lower = (mimeType || '').toLowerCase();
  if (kind === 'pdf' || lower.includes('pdf')) return 'pdf';
  if (kind === 'video') {
    if (lower.includes('webm')) return 'webm';
    if (lower.includes('quicktime') || lower.includes('mov')) return 'mov';
    if (lower.includes('matroska') || lower.includes('mkv')) return 'mkv';
    return 'mp4';
  }
  if (kind === 'audio') {
    if (lower.includes('wav')) return 'wav';
    if (lower.includes('ogg') || lower.includes('opus')) return 'ogg';
    if (lower.includes('flac')) return 'flac';
    if (lower.includes('mp4') || lower.includes('m4a')) return 'm4a';
    return 'mp3';
  }
  if (lower.includes('png')) return 'png';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('gif')) return 'gif';
  return 'jpg';
}

function buildMediaFilePath(meta: CloudMediaMeta): string {
  const subjectSeg = sanitizeSegment(meta.subjectId, 'general');
  const chapterSeg = sanitizeSegment(
    meta.chapterId || meta.folderId,
    'unassigned'
  );
  const idSeg = uniqueSafeKey(meta.id, 'asset');
  const ext = extensionForMedia(meta.kind, meta.mimeType);
  return `${FILES_DIR}/${subjectSeg}/${chapterSeg}/${idSeg}.${ext}`;
}

function buildPartialPaths(id: string): { binPath: string; metaPath: string } {
  const idSeg = uniqueSafeKey(id, 'partial');
  return {
    binPath: `${PARTIALS_DIR}/${idSeg}.bin`,
    metaPath: `${PARTIALS_DIR}/${idSeg}.json`,
  };
}

/** Chunked binary -> base64 encoder safe for large PDFs, audio, and videos. */
function uint8ToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.byteLength; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.byteLength));
    parts.push(String.fromCharCode(...slice));
  }
  return window.btoa(parts.join(''));
}

function base64ToUint8(b64: string): Uint8Array {
  const clean = b64.includes(',') ? b64.split(',')[1] : b64;
  const binary = window.atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

let cachedIndex: NativeIndexDocument | null = null;
let indexWriteChain: Promise<void> = Promise.resolve();

async function ensureDirectory(dirPath: string): Promise<void> {
  try {
    await Filesystem.mkdir({
      path: dirPath,
      directory: Directory.Data,
      recursive: true,
    });
  } catch {
    // Directory already exists
  }
}

async function readIndex(): Promise<NativeIndexDocument> {
  if (cachedIndex) return cachedIndex;
  try {
    const res = await Filesystem.readFile({
      path: INDEX_PATH,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    const raw = typeof res.data === 'string' ? res.data : '';
    const parsed = JSON.parse(raw) as NativeIndexDocument;
    if (parsed && parsed.version === 1 && parsed.entries && typeof parsed.entries === 'object') {
      cachedIndex = parsed;
      return parsed;
    }
  } catch {
    // First boot — index does not exist yet
  }
  cachedIndex = {
    version: 1,
    updatedAt: new Date().toISOString(),
    entries: {},
  };
  return cachedIndex;
}

function writeIndex(doc: NativeIndexDocument): Promise<void> {
  doc.updatedAt = new Date().toISOString();
  cachedIndex = doc;
  const serialized = JSON.stringify(doc);
  indexWriteChain = indexWriteChain
    .then(async () => {
      await ensureDirectory(ROOT_DIR);
      await Filesystem.writeFile({
        path: INDEX_PATH,
        data: serialized,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
        recursive: true,
      });
    })
    .catch(() => {
      // Keep in-memory index intact on transient IO error
    });
  return indexWriteChain;
}

export async function saveNativeMediaAsset(
  meta: CloudMediaMeta,
  bytes: Uint8Array
): Promise<boolean> {
  if (!isNativePrivateStorageActive()) return false;
  try {
    const relativePath = buildMediaFilePath(meta);
    const parentDir = relativePath.slice(0, relativePath.lastIndexOf('/'));
    await ensureDirectory(parentDir);

    const b64 = uint8ToBase64(bytes);
    await Filesystem.writeFile({
      path: relativePath,
      data: b64,
      directory: Directory.Data,
      recursive: true,
    });

    // Verify written file size matches payload before committing metadata index
    const statRes = await Filesystem.stat({
      path: relativePath,
      directory: Directory.Data,
    });
    if (typeof statRes.size === 'number' && statRes.size !== bytes.byteLength) {
      await Filesystem.deleteFile({
        path: relativePath,
        directory: Directory.Data,
      }).catch(() => {});
      return false;
    }

    const index = await readIndex();
    const prevPath = index.entries[meta.id]?.relativePath;
    index.entries[meta.id] = {
      ...meta,
      byteSize: bytes.byteLength,
      verifiedAt: meta.verifiedAt ?? new Date().toISOString(),
      relativePath,
    };
    await writeIndex(index);

    // Only clean a superseded file path (e.g. extension change after forceUpdate)
    // AFTER the new file is verified and committed to the index.
    if (prevPath && prevPath !== relativePath) {
      await Filesystem.deleteFile({
        path: prevPath,
        directory: Directory.Data,
      }).catch(() => {});
    }

    // Clean matching partial download after atomic commit
    await deleteNativePartialDownload(meta.id);
    return true;
  } catch {
    return false;
  }
}

export async function getNativeMediaAsset(
  id: string
): Promise<StoredCloudMediaResult | null> {
  if (!isNativePrivateStorageActive()) return null;
  try {
    const index = await readIndex();
    const entry = index.entries[id];
    if (!entry) return null;

    const readRes = await Filesystem.readFile({
      path: entry.relativePath,
      directory: Directory.Data,
    });
    const b64 = typeof readRes.data === 'string' ? readRes.data : '';
    if (!b64) return null;
    const bytes = base64ToUint8(b64);
    if (bytes.byteLength === 0) return null;

    const { relativePath: _rel, ...meta } = entry;
    void _rel;
    return { meta, bytes };
  } catch {
    return null;
  }
}

export async function hasNativeMediaAsset(id: string): Promise<boolean> {
  if (!isNativePrivateStorageActive()) return false;
  try {
    const index = await readIndex();
    const entry = index.entries[id];
    if (!entry) return false;
    const statRes = await Filesystem.stat({
      path: entry.relativePath,
      directory: Directory.Data,
    });
    return (statRes.size ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function listNativeMediaAssets(): Promise<CloudMediaMeta[]> {
  if (!isNativePrivateStorageActive()) return [];
  try {
    const index = await readIndex();
    const list = Object.values(index.entries).map((entry) => {
      const { relativePath: _rel, ...meta } = entry;
      void _rel;
      return meta;
    });
    list.sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
    return list;
  } catch {
    return [];
  }
}

export async function deleteNativeMediaAsset(id: string): Promise<void> {
  if (!isNativePrivateStorageActive()) return;
  try {
    const index = await readIndex();
    const entry = index.entries[id];
    if (entry) {
      await Filesystem.deleteFile({
        path: entry.relativePath,
        directory: Directory.Data,
      }).catch(() => {});
      delete index.entries[id];
      await writeIndex(index);
    }
    await deleteNativePartialDownload(id);
  } catch {
    // Ignore missing file errors
  }
}

export async function clearNativeMediaAssets(): Promise<void> {
  if (!isNativePrivateStorageActive()) return;
  try {
    await Filesystem.rmdir({
      path: FILES_DIR,
      directory: Directory.Data,
      recursive: true,
    }).catch(() => {});
    await Filesystem.rmdir({
      path: PARTIALS_DIR,
      directory: Directory.Data,
      recursive: true,
    }).catch(() => {});
    cachedIndex = {
      version: 1,
      updatedAt: new Date().toISOString(),
      entries: {},
    };
    await writeIndex(cachedIndex);
  } catch {
    // Ignore errors
  }
}

export async function saveNativePartialDownload(
  record: PartialDownloadRecord
): Promise<boolean> {
  if (!isNativePrivateStorageActive()) return false;
  try {
    await ensureDirectory(PARTIALS_DIR);
    const { binPath, metaPath } = buildPartialPaths(record.id);
    await Filesystem.writeFile({
      path: binPath,
      data: uint8ToBase64(record.bytes),
      directory: Directory.Data,
      recursive: true,
    });
    const meta: PartialDownloadMeta = {
      id: record.id,
      title: record.title,
      kind: record.kind,
      mimeType: record.mimeType,
      loadedBytes: record.bytes.byteLength,
      totalBytes: record.totalBytes,
      sourceUrl: record.sourceUrl,
      driveFileId: record.driveFileId,
      folderId: record.folderId,
      chapterId: record.chapterId,
      subjectId: record.subjectId,
      etag: record.etag,
      updatedAt: new Date().toISOString(),
    };
    await Filesystem.writeFile({
      path: metaPath,
      data: JSON.stringify(meta),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function getNativePartialDownload(
  id: string
): Promise<PartialDownloadRecord | null> {
  if (!isNativePrivateStorageActive()) return null;
  try {
    const { binPath, metaPath } = buildPartialPaths(id);
    const [metaRes, binRes] = await Promise.all([
      Filesystem.readFile({
        path: metaPath,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      }),
      Filesystem.readFile({
        path: binPath,
        directory: Directory.Data,
      }),
    ]);
    const meta = JSON.parse(
      typeof metaRes.data === 'string' ? metaRes.data : ''
    ) as PartialDownloadMeta;
    const b64 = typeof binRes.data === 'string' ? binRes.data : '';
    if (!meta || !meta.id || !b64) return null;
    const bytes = base64ToUint8(b64);
    return {
      ...meta,
      loadedBytes: bytes.byteLength,
      bytes,
    };
  } catch {
    return null;
  }
}

export async function deleteNativePartialDownload(id: string): Promise<void> {
  if (!isNativePrivateStorageActive()) return;
  const { binPath, metaPath } = buildPartialPaths(id);
  await Filesystem.deleteFile({ path: binPath, directory: Directory.Data }).catch(
    () => {}
  );
  await Filesystem.deleteFile({
    path: metaPath,
    directory: Directory.Data,
  }).catch(() => {});
}

export async function listNativePartialDownloads(): Promise<
  PartialDownloadMeta[]
> {
  if (!isNativePrivateStorageActive()) return [];
  try {
    const dir = await Filesystem.readdir({
      path: PARTIALS_DIR,
      directory: Directory.Data,
    });
    const metas: PartialDownloadMeta[] = [];
    for (const file of dir.files) {
      const name = typeof file === 'string' ? file : file.name;
      if (!name.endsWith('.json')) continue;
      try {
        const res = await Filesystem.readFile({
          path: `${PARTIALS_DIR}/${name}`,
          directory: Directory.Data,
          encoding: Encoding.UTF8,
        });
        const parsed = JSON.parse(
          typeof res.data === 'string' ? res.data : ''
        ) as PartialDownloadMeta;
        if (parsed && parsed.id) metas.push(parsed);
      } catch {
        // Skip corrupt partial metadata
      }
    }
    return metas;
  } catch {
    return [];
  }
}

export async function clearNativePartialDownloads(): Promise<void> {
  if (!isNativePrivateStorageActive()) return;
  await Filesystem.rmdir({
    path: PARTIALS_DIR,
    directory: Directory.Data,
    recursive: true,
  }).catch(() => {});
}

export function readLastNativeMigrationReport(): NativeMigrationReport | null {
  try {
    const raw = window.localStorage.getItem(MIGRATION_FLAG_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as NativeMigrationReport;
  } catch {
    return null;
  }
}

export function writeNativeMigrationReport(
  report: NativeMigrationReport
): void {
  try {
    window.localStorage.setItem(MIGRATION_FLAG_KEY, JSON.stringify(report));
  } catch {
    // Ignore storage quota error
  }
}
