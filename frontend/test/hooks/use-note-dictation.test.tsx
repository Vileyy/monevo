import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { useSettingsStore } from '@/store/settings.store';
import { useNoteDictation } from '@/hooks/use-note-dictation';

jest.mock('expo-speech-recognition', () => {
  const listeners: Record<string, (event: unknown) => void> = {};
  const module = {
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    requestPermissionsAsync: jest.fn(),
  };

  return {
    __listeners: listeners,
    ExpoSpeechRecognitionModule: module,
    useSpeechRecognitionEvent: (
      name: string,
      listener: (event: unknown) => void,
    ) => {
      listeners[name] = listener;
    },
  };
});

const mocked = jest.requireMock('expo-speech-recognition') as {
  __listeners: Record<string, (event: unknown) => void>;
  ExpoSpeechRecognitionModule: {
    start: jest.Mock;
    stop: jest.Mock;
    abort: jest.Mock;
    requestPermissionsAsync: jest.Mock;
  };
};
const speechModule = mocked.ExpoSpeechRecognitionModule;

type Dictation = ReturnType<typeof useNoteDictation>;

let latest: Dictation | null = null;
let note = '';
const onChangeText = jest.fn((text: string) => {
  note = text;
});
let rendered: ReactTestRenderer | null = null;

function Harness({ maxLength }: { maxLength?: number }) {
  latest = useNoteDictation({
    value: note,
    onChangeText,
    maxLength,
    onError: (message) => {
      errors.push(message);
    },
  });
  return null;
}

let errors: string[] = [];

async function mount() {
  await act(async () => {
    rendered = create(<Harness />);
  });
}

/** Lets the permission promise resolve and state updates flush. */
async function flush() {
  await act(async () => {
    for (let tick = 0; tick < 4; tick += 1) {
      await Promise.resolve();
    }
  });
}

function emit(name: 'result' | 'error' | 'end', event?: unknown) {
  act(() => {
    mocked.__listeners[name]?.(event);
  });
}

async function startListening() {
  await act(async () => {
    latest?.toggle();
  });
  await flush();
}

beforeEach(() => {
  jest.clearAllMocks();
  useSettingsStore.setState({ language: 'vi' });
  note = '';
  errors = [];
  latest = null;
  for (const key of Object.keys(mocked.__listeners)) {
    delete mocked.__listeners[key];
  }
});

afterEach(() => {
  act(() => {
    rendered?.unmount();
  });
  rendered = null;
});

describe('useNoteDictation', () => {
  it('starts in the app language and stops on a second tap', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });

    await mount();
    await startListening();

    expect(speechModule.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(speechModule.start).toHaveBeenCalledWith({
      lang: 'vi-VN',
      interimResults: true,
      continuous: false,
    });
    expect(latest?.isListening).toBe(true);

    await act(async () => {
      latest?.toggle();
    });

    expect(speechModule.stop).toHaveBeenCalledTimes(1);
    expect(latest?.isListening).toBe(false);
  });

  it('streams interim results into the note and keeps the final one', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });
    note = 'ăn trưa';

    await mount();
    await startListening();

    emit('result', {
      isFinal: false,
      results: [{ transcript: 'cà' }],
    });
    expect(onChangeText).toHaveBeenLastCalledWith('ăn trưa cà');

    emit('result', {
      isFinal: true,
      results: [{ transcript: 'cà phê' }],
    });
    expect(onChangeText).toHaveBeenLastCalledWith('ăn trưa cà phê');

    await act(async () => {
      latest?.toggle();
    });

    // Tapping stop still keeps the final transcript the recognizer returns.
    emit('result', {
      isFinal: true,
      results: [{ transcript: 'cà phê sữa' }],
    });
    expect(onChangeText).toHaveBeenLastCalledWith('ăn trưa cà phê sữa');
    expect(latest?.isListening).toBe(false);

    emit('end');
    expect(latest?.isListening).toBe(false);
  });

  it('reports a denied permission and never starts the recognizer', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: false });

    await mount();
    await startListening();

    expect(speechModule.start).not.toHaveBeenCalled();
    expect(latest?.isListening).toBe(false);
    expect(errors).toEqual([
      'Monevo cần quyền micro để nghe bạn nói. Bạn bật lại quyền này trong phần Cài đặt của điện thoại.',
    ]);
  });

  it('turns recognizer errors into a localized hint and goes idle', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });

    await mount();
    await startListening();

    emit('error', { error: 'network', message: 'offline' });

    expect(latest?.isListening).toBe(false);
    expect(errors).toEqual([
      'Nhận dạng giọng nói cần kết nối mạng. Kiểm tra Wi-Fi hoặc dữ liệu di động rồi thử lại.',
    ]);
  });

  it('aborts the recognizer when the screen unmounts while listening', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });

    await mount();
    await startListening();

    await act(async () => {
      rendered?.unmount();
    });
    rendered = null;

    expect(speechModule.abort).toHaveBeenCalledTimes(1);
  });

  it('cancels dictation when the user types by hand, so it cannot overwrite', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });

    await mount();
    await startListening();

    act(() => {
      latest?.handleChangeText('ăn trưa cà phê');
    });

    expect(speechModule.abort).toHaveBeenCalledTimes(1);
    expect(latest?.isListening).toBe(false);
    expect(onChangeText).toHaveBeenLastCalledWith('ăn trưa cà phê');

    // A transcript that was already in flight must not replace what was typed.
    emit('result', { isFinal: true, results: [{ transcript: 'cà phê' }] });
    expect(onChangeText).toHaveBeenCalledTimes(1);
    expect(onChangeText).toHaveBeenLastCalledWith('ăn trưa cà phê');
  });

  it('keeps a long dictation inside the field limit', async () => {
    speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });

    await act(async () => {
      rendered = create(<Harness maxLength={6} />);
    });
    await startListening();

    emit('result', { isFinal: true, results: [{ transcript: 'mười ký tự' }] });

    expect(onChangeText).toHaveBeenLastCalledWith('mười k');
  });
});
