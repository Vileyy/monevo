import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/lib/format', () => ({
  formatCurrency: (value: number) => `${value}₫`,
}));

jest.mock('@/hooks/use-display-currency', () => ({
  useDisplayCurrency: () => undefined,
}));

// The UI barrel pulls the phosphor icon set, which ships untranspiled ESM.
jest.mock('@/components/ui', () => ({
  Badge: jest.requireActual('@/components/ui/Badge').Badge,
  CategoryIcon: 'CategoryIcon',
}));

import { RecurringRuleCard } from '@/features/recurring/components/RecurringRuleCard';
import { useSettingsStore } from '@/store/settings.store';
import type { RecurringRule } from '@/types/api';

const rule: RecurringRule = {
  id: 'r1',
  walletId: 'w1',
  categoryId: 'c1',
  type: 'EXPENSE',
  amount: 100000,
  note: 'Rent',
  frequency: 'MONTHLY',
  interval: 1,
  startDate: '2026-12-01T00:00:00.000Z',
  nextOccurrence: '2026-12-25T00:00:00.000Z',
  isActive: true,
  reminderLeadDays: 1,
  wallet: { id: 'w1', name: 'Cash', type: 'CASH' },
  category: { id: 'c1', name: 'Housing', icon: 'home' },
};

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  useSettingsStore.setState({ language: 'en' });
});

function render(
  overrides: Partial<RecurringRule> = {},
  handlers: Partial<{
    onEdit: jest.Mock;
    onToggle: jest.Mock;
    onDelete: jest.Mock;
    busy: boolean;
  }> = {},
) {
  const onEdit = handlers.onEdit ?? jest.fn();
  const onToggle = handlers.onToggle ?? jest.fn();
  const onDelete = handlers.onDelete ?? jest.fn();
  act(() => {
    tree = create(
      <RecurringRuleCard
        rule={{ ...rule, ...overrides }}
        busy={handlers.busy}
        onEdit={onEdit}
        onToggle={onToggle}
        onDelete={onDelete}
      />,
    );
  });
  return { rendered: tree as ReactTestRenderer, onEdit, onToggle, onDelete };
}

function texts(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType('Text' as unknown as React.ElementType)
    .flatMap((node) => node.props.children)
    .flat(Infinity)
    .filter((value): value is string => typeof value === 'string');
}

function pressByLabel(rendered: ReactTestRenderer, label: string) {
  const node = rendered.root.find(
    (item) =>
      item.props.accessibilityLabel === label &&
      typeof item.props.onPress === 'function',
  );
  node.props.onPress();
}

describe('RecurringRuleCard', () => {
  it('shows the rule details and wires pause, edit and delete actions', () => {
    const { rendered, onEdit, onToggle, onDelete } = render();

    const copy = texts(rendered);
    expect(copy).toContain('Rent');
    expect(copy).toContain('−100000₫');
    expect(copy).toContain('Active');
    expect(copy).toContain('Monthly');
    expect(copy).toContain('Housing');
    expect(copy).toContain(' · Cash');
    expect(copy.some((text) => text.startsWith('Next: '))).toBe(true);
    expect(copy).toContain('Remind 1 day before');

    pressByLabel(rendered, 'Pause Rent');
    pressByLabel(rendered, 'Edit Rent');
    pressByLabel(rendered, 'Delete Rent');

    expect(onToggle).toHaveBeenCalledWith({ ...rule });
    expect(onEdit).toHaveBeenCalledWith({ ...rule });
    expect(onDelete).toHaveBeenCalledWith({ ...rule });
  });

  it('offers resume for paused rules and translates the card', () => {
    useSettingsStore.setState({ language: 'vi' });
    const { rendered } = render({
      isActive: false,
      frequency: 'WEEKLY',
      interval: 2,
      reminderLeadDays: 3,
      note: null,
      category: { id: 'c1', name: 'Nhà cửa', icon: 'home' },
    });

    const copy = texts(rendered);
    expect(copy).toContain('Nhà cửa');
    expect(copy).toContain('Tạm dừng');
    expect(copy).toContain('Mỗi 2 tuần');
    expect(copy).toContain('Nhắc trước 3 ngày');
    expect(
      rendered.root.findAll(
        (node) => node.props.accessibilityLabel === 'Tiếp tục Nhà cửa',
      ),
    ).not.toEqual([]);
  });

  it('disables the action buttons while the rule is busy', () => {
    const { rendered, onEdit, onToggle, onDelete } = render({}, { busy: true });
    const pressables = rendered.root.findAll(
      (node) =>
        typeof node.props.accessibilityLabel === 'string' &&
        typeof node.props.onPress === 'function',
    );
    for (const node of pressables) {
      expect(node.props.disabled).toBe(true);
      expect(node.props.accessibilityState).toEqual({ disabled: true });
    }
    expect(pressables).toHaveLength(3);
    expect(onEdit).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
