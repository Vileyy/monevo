+++
id = "TODO-002"
title = "Receipt photo attachments for transactions"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Transactions"
agent = "Vileyy"
commit = "d290593"
created = "2026-12-06"
updated = "2026-12-18"
+++
# TODO-002 · Receipt photo attachments for transactions

## Context

Transactions are text-only today, so a receipt is lost. Photo attachments are roadmap item 2
(AGENTS.md §13).

## Acceptance criteria

- [ ] **AC-1 —** A transaction can carry at most one receipt image, stored outside the database
      (object storage / disk volume) with only the reference in PostgreSQL.
- [ ] **AC-2 —** The add-transaction flow allows taking/picking a photo and shows a thumbnail.
- [ ] **AC-3 —** Image size/type is validated server-side; uploads are scoped to the owning user.
- [ ] **AC-4 —** Unit tests: upload validation + ownership check.

## Notes

- Reuse the existing Expo image picker stack; do not add a second camera library.
- Decide storage now (S3-compatible vs volume) — a volume is cheapest on the single t3.micro,
  but it must be part of the backup story.
