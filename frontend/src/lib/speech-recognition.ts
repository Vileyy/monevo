type SpeechRecognitionApi = typeof import('expo-speech-recognition');

let cached: SpeechRecognitionApi | null | undefined;

/**
 * Speech recognition is a native-only module: Expo Go and any build without
 * the prebuild plugin throw while importing it. Loading it lazily lets the app
 * open normally (the mic button is hidden) instead of crashing at startup.
 */
export function loadSpeechRecognition(): SpeechRecognitionApi | null {
  if (cached !== undefined) return cached;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-speech-recognition') as SpeechRecognitionApi;
  } catch {
    cached = null;
  }

  return cached;
}
