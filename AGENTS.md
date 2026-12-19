# Monevo — AGENTS.md

Operational source of truth for humans and agents. The root README (FastAPI / `apps/mobile`) is **stale**. Follow this file.

## 1. What this is

Personal finance app: Expo (Android-first) + NestJS API + PostgreSQL.

Shipped: Google/Clerk sign-in (legacy email/password endpoints are disabled in production), wallets, transactions, budgets, bill reminders, insights, CSV export, receipt photo attachments, HTTPS API. Not yet: offline sync, Play Store release.

## 2. Actual stack

| Layer    | Tech                                                                      |
| -------- | ------------------------------------------------------------------------- |
| App      | Expo SDK **57**, Expo Router, Zustand, Axios                              |
| API      | NestJS 11, JWT, class-validator, Swagger `/api`                           |
| DB       | PostgreSQL 17, Prisma **7** (`prisma-client` + `@prisma/adapter-pg`)      |
| Monorepo | Bun workspaces: `frontend/`, `backend/`                                   |
| Tooling  | Bun **1.4** (`bun.lock`, `bunfig.toml`) — never pnpm/npm/yarn             |
| Prod     | One EC2 `t3.micro` (Sydney), Docker Compose: `caddy` + `api` + `postgres` |

No FastAPI, Redis, RDS, or ALB.

## 3. Repo tree (what actually ships)

```
monevo/
├── frontend/          # Expo app
│   ├── src/app/       # routes: login, register, (tabs), add-transaction
│   ├── src/store/     # auth, wallet, transaction, category
│   ├── src/services/api/client.ts   # baseURL = EXPO_PUBLIC_API_URL
│   └── .env           # local, gitignored
├── backend/
│   ├── src/           # Nest modules: auth, users, wallets, categories, transactions
│   └── prisma/        # schema.prisma + migrations/
├── deploy/            # prod compose + Caddy + entrypoint + .env.example
│   ├── docker-compose.yml
│   ├── Caddyfile      # HTTPS + reverse proxy to api:3000
│   ├── docker-entrypoint.sh   # migrate deploy, then node dist/src/main.js
│   └── .env           # EC2 only — never commit
├── Dockerfile         # build context = repo root
└── docker-compose.yml # DEV local Postgres :5432 — do NOT use on EC2
```

## 4. Two machines — read the prompt before typing

| Prompt                 | Machine | Allowed                                     |
| ---------------------- | ------- | ------------------------------------------- |
| `viley@MacBook-Pro...` | Mac     | git, expo, scp, ssh, prisma migrate **dev** |
| `ec2-user@ip-...`      | AWS     | docker compose, psql, nano `deploy/.env`    |

`~/monevo` exists **only on EC2**. On Mac the path is `/Users/viley/Viley/Project/monevo`.

SSH:

```bash
ssh -i /Users/viley/Viley/Project/Monevo-data/monevo-ec2.pem ec2-user@<PUBLIC_IP>
```

The `.pem` lives in `/Users/viley/Viley/Project/Monevo-data/` (next to `env_be.txt`,
`keystore.txt`), **not** inside `monevo/`. Do not commit it. The current instance answers on
`3.24.68.57` (a stopped/started instance gets a new public IP).

## 4b. Branch policy

**Never write or commit code directly on `main`.** All work happens on `dev-hieu`;
`main` only receives code changes through a PR/merge from `dev-hieu`. Check
`git branch --show-current` before editing anything.

**When a task is finished: push `dev-hieu` and stop.** The user reviews and merges
that branch into `main` themselves — the agent never merges, never pushes `main`,
and never opens-and-merges a PR on their behalf at that point.

**After the user merges `dev-hieu` into `main`, finish on `main` — do not push
`dev-hieu` again.** Close the roadmap tickets (`tasks/TODO-NNN.md` + `bun run todo
render`) with a `chore(todo): …` commit directly on `main` and `git push origin main`.
The roadmap commit is the one exception to "no commits on `main`" —
it ships no app code. Bring `dev-hieu` up to date later with
`git checkout dev-hieu && git pull --ff-only origin main` instead of pushing it. If
`main` rejects a direct push, fall back to a small PR.

## 5. Request path

