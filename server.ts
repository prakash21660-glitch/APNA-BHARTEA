import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CACHE_ROOT = path.resolve(__dirname, '.drive-cache');
const FOLDER_CACHE_DIR = path.join(CACHE_ROOT, 'folders');
const FILE_CACHE_DIR = path.join(CACHE_ROOT, 'files');

fs.mkdirSync(FOLDER_CACHE_DIR, { recursive: true });
fs.mkdirSync(FILE_CACHE_DIR, { recursive: true });

// 7-day shared server TTL for folder listings (single upstream fetch serves 2,000+ students)
const FOLDER_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// Cap single cached file size to 150 MB to protect disk quota
const MAX_CACHED_FILE_BYTES = 150 * 1024 * 1024;

const USER_AGENT_POOL = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.134 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
];

function getRandomUserAgent(): string {
  return USER_AGENT_POOL[Math.floor(Math.random() * USER_AGENT_POOL.length)] || USER_AGENT_POOL[0];
}

type ParsedDriveItemKind =
  | 'folder'
  | 'pdf'
  | 'video'
  | 'image'
  | 'doc'
  | 'sheet'
  | 'slides'
  | 'audio'
  | 'file';

interface ParsedDriveItem {
  id: string;
  title: string;
  kind: ParsedDriveItemKind;
  previewUrl: string;
  openUrl: string;
  thumbnailUrl?: string;
}

type FolderApiPayload =
  | {
      ok: true;
      folderId: string;
      folderTitle: string;
      items: ParsedDriveItem[];
      cachedAt: number;
    }
  | {
      ok: false;
      reason: string;
      message: string;
    };

interface CachedFileMeta {
  cacheKey: string;
  fileId: string;
  contentType: string;
  byteSize: number;
  fileName?: string;
  cachedAt: number;
}

type FileFetchOutcome =
  | {
      ok: true;
      meta: CachedFileMeta;
      binPath: string;
    }
  | {
      ok: false;
      status: number;
      reason: string;
      message: string;
    };

const memoryFolderCache = new Map<
  string,
  { expiresAt: number; payload: Extract<FolderApiPayload, { ok: true }> }
>();

// Singleflight maps: ensure 500 simultaneous requests produce ONLY ONE upstream Google Drive request
const inFlightFolderRequests = new Map<string, Promise<FolderApiPayload>>();
const inFlightFileRequests = new Map<string, Promise<FileFetchOutcome>>();

function getDriveFetchHeaders(): Record<string, string> {
  return {
    'User-Agent': getRandomUserAgent(),
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]+>/g, ' '));
}

function detectFileKind(
  title: string,
  href: string,
  entryHtml: string
): ParsedDriveItemKind {
  const lowerTitle = title.toLowerCase();
  const lowerHref = href.toLowerCase();
  const lowerHtml = entryHtml.toLowerCase();

  if (
    lowerHref.includes('/folders/') ||
    lowerHtml.includes('icon_10_folder') ||
    lowerHtml.includes('icon_11_folder') ||
    lowerHtml.includes('alt="folder"')
  ) {
    return 'folder';
  }
  if (lowerHref.includes('docs.google.com/document')) return 'doc';
  if (lowerHref.includes('docs.google.com/spreadsheets')) return 'sheet';
  if (lowerHref.includes('docs.google.com/presentation')) return 'slides';

  if (/\.pdf(\?|$)/i.test(lowerTitle) || lowerHtml.includes('pdf')) {
    return 'pdf';
  }
  if (
    /\.(mp4|mkv|webm|mov|avi|m4v|3gp)(\?|$)/i.test(lowerTitle) ||
    lowerHtml.includes('video') ||
    lowerHtml.includes('movie')
  ) {
    return 'video';
  }
  if (
    /\.(png|jpe?g|webp|gif|bmp|svg|heic)(\?|$)/i.test(lowerTitle) ||
    lowerHtml.includes('image') ||
    lowerHtml.includes('photo')
  ) {
    return 'image';
  }
  if (
    /\.(mp3|wav|m4a|ogg|aac|flac)(\?|$)/i.test(lowerTitle) ||
    lowerHtml.includes('audio')
  ) {
    return 'audio';
  }
  if (
    /\.(pptx?|odp)(\?|$)/i.test(lowerTitle) ||
    lowerHtml.includes('presentation')
  ) {
    return 'slides';
  }
  if (
    /\.(xlsx?|csv|ods)(\?|$)/i.test(lowerTitle) ||
    lowerHtml.includes('spreadsheet')
  ) {
    return 'sheet';
  }
  if (
    /\.(docx?|txt|rtf|odt)(\?|$)/i.test(lowerTitle) ||
    lowerHtml.includes('document')
  ) {
    return 'doc';
  }
  return 'file';
}

