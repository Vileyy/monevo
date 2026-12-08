+++
id = "TODO-005"
title = "Replace native Alert dialogs with a themed confirm dialog"
status = "done"
prio = "P5"
bucket = "Cleanup"
area = "Mobile"
agent = "Vileyy"
commit = "74e3207"
created = "2026-12-07"
updated = "2026-12-08"
+++
# TODO-005 · Replace native Alert dialogs with a themed confirm dialog

## Context

Confirmations and errors in the app use `Alert.alert` from `react-native` — the OS dialog, not a
component from the design system. There are **48 call sites** under `frontend/src` (e.g.
`frontend/src/features/transactions/components/TransactionDetailModal.tsx` for
`transactions.detail.deleteTitle`). Play testers flagged it as dated: on Android the Material dialog
does not match the app's teal/white bottom-sheet language, the copy wraps awkwardly, and the
"Cancel / DELETE" buttons sit in a system row that ignores our typography and safe-area handling.

Two things exist today:

- `frontend/src/components/ui/Modal.tsx` — the app's own themed bottom sheet (handle, header, close
  button, scroll body, safe-area aware).
- No dialog/modal library: `package.json` has no `react-native-modal`, `@gorhom/bottom-sheet`,
  `react-native-paper` or similar. Already installed and usable as peers: `react-native-reanimated`
  4.5.1, `react-native-gesture-handler` 2.32, `react-native-worklets`.

The ask is a **lightweight, good-looking** confirmation UI instead of the native alert, shared by
every destructive/confirm flow, without bloating the bundle.

## Decision (AC-1) — option (a), zero-dependency `ConfirmDialog`

Chosen: **(a) a `ConfirmDialog` built on the app's own theme tokens and `Button`**, mounted locally
by a `useConfirm()` hook. No new runtime dependency.

- **Bundle cost:** 0 kB. `@gorhom/bottom-sheet` (b) adds ~40–60 kB of JS plus a second
  animation/gesture layer over reanimated, and `react-native-modal` (c) adds another modal
  implementation (13.x) on top of RN's own `Modal`. Neither buys anything the app does not already
  have: `Button`, `colors`, `typography`, `shadows` and RN `Modal` are shipped today.
- **Why local mounting instead of a root provider:** a root-level `Modal` cannot reliably be
  presented while another RN `Modal` (the transaction detail sheet, the wallet form) is already
  presented on iOS. Rendering the dialog from the hook inside the screen that owns the action keeps
  the dialog above the sheet it belongs to, and it disappears with its screen.
- **Look:** compact card centred over a dimmed `colors.backdrop` (max width 360, `radius.xxl`,
  surface + `shadows.lg`), with cancel and destructive confirm sharing the bottom row so both stay
  reachable with the thumb. `react-native-test-renderer` was added as a **dev-only**
  dependency so the component and hook can be unit tested (release bundle unaffected).

## Acceptance criteria

- [x] **AC-1 —** Decision recorded first: pick between (a) a zero-dependency `ConfirmDialog` built on
      the existing `components/ui/Modal` + `Button`, (b) `@gorhom/bottom-sheet` (peer deps already
      installed), or (c) `react-native-modal` (stable 13.x; 14.x is RC). Write the choice and the
      bundle-cost reasoning in this task before coding.
- [x] **AC-2 —** One shared API (`useConfirm()` hook or `<ConfirmDialog>` component) renders title,
      message, cancel and confirm labels, a `destructive` variant, loading state while the async
      action runs, and cannot double-submit.
- [x] **AC-3 —** All strings stay in `useTranslation()` (existing `common.*` / `<feature>.detail.*`
      keys; add keys to **both** `en` and `vi` if new ones are needed) and all colors/typography come
      from `@/theme`.
- [x] **AC-4 —** At least every destructive confirmation (`delete transaction`, `delete budget`,
      `delete wallet`, `delete reminder`, logout/reset session) is migrated; the remaining
      error-only `Alert.alert` call sites are listed as follow-up, not silently dropped.
- [x] **AC-5 —** Accessibility: the dialog traps focus, has an accessible label per button, backdrop
      tap and Android back both cancel, and the confirm action is reachable with the thumb.
- [x] **AC-6 —** Unit tests for the shared component/hook (labels, destructive variant, async
      in-flight state, cancel path) and an updated test for at least one migrated screen.

## Implementation notes

- Shared UI: `frontend/src/components/ui/ConfirmDialog.tsx` (centred card, title, message, labels,
  destructive variant, loading spinner, backdrop/back cancel, `accessibilityViewIsModal` focus
  trap) and
  `frontend/src/hooks/use-confirm.tsx` (`{ confirm, confirmDialog }`, one dialog at a time, sync
  double-submit guard, `onError`).
- Hanging actions: if the async action does not settle within `timeoutMs` (default 15s, `0`
  disables), the spinner stays but cancel/backdrop become active again. The request keeps running;
  its late result is ignored (run ids), so it cannot close a newer dialog.

Migrated call sites (7): delete transaction, delete budget, delete wallet, delete reminder, mark
reminder as paid, sign out, delete account.

Tests: `test/components/ConfirmDialog.test.tsx`, `test/hooks/use-confirm.test.tsx`,
`test/features/wallet-delete-confirm.test.tsx` (migrated screen: confirm appears, cancel does not
delete, confirm deletes once and closes).

### Follow-up — 42 `Alert.alert` call sites left (all informative, no confirmation)

Deliberately out of scope; each is a validation/info/error dialog, not a destructive confirm:

- `app/add-transaction.tsx` — 7 (invalid amount / limit / insufficient funds)
- `features/transactions/components/QuickTransactionModal.tsx` — 6 (same validation errors)
- `features/auth/components/AuthScreen.tsx` — 6 (auth and OAuth errors)
- `features/reminders/components/ReminderModal.tsx` — 4 (validation and save errors)
- `features/wallets/components/WalletModal.tsx` — 3 (name required, save error, delete error)
- `features/budgets/components/BudgetModal.tsx` — 3 (validation and save errors)
- `app/(tabs)/profile.tsx` — 3 (notification permission results, account-deletion failure)
- `features/profile/components/EditProfileModal.tsx` — 2 (validation and save errors)
- `features/categories/components/CategoryForm.tsx` — 2 (validation and save errors)
- `features/reminders/components/ReminderCard.tsx` — 2 (payment and delete failures)
- `features/transactions/components/TransactionDetailModal.tsx` — 1 (delete failure)
- `features/profile/components/LegalModal.tsx` — 1 (cannot open link)
- `features/insights/components/DateRangePickerModal.tsx` — 1 (invalid range)
- `features/bank-sync/components/BankSyncModal.tsx` — 1 (settings info)

## Notes


- Current call sites: `grep -rn "Alert.alert" frontend/src` (48 today) — do a phased migration, start
  with the destructive ones.
- If a library is added, verify Expo SDK 57 / RN compatibility and that the release AAB still builds
  (`bun run --filter frontend android:aab`); keep the app's existing bottom-sheet look, do not adopt a
  second design system.
- Related: TODO-004 (transaction detail sheet) is the screen that surfaced this feedback.
