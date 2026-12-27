import {
  clearNativeMediaAssets,
  clearNativePartialDownloads,
  deleteNativeMediaAsset,
  deleteNativePartialDownload,
  getNativeMediaAsset,
  getNativePartialDownload,
  hasNativeMediaAsset,
  isNativePrivateStorageActive,
  listNativeMediaAssets,
  listNativePartialDownloads,
  type NativeMigrationReport,
  saveNativeMediaAsset,
  saveNativePartialDownload,
  writeNativeMigrationReport,
} from './nativeMediaStorage';

export type CloudMediaKind = 'pdf' | 'image' | 'audio' | 'video';

export interface CloudMediaMeta {
  id: string;
  title: string;
  kind: CloudMediaKind;
  mimeType: string;
  byteSize: number;
  sourceUrl?: string;
  driveFileId?: string;
  folderId?: string;
  chapterId?: string;
  subjectId?: string;
  sha256?: string;
  verifiedAt?: string;
  savedAt: string;
}

export interface StoredCloudMediaResult {
  meta: CloudMediaMeta;
  bytes: Uint8Array;
}

export interface PartialDownloadMeta {
  id: string;
  title: string;
  kind: CloudMediaKind;
  mimeType: string;
  loadedBytes: number;
  totalBytes: number;
  sourceUrl?: string;
  driveFileId?: string;
  folderId?: string;
  chapterId?: string;
  subjectId?: string;
  etag?: string;
  updatedAt: string;
}

export interface PartialDownloadRecord extends PartialDownloadMeta {
  bytes: Uint8Array;
}

export interface CloudMediaCacheStats {
  count: number;
  totalBytes: number;
  formattedSize: string;
}

export interface MediaIntegrityReport {
  total: number;
  validCount: number;
  corruptedIds: string[];
  missingIds: string[];
  checkedAt: string;
}

const DB_NAME = 'bhartea_cloud_media_v1';
const DB_VERSION = 2;
const META_STORE = 'media_meta';
const BLOB_STORE = 'media_bytes';
const PARTIAL_STORE = 'partial_downloads';

function openCloudMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        db.createObjectStore(BLOB_STORE);
      }
      if (!db.objectStoreNames.contains(PARTIAL_STORE)) {
        db.createObjectStore(PARTIAL_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error('Failed to open cloud media DB'));
  });
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function hasValidMediaHeader(
  bytes: Uint8Array,
  kind: CloudMediaKind
): boolean {
  if (!bytes || bytes.byteLength < 4) return false;
  if (kind === 'pdf') {
    return (
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46 // F
    );
  }
  if (kind === 'video') {
    // MP4 / MOV / M4V (ftyp at offset 4)
    if (
      bytes.byteLength >= 12 &&
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    ) {
      return true;
    }
    // WebM / MKV (EBML)
    if (
      bytes[0] === 0x1a &&
      bytes[1] === 0x45 &&
      bytes[2] === 0xdf &&
      bytes[3] === 0xa3
    ) {
      return true;
    }
    // AVI (RIFF....AVI )
    if (
      bytes.byteLength >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x41 &&
      bytes[9] === 0x56 &&
      bytes[10] === 0x49
    ) {
      return true;
    }
    // OGG container
    if (
      bytes[0] === 0x4f &&
      bytes[1] === 0x67 &&
      bytes[2] === 0x67 &&
      bytes[3] === 0x53
    ) {
      return true;
    }
    return false;
  }
  if (kind === 'audio') {
    // ID3 tag (MP3)
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
    // MPEG audio frame sync (MP3)
    if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return true;
    // WAV (RIFF....WAVE)
    if (
      bytes.byteLength >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x41 &&
      bytes[10] === 0x56 &&
      bytes[11] === 0x45
    ) {
      return true;
    }
    // OGG / Opus
    if (
      bytes[0] === 0x4f &&
      bytes[1] === 0x67 &&
      bytes[2] === 0x67 &&
      bytes[3] === 0x53
    ) {
      return true;
    }
    // FLAC
    if (
      bytes[0] === 0x66 &&
      bytes[1] === 0x4c &&
      bytes[2] === 0x61 &&
      bytes[3] === 0x43
    ) {
      return true;
    }
    // M4A / MP4 audio (ftyp at offset 4)
    if (
      bytes.byteLength >= 12 &&
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    ) {
      return true;
    }
    // WebM audio
    if (
      bytes[0] === 0x1a &&
      bytes[1] === 0x45 &&
      bytes[2] === 0xdf &&
      bytes[3] === 0xa3
    ) {
      return true;
    }
    return false;
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // PNG
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true;
  }
  // GIF
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return true;
  // WebP
  if (
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  // Allow BMP / SVG text fallback if non-empty
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return true;
  if (bytes[0] === 0x3c) return true;
  return false;
}

export function detectCloudMediaKind(
  mimeType: string,
  titleOrExt: string,
  bytes?: Uint8Array,
  hint?: CloudMediaKind
): CloudMediaKind {
  const mime = (mimeType || '').toLowerCase();
  const name = (titleOrExt || '').toLowerCase();
  if (bytes && hasValidMediaHeader(bytes, 'pdf')) return 'pdf';
  if (
    hint === 'pdf' ||
    mime.includes('pdf') ||
    name.endsWith('.pdf')
  ) {
    return 'pdf';
  }
  if (
    hint === 'video' ||
    mime.startsWith('video/') ||
    /\.(mp4|webm|mov|m4v|mkv|avi)$/.test(name)
  ) {
    return 'video';
  }
  if (
    hint === 'audio' ||
    mime.startsWith('audio/') ||
    /\.(mp3|wav|ogg|m4a|flac|opus|aac)$/.test(name)
  ) {
    return 'audio';
  }
  if (bytes && hasValidMediaHeader(bytes, 'video')) return 'video';
  if (bytes && hasValidMediaHeader(bytes, 'audio')) return 'audio';
  return 'image';
}

export async function computeSha256Hex(
  bytes: Uint8Array
): Promise<string | undefined> {
  try {
    if (
      typeof crypto === 'undefined' ||
      !crypto.subtle ||
      typeof crypto.subtle.digest !== 'function'
    ) {
      return undefined;
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const hashBuffer = await crypto.subtle.digest('SHA-256', copy);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return undefined;
  }
}

export async function saveCloudMediaAsset(
  meta: CloudMediaMeta,
  bytes: Uint8Array
): Promise<boolean> {
  try {
    const sha256 = meta.sha256 ?? (await computeSha256Hex(bytes));
    const enrichedMeta: CloudMediaMeta = {
      ...meta,
      byteSize: bytes.byteLength,
      sha256,
      verifiedAt: meta.verifiedAt ?? new Date().toISOString(),
    };

    if (isNativePrivateStorageActive()) {
      const savedNative = await saveNativeMediaAsset(enrichedMeta, bytes);
      if (savedNative) return true;
      // Fall back to IndexedDB only if native write fails (e.g., transient IO issue)
    }

    const db = await openCloudMediaDb();
    const copy = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    );
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        [META_STORE, BLOB_STORE, PARTIAL_STORE],
        'readwrite'
      );
      tx.objectStore(META_STORE).put(enrichedMeta);
      tx.objectStore(BLOB_STORE).put(copy, meta.id);
      // Clean any incomplete partial entry upon atomic commit
      tx.objectStore(PARTIAL_STORE).delete(meta.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to cache media asset'));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function getCloudMediaAsset(
  id: string
): Promise<StoredCloudMediaResult | null> {
  if (isNativePrivateStorageActive()) {
    const nativeHit = await getNativeMediaAsset(id);
    if (nativeHit) return nativeHit;
    // Read-only fallback to legacy IndexedDB entry if migration has not finished yet
  }
  try {
    const db = await openCloudMediaDb();
    const result = await new Promise<StoredCloudMediaResult | null>(
      (resolve, reject) => {
        const tx = db.transaction([META_STORE, BLOB_STORE], 'readonly');
        const metaReq = tx.objectStore(META_STORE).get(id);
        const bytesReq = tx.objectStore(BLOB_STORE).get(id);

        let meta: CloudMediaMeta | undefined;
        let rawBuffer: ArrayBuffer | undefined;

        metaReq.onsuccess = () => {
          meta = metaReq.result as CloudMediaMeta | undefined;
        };
        bytesReq.onsuccess = () => {
          const val = bytesReq.result;
          if (val instanceof ArrayBuffer) {
            rawBuffer = val;
          }
        };

        tx.oncomplete = () => {
          if (meta && rawBuffer && rawBuffer.byteLength > 0) {
            resolve({
              meta,
              bytes: new Uint8Array(rawBuffer),
            });
          } else {
            resolve(null);
          }
        };
        tx.onerror = () =>
          reject(tx.error ?? new Error('Failed to read media asset'));
      }
    );
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function hasCloudMediaAsset(id: string): Promise<boolean> {
  if (isNativePrivateStorageActive()) {
    if (await hasNativeMediaAsset(id)) return true;
  }
  try {
    const db = await openCloudMediaDb();
    const found = await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).getKey(id);
      req.onsuccess = () => resolve(req.result !== undefined);
      req.onerror = () => reject(req.error ?? new Error('Lookup failed'));
    });
    db.close();
    return found;
  } catch {
    return false;
  }
}

export async function listCloudMediaAssets(): Promise<CloudMediaMeta[]> {
  let idbItems: CloudMediaMeta[] = [];
  try {
    const db = await openCloudMediaDb();
    idbItems = await new Promise<CloudMediaMeta[]>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result)
          ? (req.result as CloudMediaMeta[])
          : [];
        resolve(list);
      };
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to list cached media'));
    });
    db.close();
  } catch {
    idbItems = [];
  }

  if (isNativePrivateStorageActive()) {
    const nativeItems = await listNativeMediaAssets();
    const merged = new Map<string, CloudMediaMeta>();
    for (const item of idbItems) merged.set(item.id, item);
    for (const item of nativeItems) merged.set(item.id, item);
    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
  }

  idbItems.sort(
    (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
  );
  return idbItems;
}

