+++
id = "TODO-020"
title = "Add AI-backed mascot report answers with charts"
status = "done"
prio = "P6"
bucket = "Architecture"
area = "Assistant"
agent = "Vileyy"
commit = "97d3202"
created = "2026-12-20"
updated = "2026-12-21"
+++
# TODO-020 · Add AI-backed mascot report answers with charts

## Context

The mascot assistant (`frontend/src/features/assistant/answers.ts`,
`frontend/src/features/assistant/components/MascotAssistant.tsx`) only answers four preset
chips (`balance`, `spending`, `budget`, `bills`) computed locally from a store snapshot. There
is no backend assistant/report endpoint and no AI provider configuration yet. CSV export
already ships (`GET /transactions/export`); Excel (`.xlsx`) export is still an unbuilt
candidate in AGENTS §13.

Per the user's direction, instead of building Excel export, extend the mascot into an
AI-backed report assistant: it should answer monthly income/expense report questions (totals,
per-category breakdown, comparison with the previous month) and display a chart inside the
assistant modal, with the AI phrasing the answer on top of server-computed numbers.

## Acceptance criteria

- [x] **AC-1 —** A JWT-guarded report endpoint computes the signed-in user's monthly income/expense totals, per-category breakdown and previous-month comparison from `Transaction` rows, scoped to the authenticated user (never trusting a `userId` from the client); an empty month returns a zeroed/empty report instead of an error.
- [x] **AC-2 —** The mascot accepts a report question (new report chip on the assistant) and renders the answer with a chart in its modal: the chart reuses existing design tokens/charting patterns (e.g. `CategoryPieChart`) with a text summary/label as accessible fallback (no color-only meaning), handles loading/empty/error and `hideBalance` (no amounts revealed when hidden), and all new strings are added to both `vi` and `en` locales.
- [x] **AC-3 —** AI phrasing is called server-side with provider/model/key read from env (documented in `.env.example`); figures come from the computed report rather than model output; a missing key, provider timeout or provider error falls back to a deterministic localized summary (or clear localized error) without a 500, and logs never contain the key, tokens or PII.
- [x] **AC-4 —** Unit tests cover report aggregation (month totals, category breakdown, previous-month delta, empty month, user isolation), hideBalance/empty states, and AI success plus missing-key/error fallback; `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`, `bun run todo check` are clean.

## Notes

- This task replaces the Excel export candidate; CSV export stays unchanged.
- Keep the existing preset chips working; free-form chat with arbitrary questions is out of scope unless explicitly requested.
- Follow `backend/src/<feature>/` (controller → service → prisma) and the existing i18n/accessibility rules.
