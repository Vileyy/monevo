+++
id = "TODO-015"
title = "Derive the in-app update check from the Play track"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Infra"
agent = "Vileyy"
commit = "96fc3c0"
created = "2026-12-13"
updated = "2026-12-15"
+++
# TODO-015 · Derive the in-app update check from the Play track

## Context

The in-app update prompt is driven by `GET /app/version`, which today returns
`LATEST_BUILD` / `LATEST_VERSION` / `MIN_BUILD` straight from `deploy/.env`
(see `backend/src/app-version/` and `deploy/docker-compose.yml`). Every release therefore
needs a human to notice that Google finished reviewing the AAB on the closed-testing
`alpha` track, then edit `deploy/.env` and `docker compose up -d api`. Bumping early sends
testers to a listing that still serves the old build; forgetting it leaves everyone on the
old version with no prompt.

Google offers no webhook/push for "release is live", so the API has to ask. Play Developer
API (`androidpublisher`) exposes the track state, and the release `status` is the source of
truth: a freshly uploaded release sits in `draft` / `inProgress` while it is in review, and
only becomes `completed` once it is approved and rolled out to 100% of the track. Reading
that status removes the manual step and, more importantly, makes it impossible for the
prompt to appear before Play can actually serve the new build.

Decided flow (see the roadmap discussion):

1. Upload the AAB to the `alpha` track as today — nothing else.
2. App opens → `GET /app/version`.
3. Backend serves a cached answer (TTL ~30 min); on a miss it fetches the `alpha` track.
4. Only releases with `status = completed` count as published; the highest `versionCode`
   among them becomes `latestBuild`.
5. App compares its own native build with `latestBuild` and shows the update dialog when
   it is older.
6. `draft` / `inProgress` / `halted` releases are ignored, so testers are never sent to a
   listing that still offers their current build.
7. If the Play call fails, the env values remain the fallback so the app never breaks.

## Acceptance criteria

- [ ] **AC-1 —** `GET /app/version` keeps its current response shape (`latestBuild`, `latestVersion`, `minBuild`) so the mobile client needs no change.
- [ ] **AC-2 —** When the `alpha` track has a release with `status = completed` whose `versionCode` is higher than the env value, the endpoint returns that `versionCode` as `latestBuild` and the release name as `latestVersion`.
- [ ] **AC-3 —** A release that is still `draft`, `inProgress` or `halted` never changes the response — the previous published build keeps being reported.
- [ ] **AC-4 —** Play API results are cached in memory for a documented TTL (~30 min) and the endpoint makes at most one Play call per TTL window regardless of request volume.
- [ ] **AC-5 —** Any Play API failure (missing credentials, 401/403, timeout, malformed response) falls back to the env values and logs one bounded warning — no 500, no request amplification.
- [ ] **AC-6 —** Credentials are read from a service-account JSON path given by env (e.g. `PLAY_SERVICE_ACCOUNT_JSON`), never committed, and documented in `deploy/.env.example`; an unset path simply disables the Play lookup.
- [ ] **AC-7 —** `MIN_BUILD` stays env-driven and still wins: a device below `MIN_BUILD` is blocked even when the Play check is unavailable.
- [ ] **AC-8 —** Unit tests cover the status filter (completed vs draft/inProgress/halted), the "highest versionCode wins" rule, the TTL cache (one fetch for repeated calls), and every fallback path (`*.spec.ts` under `backend/test/app-version/`), per AGENTS.md §8.
- [ ] **AC-9 —** `deploy/README`/`deploy/.env.example` and `AGENTS.md` §16 describe the new release order: upload the AAB, and stop touching `LATEST_BUILD` (it becomes the offline fallback only).
- [ ] **AC-10 —** Gates clean: `bun run lint`, `bun run typecheck`, `bun run format:check`, `bun run test`.

## Notes

- Backend: extend `backend/src/app-version/` with a Play client (direct REST call is enough — no Google SDK needed) plus a small in-memory cache; keep the controller contract unchanged.
- Setup outside the repo: Google Cloud service account, Play Console → Setup → API access → grant "view app information" + release permissions for `com.monevo.app`, download the JSON key, place it on EC2 under `deploy/` (gitignored) and mount it read-only into the `api` container.
- Play API returns only `versionCodes`, not the marketing version name: `latestVersion` comes from the **release name you type in Play Console**, so releases must be named `1.0.14` style.
- Fallback plan if the service account cannot be provisioned: a scheduled job that polls the same endpoint/track and rewrites `deploy/.env` (still removes the human from the loop, just less elegant).
- Do not show the prompt for a version that Play has not published: that is the whole point of filtering on `completed`.
