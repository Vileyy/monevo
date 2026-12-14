import { appendTranscript, dictationErrorKey } from '@/lib/note-dictation';

describe('appendTranscript', () => {
  it('uses the transcript alone when the note is empty', () => {
    expect(appendTranscript('', 'cà phê sáng')).toBe('cà phê sáng');
  });

  it('appends to the text the user already typed', () => {
    expect(appendTranscript('ăn trưa ', 'cà phê')).toBe('ăn trưa cà phê');
    expect(appendTranscript('ăn trưa', 'cà phê')).toBe('ăn trưa cà phê');
  });

  it('keeps the typed note when the transcript is blank', () => {
    expect(appendTranscript('ăn trưa', '   ')).toBe('ăn trưa');
  });

  it('replaces the interim part with the final one, not the typed note', () => {
    const base = 'ăn trưa';

    const interim = appendTranscript(base, 'cà');
    const final = appendTranscript(base, 'cà phê');

    expect(interim).toBe('ăn trưa cà');
    expect(final).toBe('ăn trưa cà phê');
  });
});

describe('dictationErrorKey', () => {
  it('maps recognizer codes to localized messages', () => {
    expect(dictationErrorKey('no-speech')).toBe(
      'transactions.dictation.error.noSpeech',
    );
    expect(dictationErrorKey('speech-timeout')).toBe(
      'transactions.dictation.error.noSpeech',
    );
    expect(dictationErrorKey('network')).toBe(
      'transactions.dictation.error.network',
    );
    expect(dictationErrorKey('language-not-supported')).toBe(
      'transactions.dictation.error.language',
    );
    expect(dictationErrorKey('service-not-allowed')).toBe(
      'transactions.dictation.error.service',
    );
    expect(dictationErrorKey('not-allowed')).toBe(
      'transactions.dictation.permissionDenied',
    );
  });

  it('falls back to a generic message for unknown codes', () => {
    expect(dictationErrorKey('unknown')).toBe(
      'transactions.dictation.error.generic',
    );
    expect(dictationErrorKey('something-new')).toBe(
      'transactions.dictation.error.generic',
    );
  });
});
