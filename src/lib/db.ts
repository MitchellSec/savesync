// IndexedDB storage for the browser build of SaveSync.
// Stores: games (keyPath id), backups (keyPath id), preferences (out-of-line keys).

export const DB_NAME = 'savesync';
const DB_VERSION = 2;

export type StoreName = 'games' | 'backups' | 'preferences';

export interface StoredGame {
  id: string;
  name: string;
  saveRoot: string | null;
  cover?: Blob;
  catalogId?: string;
  /** Last local change to the cover or retention limit (ms); used by cloud sync. */
  changedAt?: number;
  /** Linked save folder (File System Access API), when the browser supports it. */
  directory?: FileSystemDirectoryHandle;
}

export type Game = Omit<StoredGame, 'directory'>;

export interface BackupMeta {
  id: string;
  gameId: string;
  gameName: string;
  createdAt: number;
  fileCount: number;
  size: number;
  storedSize: number;
  fileName?: string;
  trashed?: boolean;
  /** Last time the copy moved to or from the trash (ms); used by cloud sync. */
  changedAt?: number;
  /** Set by the desktop build when old copies could not be trashed. */
  retentionPending?: boolean;
}

export interface StoredBackup extends BackupMeta {
  archive: Blob;
  checksum: string;
}

// Each account gets its own local database, so a game saved under one account never reaches another
// account that later signs in on the same browser. Without an account the app uses DB_NAME.
let activeDb = DB_NAME;

export function accountDbName(userId: string | undefined): string {
  return userId ? `${DB_NAME}:${userId}` : DB_NAME;
}

/** Points every later read and write at this account's local database (or the no-account one). */
export function setActiveAccount(userId: string | undefined): void {
  activeDb = accountDbName(userId);
}

function openDb(name = activeDb): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, DB_VERSION);
    request.onupgradeneeded = (event) => {
      if (event.oldVersion === 0) {
        request.result.createObjectStore('games', { keyPath: 'id' });
        request.result.createObjectStore('preferences');
      }
      request.result.createObjectStore('backups', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Runs one request against a single store and resolves with its result once the transaction completes. */
export async function withStore<T>(
  store: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const request = run(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error ?? 'storage-unavailable');
    });
  } finally {
    db.close();
  }
}

/** Runs an async callback inside one transaction spanning all stores. */
export async function withTransaction<T>(
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction) => Promise<T>,
): Promise<T> {
  const db = await openDb();
  try {
    const tx = db.transaction(['games', 'backups', 'preferences'], mode);
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? 'storage-unavailable');
    });
    const work = Promise.resolve().then(() => run(tx));
    try {
      return (await Promise.all([work, done]))[0];
    } catch (error) {
      try {
        tx.abort();
      } catch {
        /* already finished */
      }
      throw error;
    }
  } finally {
    db.close();
  }
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readAll<T>(name: string, store: 'games' | 'backups'): Promise<T[]> {
  const db = await openDb(name);
  try {
    return await requestToPromise(db.transaction(store, 'readonly').objectStore(store).getAll() as IDBRequest<T[]>);
  } finally {
    db.close();
  }
}

/** Number of games saved in this browser without an account (the library from before signing in). */
export async function countNoAccountGames(): Promise<number> {
  return (await readAll<StoredGame>(DB_NAME, 'games')).length;
}

/**
 * Moves the no-account library of this browser into the signed-in account's local database.
 * Only runs when the player asks for it; cloud sync then uploads it to that account.
 */
export async function moveNoAccountLibraryTo(userId: string): Promise<number> {
  const target = accountDbName(userId);
  if (target === DB_NAME) return 0;
  const [games, backups] = await Promise.all([readAll<StoredGame>(DB_NAME, 'games'), readAll<StoredBackup>(DB_NAME, 'backups')]);
  if (!games.length && !backups.length) return 0;

  const now = Date.now();
  const into = await openDb(target);
  try {
    const tx = into.transaction(['games', 'backups'], 'readwrite');
    for (const game of games) tx.objectStore('games').put({ ...game, changedAt: game.changedAt ?? now });
    for (const backup of backups) tx.objectStore('backups').put(backup);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? 'storage-unavailable');
    });
  } finally {
    into.close();
  }

  const from = await openDb(DB_NAME);
  try {
    const tx = from.transaction(['games', 'backups'], 'readwrite');
    tx.objectStore('games').clear();
    tx.objectStore('backups').clear();
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? 'storage-unavailable');
    });
  } finally {
    from.close();
  }
  return games.length;
}
