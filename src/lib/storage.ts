/**
 * Persistence: IndexedDB key/value store with localStorage fallback, then
 * in-memory (tests / privacy modes). Corrupted data never throws — reads
 * return the fallback.
 */
export const KEYS = {
  draftProgress: 'draftProgress',
  draftHistory: 'draftHistory',
  savedSquads: 'savedSquads',
  prefs: 'prefs',
  challengeRecords: 'challengeRecords',
  customEditions: 'customEditions',
} as const;

export function serialize(value: unknown): string {
  return JSON.stringify(value);
}

export function deserialize<T>(raw: string | null | undefined, fallback: T): T {
  if (raw == null) return fallback;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed == null ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

const DB_NAME = 'ultimate-fc';
const STORE = 'kv';
const PREFIX = 'ufc:';
const memory = new Map<string, string>();

function idb(): Promise<IDBDatabase> | null {
  if (typeof indexedDB === 'undefined') return null;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbOp<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const dbPromise = idb();
  if (!dbPromise) return undefined;
  const db = await dbPromise;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function storageGet<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await idbOp<string>('readonly', (s) => s.get(key) as IDBRequest<string>);
    if (raw !== undefined) return deserialize(raw, fallback);
  } catch { /* fall through */ }
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw !== null) return deserialize(raw, fallback);
    }
  } catch { /* fall through */ }
  return deserialize(memory.get(key), fallback);
}

export async function storageSet(key: string, value: unknown): Promise<void> {
  const raw = serialize(value);
  memory.set(key, raw);
  try { await idbOp('readwrite', (s) => s.put(raw, key)); return; } catch { /* fallback */ }
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PREFIX + key, raw);
  } catch { /* in-memory copy already kept */ }
}

export async function storageRemove(key: string): Promise<void> {
  memory.delete(key);
  try { await idbOp('readwrite', (s) => s.delete(key)); } catch { /* ignore */ }
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(PREFIX + key);
  } catch { /* ignore */ }
}

export async function storageClearAll(): Promise<void> {
  for (const key of Object.values(KEYS)) await storageRemove(key);
}
