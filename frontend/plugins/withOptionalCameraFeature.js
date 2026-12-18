/**
 * Expo config plugin: keeps camera-less devices in Play's device catalog.
 * `android/` is generated (gitignored), so the manifest fix is re-applied on
 * every `expo prebuild`.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const { applyOptionalCameraFeature } = require('./optionalCameraFeature');

module.exports = function withOptionalCameraFeature(config) {
  return withAndroidManifest(config, (manifestConfig) => {
    const { manifest } = applyOptionalCameraFeature(
      manifestConfig.modResults.manifest,
    );
    manifestConfig.modResults.manifest = manifest;
    return manifestConfig;
  });
};
