/**
 * Expo config plugin: signs `release` builds with the Play upload keystore.
 *
 * `android/` is generated (gitignored), so the signing config cannot live there
 * by hand — it is re-applied on every `expo prebuild`. Credentials live outside
 * the generated folder in `frontend/credentials/` (also gitignored):
 *
 *   credentials/monevo-upload.jks
 *   credentials/keystore.properties
 *
 * Create them with `bun run --filter frontend keystore:setup`.
 * Without them the plugin is a no-op, which keeps CI / EAS Build working.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const { injectReleaseSigning } = require('./releaseSigningGradle');

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    const { contents, applied } = injectReleaseSigning(
      gradleConfig.modResults.contents,
    );
    gradleConfig.modResults.contents = contents;

    if (!applied) {
      // Already injected (idempotent when a plugin runs twice).
      return gradleConfig;
    }

    return gradleConfig;
  });
};
