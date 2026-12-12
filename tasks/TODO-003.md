+++
id = "TODO-003"
title = "Offline caching and sync"
status = "done"
prio = "P4"
bucket = "Hardening"
area = "Mobile"
agent = "Vileyy"
commit = "d54c4ff"
created = "2026-12-06"
updated = "2026-12-12"
+++
# TODO-003 · Offline caching and sync

## Context

The app is unusable without a network: the API is the only source of truth and Zustand starts empty.
Roadmap item 3 (AGENTS.md §13).

## Acceptance criteria

- [x] **AC-1 —** The last fetched wallets/transactions are persisted locally and shown on cold start
      without network.
- [x] **AC-2 —** Offline-created transactions are queued and replayed once the API is reachable,
      with visible pending state.
- [x] **AC-3 —** Conflicts (server row changed while offline) resolve deterministically and are logged.
- [x] **AC-4 —** Unit tests: queue replay, conflict resolution, cache hydration.

## Notes

- Design may change; this is intentionally captured before implementation.
- Do not start before §13 items 1-2 are settled, unless the user says otherwise.

## Implementation notes

- Cache: `frontend/src/lib/offline/cache.ts` writes JSON snapshots to the cache directory
  (`storage.ts` uses `expo-file-system`, injected so tests stay in-memory). Wallet and
  transaction stores save on every successful fetch and hydrate the last snapshot when a
  cold-start fetch fails without a network.
- Queue: `queue.ts` + `sync.ts` keep a per-user, persisted queue of offline creates. Replay
  runs on startup, on `AppState` → active, and whenever the queue is non-empty after a sync.
- Idempotency: each queued row gets a `clientId`; `Transaction.clientId` plus
  `@@unique([userId, clientId])` makes `POST /transactions` return the existing row on a
  replay, so a retry can never duplicate a transaction.
- Conflicts are deterministic: network/5xx → retry with a 5-attempt cap (row stays visible
  as failed); 4xx → the server wins, the local copy is dropped, and the reason is logged
  with an `[offline]` prefix.
- Pending rows render with a "Chờ đồng bộ" chip and can be deleted before they sync
  (removed from the queue, no API call).
- Out of scope for this pass (documented, not implemented): offline **edits** and
  **deletes** of transactions that already exist on the server, and optimistic wallet
  balance adjustment while a row is pending.
