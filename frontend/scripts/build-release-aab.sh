#!/usr/bin/env bash
#
# Build the Play-ready Android App Bundle (AAB).
#
#   bun run --filter frontend android:aab
#
# Steps: sanity-check the release env, regenerate android/ (so the release
# signing plugin applies), run `bundleRelease`, print the artifact path/hash.
#
# Optional:
#   --no-prebuild   skip `expo prebuild` and bundle the existing android/ folder
#   --version-code N --version-name X.Y.Z
#                   set versions before building (also written to app.json)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
CREDENTIALS_FILE="${PROJECT_DIR}/credentials/keystore.properties"
AAB_PATH="${PROJECT_DIR}/android/app/build/outputs/bundle/release/app-release.aab"

say() { printf '%s\n' "$*"; }
fail() { printf 'error: %s\n' "$*" >&2; exit 1; }

RUN_PREBUILD=1
VERSION_CODE=""
VERSION_NAME=""

while [ $# -gt 0 ]; do
  case "$1" in
    --no-prebuild) RUN_PREBUILD=0 ;;
    --version-code) VERSION_CODE="${2:?--version-code needs a number}"; shift ;;
    --version-name) VERSION_NAME="${2:?--version-name needs a value}"; shift ;;
    -h|--help)
      sed -n '2,17p' "$0"
      exit 0
      ;;
    *) fail "unknown argument: $1" ;;
  esac
  shift
done

cd "${PROJECT_DIR}"

[ -f "${CREDENTIALS_FILE}" ] || fail "missing credentials/keystore.properties — run: bun run --filter frontend keystore:setup"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

case "${EXPO_PUBLIC_API_URL:-}" in
  https://*) ;;
  *) fail "EXPO_PUBLIC_API_URL must be an https:// URL for a Play release (got '${EXPO_PUBLIC_API_URL:-unset}')" ;;
esac

case "${EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY:-}" in
  pk_live_*) ;;
  "") fail "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is unset — a release build needs pk_live_" ;;
  *) fail "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is not a pk_live_ key — Clerk test keys break Google sign-in for reviewers" ;;
esac

if [ -n "${VERSION_CODE}" ] || [ -n "${VERSION_NAME}" ]; then
  node - "${VERSION_CODE}" "${VERSION_NAME}" <<'NODE'
const fs = require('fs');
const path = 'app.json';
const [, , versionCode, versionName] = process.argv;
const json = JSON.parse(fs.readFileSync(path, 'utf8'));
if (versionCode) json.expo.android.versionCode = Number(versionCode);
if (versionName) {
  json.expo.version = versionName;
  json.expo.android.versionName = versionName;
}
fs.writeFileSync(path, `${JSON.stringify(json, null, 2)}\n`);
console.log(`app.json version: ${json.expo.version} (versionCode ${json.expo.android.versionCode})`);
NODE
fi

if [ "${RUN_PREBUILD}" -eq 1 ]; then
  say 'Regenerating android/ from app config (applies plugin release signing)...'
  npx expo prebuild --platform android --no-install

  # An interrupted prebuild can leave android/ half-written (no gradlew).
  if [ ! -f android/gradlew ]; then
    say 'android/ looks incomplete — regenerating from scratch...'
    rm -rf android
    npx expo prebuild --platform android --no-install
  fi
fi

[ -f android/gradlew ] || fail "android/ was not generated — run: npx expo prebuild --platform android --no-install"

grep -q "MONEVO_RELEASE_SIGNING" android/app/build.gradle \
  || fail "release signing was not injected into android/app/build.gradle — is \"./plugins/withReleaseSigning\" in app.json plugins?"

APP_VARIANT=production EAS_BUILD_PROFILE=production \
  ./android/gradlew -p android bundleRelease

[ -f "${AAB_PATH}" ] || fail "bundle not found at ${AAB_PATH}"

SIZE="$(du -h "${AAB_PATH}" | cut -f1)"
SHA="$(shasum -a 256 "${AAB_PATH}" | cut -d ' ' -f1)"

say ''
say 'Release AAB ready.'
say "  path   : ${AAB_PATH}"
say "  size   : ${SIZE}"
say "  sha256 : ${SHA}"
say ''
say 'Next: Play Console → Testing → Internal testing → Create new release → upload this file.'