```
Expo  →  Axios EXPO_PUBLIC_API_URL (https://<API_DOMAIN>)
      →  Caddy :443 (Let's Encrypt, HTTP→HTTPS redirect)
      →  api:3000 (Nest, bound to 127.0.0.1 on the host)
      →  JWT guard (public: /auth/register, /auth/login, /auth/clerk, /auth/guest, /health, /app/version, /currency/rates, /legal/*)
      →  Prisma  →  postgres container (Docker hostname: postgres)
```

The app signs in with Google through Clerk only. `/auth/register` and
`/auth/login` are legacy: they return 404 in production unless
`PASSWORD_AUTH_ENABLED=true`, and they never attach an existing password
account to a Clerk identity by email. Existing Clerk accounts do not need them.

`POST /auth/guest` backs the "Continue as guest" button under Google on the
login screen. Each call creates a throwaway user (`guest-<uuid>@guest.monevo.app`,
starter wallet + categories) and returns the same `{ user, accessToken }` shape,
so testers and Play reviewers enter without Google. Guests never share data.
`GuestCleanupService` deletes guest accounts (and their cascaded rows) after
`GUEST_RETENTION_DAYS` (default 14), checked ~30s after boot and every 6 hours.
Set `GUEST_ACCESS_ENABLED=false` to make the endpoint 404. The button is
hidden in the app when `EXPO_PUBLIC_GUEST_LOGIN_ENABLED=false`.

Login returns `{ user, accessToken }`. The token is persisted in SecureStore
(with biometric unlock); Zustand hydrates it on startup.

## 6. Env files

| File            | Where | Role                                                                                                                                                                                                                          |
| --------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/.env` | Mac   | `EXPO_PUBLIC_API_URL=https://<API_DOMAIN>` — restart Expo after edits                                                                                                                                                         |
| `deploy/.env`   | EC2   | `POSTGRES_*`, `JWT_SECRET`, `API_DOMAIN`, `ACME_EMAIL`, `SWAGGER_ENABLED`, `PASSWORD_AUTH_ENABLED`, `GUEST_ACCESS_ENABLED`, `LATEST_BUILD`, `LATEST_VERSION`, `MIN_BUILD`, `BANK_SYNC_ENABLED`, `DEMO_*` — Compose reads this |
| Root `.env`     | Mac   | Local Prisma (`prisma+postgres://...`) — **not** for EC2                                                                                                                                                                      |
| `backend/.env`  | Mac   | Local DB if used                                                                                                                                                                                                              |

Compose **builds** `DATABASE_URL`. Do not copy the root `.env` to the server.

`API_DOMAIN` must point at the instance (DNS A record) and the security group
must allow 80/443 for Caddy to obtain/renew the certificate. If the EC2 public
IP changes, a temporary `sslip.io` domain changes with it; a real domain is
strongly preferred.

## 7. Daily commands

**App (Mac):**

```bash
cd /Users/viley/Viley/Project/monevo/frontend
bunx expo start
```

Expo must log `env: export EXPO_PUBLIC_API_URL`.

**API local (Mac, when not using AWS):** `docker compose up -d` at repo root (port **5432**), then `bun run --filter backend start:dev`.

**API prod (EC2):**

```bash
cd ~/monevo
docker compose -f deploy/docker-compose.yml ps
docker compose -f deploy/docker-compose.yml logs api --tail 80
docker compose -f deploy/docker-compose.yml logs caddy --tail 80
```

Health check: `GET https://<API_DOMAIN>/health` (`{"status":"ok"}`).

Swagger is disabled in production (`SWAGGER_ENABLED=false`); enable it only
temporarily and close it again. Probe auth with `POST /auth/login`.

## 8. Code flow

