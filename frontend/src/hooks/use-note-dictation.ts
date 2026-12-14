import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/i18n';
import { appendTranscript, dictationErrorKey } from '@/lib/note-dictation';
import { loadSpeechRecognition } from '@/lib/speech-recognition';

const speechRecognition = loadSpeechRecognition();
const speechModule = speechRecognition?.ExpoSpeechRecognitionModule ?? null;
const noopEvent = () => {};
// Called unconditionally so React hook order never changes; it only listens
// when the native module exists.
const useSpeechEvent =
  speechRecognition?.useSpeechRecognitionEvent ?? noopEvent;

interface UseNoteDictationOptions {
  /** Note text when dictation starts; speech is appended, never replacing it. */
  value: string;
  onChangeText: (text: string) => void;
  /** The caller decides how to surface the message (Alert, banner...). */
  onError: (message: string) => void;
  /** Same limit as the field, so a long dictation stays inside it. */
  maxLength?: number;
}

/**
 * Tap-to-start / tap-to-stop dictation for a text field. Results (interim and
 * final) are merged onto the note the user had already typed, and typing by
 * hand cancels the session so the two never fight over the note.
 */
export function useNoteDictation({
  value,
  onChangeText,
  onError,
  maxLength,
}: UseNoteDictationOptions) {
  const { t, locale } = useTranslation();
  const [isListening, setIsListening] = useState(false);
  const baseRef = useRef('');
  // Stays true after `stop()` so the final transcript is still accepted.
  const activeRef = useRef(false);

  const writeNote = useCallback(
    (text: string) => {
      onChangeText(maxLength ? text.slice(0, maxLength) : text);
    },
    [maxLength, onChangeText],
  );

  useSpeechEvent('result', (event) => {
    if (!activeRef.current) return;

    const transcript = event.results[0]?.transcript ?? '';
    if (!transcript) return;

    writeNote(appendTranscript(baseRef.current, transcript));
  });

  useSpeechEvent('error', (event) => {
    if (!activeRef.current) return;

    activeRef.current = false;
    setIsListening(false);
    onError(t(dictationErrorKey(event.error)));
  });

  useSpeechEvent('end', () => {
    if (!activeRef.current) return;

    activeRef.current = false;
    setIsListening(false);
  });

  const stop = useCallback(() => {
    if (!activeRef.current) return;

    setIsListening(false);
    speechModule?.stop();
  }, []);

  // Leaving the screen while recording must release the microphone.
  useEffect(
    () => () => {
      if (!activeRef.current) return;

      activeRef.current = false;
      speechModule?.abort();
    },
    [],
  );

  const start = useCallback(async () => {
    if (!speechModule) {
      onError(t('transactions.dictation.error.service'));
      return;
    }

    const permission = await speechModule.requestPermissionsAsync();
    if (!permission.granted) {
      onError(t('transactions.dictation.permissionDenied'));
      return;
    }

    baseRef.current = value;
    activeRef.current = true;
    setIsListening(true);
    speechModule.start({
      lang: locale,
      interimResults: true,
      continuous: false,
    });
  }, [locale, onError, t, value]);

  const toggle = useCallback(() => {
    if (isListening) {
      stop();
      return;
    }
    void start();
  }, [isListening, start, stop]);

  /** Wire this to the field instead of the raw setter. */
  const handleChangeText = useCallback(
    (text: string) => {
      if (activeRef.current) {
        // Hand typing wins: drop the session before it can overwrite the note.
        activeRef.current = false;
        setIsListening(false);
        speechModule?.abort();
      }
      onChangeText(text);
    },
    [onChangeText],
  );

  return {
    isListening,
    isSupported: speechModule !== null,
    toggle,
    stop,
    handleChangeText,
  };
}
