+++
id = "TODO-005"
title = "Replace native Alert dialogs with a themed confirm dialog"
status = "open"
prio = "P5"
bucket = "Cleanup"
area = "Mobile"
agent = ""
commit = ""
created = "2026-12-07"
updated = "2026-12-07"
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

## Acceptance criteria

- [ ] **AC-1 —** Decision recorded first: pick between (a) a zero-dependency `ConfirmDialog` built on
      the existing `components/ui/Modal` + `Button`, (b) `@gorhom/bottom-sheet` (peer deps already
      installed), or (c) `react-native-modal` (stable 13.x; 14.x is RC). Write the choice and the
      bundle-cost reasoning in this task before coding.
- [ ] **AC-2 —** One shared API (`useConfirm()` hook or `<ConfirmDialog>` component) renders title,
      message, cancel and confirm labels, a `destructive` variant, loading state while the async
      action runs, and cannot double-submit.
- [ ] **AC-3 —** All strings stay in `useTranslation()` (existing `common.*` / `<feature>.detail.*`
      keys; add keys to **both** `en` and `vi` if new ones are needed) and all colors/typography come
      from `@/theme`.
- [ ] **AC-4 —** At least every destructive confirmation (`delete transaction`, `delete budget`,
      `delete wallet`, `delete reminder`, logout/reset session) is migrated; the remaining
      error-only `Alert.alert` call sites are listed as follow-up, not silently dropped.
- [ ] **AC-5 —** Accessibility: the dialog traps focus, has an accessible label per button, backdrop
      tap and Android back both cancel, and the confirm action is reachable with the thumb.
- [ ] **AC-6 —** Unit tests for the shared component/hook (labels, destructive variant, async
      in-flight state, cancel path) and an updated test for at least one migrated screen.

## Notes

- Current call sites: `grep -rn "Alert.alert" frontend/src` (48 today) — do a phased migration, start
  with the destructive ones.
- If a library is added, verify Expo SDK 57 / RN compatibility and that the release AAB still builds
  (`bun run --filter frontend android:aab`); keep the app's existing bottom-sheet look, do not adopt a
  second design system.
- Related: TODO-004 (transaction detail sheet) is the screen that surfaced this feedback.
