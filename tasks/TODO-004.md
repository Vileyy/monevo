+++
id = "TODO-004"
title = "Polish Transaction Details sheet UI"
status = "done"
prio = "P5"
bucket = "Cleanup"
area = "Transactions"
agent = "Vileyy"
commit = "cb833af"
created = "2026-12-07"
updated = "2026-12-07"
+++
# TODO-004 · Polish Transaction Details sheet UI

## Context

`frontend/src/features/transactions/components/TransactionDetailModal.tsx` is the
"Transaction Details" sheet opened from the transaction list. It works, but the layout reads as
unfinished and wastes vertical space on tall content:

- Hero block: the category icon, the `+6.230.000 ₫` amount and the `Income` / `Expense` badge are
  three stacked, differently-aligned elements — the badge sits at the left edge while the amount is
  centered, so the block has no clear axis.
- Details card: every row is a full-width left-aligned `LABEL` + value pair with a divider between
  rows, which makes 4 short values feel like a long form and pushes the delete button below the
  fold on small devices.
- The date row renders a long string ("Monday, December 7, 2026 at 8:58 AM") that wraps to two
  lines and breaks the row rhythm.
- The delete button is a saturated full-width red bar directly under the card: it visually competes
  with the amount and is the strongest element on the screen for a rare, destructive action.

This is the first item of a UI-polish series; only this screen is in scope.

## Acceptance criteria

- [ ] **AC-1 —** Hero block has one vertical axis: icon, amount and type badge are centered and
      evenly spaced; the badge is no longer left-aligned.
- [ ] **AC-2 —** Details card uses a compact label→value layout (label and value share a row, or
      secondary-value styling) so all four fields — category, account, date/time, note — fit without
      feeling like a form, and the date/time renders on one line at the default system font scale.
- [ ] **AC-3 —** Delete action is visually subordinate to the amount (e.g. ghost/text danger style
      or separated footer) while remaining unambiguous and reachable with the thumb.
- [ ] **AC-4 —** Layout holds on a 360×640 screen with the largest supported font scale (no clipped
      amount, no overlapping rows, no horizontal scroll) and respects `useSafeAreaInsets` at the
      bottom of the sheet.
- [ ] **AC-5 —** All strings still come from `useTranslation()` (`transactions.detail.*`), light/dark
      theme tokens from `@/theme`, and the existing unit tests for the modal (if any) are updated or
      extended to cover the rendered labels.

## Notes

- File: `frontend/src/features/transactions/components/TransactionDetailModal.tsx`.
- Before touching styles, follow `frontend/AGENTS.md`: read the frontend-design skill and the Expo
  SDK 57 docs; keep the app's existing palette/typography tokens instead of introducing a new one.
- Take a before/after screenshot on a real device or emulator and attach it to the PR.
