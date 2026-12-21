import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'View', Text: 'Text' },
  FadeIn: { duration: () => ({ delay: () => ({}) }) },
  FadeOut: { duration: () => ({}) },
  LinearTransition: { duration: () => ({}) },
}));

jest.mock('@/components/ui', () => {
  const ReactLib = jest.requireActual<typeof import('react')>('react');
  return {
    Modal: ({
      visible,
      children,
    }: {
      visible: boolean;
      children: React.ReactNode;
    }) =>
      visible
        ? ReactLib.createElement('View', { testID: 'modal' }, children)
        : null,
  };
});

jest.mock('@/components/FloatingTabBar', () => ({
  useTabBarSpace: () => 0,
}));

jest.mock('@/features/assistant/components/MascotFace', () => ({
  MascotFace: 'MascotFace',
}));

jest.mock('@/features/assistant/components/AssistantReportView', () => ({
  AssistantReportView: 'AssistantReportView',
}));

jest.mock('@/services/api/client', () => ({
  apiClient: { get: jest.fn() },
}));

import { MascotAssistant } from '@/features/assistant/components/MascotAssistant';
import { apiClient } from '@/services/api/client';
import { useSettingsStore } from '@/store/settings.store';
import type { AssistantReport } from '@/types/api';

const mockedGet = apiClient.get as jest.Mock;

const report: AssistantReport = {
  month: '2026-12',
  totalIncome: 5_000_000,
  totalExpense: 500_000,
  transactionCount: 3,
  categories: [
    {
      categoryId: 'c1',
      name: 'Food',
      icon: 'utensils',
      amount: 500_000,
      count: 2,
    },
  ],
  previousMonth: '2026-11',
  previousTotalIncome: 0,
  previousTotalExpense: 400_000,
  incomeChange: 5_000_000,
  expenseChange: 100_000,
  incomeChangePercent: null,
  expenseChangePercent: 25,
  isEmpty: false,
  summary: 'Deterministic summary',
  answer: 'Phrased by AI',
  aiGenerated: true,
};

let tree: ReactTestRenderer | null = null;

beforeEach(() => {
  jest.useFakeTimers();
  mockedGet.mockReset();
  useSettingsStore.setState({
    language: 'en',
    hideBalance: false,
    currency: 'VND',
  });
});

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  jest.useRealTimers();
  useSettingsStore.setState({ hideBalance: false });
});

function renderAssistant(): ReactTestRenderer {
  act(() => {
    tree = create(<MascotAssistant />);
  });
  return tree as ReactTestRenderer;
}

function pressByLabel(rendered: ReactTestRenderer, label: string) {
  const pressable = rendered.root.find(
    (node) =>
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  );
  pressable.props.onPress();
}

function openAssistant(rendered: ReactTestRenderer) {
  act(() => {
    pressByLabel(rendered, 'Open the Monevo assistant');
  });
}

function textValues(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType('Text' as unknown as React.ElementType)
    .flatMap((node) => node.props.children)
    .filter((value): value is string => typeof value === 'string');
}

async function askReport(rendered: ReactTestRenderer) {
  openAssistant(rendered);
  await act(async () => {
    pressByLabel(rendered, "This month's report?");
  });
}

describe('MascotAssistant monthly report chip', () => {
  it('shows the report chip and a loading state while fetching', async () => {
    mockedGet.mockReturnValue(new Promise(() => undefined));
    const rendered = renderAssistant();
    openAssistant(rendered);
    expect(textValues(rendered)).toContain("This month's report?");
    await act(async () => {
      pressByLabel(rendered, "This month's report?");
    });

    expect(textValues(rendered)).toContain('Thinking…');
    expect(
      rendered.root.findAllByType(
        'AssistantReportView' as unknown as React.ElementType,
      ),
    ).toEqual([]);
    expect(mockedGet).toHaveBeenCalledWith('/assistant/report', {
      params: {
        month: expect.stringMatching(/^\d{4}-\d{2}$/),
        currency: 'VND',
        rate: 1,
      },
    });
  });

  it('renders the AI answer and the report view once loaded', async () => {
    mockedGet.mockResolvedValue({ data: report });
    const rendered = renderAssistant();
    await askReport(rendered);

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(textValues(rendered)).toContain('Phrased by AI');
    const view = rendered.root.findByType(
      'AssistantReportView' as unknown as React.ElementType,
    );
    expect(view.props.report).toEqual(report);
    expect(view.props.hideBalance).toBe(false);
  });

  it('shows the error message when the report request fails', async () => {
    mockedGet.mockRejectedValue(new Error('offline'));
    const rendered = renderAssistant();
    await askReport(rendered);

    expect(textValues(rendered)).toContain(
      'I could not load this data. Please try again.',
    );
    expect(
      rendered.root.findAllByType(
        'AssistantReportView' as unknown as React.ElementType,
      ),
    ).toEqual([]);
  });

  it('skips the request and hides amounts while balance is hidden', async () => {
    useSettingsStore.setState({ hideBalance: true });
    const rendered = renderAssistant();
    await askReport(rendered);

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(mockedGet).not.toHaveBeenCalled();
    expect(textValues(rendered)).toContain(
      'Your balance is hidden, so I cannot read amounts here. Turn off hidden balance to see them.',
    );
    expect(
      rendered.root.findAllByType(
        'AssistantReportView' as unknown as React.ElementType,
      ),
    ).toEqual([]);
  });
});
