---
name: Start Task
description: Claim a Monevo roadmap ticket on dev-hieu, implement it with full tests, run the repo gates and an impact check, then stop with the work uncommitted and ask the user to confirm. Use when the user says "start TODO-NNN", "làm task này", "pick up the ticket", or names a tasks/TODO-NNN.md file to work on.
---

# Start Task — Monevo

Takes one roadmap ticket from `open` to "implemented + verified, waiting for review".
Read `AGENTS.md` §8 (code flow) and the frontend/backend AGENTS files before coding.

## Hard rules

- Work on **`dev-hieu`** only; `main` is never written to (§4b).
- The ticket must exist in `tasks/`; refuse to invent one (use `create-todo` instead).
- **You do not decide it is finished.** Implementation stops at "ready for the user's review".
- **Never commit when the ticket is implemented** (AGENTS.md §8.10). The work stays
  uncommitted in the tree; the user reviews from the chat summary and asks for the commit
  or `done-task` later. No `git commit`, no `git push`, no `git stash`.
- **Tests are part of the ticket, not a follow-up.** Every acceptance criterion gets a test
  that fails before the change; "no test written yet" means the task is not done.
- `bun run lint` / `bun run typecheck` / `bun run format:check` must be clean **including
  warnings** before reporting — warnings are not acceptable debt to leave behind.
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
- **Tests are mandatory** (AGENTS.md §8.3): add/update `*.spec.ts` (backend) or `*.test.ts(x)`
  (frontend) covering each acceptance criterion, not just the happy path. Frontend suites live
  in `frontend/test/**` (jest `testMatch`), not next to the component.
- **Follow AGENTS.md while writing, not after review:** keep the diff small and obvious (§8.8),
  and comment the way §8.9 says — one short plain line saying *why* (workaround, ordering,
  compliance gate). No comment that restates a name, no narration of the next line, no
  multi-line JSDoc on plain fields. If a comment does not save the next reader time, delete it.

## 4. Verify — gates

```bash
bun run format            # or `bun run format:check` to verify
bun run typecheck
bun run lint
bun run test              # backend + frontend + roadmap
bun run todo check
```

Fix the root cause of any failure; never skip or `.skip` a failing test to get green.
Warnings count as failures. If a gate is broken by something unrelated to the ticket, say so;
fix it only if the user agrees, and never as part of this ticket's diff.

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

## 6. Stop — leave the work uncommitted

- No commit, no push, no branch of your own. `git status` shows the changed files; that is
  the deliverable the user reviews.
- Only the user's explicit "commit đi" / `/done-task TODO-NNN` turns the tree into a commit
  (`<feat|fix|refactor|style|perf>(<scope>): <subject>`, conventional, hooks never bypassed).
- The `todo claim` / `todo render` changes may stay dirty with the code — do not commit them
  separately either.

## 7. Report in Vietnamese, then STOP

Short, no tables:

- Task id + what changed (files/screens/endpoints, 3–6 bullets) and what is still uncommitted.
- Tests/gates actually run and their result.
- Impact answer: what else could be affected, and why it is safe (or what is risky).
- Anything you deliberately left out or need a decision on.

Close with: "Bạn review giúp mình; OK thì chạy `/done-task TODO-NNN` để chốt."
Do **not** mark the task `done`, do not merge to `main`, do not push `main`.
