import type { TextbookDocument } from '../data/hinglishTextbookContent';

const DB_NAME = 'bhartea_textbooks_offline_db';
const STORE_NAME = 'offline_textbooks';
const DB_VERSION = 1;
const FALLBACK_META_KEY = 'bhartea_offline_textbook_keys_v1';

export interface OfflineTextbookRecord {
  key: string;
  savedAt: string;
  document: TextbookDocument;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open DB'));
  });
}

function readFallbackKeys(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(FALLBACK_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeFallbackKeys(map: Record<string, string>): void {
  try {
    window.localStorage.setItem(FALLBACK_META_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Saves textbook data strictly INSIDE app-private IndexedDB/localStorage.
 * Never exports a file to the device Gallery or Downloads folder.
 */
export async function saveTextbookOffline(
  key: string,
  doc: TextbookDocument
): Promise<OfflineTextbookRecord> {
  const record: OfflineTextbookRecord = {
    key,
    savedAt: new Date().toISOString(),
    document: doc,
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to save offline textbook'));
    });
    db.close();
  } catch {
    try {
      window.localStorage.setItem(`tb_offline_${key}`, JSON.stringify(record));
    } catch {
      // Ignore fallback quota failures
    }
  }

  const keys = readFallbackKeys();
  keys[key] = record.savedAt;
  writeFallbackKeys(keys);

  return record;
}

export async function getOfflineTextbook(
  key: string
): Promise<OfflineTextbookRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<OfflineTextbookRecord | null>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () =>
          resolve((req.result as OfflineTextbookRecord) || null);
        req.onerror = () =>
          reject(req.error ?? new Error('Failed to read offline textbook'));
      }
    );
    db.close();
    if (record) return record;
  } catch {
    // Fall through to localStorage fallback
  }

  try {
    const raw = window.localStorage.getItem(`tb_offline_${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineTextbookRecord;
  } catch {
    return null;
  }
}

export async function removeOfflineTextbook(key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Failed to remove offline textbook'));
    });
    db.close();
  } catch {
    // Ignore DB errors
  }

  try {
    window.localStorage.removeItem(`tb_offline_${key}`);
  } catch {
    // Ignore
  }

  const keys = readFallbackKeys();
  delete keys[key];
  writeFallbackKeys(keys);
}

export function isTextbookMarkedOffline(key: string): boolean {
  const keys = readFallbackKeys();
  return Boolean(keys[key]);
}
