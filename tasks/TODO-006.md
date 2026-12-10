+++
id = "TODO-006"
title = "Add in-app update prompt driven by an API version endpoint"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Mobile"
agent = "Vileyy"
commit = "2bdd672"
created = "2026-12-10"
updated = "2026-12-10"
+++
# TODO-006 · Add in-app update prompt driven by an API version endpoint

## Context

Closed-testing testers currently have no way to know a newer build is on Play.
After a release, `frontend/app.json` bumps `android.versionCode` (currently
`11`) but nothing inside the app reacts: `frontend/src/lib/app-version.ts`
only formats the label `v1.0.9 (11)` shown at the bottom of Profile
(`frontend/src/app/(tabs)/profile.tsx`), and `expo-application` /
`expo-constants` are used purely for display. The only signal is the Play Store
itself, which testers often ignore for days.

There is no API endpoint exposing the current release numbers, and `GET /health`
(`backend/src/app.controller.ts`) returns only `{"status":"ok"}`. Guards are
applied per controller (`@UseGuards(JwtAuthGuard)` in
`backend/src/transactions|wallets|budgets|users` controllers), so a new
controller without the guard is publicly reachable, exactly like
`backend/src/currency/currency.controller.ts` (`/currency/rates`) which the app
also calls on the login screen.

Goal: when a build goes live on Play, the app tells the tester on next launch
and offers an update; a hard floor can force it for broken builds.

## Acceptance criteria

- [ ] **AC-1 —** `GET /app/version` exists in the backend, is public (no JWT),
      and returns `{ latestBuild, latestVersion, minBuild, storeUrl }` read from
      env (`LATEST_BUILD`, `LATEST_VERSION`, `MIN_BUILD`, default store URL
      `market://details?id=com.monevo.app`), with sane defaults when the env
      vars are unset so an unconfigured API never forces an update.
- [ ] **AC-2 —** The app calls the endpoint once per launch after auth hydration
      (root layout), compares `Application.nativeBuildVersion` against
      `latestBuild`, and shows a modal only when the installed build is older.
      A network error or timeout never blocks startup and never shows the modal.
- [ ] **AC-3 —** The modal shows the installed and available version labels, has
      **Update** (opens `storeUrl`, falling back to the Play Store HTTPS link on
      web/simulator) and **Later**; when `installedBuild < minBuild` the
      **Later** action is absent and the modal cannot be dismissed.
- [ ] **AC-4 —** Tapping **Later** stores the dismissed build number via
      `saveStorage`/`getStorage` (`frontend/src/lib/persistent-storage.ts`) so
      the same build is not prompted again; a newer `latestBuild` prompts again.
- [ ] **AC-5 —** `deploy/.env.example` and `README`/`AGENTS.md` note the new
      variables and the release order: upload the AAB first, then raise
      `LATEST_BUILD` after Play publishes it.
- [ ] **AC-6 —** Unit tests added: backend spec for the new endpoint/service
      defaults and env parsing (`backend/src/app-version/*.spec.ts`), frontend
      tests for the "should update?" decision helper and the dismiss-tracking
      logic (`frontend/test/**/*.test.ts`).

## Notes

- Backend: new `backend/src/app-version/` module (controller + service), mirror
  `backend/src/currency/currency.module.ts`; register in `app.module.ts`.
- Frontend: helper in `frontend/src/lib/app-version.ts` (pure
  `compareBuilds`/`shouldPromptUpdate`), a modal component under
  `frontend/src/components/ui/`, hooking in `frontend/src/app/_layout.tsx`;
  reuse the modal styling already used by `profile.tsx`.
- Depends on the Play release flow in AGENTS.md §16 (`bun run --filter
  frontend android:aab --version-code N --version-name X.Y.Z`).
- Optional follow-up (not part of this ticket): Play In-App Updates via Play
  Core, which needs a config plugin because `frontend/android/` is generated.
