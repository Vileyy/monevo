+++
id = "TODO-011"
title = "Respect hide-balance on wallet cards in the wallets list"
status = "done"
prio = "P7"
bucket = "Correctness"
area = "Wallets"
agent = "Vileyy"
commit = "57324e1"
created = "2026-12-13"
updated = "2026-12-13"
+++
# TODO-011 · Respect hide-balance on wallet cards in the wallets list

## Context

Play tester **Jupiter055** (12/12/2026, accepted) praised the Wallets tab layout (clear
`All / Cash / Bank / Cards` split) but reported a privacy bug: with *hide balance* on, the
total is masked while wallet rows still show the real amount.

Screenshot evidence: the `TOTAL NET WORTH` card renders `••••••••`, but the `Cash` wallet
card below it still prints `115.444.333 ₫`.

Cause — the setting is wired into some components and not others:

- Honors `useSettingsStore().hideBalance`: `frontend/src/app/(tabs)/wallets.tsx`
  (total + summary cards), `frontend/src/features/wallets/components/WalletCarousel.tsx`,
  `frontend/src/features/wallets/components/WalletSelectorModal.tsx` (partially).
- **Ignores it:** `frontend/src/features/wallets/components/WalletCard.tsx` prints
  `formatCurrency(wallet.balance)` in both the visible text and the
  `wallets.walletBalanceA11y` accessibility label, and the wallet row list in
  `frontend/src/app/(tabs)/wallets.tsx` (the `filteredWallets.map` render) prints the
  balance plus an un-masked accessibility label.

Because the amount is also exposed through the accessibility label and (potentially) the
native view hierarchy, the leak is not purely visual.

## Acceptance criteria

- [x] **AC-1 —** With `hideBalance` on, every wallet surface — `WalletCard`, the wallets-tab row list, `WalletCarousel`, `WalletSelectorModal`, and the selected-wallet balance shown in `add-transaction` — renders `••••••••` instead of a number.
- [x] **AC-2 —** With `hideBalance` on, accessibility labels never contain the real amount (they should read the masked value or a "hidden" variant).
- [x] **AC-3 —** Toggling the setting in Profile flips every surface immediately without a reload, and turning it off restores the exact amounts.
- [x] **AC-4 —** Non-wallet amounts (transaction amounts, budgets, insights) keep their current behaviour — this ticket only fixes the wallet balance leak.
- [x] **AC-5 —** Unit tests added/updated: `WalletCard` renders the mask when `hideBalance` is true and the formatted amount when false, plus a wallets-screen test asserting the row list is masked.

## Notes

- Prefer a single shared helper (e.g. `maskedBalance(hidden, value)`) over repeating the ternary, so new wallet surfaces cannot miss the rule.
- Existing mask style uses `'••••••••'` in `wallets.tsx`; keep it consistent instead of introducing a new glyph run.
- Expo SDK 57 / React Native only; no new dependency.

## Implementation notes (13/12/2026)

- Shared helper `frontend/src/lib/balance-visibility.ts` (`displayBalance`, `displayAmount`,
  `a11yBalanceValue`) is used by every wallet surface, plus the wallets row list extracted to
  `frontend/src/features/wallets/components/WalletRowCard.tsx` so the rule is testable.
- Profile net worth now uses the same 8-glyph mask as the other balance surfaces (it used 6).
- Tests: `frontend/test/features/wallet-hide-balance.test.tsx`.

