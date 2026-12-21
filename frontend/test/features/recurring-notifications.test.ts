import * as Notifications from 'expo-notifications';
import {
  buildRecurringNotificationPlans,
  RECURRING_NOTIFICATION_PREFIX,
  recurringNotificationIdentifier,
  recurringOccurrenceKey,
  recurringReminderTriggerDate,
} from '@/features/recurring/utils/recurring-notifications';
import { syncRecurringNotifications } from '@/lib/notifications';
import { useSettingsStore } from '@/store/settings.store';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('mock_notif_id'),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  getAllScheduledNotificationsAsync: jest
    .fn()
    .mockResolvedValue([
      { identifier: 'monevo_recurring_old_1' },
      { identifier: 'monevo_reminder_r1' },
      { identifier: 'other_notification' },
    ]),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 4 },
}));

const scheduledMock = Notifications.scheduleNotificationAsync as jest.Mock;
const cancelMock = Notifications.cancelScheduledNotificationAsync as jest.Mock;
const permissionsMock = Notifications.getPermissionsAsync as jest.Mock;
const requestPermissionsMock =
  Notifications.requestPermissionsAsync as jest.Mock;

const baseRule = {
  id: 'rule-1',
  isActive: true,
  nextOccurrence: '2026-12-25T00:00:00.000Z',
  reminderLeadDays: 1,
  amount: 100000,
  note: 'Rent',
  category: { name: 'Housing' },
};

describe('recurring notification planner', () => {
  it('derives one identifier and trigger per rule and occurrence', () => {
    expect(recurringOccurrenceKey('2026-12-25T00:00:00.000Z')).toBe(
      '2026-12-25',
    );
    expect(recurringOccurrenceKey('bad')).toBeNull();
    expect(recurringNotificationIdentifier('rule-1', '2026-12-25')).toBe(
      'monevo_recurring_rule-1_2026-12-25',
    );

    const trigger = recurringReminderTriggerDate('2026-12-25', 1);
    expect(trigger).toEqual(new Date(2026, 11, 24, 9, 0, 0, 0));
    expect(recurringReminderTriggerDate('2026-12-25', 0)).toEqual(
      new Date(2026, 11, 25, 9, 0, 0, 0),
    );
    expect(recurringReminderTriggerDate('bad', 1)).toBeNull();
  });

  it('plans only active rules whose reminder is still ahead', () => {
    const now = new Date(2026, 11, 23, 10, 0, 0);
    const plans = buildRecurringNotificationPlans(
      [
        baseRule,
        { ...baseRule, id: 'rule-paused', isActive: false },
        {
          ...baseRule,
          id: 'rule-past',
          nextOccurrence: '2026-12-20T00:00:00.000Z',
        },
        { ...baseRule, note: 'Duplicate rule id' },
        { ...baseRule, id: 'rule-invalid', nextOccurrence: 'bad' },
      ],
      now,
    );

    // Duplicate ids collapse to a single notification per occurrence.
    expect(plans).toHaveLength(1);
    expect(plans[0].identifier).toBe(
      `${RECURRING_NOTIFICATION_PREFIX}rule-1_2026-12-25`,
    );
    expect(plans[0].triggerDate).toEqual(new Date(2026, 11, 24, 9, 0, 0, 0));
  });

  it('skips occurrences whose reminder moment already passed', () => {
    const plans = buildRecurringNotificationPlans(
      [baseRule],
      new Date(2026, 11, 24, 9, 30, 0),
    );
    expect(plans).toEqual([]);
  });
});

describe('syncRecurringNotifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    permissionsMock.mockResolvedValue({ status: 'granted' });
    requestPermissionsMock.mockResolvedValue({ status: 'granted' });
    (
      Notifications.getAllScheduledNotificationsAsync as jest.Mock
    ).mockResolvedValue([
      { identifier: 'monevo_recurring_old_1' },
      { identifier: 'monevo_reminder_r1' },
      { identifier: 'other_notification' },
    ]);
    useSettingsStore.getState().setLanguage('en');
  });

  afterEach(() => {
    useSettingsStore.getState().setLanguage('en');
  });

  it('replaces only recurring notifications and schedules one per active rule', async () => {
    const now = new Date(2026, 11, 23, 10, 0, 0);

    await syncRecurringNotifications(
      [baseRule, { ...baseRule, id: 'rule-paused', isActive: false }],
      now,
    );

    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(cancelMock).toHaveBeenCalledWith('monevo_recurring_old_1');
    expect(scheduledMock).toHaveBeenCalledTimes(1);
    const call = scheduledMock.mock.calls[0][0];
    expect(call.identifier).toBe('monevo_recurring_rule-1_2026-12-25');
    expect(call.content.title).toContain('Rent');
    expect(call.content.body).toContain('Rent');
    expect(call.content.data).toEqual({
      ruleId: 'rule-1',
      occurrenceDate: '2026-12-25',
      type: 'RECURRING_REMINDER',
    });
    expect(call.trigger).toEqual({
      type: 'date',
      date: new Date(2026, 11, 24, 9, 0, 0, 0),
    });

    // Resyncing the same occurrence reuses the same identifier (fires once).
    await syncRecurringNotifications([baseRule], now);
    expect(scheduledMock.mock.calls[1][0].identifier).toBe(call.identifier);
  });

  it('localizes notification copy from the active language', async () => {
    useSettingsStore.getState().setLanguage('vi');
    await syncRecurringNotifications(
      [{ ...baseRule, note: 'Tiền nhà' }],
      new Date(2026, 11, 23, 10, 0, 0),
    );

    const call = scheduledMock.mock.calls[0][0];
    expect(call.content.title).toBe('🔔 Giao dịch định kỳ: Tiền nhà');
    expect(call.content.body).toContain('Tiền nhà');
    expect(call.content.body).toContain('sẽ được ghi tự động vào');
  });

  it('does nothing when notification permission is denied', async () => {
    permissionsMock.mockResolvedValueOnce({ status: 'denied' });
    requestPermissionsMock.mockResolvedValueOnce({ status: 'denied' });

    await syncRecurringNotifications(
      [baseRule],
      new Date(2026, 11, 23, 10, 0, 0),
    );

    expect(cancelMock).not.toHaveBeenCalled();
    expect(scheduledMock).not.toHaveBeenCalled();
  });

  it('removes recurring notifications when every rule is paused or deleted', async () => {
    await syncRecurringNotifications([], new Date(2026, 11, 23, 10, 0, 0));
    expect(cancelMock).toHaveBeenCalledWith('monevo_recurring_old_1');
    expect(scheduledMock).not.toHaveBeenCalled();
  });
});
