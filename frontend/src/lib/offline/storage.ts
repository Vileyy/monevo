import type { OfflineStorage } from './cache';
import { createMemoryStorage } from './cache';

/**
 * Files live in the cache directory: they are re-fetchable data, not secrets,
 * and can be evicted by the OS without corrupting the session.
 *
 * `expo-file-system` is imported lazily so Jest (and any environment without
 * the native module) can import this module safely.
 */
export const fileStorage: OfflineStorage = {
  async read(key) {
    const { File, Paths } = await import('expo-file-system');
    const file = new File(Paths.cache, key);
    if (!file.exists) return null;
    return file.text();
  },

  async write(key, value) {
    const { File, Paths } = await import('expo-file-system');
    const file = new File(Paths.cache, key);
    if (file.exists) file.delete();
    file.create();
    file.write(value);
  },

  async remove(key) {
    const { File, Paths } = await import('expo-file-system');
    const file = new File(Paths.cache, key);
    if (file.exists) file.delete();
  },
};

let activeStorage: OfflineStorage = fileStorage;

export function setOfflineStorage(storage: OfflineStorage): void {
  activeStorage = storage;
}

export function getOfflineStorage(): OfflineStorage {
  return activeStorage;
}

/** Test helper: swap the real file store for an ephemeral one. */
export function useMemoryOfflineStorage(): OfflineStorage {
  const memory = createMemoryStorage();
  setOfflineStorage(memory);
  return memory;
}
