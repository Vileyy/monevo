+++
id = "TODO-021"
title = "Add recurring transactions with auto-generation and pre-due reminders"
status = "done"
prio = "P6"
bucket = "Architecture"
area = "Recurring"
agent = "Vileyy"
commit = "9b8b055"
created = "2026-12-20"
updated = "2026-12-21"
+++
# TODO-021 · Add recurring transactions with auto-generation and pre-due reminders

## Context

`Transaction` and `Reminder` (`backend/prisma/schema.prisma`) cover one-off entries and
monthly bill reminders; there is no recurring schedule concept, so salary, rent and
subscriptions must be re-entered manually every period.

Add recurring transactions: rules that auto-generate transactions on schedule and remind the
user before each occurrence. Per the user's direction (revised): no new bottom-tab/navigation
entry — recurring lives as a section inside the existing Transactions screen that opens a
dedicated pushed screen for management, keeping a polished, deliberate UI. Nothing has been
implemented yet; this task only captures the aligned scope.

## Acceptance criteria

- [x] **AC-1 —** Additive Prisma model + migration for a recurring rule owned by a user (wallet, category, type `INCOME`/`EXPENSE`, amount, optional note, frequency/interval, start and next occurrence date, active/paused, reminder lead days); JWT-guarded CRUD endpoints validate wallet/category ownership and input (amount > 0, valid frequency, valid dates), and deleting a wallet or category handles its rules safely without orphans or 500s.
- [x] **AC-2 —** Due occurrences are generated as real transactions automatically on schedule (Nest scheduled job and/or due-processing on read) exactly once per occurrence, including catch-up after downtime (bounded) and month-end/leap-year dates; re-running the job or replaying an offline `clientId` never duplicates a transaction; paused/inactive rules generate nothing and wallet balance stays consistent.
- [x] **AC-3 —** A pre-due reminder fires once per occurrence at the configured lead time (default 1 day) through the existing notification flow, localized in `vi`/`en`, and respects notification permissions; if notifications are denied, transaction generation still works.
- [x] **AC-4 —** The app ships a recurring section on the existing Transactions screen (no new bottom-tab or navigation entry) that opens a pushed management screen for list/create/edit/pause/resume/delete, matching the design tokens with loading/empty/error/disabled states, accessible labels, ≥44px targets and `vi`/`en` strings; unit tests cover schedule math (month-end, leap year, catch-up, idempotency), ownership validation and reminder-once logic; `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`, `bun run todo check` are clean.

## Notes

- New work, not yet implemented (alignment only).
- Keep the migration additive/backward-compatible; dedupe occurrences with a unique key (e.g. rule id + occurrence date) so retries and offline replays cannot duplicate rows.
- UI work must follow the mandatory frontend-design guidance and existing design tokens.
