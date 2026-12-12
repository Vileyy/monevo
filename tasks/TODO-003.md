+++
id = "TODO-003"
title = "Offline caching and sync"
status = "wip"
prio = "P4"
bucket = "Hardening"
area = "Mobile"
agent = "Vileyy"
commit = "WIP"
created = "2026-12-06"
updated = "2026-12-12"
+++
# TODO-003 · Offline caching and sync

## Context

The app is unusable without a network: the API is the only source of truth and Zustand starts empty.
Roadmap item 3 (AGENTS.md §13).

## Acceptance criteria

- [ ] **AC-1 —** The last fetched wallets/transactions are persisted locally and shown on cold start
      without network.
- [ ] **AC-2 —** Offline-created transactions are queued and replayed once the API is reachable,
      with visible pending state.
- [ ] **AC-3 —** Conflicts (server row changed while offline) resolve deterministically and are logged.
- [ ] **AC-4 —** Unit tests: queue replay, conflict resolution, cache hydration.

## Notes

- Design may change; this is intentionally captured before implementation.
- Do not start before §13 items 1-2 are settled, unless the user says otherwise.
