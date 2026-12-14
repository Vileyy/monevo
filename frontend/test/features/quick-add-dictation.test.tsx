import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { QuickTransactionModal } from '@/features/transactions/components/QuickTransactionModal';
import { useWalletStore } from '@/store/wallet.store';
import { useCategoryStore } from '@/store/category.store';
import { useSettingsStore } from '@/store/settings.store';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));

// The barrel pulls the phosphor icon set, which ships untranspiled ESM; load
// only the components this modal renders.
jest.mock('@/components/ui', () => ({
  Button: jest.requireActual('@/components/ui/Button').Button,
  CurrencyInput: jest.requireActual('@/components/ui/CurrencyInput')
    .CurrencyInput,
  Input: jest.requireActual('@/components/ui/Input').Input,
  Modal: jest.requireActual('@/components/ui/Modal').Modal,
  SegmentedControl: jest.requireActual('@/components/ui/SegmentedControl')
    .SegmentedControl,
  CategoryIcon: 'CategoryIcon',
  IconBadge: 'IconBadge',
  WalletIcon: 'WalletIcon',
}));

jest.mock('@/features/categories/components/CategoryForm', () => ({
  CategoryForm: 'CategoryForm',
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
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
      stop: jest.Mock;
      requestPermissionsAsync: jest.Mock;
    };
  }
).ExpoSpeechRecognitionModule;

let tree: ReactTestRenderer | null = null;

function nodeByLabel(label: string) {
  return tree!.root.findAll(
    (node) =>
      typeof node.props?.accessibilityLabel === 'string' &&
      node.props.accessibilityLabel === label &&
      typeof node.props?.onPress === 'function',
  )[0];
}

beforeEach(() => {
  jest.clearAllMocks();
  useSettingsStore.setState({ language: 'en' });
  speechModule.requestPermissionsAsync.mockResolvedValue({ granted: true });
  useWalletStore.setState({
    wallets: [
      {
        id: 'w1',
        name: 'Cash',
        balance: 100000,
        type: 'CASH',
        createdAt: '',
        updatedAt: '',
      },
    ],
  });
  useCategoryStore.setState({
    categories: [
      {
        id: 'c1',
        name: 'Salary',
        type: 'INCOME',
        icon: null,
        isSystem: false,
        isArchived: false,
        createdAt: '',
        updatedAt: '',
      },
    ],
  });
});

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
});

async function mount() {
  await act(async () => {
    tree = create(
      <QuickTransactionModal visible initialType="INCOME" onClose={() => {}} />,
    );
  });
}

describe('QuickTransactionModal note dictation', () => {
  it('shows a mic button on the note field and starts dictation on tap', async () => {
    await mount();

    const mic = nodeByLabel('Dictate the note');
    expect(mic).toBeDefined();

    await act(async () => {
      mic.props.onPress();
    });
    await act(async () => {
      for (let tick = 0; tick < 4; tick += 1) {
        await Promise.resolve();
      }
    });

    expect(speechModule.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(speechModule.start).toHaveBeenCalledWith({
      lang: 'en-US',
      interimResults: true,
      continuous: false,
    });
  });

  it('hides the mic behind the stop label while listening', async () => {
    await mount();

    await act(async () => {
      nodeByLabel('Dictate the note').props.onPress();
    });

    expect(nodeByLabel('Stop dictating')).toBeDefined();
  });

  it('stops dictation when the modal closes', async () => {
    await mount();

    await act(async () => {
      nodeByLabel('Dictate the note').props.onPress();
    });

    await act(async () => {
      tree!.update(
        <QuickTransactionModal
          visible={false}
          initialType="INCOME"
          onClose={() => {}}
        />,
      );
    });

    expect(speechModule.stop).toHaveBeenCalledTimes(1);
  });
});