function buildPreviewUrlForEntry(
  id: string,
  href: string,
  kind: ParsedDriveItemKind
): { previewUrl: string; openUrl: string } {
  const docsMatch = href.match(
    /https:\/\/docs\.google\.com\/(document|spreadsheets|presentation|forms|drawings)\/d\/([a-zA-Z0-9_-]+)/i
  );
  if (docsMatch) {
    const docType = docsMatch[1].toLowerCase();
    const docId = docsMatch[2];
    if (docType === 'forms') {
      return {
        previewUrl: `https://docs.google.com/forms/d/${encodeURIComponent(docId)}/viewform?embedded=true`,
        openUrl: `https://docs.google.com/forms/d/${encodeURIComponent(docId)}/viewform`,
      };
    }
    return {
      previewUrl: `https://docs.google.com/${docType}/d/${encodeURIComponent(docId)}/preview`,
      openUrl: `https://docs.google.com/${docType}/d/${encodeURIComponent(docId)}/view`,
    };
  }

  if (kind === 'folder') {
    return {
      previewUrl: `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}#list`,
      openUrl: `https://drive.google.com/drive/folders/${encodeURIComponent(id)}`,
    };
  }

  return {
    previewUrl: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`,
    openUrl: `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`,
  };
}

function parseEmbeddedFolderHtml(
  html: string,
  folderId: string
): { folderTitle: string; items: ParsedDriveItem[] } {
  const titleMatch =
    html.match(
      /<div[^>]*class="[^"]*flip-folder-title[^"]*"[^>]*>([\s\S]*?)<\/div>/i
    ) || html.match(/<title>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch ? stripHtmlTags(titleMatch[1]) : '';
  const folderTitle =
    rawTitle && rawTitle.toLowerCase() !== 'google drive'
      ? rawTitle.replace(/\s*-\s*Google Drive$/i, '').trim()
      : 'Drive Folder';

  const entries: ParsedDriveItem[] = [];
  const seenIds = new Set<string>();

  const parts = html.split(
    /<div[^>]+class="[^"]*flip-entry(?:\s+[^"]*)?"[^>]*>/i
  );

  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const nextIdx = chunk.indexOf('flip-entry-last');
    const segment =
      nextIdx > 0 ? chunk.slice(0, nextIdx + 200) : chunk.slice(0, 4000);

    const hrefMatch = segment.match(
      /href="(https:\/\/(?:drive|docs)\.google\.com\/[^"]+)"/i
    );
    if (!hrefMatch) continue;
    const rawHref = decodeHtmlEntities(hrefMatch[1]);

    const folderLinkMatch = rawHref.match(/\/folders\/([a-zA-Z0-9_-]+)/i);
    const fileLinkMatch = rawHref.match(
      /\/(?:file|document|spreadsheets|presentation|forms|drawings)\/d\/([a-zA-Z0-9_-]+)/i
    );
    const idParamMatch = rawHref.match(/[?&]id=([a-zA-Z0-9_-]+)/i);

    const itemId =
      folderLinkMatch?.[1] || fileLinkMatch?.[1] || idParamMatch?.[1] || '';
    if (!itemId || itemId === folderId || seenIds.has(itemId)) continue;

    const entryTitleMatch = segment.match(
      /<div[^>]*class="[^"]*flip-entry-title[^"]*"[^>]*>([\s\S]*?)<\/div>/i
    );
    const rawEntryTitle = entryTitleMatch
      ? stripHtmlTags(entryTitleMatch[1])
      : '';
    const title = rawEntryTitle || `Item ${entries.length + 1}`;

    const kind = detectFileKind(title, rawHref, segment);
    const urls = buildPreviewUrlForEntry(itemId, rawHref, kind);

    let thumbnailUrl: string | undefined;
    const thumbMatch = segment.match(/<img[^>]+src="(https:\/\/[^"]+)"/i);
    if (thumbMatch) {
      const candidate = decodeHtmlEntities(thumbMatch[1]);
      if (
        candidate.includes('googleusercontent.com') &&
        !candidate.includes('ssl.gstatic.com/docs/doclist/images/')
      ) {
        thumbnailUrl = candidate;
      }
    }

    seenIds.add(itemId);
    entries.push({
      id: itemId,
      title,
      kind,
      previewUrl: urls.previewUrl,
      openUrl: urls.openUrl,
      thumbnailUrl,
    });
  }

  if (entries.length === 0) {
    const anchorRegex =
      /<a[^>]+href="(https:\/\/(?:drive|docs)\.google\.com\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null = anchorRegex.exec(html);
    while (match !== null) {
      const rawHref = decodeHtmlEntities(match[1]);
      const innerText = stripHtmlTags(match[2]);
      const folderLinkMatch = rawHref.match(/\/folders\/([a-zA-Z0-9_-]+)/i);
      const fileLinkMatch = rawHref.match(
        /\/(?:file|document|spreadsheets|presentation|forms|drawings)\/d\/([a-zA-Z0-9_-]+)/i
      );
      const idParamMatch = rawHref.match(/[?&]id=([a-zA-Z0-9_-]+)/i);
      const itemId =
        folderLinkMatch?.[1] || fileLinkMatch?.[1] || idParamMatch?.[1] || '';

      if (
        itemId &&
        itemId !== folderId &&
        !seenIds.has(itemId) &&
        innerText &&
        !/^(sign in|open in drive|google drive)$/i.test(innerText)
      ) {
        seenIds.add(itemId);
        const kind = detectFileKind(innerText, rawHref, match[2]);
        const urls = buildPreviewUrlForEntry(itemId, rawHref, kind);
        entries.push({
          id: itemId,
          title: innerText,
          kind,
          previewUrl: urls.previewUrl,
          openUrl: urls.openUrl,
        });
      }
      match = anchorRegex.exec(html);
    }
  }

  entries.sort((a, b) => {
    if (a.kind === 'folder' && b.kind !== 'folder') return -1;
    if (a.kind !== 'folder' && b.kind === 'folder') return 1;
    return a.title.localeCompare(b.title, undefined, { numeric: true });
  });

  return { folderTitle, items: entries };
}

async function readFolderDiskCache(
  folderId: string
): Promise<Extract<FolderApiPayload, { ok: true }> | null> {
  const diskPath = path.join(FOLDER_CACHE_DIR, `${folderId}.json`);
  try {
    const raw = await fsp.readFile(diskPath, 'utf8');
    const parsed = JSON.parse(raw) as Extract<FolderApiPayload, { ok: true }>;
    if (
      parsed &&
      parsed.ok === true &&
      Array.isArray(parsed.items) &&
      typeof parsed.cachedAt === 'number' &&
      Date.now() - parsed.cachedAt < FOLDER_CACHE_TTL_MS
    ) {
      return parsed;
    }
  } catch {
    // Cache miss
  }
  return null;
}

async function writeFolderDiskCache(
  folderId: string,
  payload: Extract<FolderApiPayload, { ok: true }>
): Promise<void> {
  const diskPath = path.join(FOLDER_CACHE_DIR, `${folderId}.json`);
  const tmpPath = `${diskPath}.tmp-${process.pid}-${Date.now()}`;
  try {
    await fsp.writeFile(tmpPath, JSON.stringify(payload), 'utf8');
    await fsp.rename(tmpPath, diskPath);
  } catch {
    await fsp.unlink(tmpPath).catch(() => {});
  }
}

async function fetchFolderFromDriveOnce(
  folderId: string
): Promise<FolderApiPayload> {
  const existing = inFlightFolderRequests.get(folderId);
  if (existing) {
    return existing;
  }

  const job = (async (): Promise<FolderApiPayload> => {
    try {
      const targetUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
      const upstream = await fetch(targetUrl, {
        headers: getDriveFetchHeaders(),
        redirect: 'follow',
        signal: AbortSignal.timeout(12_000),
      });

      if (upstream.status === 404) {
        return {
          ok: false,
          reason: 'not-found',
          message:
            'Yeh Google Drive folder nahi mila ya delete ho chuka hai.',
        };
      }

      const finalUrl = upstream.url || '';
      const html = await upstream.text();

      if (
        upstream.status === 401 ||
        upstream.status === 403 ||
        finalUrl.includes('accounts.google.com') ||
        (html.includes('ServiceLogin') && !html.includes('flip-entry'))
      ) {
        return {
          ok: false,
          reason: 'private',
          message:
            'Yeh Google Drive folder private hai. Google Drive me folder sharing ko "Anyone with the link" (Viewer) karein.',
        };
      }

      const parsed = parseEmbeddedFolderHtml(html, folderId);
      const payload: Extract<FolderApiPayload, { ok: true }> = {
        ok: true,
        folderId,
        folderTitle: parsed.folderTitle,
        items: parsed.items,
        cachedAt: Date.now(),
      };

      memoryFolderCache.set(folderId, {
        expiresAt: Date.now() + FOLDER_CACHE_TTL_MS,
        payload,
      });
      await writeFolderDiskCache(folderId, payload);
      return payload;
    } catch {
      return {
        ok: false,
        reason: 'network-error',
        message: 'Google Drive folder fetch karne me samasya aayi.',
      };
    } finally {
      inFlightFolderRequests.delete(folderId);
    }
  })();

  inFlightFolderRequests.set(folderId, job);
  return job;
}

function buildConfirmedDownloadUrlFromHtml(
  html: string,
  fallbackFileId: string
): string | null {
  // Pattern 1: modern drive.usercontent.google.com/download form
  const formMatch = html.match(
    /<form[^>]*id="download-form"[^>]*action="([^"]+)"[^>]*>([\s\S]*?)<\/form>/i
  );
  if (formMatch) {
    const actionUrl = decodeHtmlEntities(formMatch[1]);
    const formBody = formMatch[2];
    const params = new URLSearchParams();
    const inputRegex =
      /<input[^>]+type="hidden"[^>]*>/gi;
    let inp: RegExpExecArray | null = inputRegex.exec(formBody);
    while (inp !== null) {
      const nameM = inp[0].match(/name="([^"]+)"/i);
      const valM = inp[0].match(/value="([^"]*)"/i);
      if (nameM?.[1]) {
        params.set(nameM[1], decodeHtmlEntities(valM?.[1] || ''));
      }
      inp = inputRegex.exec(formBody);
    }
    if (!params.has('confirm')) {
      params.set('confirm', 't');
    }
    return `${actionUrl}?${params.toString()}`;
  }

  // Pattern 2: confirm=xxxx query token in anchor
  const confirmMatch = html.match(/confirm=([0-9A-Za-z_-]+)/);
  if (confirmMatch?.[1]) {
    return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
      fallbackFileId
    )}&export=download&confirm=${encodeURIComponent(confirmMatch[1])}`;
  }

  return null;
}

