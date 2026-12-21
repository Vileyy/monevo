<p align="center">
  <img src=".github/assets/icon.png" width="120" alt="Monevo app icon" />
</p>

<h1 align="center">Monevo</h1>

<p align="center">
  <strong>Know where your money goes.</strong><br />
  A personal finance app for Android: record spending in seconds, keep wallets, budgets and bills in one place, and see where the money actually goes.
</p>

<p align="center">
  <a href="https://github.com/Vileyy/monevo/actions/workflows/ci.yml"><img src="https://github.com/Vileyy/monevo/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Expo-SDK%2057-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 57" />
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 11" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/platform-Android-3DDC84?style=flat-square&logo=android&logoColor=white" alt="Android" />
</p>

---

## Features

| Area             | What you get                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Wallets**      | Multiple wallets with live balances and a hide-balance toggle                                                                                   |
| **Transactions** | Income and expenses, notes with voice dictation, custom categories, search/filters/sort/pagination, receipt photos, CSV export                  |
| **Budgets**      | Monthly limits per category, overspending warnings                                                                                              |
| **Reminders**    | Bill due dates with scheduled local notifications, plus optional consented bank-notification sync                                               |
| **Recurring**    | Scheduled income/expenses auto-generated once per occurrence with pre-due local reminders                                                       |
| **Insights**     | Period totals, category breakdown and charts                                                                                                    |
| **Assistant**    | Floating mascot with preset questions plus a server-computed monthly report, optional AI phrasing and a category chart                          |
| **Accounts**     | Google sign-in via Clerk, optional guest sign-in, secure session storage and biometric unlock (legacy email/password is disabled in production) |
| **Offline**      | Last wallets/transactions cached for cold start; transactions created offline are queued and replayed                                           |
| **Extras**       | In-app update prompt driven by the Play track; optional AdMob banners (off by default)                                                          |

Not built yet: Excel export / reports, iOS release.

## Stack

| Layer    | Technology                                                                  |
| -------- | --------------------------------------------------------------------------- |
| App      | Expo SDK 57, Expo Router, React Native 0.86, Zustand, Axios, Reanimated     |
| API      | NestJS 11, JWT, class-validator, Swagger                                    |
| Database | PostgreSQL 17, Prisma 7 (`prisma-client` + `@prisma/adapter-pg`)            |
| Auth     | Clerk (Google sign-in) issuing the API JWT, plus biometric unlock on device |
| Infra    | Docker Compose on a single EC2 instance, GitHub Actions CI                  |

## Repository layout

```text
monevo/
├── frontend/                 Expo app (src/app = routes, src/store, src/services)
├── backend/                  NestJS API (src/<feature>, prisma/ = schema + migrations)
├── docs/                     Published legal pages (GitHub Pages)
├── deploy/                   Production Compose file + entrypoint
├── docker-compose.yml        Local PostgreSQL only
└── AGENTS.md                 Operational source of truth
```

## Getting started

Requirements: Bun 1.4+, Node 22+ (runtime), Docker, and a development build on an Android device (Expo Go does not include the app's custom native modules).

```bash
bun install
docker compose up -d          # PostgreSQL 17 on 127.0.0.1:5432 (monevo / monevo_dev)
```

Create the environment files:

- `frontend/.env` — copy `frontend/.env.example`, then set `EXPO_PUBLIC_API_URL` plus the Clerk and PostHog keys.
- `backend/.env` — `DATABASE_URL=postgresql://monevo:monevo_dev@127.0.0.1:5432/monevo`, plus `JWT_SECRET` and `CLERK_SECRET_KEY`.

Run the API and the app:

```bash
cd backend && bunx prisma migrate deploy
bun run --filter backend start:dev     # http://localhost:3000 — Swagger at /api, health at /health

cd frontend && bunx expo start
```

`EXPO_PUBLIC_API_URL` is baked in at bundle time: restart Expo after editing it, and point it at an address the phone can reach (LAN or public IP), not `localhost`.

## Commands

| Command                                   | What it does                 |
| ----------------------------------------- | ---------------------------- |
| `bun run test`                            | Unit tests for both packages |
| `bun run lint`                            | ESLint for both packages     |
| `bun run typecheck`                       | TypeScript, no emit          |
| `bun run format` / `bun run format:check` | Prettier across the repo     |
| `bun run build`                           | Compile the API              |
| `bun run --filter backend db:seed`        | Seed development data        |

## Quality gates

- **Pre-commit** (Husky, installed by `bun install`) — runs the unit tests, then ESLint, Prettier and TypeScript on staged files. A failure blocks the commit.
- **CI** on pull requests to `main` and pushes to `main` / `feature/**` — roadmap checks, lint, typecheck, tests, build, legal-site freshness, formatting check, commit-message lint and dependency audit.
- **Commit messages** follow Conventional Commits (`feat(app): add currency picker`) and are checked by commitlint on commit and in CI.
- One Prettier config at the repository root, so every contributor commits the same style.

## Request flow

```text
Expo  →  Axios (EXPO_PUBLIC_API_URL, https://)
      →  Caddy :443 (Let's Encrypt)
      →  NestJS :3000 (internal)
      →  JWT guard on user data routes
      →  Prisma (pg adapter)
      →  PostgreSQL
```

Public: `POST /auth/register`, `POST /auth/login`, `POST /auth/clerk`, `POST /auth/guest`, `/health`, `/app/version`, `/currency/rates` and `/legal/*`. The app signs in with Google through Clerk, `POST /auth/clerk` exchanges the Clerk session for an API JWT, and the session is cached in `expo-secure-store`. `/auth/register` and `/auth/login` are legacy password routes disabled in production (404 unless `PASSWORD_AUTH_ENABLED=true`). `/auth/guest` backs the optional guest sign-in.

## Deployment

Production is a single EC2 instance running `deploy/docker-compose.yml` (Caddy + API + PostgreSQL). Caddy terminates HTTPS with a Let's Encrypt certificate and proxies to the API over the internal Docker network. The API container applies migrations and then starts the compiled server. Machines, environment files, database access, deploy steps and known pitfalls are documented in [AGENTS.md](AGENTS.md) — read it before touching production.

## Documentation

- [AGENTS.md](AGENTS.md) — stack, machines, env files, deploy and troubleshooting.
- `docs/` — privacy policy, terms of service and account deletion pages, generated by `bun run --filter backend legal:build` and published from `main`.

## License

Private project. License terms will be added before public release.
