+++
id = "TODO-012"
title = "Gate bank-notification sync behind a compliance review and explicit consent"
status = "open"
prio = "P8"
bucket = "Security"
area = "Bank sync"
agent = ""
commit = ""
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

- [ ] **AC-1 —** A written go/no-go decision is recorded in this task's Notes: which licence/registration (if any) applies, whether a data-protection impact assessment/consent is required, and what the app must do before the feature can be enabled for real users.
- [ ] **AC-2 —** The feature can be switched off without shipping a new build — a build-time env flag (e.g. `EXPO_PUBLIC_BANK_SYNC_ENABLED`) plus a server-driven switch on `GET /app/version` (TODO-006) both hide the Profile entry and stop the notification listener.
- [ ] **AC-3 —** When the feature is off, no "Notification access" prompt, no `BankSyncBanner`, no pending-transaction modal, and no notification listener registration happens; the rest of the app behaves normally.
- [ ] **AC-4 —** When it is on, enabling requires an explicit in-app consent screen (what is read, that raw text stays on the device, how to revoke) whose acceptance is stored and can be withdrawn from Profile; withdrawing revokes the permission request state and clears pending items.
- [ ] **AC-5 —** Privacy policy, Play Data-safety form and the store listing text all match the implemented behaviour, and the account-deletion page states what happens to bank-synced data.
- [ ] **AC-6 —** Unit tests added/updated: store/flag test proving the disabled path never subscribes to notifications, and a consent-gating test.

## Notes

- Default the flag to **off** until AC-1 is answered; enabling it is a product/legal decision, not an engineering one.
- Reuse the existing `GET /app/version` payload rather than adding a new endpoint.
- Keep client-side parsing where it is — sending raw notification text to the API would make the compliance story strictly worse.
- Related: TODO-010 (localized legal pages) touches the same policy documents.
