+++
id = "TODO-001"
title = "Export transactions to CSV"
status = "done"
prio = "P6"
bucket = "Architecture"
area = "Insights"
agent = "Vileyy"
commit = "e276616"
created = "2026-12-06"
updated = "2026-12-11"
+++
# TODO-001 · Export transactions to CSV

## Context

The app can record transactions but there is no way to take the data out. Users asking for
bookkeeping/backup currently have to screenshot. This is the first item of the post-core-loop
roadmap (AGENTS.md §13).

## Acceptance criteria

- [ ] **AC-1 —** Backend exposes an authenticated export endpoint that streams the current user's
      transactions with wallet, category, amount, currency, date and note.
- [ ] **AC-2 —** The app has an "Export" action (settings or insights) that writes/shares a CSV file.
- [ ] **AC-3 —** Export respects the active date range / filters and never leaks another user's rows.
- [ ] **AC-4 —** Unit tests: service-level export test (backend) and formatter test (frontend).

## Notes

- CSV only for the first slice; Excel can follow.
- Mind the Play "Data safety" declaration — exporting user data does not change the declaration,
  but the copy must make clear the file leaves the app under the user's control.