export async function deleteCloudMediaAsset(id: string): Promise<void> {
  if (isNativePrivateStorageActive()) {
    await deleteNativeMediaAsset(id);
  }
  try {
    const db = await openCloudMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        [META_STORE, BLOB_STORE, PARTIAL_STORE],
        'readwrite'
      );
      tx.objectStore(META_STORE).delete(id);
      tx.objectStore(BLOB_STORE).delete(id);
      tx.objectStore(PARTIAL_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to delete cached media'));
    });
    db.close();
  } catch {
    // Ignore DB errors gracefully
  }
}

export async function clearCloudMediaCache(): Promise<void> {
  if (isNativePrivateStorageActive()) {
    await clearNativeMediaAssets();
  }
  try {
    const db = await openCloudMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        [META_STORE, BLOB_STORE, PARTIAL_STORE],
        'readwrite'
      );
      tx.objectStore(META_STORE).clear();
      tx.objectStore(BLOB_STORE).clear();
      tx.objectStore(PARTIAL_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to clear media cache'));
    });
    db.close();
  } catch {
    // Ignore DB errors gracefully
  }
}

export async function getCloudMediaStats(): Promise<CloudMediaCacheStats> {
  const items = await listCloudMediaAssets();
  const totalBytes = items.reduce((sum, item) => sum + (item.byteSize || 0), 0);
  return {
    count: items.length,
    totalBytes,
    formattedSize: formatBytesCompact(totalBytes),
  };
}

