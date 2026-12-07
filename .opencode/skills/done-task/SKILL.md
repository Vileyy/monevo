---
name: Done Task
description: Close a Monevo roadmap ticket — mark it done with its commit, regenerate TODO.md, then merge dev-hieu into main and push. Use only after the user confirms the work is reviewed, e.g. "done-task TODO-NNN", "chốt task này", "merge đi".
---

# Done Task — Monevo

Closes one ticket and lands it on `main`. This is the only skill allowed to push `main`.

## Hard rules

- **User confirmation is required.** If the user has not explicitly said the work is
  approved (in this conversation, after the `/start-task` report), stop and ask:
  "Bạn đã review xong chưa? Confirm thì mình chốt và push `main`."
  A `/done-task TODO-NNN` invocation counts as that confirmation.
- Never push `main` with failing gates, uncommitted work, or `--force`.
- Chat summary in Vietnamese; commit messages in English.

## 1. Preconditions

```bash
git branch --show-current          # dev-hieu
git status --short                 # must be clean; commit remaining work first
bun run todo list --status wip     # the ticket must be wip, not open/done
```

Refuse when: the ticket is `open` (never claimed → use `start-task`), already `done`,
or the tree has uncommitted changes you did not review with the user.

## 2. Re-run the gates (do not trust the earlier run)

```bash
bun run format:check
bun run typecheck
bun run lint
bun run test
bun run todo check
```

Any failure: fix it, commit on `dev-hieu`, and tell the user — the task is not closed.

## 3. Close the ticket

```bash
bun run todo done TODO-NNN --commit <short-hash-of-the-feature-commit>
bun run todo render
bun run todo check
git add tasks TODO.md
git commit -m "chore(todo): mark TODO-NNN done"
```

Put the **feature** commit hash in the task (not the chore commit). Status becomes `done`.

## 4. Land on main

```bash
git fetch origin
git rebase origin/main                 # on dev-hieu; a TODO.md conflict: take main, rerun `bun run todo render`
git push origin dev-hieu
git checkout main && git pull --ff-only origin main
git merge --ff-only dev-hieu || git merge --no-ff dev-hieu
git push origin main
git checkout dev-hieu
```

- Never `--force` `main`; a rejected push means fetch + rebase + retry.
- Backend/Nest code in the merge → remind the user that prod needs
  `docker compose -f deploy/docker-compose.yml up -d --build` on EC2 (§11); schema
  changes additionally need `migrate deploy` (§9).

## 5. Report

Vietnamese, 3–5 lines: ticket id + title now `done`, commit hashes (feature + chore),
what was merged into `main`, gates that passed, and any deploy step still pending on the
user's side. Confirm `bun run todo check` passes after the merge.
