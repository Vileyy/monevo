+++
id = "TODO-010"
title = "Complete Vietnamese localization of remaining UI strings and legal pages"
status = "done"
prio = "P7"
bucket = "Correctness"
area = "Mobile"
agent = "Vileyy"
commit = "57324e1"
created = "2026-12-13"
updated = "2026-12-13"
+++
# TODO-010 · Complete Vietnamese localization of remaining UI strings and legal pages

## Context

Play tester **loc do** (12/12/2026, accepted) reported: *"Vẫn chưa đồng bộ hết ngôn ngữ,
chỗ tiếng Anh chỗ tiếng Việt. Các trang điều khoản cũng vậy."* The app is translated but
not consistently, and the legal pages are English only.

Known gaps today:

- **Legal pages are English-only.** `backend/src/legal/legal.content.ts` renders
  `/legal/privacy`, `/legal/terms` and `/legal/account-deletion` as static English HTML
  (`/legal/*` are public routes proxied by Caddy). Play Console links point at these URLs,
  so a Vietnamese user clicking "Chính sách bảo mật" lands on an English page.
- **Starter data is seeded in English.** `backend/src/users/users.service.ts` creates the
  default wallet `Cash` and default categories such as `Bills & Utilities`; a Vietnamese
  user immediately sees English names in Wallets, Transactions and the category picker.
- **Ad-hoc strings.** The i18n layer (`frontend/src/i18n/`) covers most screens, but
  remaining literals (empty states, accessibility labels, snackbar/dialog copy, chart
  legends) still appear in English in screenshots from other testers (e.g. `Cash`,
  `Bills & Utilities` visible in the Jupiter055 and Teamark reports).

## Acceptance criteria

- [x] **AC-1 —** Every string rendered in the app for a Vietnamese session comes from `frontend/src/i18n/locales/vi` (or user-entered data); a device-wide pass over every screen — login, home, wallets, transactions, add transaction, budgets, reminders, insights, categories, profile, legal, onboarding — shows no hardcoded English UI copy.
- [x] **AC-2 —** Starter wallet and starter category names created for a `vi` user are Vietnamese (and English for an `en` user), decided server-side from the request language or a locale field on the user; existing rows are left untouched.
- [x] **AC-3 —** `/legal/privacy`, `/legal/terms` and `/legal/account-deletion` are served in Vietnamese by default with an English version reachable from the same page (e.g. `?lang=en` or a `/legal/en/...` path) and the Play Console links keep working.
- [x] **AC-4 —** A guard test fails the build when a `vi` key is missing that exists in `en` (and vice versa), so future screens cannot silently regress to English.
- [x] **AC-5 —** Unit tests added/updated: i18n parity test, backend test for localized starter data, and a test for the legal page language selection.

## Notes

- `frontend/src/i18n/core.ts` already falls back `language → en → key`; the missing piece is coverage, not the mechanism.
- Legal content is a single file with typed sections — adding a `vi` document next to the `en` one keeps the HTML shell shared.
- Related: TODO-009 (API error messages) shares the same user-visible symptom.
- Prettier config ignores `docs/` only; the legal HTML lives in `backend/src/legal`.

## Implementation notes (13/12/2026)

- Starter data is localized server-side from `Accept-Language`
  (`backend/src/users/starter-data.ts`, `backend/src/common/locale.ts`); the app sends the
  header from `frontend/src/services/api/client.ts`.
- Legal pages: `backend/src/legal/legal.vi.ts` holds the Vietnamese documents, the HTML shell is
  shared, Vietnamese is the default and `?lang=en` (or the language switch link on every page)
  serves English. Play Console links are unchanged.
- Bill-reminder payment now writes its generated category name and transaction note in the
  request language as well.
- Guard tests: `frontend/test/i18n/locales-parity.test.ts`,
  `backend/test/users/starter-data.spec.ts`, `backend/test/legal/*`.