function parseFileNameFromDisposition(headerVal: string | null): string | undefined {
  if (!headerVal) return undefined;
  const utf8Match = headerVal.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const quotedMatch = headerVal.match(/filename\s*=\s*"([^"]+)"/i);
  if (quotedMatch?.[1]) return quotedMatch[1].trim();
  const bareMatch = headerVal.match(/filename\s*=\s*([^;]+)/i);
  if (bareMatch?.[1]) return bareMatch[1].trim();
  return undefined;
}

function normalizeMimeFromFileName(
  contentType: string,
  fileName?: string,
  kindHint?: string
): string {
  const cleanType = contentType.split(';')[0].trim().toLowerCase();
  if (
    cleanType &&
    cleanType !== 'application/octet-stream' &&
    cleanType !== 'binary/octet-stream'
  ) {
    return cleanType;
  }

  if (kindHint === 'doc' || kindHint === 'sheet' || kindHint === 'slides') {
    return 'application/pdf';
  }

  const lowerName = (fileName || '').toLowerCase();
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
    return 'image/jpeg';
  }
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.gif')) return 'image/gif';
  if (lowerName.endsWith('.mp4') || lowerName.endsWith('.m4v')) {
    return 'video/mp4';
  }
  if (lowerName.endsWith('.webm')) return 'video/webm';
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.m4a')) return 'audio/mp4';
  if (kindHint === 'pdf') return 'application/pdf';
  if (kindHint === 'video') return 'video/mp4';
  if (kindHint === 'audio') return 'audio/mpeg';
  if (kindHint === 'image') return 'image/jpeg';
  return 'application/octet-stream';
}

