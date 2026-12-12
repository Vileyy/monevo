import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/auth.store';
import { getOfflineStorage } from './storage';
import {
  enqueueTransaction,
  removeFromQueue,
  replayQueue,
  type QueuedTransaction,
} from './queue';
import type { CreateTransactionBody } from '@/types/api';

const queueKey = (userId: string) => `monevo-offline-queue-${userId}.json`;

let queue: QueuedTransaction[] = [];
let activeUserId: string | null = null;
let hydrating: Promise<void> | null = null;
let flushing: Promise<number> | null = null;

function currentUserId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
}

/** Loads the persisted queue for the signed-in user (idempotent). */
export async function hydrateOfflineQueue(): Promise<void> {
  const userId = currentUserId();
  if (!userId) return;
  if (activeUserId === userId && queue.length > 0) return;
  if (hydrating) return hydrating;

  hydrating = (async () => {
    let parsed: unknown = null;
    try {
      const raw = await getOfflineStorage().read(queueKey(userId));
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      // A corrupt queue must never block startup; it is dropped below.
      parsed = null;
    }

    queue = Array.isArray(parsed) ? (parsed as QueuedTransaction[]) : [];
    activeUserId = userId;
  })();

  try {
    await hydrating;
  } finally {
    hydrating = null;
  }
}

export function getQueuedTransactions(): QueuedTransaction[] {
  return queue;
}

async function persistQueue(): Promise<void> {
  const userId = activeUserId ?? currentUserId();
  if (!userId) return;
  try {
    await getOfflineStorage().write(queueKey(userId), JSON.stringify(queue));
  } catch (error) {
    console.warn('[offline] could not persist the queue:', error);
  }
}

/** Queues a transaction the API could not accept because the device is offline. */
export async function enqueueOfflineTransaction(
  payload: CreateTransactionBody,
): Promise<QueuedTransaction> {
  await hydrateOfflineQueue();
  if (!activeUserId) activeUserId = currentUserId();

  queue = enqueueTransaction(queue, payload);
  const item = queue[queue.length - 1];
  await persistQueue();
  return item;
}

/** Removes a still-queued transaction (the user deleted the optimistic row). */
export async function discardQueuedTransaction(
  clientId: string,
): Promise<void> {
  queue = removeFromQueue(queue, clientId);
  await persistQueue();
}

/**
 * Pushes queued rows to the API oldest-first. Returns how many synced so the
 * caller can refresh wallets/transactions. Safe to call concurrently.
 */
export async function flushOfflineQueue(): Promise<number> {
  if (flushing) return flushing;

  flushing = (async () => {
    await hydrateOfflineQueue();
    if (queue.length === 0) return 0;

    const result = await replayQueue(queue, {
      create: async (payload) =>
        (await apiClient.post('/transactions', payload)).data,
      log: (message) => console.warn(message),
    });

    queue = result.queue;
    await persistQueue();
    return result.synced;
  })()
    .catch((error) => {
      console.warn('[offline] replay failed:', error);
      return 0;
    })
    .finally(() => {
      flushing = null;
    });

  return flushing;
}

/** Signing out must not leak another account's queue. */
export function resetOfflineQueue(): void {
  queue = [];
  activeUserId = null;
  hydrating = null;
  flushing = null;
}
