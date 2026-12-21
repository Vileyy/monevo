export const RECURRING_NOTIFICATION_PREFIX = 'monevo_recurring_';

export interface RecurringNotificationRule {
  id: string;
  isActive: boolean;
  nextOccurrence: string;
  reminderLeadDays: number;
  amount: number;
  note?: string | null;
  category?: { name?: string | null } | null;
}

export interface RecurringNotificationPlan {
  identifier: string;
  rule: RecurringNotificationRule;
  occurrenceKey: string;
  triggerDate: Date;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** UTC calendar day of an API occurrence date (`2026-12-25`), or null. */
export function recurringOccurrenceKey(iso: string): string | null {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getUTCFullYear()}-${pad2(parsed.getUTCMonth() + 1)}-${pad2(parsed.getUTCDate())}`;
}

/** One notification per rule + occurrence, so a resync cannot fire twice. */
export function recurringNotificationIdentifier(
  ruleId: string,
  occurrenceKey: string,
): string {
  return `${RECURRING_NOTIFICATION_PREFIX}${ruleId}_${occurrenceKey}`;
}

export function recurringReminderTriggerDate(
  occurrenceKey: string,
  leadDays: number,
): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(occurrenceKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const lead =
    Number.isFinite(leadDays) && leadDays >= 0 ? Math.floor(leadDays) : 1;
  const trigger = new Date(year, month - 1, day - lead, 9, 0, 0, 0);
  return Number.isNaN(trigger.getTime()) ? null : trigger;
}

/**
 * Builds the local notifications to schedule for the next occurrence of each
 * active rule. Past trigger times are skipped until the rule advances.
 */
export function buildRecurringNotificationPlans(
  rules: RecurringNotificationRule[],
  now: Date = new Date(),
): RecurringNotificationPlan[] {
  const plans = new Map<string, RecurringNotificationPlan>();
  for (const rule of rules) {
    if (!rule.isActive) continue;
    const occurrenceKey = recurringOccurrenceKey(rule.nextOccurrence);
    if (!occurrenceKey) continue;
    const triggerDate = recurringReminderTriggerDate(
      occurrenceKey,
      rule.reminderLeadDays,
    );
    if (!triggerDate || triggerDate.getTime() <= now.getTime()) continue;
    const identifier = recurringNotificationIdentifier(rule.id, occurrenceKey);
    if (!plans.has(identifier)) {
      plans.set(identifier, { identifier, rule, occurrenceKey, triggerDate });
    }
  }
  return [...plans.values()];
}
