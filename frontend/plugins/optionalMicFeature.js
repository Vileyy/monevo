/**
 * Android treats `RECORD_AUDIO` as implying `android.hardware.microphone` is
 * required, which drops every device without a mic from Play's catalog (6
 * phones + 10 tablets for Monevo 1.0.15). Dictation is optional, so the feature
 * has to be declared as not required.
 *
 * The manifest schema also fixes element order: `uses-feature` must sit before
 * `<application>`, so the key is re-inserted instead of appended.
 */
function applyOptionalMicFeature(manifest) {
  const features = manifest['uses-feature'] ?? [];

  if (
    features.some(
      (feature) =>
        feature?.$?.['android:name'] === 'android.hardware.microphone',
    )
  ) {
    return { manifest, applied: false };
  }

  const nextFeatures = [
    ...features,
    {
      $: {
        'android:name': 'android.hardware.microphone',
        'android:required': 'false',
      },
    },
  ];

  const ordered = {};
  let placed = false;
  for (const [key, value] of Object.entries(manifest)) {
    if (key === 'uses-feature') continue;

    if (key === 'application' && !placed) {
      ordered['uses-feature'] = nextFeatures;
      placed = true;
    }
    ordered[key] = value;
  }
  if (!placed) ordered['uses-feature'] = nextFeatures;

  return { manifest: ordered, applied: true };
}

module.exports = { applyOptionalMicFeature };
