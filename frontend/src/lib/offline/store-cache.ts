import { useAuthStore } from '@/store/auth.store';
import { getOfflineStorage } from './storage';
import { loadSnapshot, saveSnapshot, type CacheName } from './cache';

/**
 * Thin cache helpers for the Zustand stores. They stay generic so the stores
 * keep owning their own types (no store → lib → store import cycle).
 */
export async function saveCachedList<T>(
  name: CacheName,
  items: T[],
): Promise<void> {
  const userId = useAuthStore.getState().user?.id;
  if (!userId) return;

  try {
    await saveSnapshot(getOfflineStorage(), userId, name, items);
  } catch (error) {
    console.warn(`[offline] could not cache ${name}:`, error);
  }
}

export async function loadCachedList<T>(name: CacheName): Promise<T[] | null> {
  const userId = useAuthStore.getState().user?.id;
  if (!userId) return null;

  try {
    const snapshot = await loadSnapshot<T>(getOfflineStorage(), userId, name);
    return snapshot?.items ?? null;
  } catch {
    return null;
  }
}
