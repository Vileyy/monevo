/**
 * Joins a dictation transcript onto whatever the user already typed, so
 * speaking never wipes the note. Interim and final results both replace the
 * dictated part only — the original text stays as the base.
 */
export function appendTranscript(base: string, transcript: string): string {
  const spoken = transcript.trim();
  if (!spoken) return base;

  const typed = base.trimEnd();
  return typed ? `${typed} ${spoken}` : spoken;
}

/** Speech recognizer error codes (expo-speech-recognition) → i18n keys. */
const ERROR_KEYS: Record<string, string> = {
  'no-speech': 'transactions.dictation.error.noSpeech',
  'speech-timeout': 'transactions.dictation.error.noSpeech',
  network: 'transactions.dictation.error.network',
  'language-not-supported': 'transactions.dictation.error.language',
  'bad-grammar': 'transactions.dictation.error.language',
  'service-not-allowed': 'transactions.dictation.error.service',
  busy: 'transactions.dictation.error.service',
  'audio-capture': 'transactions.dictation.error.service',
  'not-allowed': 'transactions.dictation.permissionDenied',
};

export function dictationErrorKey(code: string): string {
  return ERROR_KEYS[code] ?? 'transactions.dictation.error.generic';
}
