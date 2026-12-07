---
name: Start Task
description: Claim a Monevo roadmap ticket on dev-hieu, implement it with tests, run the repo gates and an impact check, then stop and ask the user to confirm. Use when the user says "start TODO-NNN", "làm task này", "pick up the ticket", or names a tasks/TODO-NNN.md file to work on.
---

# Start Task — Monevo

Takes one roadmap ticket from `open` to "implemented + verified, waiting for review".
Read `AGENTS.md` §8 (code flow) and the frontend/backend AGENTS files before coding.

## Hard rules

- Work on **`dev-hieu`** only; `main` is never written to (§4b).
- The ticket must exist in `tasks/`; refuse to invent one (use `create-todo` instead).
- **You do not decide it is finished.** Implementation stops at "ready for the user's review".
- Chat summaries in Vietnamese; code, commits, task file in English.
- One ticket = one vertical slice. Do not refactor unrelated code.

## 1. Claim

```bash
git branch --show-current        # switch to dev-hieu if needed, clean tree only
bun run todo claim TODO-NNN      # status=wip, agent=<AGENT_ID|git user.name>
```

If it is already `wip` under another agent, stop and ask — do not `--steal` on your own.
If it is `done`/`obsolete`, stop and ask.

## 2. Read the ticket, then the code

- Open `tasks/TODO-NNN.md`: the acceptance criteria are the definition of done.
- Load the relevant source with the codegraph/explore tools before editing; verify in the
  source, the graph can be stale.
- If ACs are ambiguous or contradict the code, ask **one** question before writing anything.

## 3. Plan briefly, then implement

- State the plan in 2–4 bullets (files + approach) so the user can course-correct early.
- Backend: `<feature>/` controller → service → prisma; DTO validation, Swagger decorators.
- Frontend: screen → store → `apiClient`; `useTranslation()` for strings, `@/theme` tokens
  for styles. For any UI work, follow `frontend/AGENTS.md` (frontend-design skill, Expo SDK 57).
- **Tests are mandatory** (AGENTS.md §8): add/update `*.spec.ts` (backend) or `*.test.ts`
  (frontend) covering each acceptance criterion, not just the happy path.

## 4. Verify — gates

```bash
bun run format            # or `bun run format:check` to verify
bun run typecheck
bun run lint
bun run test              # backend + frontend + roadmap
bun run todo check
```

Fix the root cause of any failure; never skip or `.skip` a failing test to get green.
If a gate is broken by something unrelated to the ticket, say so, fix it in a separate
commit only if the user agrees.

## 5. Impact check — "does this break anything else?"

Do this before reporting, and report the answer explicitly:

1. Blast radius: `get_impact_radius` / callers-of on every symbol you changed.
2. Shared UI or API contract touched? Look for other callers of the component/endpoint
   (screens, stores, integration tests, mobile + backend consumers).
3. Schema/API shape change → check DTOs, generated types (`backend/generated`,
   `frontend/src/types`), and migration needs (never `migrate dev` + forget `migrate deploy`).
4. i18n: every new/changed user-facing string added to all locales in
   `frontend/src/i18n/locales/*`.
5. Run the suites that cover the affected areas, and mention which ones you ran.

## 6. Commit on dev-hieu

```bash
git add -A
git commit -m "<feat|fix|refactor|style|perf>(<scope>): <subject>"   # conventional commits
```

Subject ≤ 100 chars, lowercase scope, no trailing period. Hooks must pass — never
`--no-verify`.

## 7. Report in Vietnamese, then STOP

Short, no tables:

- Task id + what changed (files/screens/endpoints, 3–6 bullets).
- Tests/gates actually run and their result.
- Impact answer: what else could be affected, and why it is safe (or what is risky).
- Anything you deliberately left out or need a decision on.

Close with: "Bạn review giúp mình; OK thì chạy `/done-task TODO-NNN` để chốt."
Do **not** mark the task `done`, do not merge to `main`, do not push `main`.
