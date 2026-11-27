import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../config/assets';

const DB_NAME = 'pradeshik_khabar_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_files';

export const IDB_MEDIA_PREFIX = 'idb://';

const objectUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<string> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(blob, id);

    tx.oncomplete = () => {
      const existing = objectUrlCache.get(id);
      if (existing) {
        URL.revokeObjectURL(existing);
      }
      const nextUrl = URL.createObjectURL(blob);
      objectUrlCache.set(id, nextUrl);
      resolve(`${IDB_MEDIA_PREFIX}${id}`);
    };
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save media file.'));
  });
}

export async function getMediaBlobUrl(reference: string): Promise<string | null> {
  if (!reference.startsWith(IDB_MEDIA_PREFIX)) {
    return resolveAssetUrl(reference);
  }

  const id = reference.slice(IDB_MEDIA_PREFIX.length);
  if (!id) return null;

  const cached = objectUrlCache.get(id);
  if (cached) {
    return cached;
  }

  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });

    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(id, url);
    return url;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors if IndexedDB is unavailable
  }
}

export async function clearAllMediaBlobs(): Promise<void> {
  for (const url of objectUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  objectUrlCache.clear();

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Resolves either a standard image path/URL or a local IndexedDB reference
 * (`idb://...`) into a displayable browser URL.
 */
export function useResolvedMediaUrl(src: string | undefined): string {
  const [resolved, setResolved] = useState<string>(() => {
    if (!src) return '';
    if (!src.startsWith(IDB_MEDIA_PREFIX)) return resolveAssetUrl(src);
    const id = src.slice(IDB_MEDIA_PREFIX.length);
    return objectUrlCache.get(id) ?? '';
  });

  useEffect(() => {
    let active = true;
    if (!src) {
      setResolved('');
      return;
    }
    if (!src.startsWith(IDB_MEDIA_PREFIX)) {
      setResolved(resolveAssetUrl(src));
      return;
    }

    getMediaBlobUrl(src).then((url) => {
      if (active) {
        setResolved(url ?? '');
      }
    });

    return () => {
      active = false;
    };
  }, [src]);

  return resolved;
}
