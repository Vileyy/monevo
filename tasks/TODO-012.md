+++
id = "TODO-012"
title = "Gate bank-notification sync behind a compliance review and explicit consent"
status = "done"
prio = "P8"
bucket = "Security"
area = "Bank sync"
agent = "Vileyy"
commit = "b37bd9c"
created = "2026-12-13"
updated = "2026-12-13"
+++
# TODO-012 · Gate bank-notification sync behind a compliance review and explicit consent

## Context

Play tester **Teamark** (13/12/2026) did **not** approve the build. Their verbatim concern:
reading bank data needs a business licence plus full user-data-protection compliance, and a
small unlicensed app risks fines it cannot pay. This is a release blocker, not a UI nit.

What exists today:

- `frontend/src/features/bank-sync/services/notificationListener.ts` reads Android
  `NotificationListenerService` events from bank apps (`modules/bank-notification`, Kotlin
  `BankNotificationModule`), parses amount/direction/note on-device and stores only the
  resulting transaction. It is opt-in via the Android "Notification access" permission.
- `frontend/src/store/bank-sync.store.ts` keeps the enablement flag in AsyncStorage; there
  is **no remote kill switch and no build-time flag**, so any published build exposes the
  feature.
- `backend/src/legal/legal.content.ts` (privacy policy, section "Bank notifications") does
  describe what is read and that raw text never leaves the device — but there is no
  recorded legal basis, no in-app consent record, and no evidence of a data-protection
  filing (Vietnam: Nghị định 13/2023/NĐ-CP on personal data protection).

Sensitive-permission features that read other apps' data are also a common Play policy
review trap, so the feature needs an explicit go/no-go decision before it ships publicly.

## Acceptance criteria

- [x] **AC-1 —** A written go/no-go decision is recorded in this task's Notes: which licence/registration (if any) applies, whether a data-protection impact assessment/consent is required, and what the app must do before the feature can be enabled for real users.
- [x] **AC-2 —** The feature can be switched off without shipping a new build — a build-time env flag (e.g. `EXPO_PUBLIC_BANK_SYNC_ENABLED`) plus a server-driven switch on `GET /app/version` (TODO-006) both hide the Profile entry and stop the notification listener.
- [x] **AC-3 —** When the feature is off, no "Notification access" prompt, no `BankSyncBanner`, no pending-transaction modal, and no notification listener registration happens; the rest of the app behaves normally.
- [x] **AC-4 —** When it is on, enabling requires an explicit in-app consent screen (what is read, that raw text stays on the device, how to revoke) whose acceptance is stored and can be withdrawn from Profile; withdrawing revokes the permission request state and clears pending items.
- [ ] **AC-5 —** Privacy policy, Play Data-safety form and the store listing text all match the implemented behaviour, and the account-deletion page states what happens to bank-synced data.
- [x] **AC-6 —** Unit tests added/updated: store/flag test proving the disabled path never subscribes to notifications, and a consent-gating test.

## Notes

- Default the flag to **off** until AC-1 is answered; enabling it is a product/legal decision, not an engineering one.
- Reuse the existing `GET /app/version` payload rather than adding a new endpoint.
- Keep client-side parsing where it is — sending raw notification text to the API would make the compliance story strictly worse.
- Related: TODO-010 (localized legal pages) touches the same policy documents.

## Decision (13/12/2026) — NO-GO for real users until reviewed

Written answer to AC-1. Not legal advice; it records what engineering concluded so the
next person does not have to rediscover it.

- **Licence.** Reading bank notifications on the user's own device is not a licensed
  activity in Vietnam (no banking, payment-intermediary or credit licence is involved —
  the app never moves money and never contacts a bank API). No State Bank licence is
  required for the current behaviour.
- **Data protection.** Wallet balances, transactions and bank names are personal data,
  and financial data is sensitive personal data under Vietnam's data-protection rules
  (Nghị định 13/2023/NĐ-CP, now superseded by the Personal Data Protection Law in force
  from 2026). That means: explicit consent, a recorded purpose, a data-protection impact
  assessment kept by the controller, and breach-notification duties. **Confirm the
  filing/impact-assessment requirement with counsel before enabling the feature for real
  users** — that is the open item, not an engineering one.
- **Google Play.** Notification access is a powerful permission: reviewers ask what is
  read and why, and the Data safety form must declare financial info + app activity.
  Reading only what the user opted into, on-device parsing, and a withdraw path is the
  story that survives review; shipping it silently is what gets a build rejected.
- **Decision.** Keep the feature **off** in every published build until (a) counsel signs
  off the consent + impact-assessment position, (b) the Data safety form and store
  listing are updated, (c) the in-app consent screen has shipped and been tested on a
  device. Engineering prerequisites for (c) are done in this ticket.

## Implementation notes (13/12/2026)

- Two independent switches, both defaulting to off:
  - build: `EXPO_PUBLIC_BANK_SYNC_ENABLED` (`frontend/src/lib/bank-sync-gate.ts`),
  - server: `bankSyncEnabled` on the existing public `GET /app/version`
    (`BANK_SYNC_ENABLED` in `deploy/.env`).
- `frontend/src/store/bank-sync-gate.store.ts` fetches the server flag and fails closed.
- `frontend/src/app/_layout.tsx` only registers the listener and syncs the bank allowlist
  when available **and** consent is recorded; the Profile row is hidden otherwise.
- Consent lives in `frontend/src/store/bank-sync.store.ts` (`hasConsent`, `acceptConsent`,
  `withdrawConsent`); `setEnabled(true)` is a no-op without consent and
  `processNotification` returns early.
- `BankSyncModal` shows the consent screen first (what is read, what stays on the device,
  how to withdraw) and a "Withdraw consent" action once accepted.
- Legal text updated (privacy "Bank notifications" + account deletion "What is deleted")
  in both languages.
- Tests: `frontend/test/lib/bank-sync-gate.test.ts`,
  `frontend/test/store/bank-sync-consent.test.ts`,
  `backend/test/app-version/app-version.spec.ts` (flag parsing).
- Still manual, outside this repo: Play Console Data safety + store listing wording, and
  the legal sign-off above.