1. API changes live in `backend/src/<feature>/` (controller → service → prisma).
2. App changes live in `frontend/src/` (screen → store → `apiClient`).
3. **Tests are mandatory.** Whenever a feature is implemented or modified in frontend or backend, write/update the unit tests (`*.spec.ts` / `*.test.ts`) for it. A change with no test that would fail before it is not finished.
4. **Lint, types and format must be clean — including warnings.** Run `bun run lint`, `bun run typecheck` and `bun run format:check` before reporting; fix errors and warnings (e.g. `exhaustive-deps`, unused variables) instead of leaving them.
5. **Pre-commit & Verification:** Pre-commit hook must run unit tests (`bun run test` / lint-staged) and verification checks (typecheck/lint) to ensure no regressions before committing code.
6. **Formatting:** one style for the whole repo — root `.prettierrc` (single quotes, trailing commas, LF) + `.editorconfig`. `bun run format` to fix, `bun run format:check` to verify; lint-staged and CI both enforce it. Prettier skips `docs/` (generated), `deploy/`, `backend/generated`, native folders, and agent tooling.
7. **Ship to AWS only when you need a real device / shared backend.** Do not rebuild on `t3.micro` for local-only work.
8. **Keep code small and obvious.** Prefer the shortest version that is still clear: reuse existing helpers, delete dead paths and unused props/state, one job per function. If a diff grows with no user-visible benefit, shrink it before reporting.
9. **Comment short and useful.** One plain line saying _why_ (workaround, compliance gate, ordering rule), in words a non-author understands. Never restate a name, never write multi-line JSDoc on plain fields, never narrate the next line.
10. **Do not commit when a coding task finishes.** Leave the working tree uncommitted, report the change in Vietnamese by file/screen (the user reviews from chat, not from a diff), and commit only when they explicitly ask to commit or push. Background work such as `docs/` regeneration for CI is fine to leave staged/uncommitted too.

**Commit messages:** Conventional Commits — `<type>(<scope>): <subject>`. Allowed types: `build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test`; scope lowercase; subject ≤ 100 chars, no trailing period, no Title Case. Enforced by `.husky/commit-msg` (commitlint) and the CI `commits` job, so `update`, `fix bug` or `wip` are rejected. Merge commits are ignored automatically.

New features: one vertical slice (DTO + service + one screen + unit tests). No budgets/offline until the core loop is solid.

Prisma 7 client output: `backend/generated/prisma`. Queries go through `PrismaService` (`pg` adapter).

Nest emits `dist/src/main.js` (`prisma.config.ts` widens `rootDir`). Entrypoint must run that file, not `dist/main`.

## 9. Database — two jobs

**A. Data** (rows): app or DBeaver. No migration.

**B. Schema** (columns/tables):

```
schema.prisma  →  prisma migrate dev --name ...   # Mac, backend/
               →  copy migrations to EC2
               →  docker compose exec api bun x prisma migrate deploy
               →  if Nest code changed: compose up -d --build
```

Initial migration `20260808103006_init` **only creates `User`**. `Wallet` / `Category` / `Transaction` landed in `20260816024100_add_finance_tables` (applied manually on prod). Never `migrate dev` locally and skip `migrate deploy` on AWS — the API returns 500 `TableDoesNotExist`.

List tables on the **API** Postgres (`deploy-postgres-1`):

```bash
cd ~/monevo
docker compose -f deploy/docker-compose.yml exec postgres \
  psql -U monevo -d monevo -c '\dt'
```

Prisma table names: `"User"`, `"Wallet"`, `"Category"`, `"Transaction"`, `"Budget"`, `"Reminder"` (quoted, PascalCase).

## 10. DBeaver

SSH tunnel to `127.0.0.1:5432` **on EC2**, not Homebrew Postgres on the Mac.

1. EC2: postgres in `deploy/docker-compose.yml` binds `127.0.0.1:5432:5432` (do not open 5432 on the security group).
2. DBeaver Main: host `127.0.0.1`, port `5432`, db/user `monevo`, password = `POSTGRES_PASSWORD` on EC2.
3. SSH: host = public IP, user `ec2-user`, key `.pem`.
4. Driver properties: `sslmode=disable`.

`role "monevo" does not exist` → SSH tunnel off (you hit Mac Postgres).  
`Connection reset` → nothing listening on 5432 on EC2.

**Do not** run the root `docker-compose.yml` on EC2 (it creates a second `monevo-postgres:5433` and mixes databases). Prod is only `deploy/docker-compose.yml`.

## 11. Deploy API (Nest/Docker changes)

EC2 has a 2G swap file (`/swapfile`) — required on `t3.micro`. Reboot drops swap unless `/etc/fstab` is set.

