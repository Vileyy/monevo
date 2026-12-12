import type { CreateTransactionBody } from '@/types/api';

/** Give up (and surface the row as failed) after this many attempts. */
export const OFFLINE_QUEUE_MAX_ATTEMPTS = 5;

export type OfflineQueueStatus = 'pending' | 'failed';

export type QueuedTransaction = {
  clientId: string;
  payload: CreateTransactionBody;
  queuedAt: string;
  attempts: number;
  lastError?: string;
  status: OfflineQueueStatus;
};

export type TransactionLookup = {
  wallet?: { id: string; name: string; type: string };
  category?: { id: string; name: string; icon: string | null };
};

export type OfflineTransactionRow = {
  id: string;
  amount: number;
  type: string;
  note: string | null;
  date: string;
  walletId: string;
  categoryId: string;
  wallet?: { id: string; name: string; type: string };
  category?: { id: string; name: string; icon: string | null };
  clientId: string;
  pending: true;
};

/**
 * Stable id for an offline row. It doubles as the server-side idempotency key,
 * so replaying the queue can never create the same transaction twice.
 */
export function newClientId(
  now: number = Date.now(),
  random: number = Math.random(),
): string {
  const suffix = Math.floor(random * 1e9).toString(36);
  return `offline-${now.toString(36)}-${suffix}`;
}

export function enqueueTransaction(
  queue: QueuedTransaction[],
  payload: CreateTransactionBody,
  options: { clientId?: string; now?: number } = {},
): QueuedTransaction[] {
  const clientId = options.clientId ?? newClientId(options.now);
  if (queue.some((item) => item.clientId === clientId)) return queue;

  return [
    ...queue,
    {
      clientId,
      payload,
      queuedAt: new Date(options.now ?? Date.now()).toISOString(),
      attempts: 0,
      status: 'pending',
    },
  ];
}

export function removeFromQueue(
  queue: QueuedTransaction[],
  clientId: string,
): QueuedTransaction[] {
  return queue.filter((item) => item.clientId !== clientId);
}

export function pendingQueue(queue: QueuedTransaction[]): QueuedTransaction[] {
  return queue.filter((item) => item.status === 'pending');
}

function errorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.length > 0) return message;
  }
  return 'unknown error';
}

/**
 * Network hiccups and server faults are worth retrying; a 4xx answer means the
 * server will never accept this payload (invalid wallet, category deleted,
 * validation), so the local copy loses and is dropped — deterministically.
 */
export function isRetryableFailure(error: unknown): boolean {
  const status = (error as { response?: { status?: number } } | null)?.response
    ?.status;

  if (status === undefined) return true; // no response: offline/timeout
  if (status === 408 || status === 429) return true;
  return status >= 500;
}

export type ReplayStep =
  | { kind: 'synced'; item: QueuedTransaction; transaction: unknown }
  | { kind: 'retry'; item: QueuedTransaction; error: string }
  | { kind: 'dropped'; item: QueuedTransaction; reason: string };

export type ReplayHandlers = {
  create: (
    payload: CreateTransactionBody & { clientId: string },
  ) => Promise<unknown>;
  log?: (message: string) => void;
};

export type ReplayResult = {
  queue: QueuedTransaction[];
  steps: ReplayStep[];
  synced: number;
};

/**
 * Replays queued transactions oldest-first. The first retryable failure stops
 * the pass (the network is probably down again) and keeps the rest for later.
 */
export async function replayQueue(
  queue: QueuedTransaction[],
  handlers: ReplayHandlers,
  options: { maxAttempts?: number } = {},
): Promise<ReplayResult> {
  const maxAttempts = options.maxAttempts ?? OFFLINE_QUEUE_MAX_ATTEMPTS;
  const log = handlers.log ?? (() => {});
  let remaining = [...queue];
  const steps: ReplayStep[] = [];
  let synced = 0;

  for (const item of queue) {
    if (item.status === 'failed') {
      log(
        `[offline] skipping ${item.clientId}: gave up after ${item.attempts} attempts`,
      );
      continue;
    }

    try {
      const transaction = await handlers.create({
        ...item.payload,
        clientId: item.clientId,
      });
      remaining = removeFromQueue(remaining, item.clientId);
      synced += 1;
      steps.push({ kind: 'synced', item, transaction });
      log(`[offline] synced ${item.clientId}`);
    } catch (error) {
      const message = errorMessage(error);

      if (isRetryableFailure(error)) {
        const attempts = item.attempts + 1;
        const gaveUp = attempts >= maxAttempts;
        remaining = remaining.map((entry) =>
          entry.clientId === item.clientId
            ? {
                ...entry,
                attempts,
                lastError: message,
                status: gaveUp ? 'failed' : 'pending',
              }
            : entry,
        );
        steps.push(
          gaveUp
            ? {
                kind: 'dropped',
                item: { ...item, attempts, lastError: message },
                reason: `gave up after ${attempts} attempts: ${message}`,
              }
            : {
                kind: 'retry',
                item: { ...item, attempts, lastError: message },
                error: message,
              },
        );
        log(
          `[offline] retry ${item.clientId} (${attempts}/${maxAttempts}): ${message}`,
        );
        if (!gaveUp) break; // network is still down; keep the rest queued
        continue;
      }

      // Server rejected it: the server state wins and the local copy goes away.
      remaining = removeFromQueue(remaining, item.clientId);
      steps.push({
        kind: 'dropped',
        item,
        reason: `rejected by the server: ${message}`,
      });
      log(`[offline] dropped ${item.clientId}: ${message}`);
    }
  }

  return { queue: remaining, steps, synced };
}

/** Optimistic row rendered while a queued transaction has not synced yet. */
export function toOfflineTransactionRow(
  item: QueuedTransaction,
  lookup: TransactionLookup = {},
): OfflineTransactionRow {
  return {
    id: `offline:${item.clientId}`,
    amount: item.payload.amount,
    type: item.payload.type,
    note: item.payload.note ?? null,
    date: item.payload.date ?? item.queuedAt,
    walletId: item.payload.walletId,
    categoryId: item.payload.categoryId,
    wallet: lookup.wallet,
    category: lookup.category,
    clientId: item.clientId,
    pending: true,
  };
}
