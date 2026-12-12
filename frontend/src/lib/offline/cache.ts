/**
 * Small JSON snapshot store used by the offline cache and the sync queue.
 * Storage is injected so unit tests never touch the filesystem.
 */
export interface OfflineStorage {
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export type CacheSnapshot<T> = {
  savedAt: string;
  items: T[];
};

export type CacheName = 'wallets' | 'transactions';

export function cacheKey(userId: string, name: CacheName): string {
  return `monevo-cache-${userId}-${name}.json`;
}

export async function saveSnapshot<T>(
  storage: OfflineStorage,
  userId: string,
  name: CacheName,
  items: T[],
  now: Date = new Date(),
): Promise<void> {
  const snapshot: CacheSnapshot<T> = {
    savedAt: now.toISOString(),
    items,
  };
  await storage.write(cacheKey(userId, name), JSON.stringify(snapshot));
}

export async function loadSnapshot<T>(
  storage: OfflineStorage,
  userId: string,
  name: CacheName,
): Promise<CacheSnapshot<T> | null> {
  const raw = await storage.read(cacheKey(userId, name));
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<CacheSnapshot<T>>;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return { savedAt: parsed.savedAt ?? '', items: parsed.items };
  } catch {
    // A corrupt cache must never block startup.
    return null;
  }
}

export async function clearSnapshots(
  storage: OfflineStorage,
  userId: string,
): Promise<void> {
  await Promise.all([
    storage.remove(cacheKey(userId, 'wallets')),
    storage.remove(cacheKey(userId, 'transactions')),
  ]);
}

/** In-memory storage: used by tests and as a safe fallback on web. */
export function createMemoryStorage(): OfflineStorage {
  const data = new Map<string, string>();
  return {
    async read(key) {
      return data.get(key) ?? null;
    },
    async write(key, value) {
      data.set(key, value);
    },
    async remove(key) {
      data.delete(key);
    },
  };
}
