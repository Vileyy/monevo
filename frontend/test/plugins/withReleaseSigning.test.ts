 
const {
  injectReleaseSigning,
  MARKER,
} = require('../../plugins/releaseSigningGradle');

/** Trimmed copy of the release/signing part of a freshly generated build.gradle. */
const GRADLE_FIXTURE = `apply plugin: "com.android.application"

android {
    namespace 'com.monevo.app'
    defaultConfig {
        applicationId 'com.monevo.app'
        versionCode 1
        versionName "1.0.0"
    }
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }
}
`;

describe('injectReleaseSigning', () => {
  it('adds a properties loader before the android block', () => {
    const { contents } = injectReleaseSigning(GRADLE_FIXTURE);

    expect(contents).toContain(MARKER);
    expect(contents).toContain(
      'rootProject.file("../credentials/keystore.properties")',
    );
    expect(contents.indexOf('def useReleaseKeystore')).toBeLessThan(
      contents.indexOf('android {'),
    );
  });

  it('adds a release signingConfig fed by keystore.properties', () => {
    const { contents } = injectReleaseSigning(GRADLE_FIXTURE);

    expect(contents).toContain(
      "storeFile file(keystoreProperties.getProperty('storeFile'))",
    );
    expect(contents).toContain(
      "keyAlias keystoreProperties.getProperty('keyAlias')",
    );
    // release block sits before the debug block, inside signingConfigs
    expect(contents.indexOf('signingConfigs {')).toBeLessThan(
      contents.indexOf('release {'),
    );
    expect(contents.indexOf('signingConfigs {')).toBeLessThan(
      contents.indexOf('debug {'),
    );
  });

  it('points the release buildType at the release config and keeps debug as fallback', () => {
    const { contents } = injectReleaseSigning(GRADLE_FIXTURE);

    expect(contents).toContain(
      'signingConfig useReleaseKeystore ? signingConfigs.release : signingConfigs.debug',
    );
    // the debug buildType must stay untouched
    expect(contents).toContain(`debug {
            signingConfig signingConfigs.debug
        }`);
    // the old comment is gone so a rebuild does not double-inject
    expect(contents).not.toContain('Caution! In production');
  });

  it('warns at build time when credentials are missing', () => {
    const { contents } = injectReleaseSigning(GRADLE_FIXTURE);

    expect(contents).toContain(
      'is missing — this release is signed with the DEBUG key',
    );
  });

  it('is idempotent', () => {
    const first = injectReleaseSigning(GRADLE_FIXTURE);
    const second = injectReleaseSigning(first.contents);

    expect(first.applied).toBe(true);
    expect(second.applied).toBe(false);
    expect(second.contents).toBe(first.contents);
  });

  it('rejects an unexpected gradle file instead of silently skipping signing', () => {
    expect(() => injectReleaseSigning('apply plugin: "x"\n')).toThrow(
      /android \{/,
    );
    expect(() =>
      injectReleaseSigning('apply plugin: "x"\nandroid {\n}\n'),
    ).toThrow(/signingConfigs/);
  });
});