function buildUpstreamCandidates(fileId: string, kindHint: string): string[] {
  const id = encodeURIComponent(fileId);
  if (kindHint === 'doc') {
    return [`https://docs.google.com/document/d/${id}/export?format=pdf`];
  }
  if (kindHint === 'sheet') {
    return [`https://docs.google.com/spreadsheets/d/${id}/export?format=pdf`];
  }
  if (kindHint === 'slides') {
    return [`https://docs.google.com/presentation/d/${id}/export?format=pdf`];
  }
  return [
    `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&id=${id}&confirm=t`,
  ];
}

async function streamResponseToCacheFile(
  response: Response,
  binPath: string,
  metaPath: string,
  cacheKey: string,
  fileId: string,
  kindHint: string
): Promise<FileFetchOutcome> {
  const tmpBinPath = `${binPath}.tmp-${process.pid}-${Date.now()}`;
  const tmpMetaPath = `${metaPath}.tmp-${process.pid}-${Date.now()}`;
  const writeStream = fs.createWriteStream(tmpBinPath);
  writeStream.setMaxListeners(50);

  let totalBytes = 0;
  try {
    if (!response.body) {
      throw new Error('empty-body');
    }

    const reader = Readable.fromWeb(
      response.body as unknown as import('node:stream/web').ReadableStream<Uint8Array>
    );

    for await (const chunk of reader) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > MAX_CACHED_FILE_BYTES) {
        throw new Error('file-too-large');
      }
      if (!writeStream.write(buf)) {
        await new Promise<void>((resolve, reject) => {
          writeStream.once('drain', resolve);
          writeStream.once('error', reject);
        });
      }
    }

    await new Promise<void>((resolve, reject) => {
      writeStream.end((err?: Error | null) => {
        if (err) reject(err);
        else resolve();
      });
    });

    if (totalBytes === 0) {
      throw new Error('empty-file');
    }

    const fileName = parseFileNameFromDisposition(
      response.headers.get('content-disposition')
    );
    const contentType = normalizeMimeFromFileName(
      response.headers.get('content-type') || '',
      fileName,
      kindHint
    );

    const meta: CachedFileMeta = {
      cacheKey,
      fileId,
      contentType,
      byteSize: totalBytes,
      fileName,
      cachedAt: Date.now(),
    };

    await fsp.writeFile(tmpMetaPath, JSON.stringify(meta), 'utf8');
    await fsp.rename(tmpBinPath, binPath);
    await fsp.rename(tmpMetaPath, metaPath);

    return {
      ok: true,
      meta,
      binPath,
    };
  } catch (err) {
    writeStream.destroy();
    await fsp.unlink(tmpBinPath).catch(() => {});
    await fsp.unlink(tmpMetaPath).catch(() => {});

    const code = err instanceof Error ? err.message : '';
    if (code === 'file-too-large') {
      return {
        ok: false,
        status: 413,
        reason: 'too-large',
        message: 'File cache size limit se badi hai.',
      };
    }
    return {
      ok: false,
      status: 502,
      reason: 'stream-error',
      message: 'Drive file save karne me samasya aayi.',
    };
  }
}

