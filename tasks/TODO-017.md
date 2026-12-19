+++
id = "TODO-017"
title = "Add Pro subscription entitlement and Play purchase verification"
status = "obsolete"
prio = "P5"
bucket = "Architecture"
area = "Billing"
agent = ""
commit = ""
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-017 · Add Pro subscription entitlement and Play purchase verification

## Context

Monevo has no paid tier today: every signed-in user gets every feature, and the only
paid-adjacent gating is the `BANK_SYNC_ENABLED` / `EXPO_PUBLIC_BANK_SYNC_ENABLED` flag
(`backend/src/app-version/app-version.service.ts`, `frontend/src/lib/bank-sync-gate.ts`).
CSV export already ships free (`GET /transactions/export`, `frontend/src/app/(tabs)/explore.tsx`),
so the Pro value is: bank-notification sync, Excel (`.xlsx`) export, and advanced insights.

To sell Pro there must be a server-side source of truth for who is Pro. The Play Developer
API (`androidpublisher`, same service account already needed by TODO-015) can verify a
purchase token and poll subscription state; the mobile client must never be trusted to
declare itself Pro. `User` (`backend/prisma/schema.prisma`) has no entitlement fields yet.

## Acceptance criteria

- [ ] **AC-1 —** A `Subscription`-style Prisma model (or explicit fields on `User`) stores the Play purchase token, product id, expiry and state per user, linked by `userId`, with a migration under `backend/prisma/migrations/`.
- [ ] **AC-2 —** `GET /me/entitlement` (JWT-guarded) returns `{ isPro: boolean, expiresAt: string | null }`; an authenticated user with no purchase gets `isPro: false`.
- [ ] **AC-3 —** `POST /billing/verify` accepts `{ productId, purchaseToken }`, verifies it against the Play Developer API for `com.monevo.app`, stores the subscription as active only when Play reports it valid, and returns the entitlement; an invalid/expired/foreign token returns 400/403 and never grants Pro.
- [ ] **AC-4 —** A user's Pro status expires on its own when the stored expiry passes even if no Play call happens, and a re-verified cancelled/refunded purchase drops `isPro` back to false.
- [ ] **AC-5 —** A Play API failure (missing service-account JSON, 401/403, timeout) returns 503 with a bounded log line and does not throw a 500 or leave the account in a corrupted state.
- [ ] **AC-6 —** Feature gating is enforced server-side, not only in the UI: non-Pro users are rejected on the Pro-only endpoints introduced for Excel export (and any Pro-only insights), while bank sync stays controlled by the existing env flag until TODO-018 wires the paywall.
- [ ] **AC-7 —** Unit tests cover active/expired/revoked verification, missing/foreign token, Play API failure fallback, and entitlement expiry (`*.spec.ts` under `backend/test/`), per AGENTS.md §8.
- [ ] **AC-8 —** Service-account setup is documented in `deploy/.env.example` / `deploy/README.md` (reuse `PLAY_SERVICE_ACCOUNT_JSON` from TODO-015 if possible).
- [ ] **AC-9 —** Gates clean: `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`.

## Notes

- Backend: new `backend/src/billing/` module (controller → service → prisma), same shape as existing modules. Direct REST call to Play API is enough; no Google SDK.
- Play Console must have a subscription product configured (e.g. `monevo_pro_monthly`) before the app side (TODO-018) can be tested.
- Do not gate CSV export that already ships free; add Excel export as a Pro feature instead.
