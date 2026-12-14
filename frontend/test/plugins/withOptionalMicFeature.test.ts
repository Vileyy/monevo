const { applyOptionalMicFeature } = require('../../plugins/optionalMicFeature');

/** Trimmed copy of the manifest expo prebuild generates for Monevo. */
function manifestFixture() {
  return {
    'uses-permission': [
      { $: { 'android:name': 'android.permission.INTERNET' } },
      { $: { 'android:name': 'android.permission.RECORD_AUDIO' } },
    ],
    application: [{ $: { 'android:name': '.MainApplication' } }],
  };
}

describe('applyOptionalMicFeature', () => {
  it('marks the microphone as not required so Play keeps mic-less devices', () => {
    const { manifest, applied } = applyOptionalMicFeature(manifestFixture());

    expect(applied).toBe(true);
    expect(manifest['uses-feature']).toEqual([
      {
        $: {
          'android:name': 'android.hardware.microphone',
          'android:required': 'false',
        },
      },
    ]);
    // Permissions must survive untouched.
    expect(manifest['uses-permission']).toHaveLength(2);
  });

  it('is idempotent when the feature is already declared', () => {
    const first = applyOptionalMicFeature(manifestFixture()).manifest;
    const second = applyOptionalMicFeature(first);

    expect(second.applied).toBe(false);
    expect(second.manifest['uses-feature']).toHaveLength(1);
  });

  it('keeps other declared features', () => {
    const manifest = {
      ...manifestFixture(),
      'uses-feature': [
        {
          $: {
            'android:name': 'android.hardware.camera',
            'android:required': 'false',
          },
        },
      ],
    };

    const result = applyOptionalMicFeature(manifest).manifest;

    expect(result['uses-feature']).toHaveLength(2);
    expect(result['uses-feature'][0].$['android:name']).toBe(
      'android.hardware.camera',
    );
    expect(result['uses-feature'][1].$['android:name']).toBe(
      'android.hardware.microphone',
    );
  });

  it('places the feature before <application> so the manifest still parses', () => {
    const result = applyOptionalMicFeature(manifestFixture()).manifest;
    const keys = Object.keys(result);

    expect(keys.indexOf('uses-feature')).toBeGreaterThan(-1);
    expect(keys.indexOf('uses-feature')).toBeLessThan(
      keys.indexOf('application'),
    );
  });
});