async function readFileDiskCache(
  cacheKey: string
): Promise<{ meta: CachedFileMeta; binPath: string } | null> {
  const binPath = path.join(FILE_CACHE_DIR, `${cacheKey}.bin`);
  const metaPath = path.join(FILE_CACHE_DIR, `${cacheKey}.json`);
  try {
    const [metaRaw, stat] = await Promise.all([
      fsp.readFile(metaPath, 'utf8'),
      fsp.stat(binPath),
    ]);
    const meta = JSON.parse(metaRaw) as CachedFileMeta;
    if (
      meta &&
      typeof meta.byteSize === 'number' &&
      stat.isFile() &&
      stat.size === meta.byteSize &&
      stat.size > 0
    ) {
      return { meta, binPath };
    }
  } catch {
    // Miss
  }
  return null;
}

async function fetchDriveFileOnce(
  fileId: string,
  kindHint: string,
  forceRefresh: boolean
): Promise<FileFetchOutcome> {
  const isExportKind =
    kindHint === 'doc' || kindHint === 'sheet' || kindHint === 'slides';
  const cacheKey = `${fileId}__${isExportKind ? kindHint : 'raw'}`;

  if (!forceRefresh) {
    const cached = await readFileDiskCache(cacheKey);
    if (cached) {
      return {
        ok: true,
        meta: cached.meta,
        binPath: cached.binPath,
      };
    }
  }

  const existing = inFlightFileRequests.get(cacheKey);
  if (existing) {
    return existing;
  }

  const binPath = path.join(FILE_CACHE_DIR, `${cacheKey}.bin`);
  const metaPath = path.join(FILE_CACHE_DIR, `${cacheKey}.json`);

  const job = (async (): Promise<FileFetchOutcome> => {
    try {
      const candidates = buildUpstreamCandidates(fileId, kindHint);

      for (const candidateUrl of candidates) {
        let res = await fetch(candidateUrl, {
          headers: getDriveFetchHeaders(),
          redirect: 'follow',
          signal: AbortSignal.timeout(60_000),
        });

        const finalUrl = res.url || '';
        const contentType = (res.headers.get('content-type') || '').toLowerCase();

        if (
          res.status === 401 ||
          res.status === 403 ||
          finalUrl.includes('accounts.google.com')
        ) {
          return {
            ok: false,
            status: 403,
            reason: 'private',
            message:
              'File private hai. Google Drive me "Anyone with the link" permission set karein.',
          };
        }

        if (res.status === 404) {
          return {
            ok: false,
            status: 404,
            reason: 'not-found',
            message: 'Drive file nahi mili.',
          };
        }

        // If Drive served virus-scan confirmation HTML instead of file bytes, confirm & retry once
        if (contentType.includes('text/html')) {
          const html = await res.text();
          if (html.includes('ServiceLogin')) {
            return {
              ok: false,
              status: 403,
              reason: 'private',
              message:
                'File private hai. Google Drive me "Anyone with the link" set karein.',
            };
          }
          if (
            /quota exceeded|too many users have viewed/i.test(html)
          ) {
            return {
              ok: false,
              status: 429,
              reason: 'quota',
              message: 'Google Drive download limit temporary cross hui hai.',
            };
          }
          const confirmedUrl = buildConfirmedDownloadUrlFromHtml(html, fileId);
          if (!confirmedUrl) {
            continue;
          }
          res = await fetch(confirmedUrl, {
            headers: getDriveFetchHeaders(),
            redirect: 'follow',
            signal: AbortSignal.timeout(60_000),
          });
          const confirmedType = (
            res.headers.get('content-type') || ''
          ).toLowerCase();
          if (!res.ok || confirmedType.includes('text/html')) {
            continue;
          }
        }

        if (!res.ok) {
          continue;
        }

        return await streamResponseToCacheFile(
          res,
          binPath,
          metaPath,
          cacheKey,
          fileId,
          kindHint
        );
      }

      return {
        ok: false,
        status: 502,
        reason: 'unsupported',
        message: 'Direct file cache download unavailable for this Drive item.',
      };
    } catch {
      return {
        ok: false,
        status: 502,
        reason: 'network-error',
        message: 'Google Drive file download karne me network error aaya.',
      };
    } finally {
      inFlightFileRequests.delete(cacheKey);
    }
  })();

  inFlightFileRequests.set(cacheKey, job);
  return job;
}

