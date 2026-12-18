const {
  applyOptionalCameraFeature,
} = require('../../plugins/optionalCameraFeature');

function manifestFixture() {
  return {
    'uses-permission': [{ $: { 'android:name': 'android.permission.CAMERA' } }],
    'uses-feature': [
      {
        $: {
          'android:name': 'android.hardware.microphone',
          'android:required': 'false',
        },
      },
    ],
    application: [{ $: { 'android:name': '.MainApplication' } }],
  };
}

describe('applyOptionalCameraFeature', () => {
  it('marks camera hardware as optional so Play keeps camera-less devices', () => {
    const { manifest, applied } = applyOptionalCameraFeature(manifestFixture());

    expect(applied).toBe(true);
    expect(manifest['uses-feature']).toEqual([
      {
        $: {
          'android:name': 'android.hardware.microphone',
          'android:required': 'false',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.camera',
          'android:required': 'false',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.camera.autofocus',
          'android:required': 'false',
        },
      },
    ]);
    expect(manifest['uses-permission']).toHaveLength(1);
  });

  it('is idempotent when the features are already declared', () => {
    const first = applyOptionalCameraFeature(manifestFixture()).manifest;
    const second = applyOptionalCameraFeature(first);

    expect(second.applied).toBe(false);
    expect(second.manifest['uses-feature']).toHaveLength(3);
  });

  it('places the features before <application> so the manifest still parses', () => {
    const result = applyOptionalCameraFeature(manifestFixture()).manifest;
    const keys = Object.keys(result);

    expect(keys.indexOf('uses-feature')).toBeGreaterThan(-1);
    expect(keys.indexOf('uses-feature')).toBeLessThan(
      keys.indexOf('application'),
    );
  });
});