```bash
# Mac: copy needed sources (never rsync node_modules)
# EC2:
cd ~/monevo
docker compose -f deploy/docker-compose.yml up -d --build
```

Entrypoint: `prisma migrate deploy`, then `node dist/src/main.js`. First build ~5–15 minutes.

Compose now also runs `caddy` on 80/443. It obtains/renews the Let's Encrypt
certificate for `API_DOMAIN` and proxies to `api:3000`. The API port is bound
to `127.0.0.1` on the host, so only Caddy can reach it from outside.

Security group: SSH 22 = My IP; HTTP 80 + HTTPS 443 = 0.0.0.0/0. Port 3000 must
stay closed to the public. No RDS, no ALB.

AWS **trial** account: service stops when credits run out. Stop the instance to save credits; Start may **change the public IP**.

## 12. CI

`.github/workflows/ci.yml` — backend lint/typecheck/test/build, frontend lint/typecheck/test, audit. Triggers: PR/push to **`main`**. Work on `dev-hieu` does not run CI until a PR targets `main`.

## 13. Next work (do not skip ahead)

Shipped: email/password + Google/Clerk auth, transactions with search/filter/
sort/pagination, budgets, bill reminders, insights, CSV export, receipt photo
attachments, HTTPS API.

1. Excel export / reports.
2. Offline caching & sync.
3. Play Store internal testing / production release.
4. Replace the temporary API domain with a real domain before public release.

## 14. Known mistakes — do not repeat

| Symptom                        | Cause                                          |
| ------------------------------ | ---------------------------------------------- |
| `cd ~/monevo` fails on Mac     | Wrong machine                                  |
| Docker sock error on Mac       | Docker commands belong on EC2                  |
| `scp` cannot find `/Users/...` | You are already inside SSH                     |
| `logs api--tail`               | Missing space: `logs api --tail 80`            |
| `Cannot find module dist/main` | Use `dist/src/main.js`                         |
| 500 on Wallet/Transaction      | Missing tables — migration not applied         |
| SSH hangs                      | `t3.micro` OOM — reboot + swap                 |
| Browser Instance Connect fails | SG SSH is My IP only                           |
| HTTPS cert timeout / `000`     | SG 80/443 closed or DNS wrong                  |
| API 502 from Caddy             | API container down / not on `api:3000`         |
| `http://IP:3000` unreachable   | Intentional: API binds `127.0.0.1`             |
| `/auth/login` 404 in prod      | Legacy password auth is off — use Clerk/Google |
| `/api` Swagger 404 in prod     | Intentionally disabled by default              |
| Play Data safety encryption    | Release build must use `https://` URL          |

## 15. Expo & Frontend Design