function serveCachedDriveFile(
  req: express.Request,
  res: express.Response,
  meta: CachedFileMeta,
  binPath: string
): void {
  const etag = `"${meta.cacheKey}-${meta.byteSize}"`;
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('ETag', etag);
  res.setHeader('Content-Type', meta.contentType);
  if (meta.fileName) {
    const sanitizedFileName = meta.fileName
      .replace(/["\\]/g, '')
      .replace(/[^\x20-\x7E]/g, '_');
    const encodedFileName = encodeURIComponent(meta.fileName);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${sanitizedFileName}"; filename*=UTF-8''${encodedFileName}`
    );
  }

  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return;
  }

  const totalSize = meta.byteSize;
  const rangeHeader = req.headers.range;

  if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader.trim())) {
    const [rawStart, rawEnd] = rangeHeader
      .replace(/^bytes=/i, '')
      .trim()
      .split('-');
    let start = rawStart ? Number.parseInt(rawStart, 10) : 0;
    let end = rawEnd ? Number.parseInt(rawEnd, 10) : totalSize - 1;

    if (!rawStart && rawEnd) {
      // Suffix range: bytes=-500
      const suffixLen = Number.parseInt(rawEnd, 10);
      start = Math.max(0, totalSize - suffixLen);
      end = totalSize - 1;
    }

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start >= totalSize ||
      end < start
    ) {
      res.setHeader('Content-Range', `bytes */${totalSize}`);
      res.status(416).end();
      return;
    }

    end = Math.min(end, totalSize - 1);
    const chunkSize = end - start + 1;

    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
    res.setHeader('Content-Length', String(chunkSize));

    const stream = fs.createReadStream(binPath, { start, end });
    stream.setMaxListeners(50);
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.destroy();
    });
    stream.pipe(res);
    return;
  }

  res.setHeader('Content-Length', String(totalSize));
  const stream = fs.createReadStream(binPath);
  stream.setMaxListeners(50);
  stream.on('error', () => {
    if (!res.headersSent) res.status(500).end();
    else res.destroy();
  });
  stream.pipe(res);
}

