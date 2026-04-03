/**
 * Papel de parede por quadro:
 * - Gradientes (`css:...`) ficam no localStorage (poucos bytes).
 * - Imagens ficam no IndexedDB (localStorage ~5MB/origem estoura com data URLs).
 */

const LS_PREFIX = 'japdaily-board-wallpaper:';

export function boardWallpaperStorageKey(boardId: string): string {
  return `${LS_PREFIX}${boardId}`;
}

const DB_NAME = 'japdaily-board-wallpapers';
const DB_VERSION = 1;
const STORE = 'wallpapers';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error ?? new Error('indexedDB open'));
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
  });
}

async function idbGet(boardId: string): Promise<string | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const r = tx.objectStore(STORE).get(boardId);
    r.onsuccess = () => resolve(typeof r.result === 'string' ? r.result : null);
    r.onerror = () => reject(r.error);
  });
}

async function idbPut(boardId: string, dataUrl: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(dataUrl, boardId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(boardId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(boardId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Lê gradiente do LS ou imagem do IDB; migra data URL antiga do LS → IDB. */
export async function getBoardWallpaper(boardId: string): Promise<string | null> {
  const key = boardWallpaperStorageKey(boardId);
  try {
    const fromLs = localStorage.getItem(key);
    if (fromLs?.startsWith('css:')) return fromLs;

    /** Migração: imagem antiga só em localStorage (data URL) → IndexedDB. */
    if (fromLs?.startsWith('data:image')) {
      if (typeof indexedDB !== 'undefined') {
        try {
          await idbPut(boardId, fromLs);
          localStorage.removeItem(key);
        } catch {
          /* mantém em LS abaixo */
        }
      }
      return fromLs;
    }
  } catch {
    /* ignore */
  }

  if (typeof indexedDB === 'undefined') return null;

  try {
    return await idbGet(boardId);
  } catch {
    return null;
  }
}

export async function setBoardWallpaper(boardId: string, value: string | null): Promise<void> {
  const key = boardWallpaperStorageKey(boardId);

  if (value == null) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    if (typeof indexedDB !== 'undefined') {
      await idbDelete(boardId);
    }
    return;
  }

  if (value.startsWith('css:')) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      throw e;
    }
    if (typeof indexedDB !== 'undefined') {
      await idbDelete(boardId);
    }
    return;
  }

  if (typeof indexedDB === 'undefined') {
    localStorage.setItem(key, value);
    return;
  }

  await idbPut(boardId, value);
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
