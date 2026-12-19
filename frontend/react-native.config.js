/**
 * Native AdMob linking follows the same opt-in flag as the config plugin.
 * With ads off the module is not compiled into the app at all, so release
 * builds contain no ad SDK and need no AD_ID permission.
 */
const adsEnabled =
  (process.env.EXPO_PUBLIC_ADS_ENABLED ?? '').trim().toLowerCase() === 'true';

module.exports = adsEnabled
  ? {}
  : {
      dependencies: {
        'react-native-google-mobile-ads': {
          platforms: { android: null, ios: null },
        },
      },
    };
