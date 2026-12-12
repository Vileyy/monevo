+++
id = "TODO-008"
title = "Add category management screen with edit, delete and archive"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Transactions"
agent = "Vileyy"
commit = "58e8ff8"
created = "2026-12-12"
updated = "2026-12-12"
+++
# TODO-008 · Add category management screen with edit, delete and archive

## Context

Testers who want to remove a category cannot: the app can only create them.
Profile has a "Quản lý danh mục" row (`frontend/src/app/(tabs)/profile.tsx`)
that opens `CategoryModal` → `CategoryForm`
(`frontend/src/features/categories/components/`), which is a create-only form
(name + type + icon). There is no list of existing categories, no edit, no
delete anywhere in the UI.

The plumbing already exists but is unused: `deleteCategory` in
`frontend/src/store/category.store.ts` and `DELETE /categories/:id` in
`backend/src/categories/categories.service.ts` (a hard delete with no usage
check).

The dangerous part is the schema: `Transaction.category` and `Budget.category`
both declare `onDelete: Cascade` (`backend/prisma/schema.prisma`), so deleting a
category silently deletes every transaction and budget in it. Shipping a delete
button on top of that would destroy tester data.

Decisions already aligned:

- No `X` on the category chips in add-transaction / quick-add; those chips are
  for picking, not editing. Management lives on its own screen.
- Categories the app seeds are system categories: hideable, not deletable.
- A user-created category that already has transactions must be reassigned
  before deletion; otherwise it can be archived.

## Acceptance criteria

- [x] **AC-1 —** A category management screen (Profile → "Quản lý danh mục")
      lists expense and income categories, each row showing icon, name and, for
      system categories, a "Hệ thống/System" marker. Edit (pencil) and delete
      (trash) actions are visible per row, with swipe-to-delete as an optional
      shortcut.
- [x] **AC-2 —** Backend `DELETE /categories/:id` no longer cascades: a category
      with transactions or budgets returns **409** with the usage counts
      unless `reassignTo=<categoryId>` is supplied, in which case transactions
      and budgets move to the target category and the delete happens in one
      transaction. `Transaction.category` / `Budget.category` drop
      `onDelete: Cascade` in favour of an explicit service-level check.
- [x] **AC-3 —** System categories (seeded starter set) can only be hidden: a
      new `isSystem` (and `isArchived`, or a single `archivedAt`) column on
      `Category`, a `PATCH /categories/:id` path to archive them, and hidden
      categories disappear from the add-transaction chips while keeping their
      history in insights and reports.
- [x] **AC-4 —** Deleting an unused category asks for confirmation and removes
      it; deleting a used category opens a sheet listing usage counts and a
      category picker ("Chuyển sang danh mục…"), plus an "Ẩn danh mục"
      alternative that archives instead of deleting.
- [x] **AC-5 —** Unit tests added: backend specs for the 409-without-reassign
      path, the reassign-and-delete path, and archive-vs-delete rules; frontend
      tests for the delete-sheet decision logic (unused → confirm, used →
      reassign, system → archive only).

## Notes

- Files: new `frontend/src/app/categories.tsx` (or a modal screen) +
  `frontend/src/features/categories/components/*`, `frontend/src/store/category.store.ts`,
  `backend/src/categories/{controller,service}.ts`, new migration.
- Reuse the themed confirm dialog added in TODO-005 (`74e3207`) instead of
  `Alert.alert`; follow the existing modal patterns and the `frontend-design`
  skill for the screen (AGENTS.md §15).
- Archiving must not break budgets: decide whether an archived category with a
  budget stays visible in the budget screen (recommended) or is archived too.
- Depends on nothing, but TODO-007 changes the seeded icons shown in the list;
  landing 007 first keeps the screenshots sane.

## Implementation notes

- `Category` gained `isSystem` and `isArchived` (migration
  `20261212010000_category_system_and_archive`, which also flips the `Transaction`/`Budget`
  FKs from CASCADE to RESTRICT and marks the seeded rows as system).
- `DELETE /categories/:id?reassignTo=` answers 409 `{ code: 'CATEGORY_IN_USE',
  transactionCount, budgetCount }`; reassignment moves transactions and budgets in one
  transaction, dropping a budget only when the target already budgets that month.
- `PATCH /categories/:id` archives; system categories reject name/type/icon edits.
- New screen `frontend/src/app/categories.tsx`, reached from Profile, with edit (user rows),
  hide/show (all rows) and delete (user rows) plus the reassign sheet.
- Swipe-to-delete was left out: the row actions are always visible, which is more
  discoverable than a gesture and needs no extra dependency.
