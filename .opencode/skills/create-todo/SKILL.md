---
name: Create TODO
description: Capture a new Monevo roadmap ticket (tasks/TODO-NNN.md + regenerated TODO.md) from the user's description of a feature, fix or UI change, summarize it, then stop and wait for the user's explicit confirmation before moving it to main. Use when the user says "create a todo/ticket/task", "log this", "ghi lại thành todo", or describes work that should be planned rather than done now.
---

# Create TODO — Monevo

Captures work in the repo's roadmap-as-data format. Read `AGENTS.md` §17 and
`tasks/README.md` first if anything below seems off; they win.

## Hard rules

- **Never touch `main`** until the user confirms. Work on `dev-hieu`.
- **Never claim** a task you just created. It stays `status = "open"`, `agent = ""`.
- **Never hand-edit `TODO.md`** — only `bun run todo render`.
- Chat summaries in Vietnamese; file content, titles and commit messages in English.

## 1. Start clean

```bash
git branch --show-current      # must be dev-hieu
git status --short             # if dirty: tell the user, ask before switching
```

If not on `dev-hieu`, `git checkout dev-hieu` (only when the tree is clean).

## 2. Understand before writing

Find the code the ticket is about, so the Context is factual instead of generic: use the
codegraph/semantic tools or read the files directly. Cite real paths (e.g.
`frontend/src/features/transactions/components/TransactionDetailModal.tsx`) and real
current behaviour. Ask at most one clarifying question — only when the *intent* (not the
implementation detail) is genuinely ambiguous.

## 3. Choose the metadata

| Signal                                     | bucket          | prio |
| ------------------------------------------ | --------------- | ---- |
| Bug / wrong result                         | `Correctness`   | P7   |
| UI/UX polish, dead code, tidy-up           | `Cleanup`       | P5   |
| Reliability, tests, CI, offline, hardening | `Hardening`     | P5   |
| Security / auth / data exposure            | `Security`      | P8   |
| New feature or cross-layer design          | `Architecture` | P5   |
| Docs only                                  | `Docs`          | P3   |
| Migration / deprecation                    | `Migration`     | P4   |

`area` is a short label the user recognises (`Transactions`, `Mobile`, `API`, `Infra`).
Never reuse a number and never renumber existing tasks.

## 4. Create and fill the file

```bash
bun run todo new --title "<imperative English title>" --bucket <bucket> --prio <P#> --area "<Area>"
```

The command prints the new `TODO-NNN`. Then **rewrite the body** (keep the frontmatter the
command generated):

```markdown
# TODO-NNN · <title>

## Context

What exists today (file paths), what is wrong or missing, and why it matters.
Include the concrete symptom (screenshot description, error text, 500, layout break…).

## Acceptance criteria

- [ ] **AC-1 —** verifiable outcome (who sees what, where, under which condition)
- [ ] **AC-2 —** …
- [ ] **AC-N —** unit tests added/updated (`*.spec.ts` backend / `*.test.ts` frontend) per AGENTS.md §8

## Notes

- Files likely to change, constraints (Expo SDK 57, Prisma 7, bun only), links.
```

Acceptance criteria must each be checkable by someone who did not write the code — avoid
"make it nice", prefer "hero icon, amount and badge share one centred axis".

## 5. Verify

```bash
bun run todo check     # TODO.md fresh + frontmatter valid
bun run todo render    # only if check complains
bun run todo list      # confirm the task shows up as open
```

## 6. Summarize, then STOP

Reply in Vietnamese, short: id, title, priority/bucket/area, and 2–4 bullets naming the
core acceptance criteria. End with a question — "OK thì mình đưa lên `main` và push?".

**Do not commit, do not push, do not claim.** Wait for the user.

## 7. Only after the user confirms

```bash
git add tasks TODO.md
git commit -m "chore(todo): add TODO-NNN <subject>"     # conventional commit, dev-hieu
git fetch origin
git rebase origin/main                                   # resolve TODO.md by rerunning `bun run todo render`
git push origin dev-hieu
```

Then land it on `main` the way §4b allows:

```bash
git checkout main && git pull --ff-only origin main
git merge --ff-only dev-hieu || git merge --no-ff dev-hieu
git push origin main
git checkout dev-hieu
```

- If `dev-hieu` carries **unrelated** commits, do not bulk-merge: cherry-pick the
  `chore(todo):` commit onto `main` instead, and say so.
- Never `git push --force` `main`; if the push is rejected, rebase and retry.
- Finish with a one-line Vietnamese confirmation of what landed on `main` (commit hash).