export async function savePartialDownload(
  record: PartialDownloadRecord
): Promise<boolean> {
  if (isNativePrivateStorageActive()) {
    const saved = await saveNativePartialDownload(record);
    if (saved) return true;
  }
  try {
    const db = await openCloudMediaDb();
    const copy = record.bytes.buffer.slice(
      record.bytes.byteOffset,
      record.bytes.byteOffset + record.bytes.byteLength
    );
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PARTIAL_STORE, 'readwrite');
      tx.objectStore(PARTIAL_STORE).put({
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
        buffer: copy,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to save partial download'));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function getPartialDownload(
  id: string
): Promise<PartialDownloadRecord | null> {
  if (isNativePrivateStorageActive()) {
    const nativePartial = await getNativePartialDownload(id);
    if (nativePartial) return nativePartial;
  }
  try {
    const db = await openCloudMediaDb();
    const record = await new Promise<PartialDownloadRecord | null>(
      (resolve, reject) => {
        const tx = db.transaction(PARTIAL_STORE, 'readonly');
        const req = tx.objectStore(PARTIAL_STORE).get(id);
        req.onsuccess = () => {
          const val = req.result as
            | (PartialDownloadMeta & { buffer?: ArrayBuffer })
            | undefined;
          if (val && val.buffer instanceof ArrayBuffer) {
            resolve({
              id: val.id,
              title: val.title,
              kind: val.kind,
              mimeType: val.mimeType,
              loadedBytes: val.buffer.byteLength,
              totalBytes: val.totalBytes,
              sourceUrl: val.sourceUrl,
              driveFileId: val.driveFileId,
              folderId: val.folderId,
              chapterId: val.chapterId,
              subjectId: val.subjectId,
              etag: val.etag,
              updatedAt: val.updatedAt,
              bytes: new Uint8Array(val.buffer),
            });
          } else {
            resolve(null);
          }
        };
        req.onerror = () =>
          reject(req.error ?? new Error('Failed to read partial download'));
      }
    );
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function deletePartialDownload(id: string): Promise<void> {
  if (isNativePrivateStorageActive()) {
    await deleteNativePartialDownload(id);
  }
  try {
    const db = await openCloudMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PARTIAL_STORE, 'readwrite');
      tx.objectStore(PARTIAL_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to delete partial download'));
    });
    db.close();
  } catch {
    // Ignore DB errors gracefully
  }
}

export async function listPartialDownloads(): Promise<PartialDownloadMeta[]> {
  let idbItems: PartialDownloadMeta[] = [];
  try {
    const db = await openCloudMediaDb();
    idbItems = await new Promise<PartialDownloadMeta[]>(
      (resolve, reject) => {
        const tx = db.transaction(PARTIAL_STORE, 'readonly');
        const req = tx.objectStore(PARTIAL_STORE).getAll();
        req.onsuccess = () => {
          const list = Array.isArray(req.result) ? req.result : [];
          resolve(
            list.map((entry) => ({
              id: entry.id as string,
              title: entry.title as string,
              kind: entry.kind as CloudMediaKind,
              mimeType: entry.mimeType as string,
              loadedBytes:
                typeof entry.loadedBytes === 'number' ? entry.loadedBytes : 0,
              totalBytes:
                typeof entry.totalBytes === 'number' ? entry.totalBytes : 0,
              sourceUrl: entry.sourceUrl as string | undefined,
              driveFileId: entry.driveFileId as string | undefined,
              folderId: entry.folderId as string | undefined,
              chapterId: entry.chapterId as string | undefined,
              subjectId: entry.subjectId as string | undefined,
              etag: entry.etag as string | undefined,
              updatedAt: (entry.updatedAt as string) || new Date().toISOString(),
            }))
          );
        };
        req.onerror = () =>
          reject(req.error ?? new Error('Failed to list partial downloads'));
      }
    );
    db.close();
  } catch {
    idbItems = [];
  }

  if (isNativePrivateStorageActive()) {
    const nativeItems = await listNativePartialDownloads();
    const merged = new Map<string, PartialDownloadMeta>();
    for (const item of idbItems) merged.set(item.id, item);
    for (const item of nativeItems) merged.set(item.id, item);
    return Array.from(merged.values());
  }

  return idbItems;
}

export async function clearPartialDownloads(): Promise<void> {
  if (isNativePrivateStorageActive()) {
    await clearNativePartialDownloads();
  }
  try {
    const db = await openCloudMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PARTIAL_STORE, 'readwrite');
      tx.objectStore(PARTIAL_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to clear partial downloads'));
    });
    db.close();
  } catch {
    // Ignore DB errors gracefully
  }
}

