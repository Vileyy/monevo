/**
 * Expo config plugin: keeps devices without a microphone in Play's device
 * catalog. `android/` is generated (gitignored), so the manifest fix is
 * re-applied on every `expo prebuild`.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const { applyOptionalMicFeature } = require('./optionalMicFeature');

module.exports = function withOptionalMicFeature(config) {
  return withAndroidManifest(config, (manifestConfig) => {
    const { manifest } = applyOptionalMicFeature(
      manifestConfig.modResults.manifest,
    );
    manifestConfig.modResults.manifest = manifest;
    return manifestConfig;
  });
};
