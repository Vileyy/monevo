import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { useNoteDictation } from '@/hooks/use-note-dictation';
import { loadSpeechRecognition } from '@/lib/speech-recognition';

// Expo Go and builds without the prebuild plugin have no native module: the
// import throws instead of a usable object.
jest.mock('expo-speech-recognition', () => {
  throw new Error('Cannot find native module ExpoSpeechRecognition');
});

type Dictation = ReturnType<typeof useNoteDictation>;

let latest: Dictation | null = null;
let tree: ReactTestRenderer | null = null;
const onError = jest.fn();

function Harness() {
  latest = useNoteDictation({
    value: '',
    onChangeText: jest.fn(),
    onError,
  });
  return null;
}

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  latest = null;
});

describe('note dictation without the native module', () => {
  it('loads no API and reports the feature as unsupported', async () => {
    expect(loadSpeechRecognition()).toBeNull();

    await act(async () => {
      tree = create(<Harness />);
    });

    expect(latest?.isSupported).toBe(false);
  });

  it('explains that the device has no recognizer instead of crashing', async () => {
    await act(async () => {
      tree = create(<Harness />);
    });

    await act(async () => {
      latest?.toggle();
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(latest?.isListening).toBe(false);
  });
});
