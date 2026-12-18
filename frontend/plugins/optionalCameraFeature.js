/**
 * `expo-image-picker` declares `android.permission.CAMERA`, and Android treats
 * that permission as implying `android.hardware.camera` is required. Receipt
 * photos are optional, so camera hardware must be declared as not required or
 * Play drops camera-less tablets/desktops/cars from the supported catalog.
 *
 * The manifest schema also fixes element order: `uses-feature` must sit before
 * `<application>`, so the key is re-inserted instead of appended.
 */
const OPTIONAL_CAMERA_FEATURES = [
  'android.hardware.camera',
  'android.hardware.camera.autofocus',
];

function applyOptionalCameraFeature(manifest) {
  const features = manifest['uses-feature'] ?? [];
  const existingNames = new Set(
    features.map((feature) => feature?.$?.['android:name']),
  );
  const missing = OPTIONAL_CAMERA_FEATURES.filter(
    (name) => !existingNames.has(name),
  );

  if (missing.length === 0) {
    return { manifest, applied: false };
  }

  const nextFeatures = [
    ...features,
    ...missing.map((name) => ({
      $: {
        'android:name': name,
        'android:required': 'false',
      },
    })),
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

module.exports = { applyOptionalCameraFeature };
