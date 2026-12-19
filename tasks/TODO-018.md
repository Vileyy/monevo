+++
id = "TODO-018"
title = "Add Pro paywall and Google Play Billing purchase flow in the app"
status = "obsolete"
prio = "P5"
bucket = "Architecture"
area = "Billing"
agent = ""
commit = ""
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-018 · Add Pro paywall and Google Play Billing purchase flow in the app

## Context

The mobile app has no billing SDK and no concept of a paid tier. `frontend/package.json`
contains no `react-native-iap` / Play Billing dependency, and `frontend/src/app/(tabs)/profile.tsx`
has no subscription entry. Once TODO-017 exposes `GET /me/entitlement` and `POST /billing/verify`,
the app needs a purchase flow and a paywall for the Pro features (bank-notification sync,
Excel export, advanced insights).

expo is SDK 57 with a prebuilt `android/` directory, so the Billing library must be added
with a config plugin and the AAB rebuilt (`bun run --filter frontend android:aab`).

## Acceptance criteria

- [ ] **AC-1 —** A store/context loads the user's entitlement from `GET /me/entitlement` on login and exposes `isPro`; when the endpoint fails the app treats the user as free without crashing or blocking the core screens.
- [ ] **AC-2 —** Profile screen shows a Pro row (status + "Nâng cấp" / "Quản lý gói" action) in `en` and `vi`.
- [ ] **AC-3 —** Tapping upgrade shows a paywall screen listing the Pro benefits and the Play subscription price fetched from Google Play (no hardcoded price), with a working purchase button, cancel handling, and a restore/retry path for an existing purchase.
- [ ] **AC-4 —** A successful purchase sends `{ productId, purchaseToken }` to `POST /billing/verify` and only flips `isPro` to true after the API confirms; a failed verification shows an error and leaves the user free.
- [ ] **AC-5 —** Pro-only actions in the UI (bank sync enable toggle, Excel export) show the paywall for free users instead of silently failing, and become usable after purchase without restarting the app.
- [ ] **AC-6 —** The purchase flow works in an internal-testing build with a Play license tester account; no purchase is simulated in production code paths.
- [ ] **AC-7 —** Unit tests cover the entitlement store (free fallback on error, upgrade after verify), the paywall gating helper, and i18n keys in both locales (`*.test.ts` under `frontend/`), per AGENTS.md §8.
- [ ] **AC-8 —** Gates clean: `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`.

## Notes

- Depends on TODO-017. Recommended library: `react-native-iap` (works with Expo config plugins + SDK 57); confirm the version supports New Architecture before committing.
- Paywall copy/i18n lives in `frontend/src/i18n/locales/{en,vi}/`; UI must follow the `frontend-design` skill and existing theme tokens.
- Keep the existing `bank-sync-gate.ts` env flag; this task adds the Pro check on top, not a replacement.