1. Read [frontend/AGENTS.md](file:///frontend/AGENTS.md) and Expo SDK 57 docs before changing native/UI code.
2. **Mandatory Frontend Design**: For all UI/UX and styling tasks, you **MUST** read and apply the [frontend-design skill](file:///.agents/skills/frontend-design/SKILL.md) to ensure deliberate visual identity, non-generic typography/palettes, and intentional aesthetics.

## 16. Play Store release (Android)

Play Console account exists (personal account, `com.monevo.app`). `frontend/android/` is
generated by `expo prebuild` and gitignored — never hand-edit it.

```bash
cd frontend
bun run --filter frontend keystore:setup        # once: credentials/monevo-upload.jks + keystore.properties (gitignored)
bun run --filter frontend android:aab           # prebuild + bundleRelease -> android/app/build/outputs/bundle/release/app-release.aab
bun run --filter frontend android:aab --version-code 2 --version-name 1.0.1   # bump for every upload
```

- **Release notes for every build:** after `android:aab` finishes, include ready-to-paste
  Play Console release notes in the reply for both locales — `<vi>…</vi>` and
  `<en-US>…</en-US>` — summarizing the user-visible changes since the previous
  `versionCode` (keep each under Play's 500-character limit).
- **Release order for the in-app update prompt** (`GET /app/version`, TODO-015): upload the
  AAB to the `alpha` track and stop there — the API reads the Play track (service account set
  via `PLAY_SERVICE_ACCOUNT_JSON`, cached ~30 min) and only counts releases with status
  `completed`, so the prompt cannot appear before Play can serve the build. Release names
  like `1.0.14` or Play-generated `18 (1.0.16)` both become `latestVersion: "1.0.14"` /
  `"1.0.16"`. `LATEST_BUILD` /
  `LATEST_VERSION` in `deploy/.env` are now only the offline fallback when the Play lookup is
  disabled or fails (leave `LATEST_BUILD=0` for the default); `MIN_BUILD` stays env-driven
  and applies even without Play. See `deploy/README.md` for the one-time service-account setup.

- Signing is injected by `plugins/withReleaseSigning.js` (registered in `app.json`). It reads
  `credentials/keystore.properties`; if the file is absent the release falls back to the **debug**
  key and logs a warning (Play rejects that). Validated with `:app:signingReport`.
- `credentials/` holds the upload key + passwords. Never commit, never delete: losing it blocks all
  future updates (Play App Signing must be on; default for new apps).
- `android:aab` refuses to build unless `EXPO_PUBLIC_API_URL` is `https://` and the Clerk key is
  `pk_live_`.
- Before building, check Play Console for an existing draft: a draft reserves its `versionCode`,
  so the new build must use a higher number or upload fails with "Mã phiên bản … đã được sử dụng".
- Any plugin/permission that declares `CAMERA` (e.g. `expo-image-picker`) makes Android imply
  `android.hardware.camera` is required and Play drops camera-less devices from the catalog.
  Keep `frontend/plugins/withOptionalCameraFeature` declaring camera + autofocus as
  `required="false"` (covered by a unit test).
- Personal developer accounts need **closed testing with ≥12 testers for 14 continuous days** before
  production access can be requested. Plan that gate before any launch date.
- Play Console forms: Privacy Policy `https://api.monevoapp.me/legal/privacy`, Terms
  `/legal/terms`, account deletion `/legal/account-deletion`, Data safety (email, name, financial
  info, photos or videos — optional receipt photos attached by the user; encrypted in transit),
  Content rating (Finance), target audience 18+, no ads, and the
  **Financial features** declaration (personal finance management — not lending/transfer).

## 17. Roadmap / TODO workflow (`tasks/`)

Ideas and known work are captured as roadmap files so nothing is forgotten and
anyone (human or agent) can pick up the next open item. Same model as Orbit,
trimmed down: no streams, no German twins.

- **Source of truth:** one file per task — `tasks/TODO-NNN.md` (TOML frontmatter
  between `+++` fences + markdown body with `## Context` and
  `## Acceptance criteria`). See [tasks/README.md](tasks/README.md).
- **Generated:** `TODO.md` — a dashboard grouped by status. **Never hand-edit it**;
  run `bun run todo render`. Prettier ignores it.
- **Statuses:** `open · wip · done · obsolete`. Priorities `P9` (highest) … `P1`.
  Buckets: `Correctness · Hardening · Prevention · Security · Performance ·
Architecture · Docs · Migration · Cleanup`.

```bash
bun run todo new --title "<idea>" --bucket Architecture --prio P5 --area "..."
bun run todo list                 # open items, highest priority first
bun run todo claim TODO-NNN       # status=wip, agent=$AGENT_ID (fallback: git user.name)
bun run todo claim TODO-NNN --steal --reason "..."
bun run todo done TODO-NNN --commit <hash>
bun run todo render               # regenerate TODO.md
bun run todo check                # CI gate: TODO.md fresh + frontmatter valid
```

Rules:

- Capture immediately, **do not claim** on capture — `status = "open"`, `agent = ""`.
- One task per file, `id` always equals the filename; never reuse a number
  (mark abandoned work `obsolete` instead of deleting it).
- Claim before working, `done` only after the change is merged.
- `--git` also commits the roadmap files as `chore(todo): …`; it refuses to run on
  `main`/`master` (see §4b).
- The tooling has unit tests: `bun run test:roadmap` (part of `bun run test`).

**Capture flow with the user (mandatory):** after creating one or more
`tasks/TODO-NNN.md` files, summarize what was just captured in chat (short recap —
id, title, priority, bucket, the gist of the acceptance criteria). Then **stop** and wait:
only after the user explicitly approves/confirms do you move the roadmap files to `main`
and push (see §4b — `main` is reached by merging `dev-hieu`, never by committing on it).
