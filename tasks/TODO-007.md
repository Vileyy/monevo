+++
id = "TODO-007"
title = "Seed icons for starter categories and backfill icon-less rows"
status = "done"
prio = "P7"
bucket = "Correctness"
area = "Transactions"
agent = "Vileyy"
commit = "90c14e8"
created = "2026-12-12"
updated = "2026-12-12"
+++
# TODO-007 · Seed icons for starter categories and backfill icon-less rows

## Context

Every category the app creates for a new guest shows the same grey shopping-cart
icon in the category chips (`DANH MỤC` row on add-transaction / quick-add):
"Food & Dining", "Transport", "Shopping" and "Bills & Utilities" are visually
identical, so the row reads as broken.

Root cause: `GUEST_STARTER_CATEGORIES` in `backend/src/users/users.service.ts`
seeds only `{ name, type }` — no `icon`. `CategoryIcon`
(`frontend/src/components/ui/CategoryIcon.tsx`) therefore falls back to
`getCategoryFallback('EXPENSE')` in `frontend/src/lib/categories.ts`, which is
`{ icon: 'cart', color: '#475569' }` for every expense category.

Two related gaps worth fixing in the same pass:

- Rows already written to PostgreSQL keep `icon = NULL`, so a seed fix alone
  leaves existing guests on the cart icon.
- Users who sign in with Google/Clerk never receive starter categories at all:
  `UsersService.findOrCreateByClerk` creates the user row only, so the chips
  row is empty on their first session.

## Acceptance criteria

- [x] **AC-1 —** `GUEST_STARTER_CATEGORIES` carries an `icon` for every entry,
      using ids from `CATEGORY_ICON_OPTIONS` (`frontend/src/lib/categories.ts`):
      Food & Dining → `restaurant`, Transport → `car`, Shopping → `cart`,
      Bills & Utilities → `receipt`, Salary → `cash`, Other income →
      `trending-up`. A new guest sees six distinct icons in the chips row.
- [x] **AC-2 —** A Prisma migration (or equivalent one-off backfill run by the
      deploy entrypoint) sets the icon for existing rows where `icon IS NULL`
      and the name matches a starter category, scoped per user so a
      user-created "Transport" is not rewritten if it already has an icon.
- [x] **AC-3 —** A user created through `findOrCreateByClerk` also receives the
      starter categories and starter wallet, so the first add-transaction
      screen is usable without manual setup. (If product prefers an empty
      state, leave this out and say so in the ticket — but do not leave it
      undecided.)
- [x] **AC-4 —** Unit tests added/updated: backend spec asserting seeded
      categories include non-null icons (guest and Clerk paths) and the
      backfill only touches `icon IS NULL` rows
      (`backend/src/users/*.spec.ts`).

## Notes

- Files: `backend/src/users/users.service.ts`, `backend/prisma/schema.prisma`
  (icon already exists), new migration under `backend/prisma/migrations/`.
- Frontend needs no change: `CategoryGlyph` already maps `restaurant` → ForkKnife,
  `car` → Car, `receipt` → Receipt (`frontend/src/components/ui/CategoryGlyph.tsx`).
- Migration order matters: `migrate deploy` runs in the deploy entrypoint before
  the API boots, so a SQL backfill in the migration reaches prod automatically.
- See TODO-008 for the management screen (isSystem flag, archive) — this ticket
  stays seed/backfill only.

## Implementation notes

- `STARTER_CATEGORIES` (exported from `backend/src/users/users.service.ts`) now carries
  icons + `isSystem: true`; guests and first-time Clerk users share `starterFinanceData()`.
- Migration `20261212000000_backfill_starter_category_icons` updates existing rows where
  `icon IS NULL` and the name matches a starter category.
- Decision on AC-3: Google/Clerk users **do** get the starter wallet and categories on
  first sign-in, matching guests.