function sendJsonMaybeGzipped(
  req: express.Request,
  res: express.Response,
  payload: unknown
): void {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (acceptEncoding.includes('gzip')) {
    const jsonBuf = Buffer.from(JSON.stringify(payload), 'utf8');
    if (jsonBuf.length >= 1024) {
      const compressed = zlib.gzipSync(jsonBuf, { level: 6 });
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', String(compressed.length));
      res.end(compressed);
      return;
    }
  }
  res.json(payload);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // Shared single-fetch Drive Folder endpoint (500 students = 1 upstream Drive request)
  app.get('/api/drive-folder/:folderId', async (req, res) => {
    const folderId = String(req.params.folderId || '').trim();
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(folderId)) {
      res.status(400).json({
        ok: false,
        reason: 'invalid-id',
        message: 'Valid Google Drive folder ID nahi hai.',
      });
      return;
    }

    const forceRefresh = req.query.refresh === '1';

    if (!forceRefresh) {
      const mem = memoryFolderCache.get(folderId);
      if (mem && mem.expiresAt > Date.now()) {
        res.setHeader(
          'Cache-Control',
          'public, max-age=3600, stale-while-revalidate=86400'
        );
        sendJsonMaybeGzipped(req, res, mem.payload);
        return;
      }

      const disk = await readFolderDiskCache(folderId);
      if (disk) {
        memoryFolderCache.set(folderId, {
          expiresAt: Date.now() + FOLDER_CACHE_TTL_MS,
          payload: disk,
        });
        res.setHeader(
          'Cache-Control',
          'public, max-age=3600, stale-while-revalidate=86400'
        );
        sendJsonMaybeGzipped(req, res, disk);
        return;
      }
    }

    const payload = await fetchFolderFromDriveOnce(folderId);
    if (payload.ok && !forceRefresh) {
      res.setHeader(
        'Cache-Control',
        'public, max-age=3600, stale-while-revalidate=86400'
      );
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }
    sendJsonMaybeGzipped(req, res, payload);
  });

  // Shared single-fetch Drive File endpoint (PDFs, Images, Videos, Docs — 500 students = 1 upstream Drive request)
  app.get('/api/drive-file/:fileId', async (req, res) => {
    const fileId = String(req.params.fileId || '').trim();
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(fileId)) {
      res.status(400).json({
        ok: false,
        reason: 'invalid-id',
        message: 'Valid Google Drive file ID nahi hai.',
      });
      return;
    }

    const rawKind = String(req.query.kind || 'file').trim().toLowerCase();
    const forceRefresh = req.query.refresh === '1';

    const outcome = await fetchDriveFileOnce(fileId, rawKind, forceRefresh);
    if (!outcome.ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(outcome.status).json({
        ok: false,
        reason: outcome.reason,
        message: outcome.message,
      });
      return;
    }

    serveCachedDriveFile(req, res, outcome.meta, outcome.binPath);
  });

  const httpServer = http.createServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
