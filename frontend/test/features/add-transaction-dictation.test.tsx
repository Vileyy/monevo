import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import AddTransactionScreen from '@/app/add-transaction';
import { useAuthStore } from '@/store/auth.store';
import { useSettingsStore } from '@/store/settings.store';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

// The UI barrel ships untranspiled phosphor icons; load only what is rendered.
jest.mock('@/components/ui', () => ({
  Button: 'Button',
  CategoryIcon: 'CategoryIcon',
  CurrencyInput: 'CurrencyInput',
  Header: 'Header',
  Input: jest.requireActual('@/components/ui/Input').Input,
  WalletIcon: 'WalletIcon',
}));

jest.mock('@/features/categories/components/CategorySelectorModal', () => ({
  CategorySelectorModal: 'CategorySelectorModal',
}));
jest.mock('@/features/wallets/components/WalletSelectorModal', () => ({
  WalletSelectorModal: 'WalletSelectorModal',
}));
jest.mock('@/features/budgets/components/BudgetWarningBanner', () => ({
  BudgetWarningBanner: 'BudgetWarningBanner',
}));

jest.mock('expo-speech-recognition', () => {
  const module = {
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    requestPermissionsAsync: jest.fn(),
  };

  return {
    ExpoSpeechRecognitionModule: module,
    useSpeechRecognitionEvent: jest.fn(),
  };
});

const speechModule = (
  jest.requireMock('expo-speech-recognition') as {
    ExpoSpeechRecognitionModule: {
      start: jest.Mock;
      requestPermissionsAsync: jest.Mock;
    };
  }
).ExpoSpeechRecognitionModule;

let tree: ReactTestRenderer | null = null;

function mic(label: string) {
  return tree!.root.findAll(
    (node) =>
      node.props?.accessibilityLabel === label &&
      typeof node.props?.onPress === 'function',
  )[0];
}

beforeEach(() => {
  jest.clearAllMocks();
  useSettingsStore.setState({ language: 'vi' });
  useAuthStore.setState({ token: null });
  speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });
});

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
});

describe('Add transaction note dictation', () => {
  it('dictates into the note field in the app language', async () => {
    await act(async () => {
      tree = create(<AddTransactionScreen />);
    });

    const button = mic('Nhập ghi chú bằng giọng nói');
    expect(button).toBeDefined();

    await act(async () => {
      button.props.onPress();
    });
    await act(async () => {
      for (let tick = 0; tick < 4; tick += 1) {
        await Promise.resolve();
      }
    });

    expect(speechModule.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(speechModule.start).toHaveBeenCalledWith({
      lang: 'vi-VN',
      interimResults: true,
      continuous: false,
    });
    expect(mic('Dừng nhập giọng nói')).toBeDefined();
  });
});