/**
 * Safely migrates existing IndexedDB media records into Android app-private
 * Capacitor `Directory.Data` storage.
 * - Verifies byte length, magic header, and SHA-256 read-back after each write.
 * - Skips duplicates already present in native storage.
 * - NEVER deletes legacy IndexedDB copies, keeping them intact as verified backup.
 */
export async function runSafeIndexedDbToNativeMigration(): Promise<NativeMigrationReport> {
  const now = new Date().toISOString();
  if (!isNativePrivateStorageActive()) {
    return {
      skipped: true,
      totalFound: 0,
      migratedCount: 0,
      alreadyPresentCount: 0,
      failedCount: 0,
      completedAt: now,
    };
  }

  let legacyMetas: CloudMediaMeta[] = [];
  try {
    const db = await openCloudMediaDb();
    legacyMetas = await new Promise<CloudMediaMeta[]>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).getAll();
      req.onsuccess = () =>
        resolve(Array.isArray(req.result) ? (req.result as CloudMediaMeta[]) : []);
      req.onerror = () => reject(req.error ?? new Error('Migration list failed'));
    });
    db.close();
  } catch {
    legacyMetas = [];
  }

  let migratedCount = 0;
  let alreadyPresentCount = 0;
  let failedCount = 0;

  for (const meta of legacyMetas) {
    try {
      if (await hasNativeMediaAsset(meta.id)) {
        alreadyPresentCount += 1;
        continue;
      }

      const db = await openCloudMediaDb();
      const rawBuffer = await new Promise<ArrayBuffer | undefined>(
        (resolve, reject) => {
          const tx = db.transaction(BLOB_STORE, 'readonly');
          const req = tx.objectStore(BLOB_STORE).get(meta.id);
          req.onsuccess = () =>
            resolve(
              req.result instanceof ArrayBuffer ? req.result : undefined
            );
          req.onerror = () =>
            reject(req.error ?? new Error('Migration read failed'));
        }
      );
      db.close();

      if (!rawBuffer || rawBuffer.byteLength === 0) {
        failedCount += 1;
        continue;
      }

      const bytes = new Uint8Array(rawBuffer);
      const expectedSha = meta.sha256 ?? (await computeSha256Hex(bytes));
      const saved = await saveNativeMediaAsset(
        { ...meta, byteSize: bytes.byteLength, sha256: expectedSha },
        bytes
      );
      if (!saved) {
        failedCount += 1;
        continue;
      }

      // Read back from Directory.Data and verify size + magic bytes + SHA-256
      const readBack = await getNativeMediaAsset(meta.id);
      if (
        !readBack ||
        readBack.bytes.byteLength !== bytes.byteLength ||
        !hasValidMediaHeader(readBack.bytes, meta.kind)
      ) {
        await deleteNativeMediaAsset(meta.id);
        failedCount += 1;
        continue;
      }
      if (expectedSha) {
        const readBackSha = await computeSha256Hex(readBack.bytes);
        if (readBackSha && readBackSha !== expectedSha) {
          await deleteNativeMediaAsset(meta.id);
          failedCount += 1;
          continue;
        }
      }
      migratedCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  const report: NativeMigrationReport = {
    skipped: false,
    totalFound: legacyMetas.length,
    migratedCount,
    alreadyPresentCount,
    failedCount,
    completedAt: new Date().toISOString(),
  };
  writeNativeMigrationReport(report);
  return report;
}

/**
 * Verifies integrity of every downloaded file stored in private IndexedDB:
 * - Missing binary blob check
 * - Byte-length consistency check
 * - File magic-header validation (%PDF / PNG / JPEG / WebP / GIF)
 * - SHA-256 checksum comparison (when stored)
 */
export async function verifyCloudMediaIntegrity(): Promise<MediaIntegrityReport> {
  const metas = await listCloudMediaAssets();
  const corruptedIds: string[] = [];
  const missingIds: string[] = [];
  let validCount = 0;

  for (const meta of metas) {
    const stored = await getCloudMediaAsset(meta.id);
    if (!stored || !stored.bytes || stored.bytes.byteLength === 0) {
      missingIds.push(meta.id);
      continue;
    }

    if (meta.byteSize > 0 && stored.bytes.byteLength !== meta.byteSize) {
      corruptedIds.push(meta.id);
      continue;
    }

    if (!hasValidMediaHeader(stored.bytes, meta.kind)) {
      corruptedIds.push(meta.id);
      continue;
    }

    if (meta.sha256) {
      const actualHash = await computeSha256Hex(stored.bytes);
      if (actualHash && actualHash !== meta.sha256) {
        corruptedIds.push(meta.id);
        continue;
      }
    }

    validCount += 1;
  }

  return {
    total: metas.length,
    validCount,
    corruptedIds,
    missingIds,
    checkedAt: new Date().toISOString(),
  };
}

export async function removeCorruptedAssets(ids: string[]): Promise<void> {
  for (const id of ids) {
    await deleteCloudMediaAsset(id);
  }
}

export function createCloudMediaBlobUrl(
  bytes: Uint8Array,
  mimeType: string
): string {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Compresses heavy student/teacher note photos (e.g. 4-8MB camera photos) down to
 * fast WebP/JPEG bytes (~150-350KB) so 700 students save data and load offline fast.
 */
export async function compressImageFileForCache(
  file: File,
  maxDimension = 1440,
  quality = 0.82
): Promise<{ bytes: Uint8Array; mimeType: string }> {
  const fallbackBuffer = await file.arrayBuffer();
  const fallbackBytes = new Uint8Array(fallbackBuffer);

  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return {
      bytes: fallbackBytes,
      mimeType: file.type || 'image/jpeg',
    };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl);
          resolve({
            bytes: fallbackBytes,
            mimeType: file.type || 'image/jpeg',
          });
          return;
        }

        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({
            bytes: fallbackBytes,
            mimeType: file.type || 'image/jpeg',
          });
          return;
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);

        const tryEncode = (mime: string) =>
          new Promise<Blob | null>((res) => {
            canvas.toBlob((blob) => res(blob), mime, quality);
          });

        (async () => {
          let encoded = await tryEncode('image/webp');
          let outMime = 'image/webp';
          if (!encoded || encoded.type !== 'image/webp') {
            encoded = await tryEncode('image/jpeg');
            outMime = 'image/jpeg';
          }
          URL.revokeObjectURL(objectUrl);

          if (!encoded || encoded.size >= fallbackBytes.byteLength) {
            resolve({
              bytes: fallbackBytes,
              mimeType: file.type || 'image/jpeg',
            });
            return;
          }
          const outBuf = await encoded.arrayBuffer();
          resolve({
            bytes: new Uint8Array(outBuf),
            mimeType: outMime,
          });
        })().catch(() => {
          URL.revokeObjectURL(objectUrl);
          resolve({
            bytes: fallbackBytes,
            mimeType: file.type || 'image/jpeg',
          });
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({
          bytes: fallbackBytes,
          mimeType: file.type || 'image/jpeg',
        });
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        bytes: fallbackBytes,
        mimeType: file.type || 'image/jpeg',
      });
    };

    img.src = objectUrl;
  });
}
