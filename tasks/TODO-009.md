+++
id = "TODO-009"
title = "Localize backend API error messages shown in the app"
status = "done"
prio = "P7"
bucket = "Correctness"
area = "API"
agent = "Vileyy"
commit = "57324e1"
created = "2026-12-13"
updated = "2026-12-13"
+++
# TODO-009 · Localize backend API error messages shown in the app

## Context

Play tester **Nguyễn Thị Mai** (13/12/2026) sent a screenshot of a bill reminder marked as
paid: the dialog title is Vietnamese (`Đã xảy ra lỗi`) but the body is raw English —
`Insufficient wallet balance for this transaction` — so the app looks half-translated.

Root cause: the backend returns human-readable English strings, and the app prints them
verbatim.

- `backend/src/common/money.ts` — `INSUFFICIENT_BALANCE_MESSAGE`, `MAX_MONEY_AMOUNT_MESSAGE`
  and other plain-string messages.
- `frontend/src/lib/api-error.ts` — `apiErrorMessage()` returns `response.data.message`
  as-is and only localizes transport errors (`api.network`, `api.timeout`).
- Callers such as `frontend/src/features/reminders/components/ReminderCard.tsx`,
  `frontend/src/app/add-transaction.tsx` and `frontend/src/features/transactions/components/QuickTransactionModal.tsx`
  therefore surface whatever the server wrote.

Every user-facing backend error has this problem, not just the balance one, so any
server message can leak English into a Vietnamese session.

## Acceptance criteria

- [x] **AC-1 —** Backend errors that the app can act on carry a stable machine code (e.g. `INSUFFICIENT_BALANCE`, `AMOUNT_TOO_LARGE`, `WALLET_NOT_FOUND`) in the error payload; the existing English `message` is kept for logs/Swagger.
- [x] **AC-2 —** `apiErrorMessage()` resolves a known code through `t()` from `frontend/src/i18n/locales/{en,vi}` and only falls back to the raw server message when the code is unknown.
- [x] **AC-3 —** Reproduction from the tester's screenshot — paying a bill reminder with a wallet that cannot cover it, while the device/app language is Vietnamese — shows a fully Vietnamese dialog with no English text; the same flow in English shows English.
- [x] **AC-4 —** Adding a transaction above `MAX_MONEY_AMOUNT` and paying an already-paid reminder both show localized messages.
- [x] **AC-5 —** Unit tests added/updated: backend spec asserting the error code is present, frontend test asserting a known code maps to the `vi` string and an unknown code falls back to the server message.

## Notes

- Keep the code string out of the translation keys namespace collision: use e.g.
  `api.errors.insufficientBalance`.
- Do not localize on the server (the API serves both languages); localization belongs in
  the app.
- Prisma 7 / Nest 11, no new dependency needed.
- Related feedback: TODO-010 (remaining untranslated UI + legal pages).

## Implementation notes (13/12/2026)

- Codes live in `backend/src/common/api-error.ts`; validation errors are tagged by
  `backend/src/common/validation.ts` via `exceptionFactory` (`AMOUNT_TOO_LARGE`).
- App mapping lives in `frontend/src/lib/api-error.ts` with `api.errors.*` keys in both locales.
- AC-4 second half is not applicable: `RemindersService.pay` has no "already paid this month"
  guard, so there is no such error to localize. Left the behaviour unchanged on purpose.

