+++
id = "TODO-019"
title = "Show AdMob banner ads on secondary screens for free users"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Mobile"
agent = "Vileyy"
commit = "5701e5b"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-019 · Show AdMob banner ads on secondary screens for free users

## Context

No ad SDK is installed (`frontend/package.json` has no AdMob package, `app.json` has no
ad config). Ads are a secondary monetization option after Pro (TODO-017/TODO-018): they
should only appear for free users on low-risk screens and never on money-entry or balance
screens, and must not be built before the app has a production release to measure retention.

## Acceptance criteria

- [ ] **AC-1 —** `react-native-google-mobile-ads` (or the current Expo-compatible AdMob plugin) is installed with config in `app.json`/plugin, using test ad unit ids in debug builds and real ids only via env/build config.
- [ ] **AC-2 —** A single reusable banner component shows ads on secondary screens only (at least Insights and Reminders), and never on login, add-transaction, wallets list, or transaction detail.
- [ ] **AC-3 —** Ads are hidden for Pro users (`isPro === true`) and on any build where ads are disabled by config/env, with no layout shift when the banner is absent.
- [ ] **AC-4 —** Google UMP consent is requested where required before requesting ads, and a user who declines consent sees no personalized ads and no crash.
- [ ] **AC-5 —** Play Data safety declaration and `app-ads.txt` requirements are documented in `deploy/README.md` / release checklist, and the AAB still passes `bun run --filter frontend android:aab`.
- [ ] **AC-6 —** Unit tests cover the "should show ads" helper (Pro vs free, disabled build) (`*.test.ts` under `frontend/`), per AGENTS.md §8.
- [ ] **AC-7 —** Gates clean: `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`.

## Notes

- Requires an AdMob account and app registration for `com.monevo.app` outside the repo.
- Low priority on purpose: Vietnamese eCPM is low, so this only pays off with thousands of DAU. Do it after Pro ships and there is real usage data.
