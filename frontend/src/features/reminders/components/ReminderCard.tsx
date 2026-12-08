import React, { memo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { ReminderItem, useReminderStore } from '@/store/reminder.store';
import { formatCurrency } from '@/lib/format';
import { apiErrorMessage } from '@/lib/api-error';
import { getReminderCategoryMeta } from '@/lib/reminders';
import { Button, IconBadge } from '@/components/ui';
import { hapticFeedback } from '@/lib/haptics';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useConfirm } from '@/hooks/use-confirm';
import { useTranslation } from '@/i18n';

export interface ReminderCardProps {
  reminder: ReminderItem;
  onPaySuccess?: () => void;
}

export const ReminderCard = memo(function ReminderCard({
  reminder,
  onPaySuccess,
}: ReminderCardProps) {
  const { t } = useTranslation();
  useDisplayCurrency();
  const { payReminder, deleteReminder } = useReminderStore();
  const { confirm, confirmDialog } = useConfirm();
  const meta = getReminderCategoryMeta(reminder.category);

  const handlePayPress = () => {
    hapticFeedback.light();
    void confirm({
      title: t('reminders.recordPaidTitle'),
      message: t('reminders.recordPaidMessage', {
        amount: formatCurrency(reminder.amount),
        title: reminder.title,
      }),
      confirmLabel: t('reminders.markPaid'),
      cancelLabel: t('common.cancel'),
      icon: 'checkmark-circle-outline',
      onConfirm: async () => {
        try {
          hapticFeedback.success();
          await payReminder(reminder.id);
          if (onPaySuccess) onPaySuccess();
        } catch (error) {
          hapticFeedback.error();
          Alert.alert(
            t('common.error'),
            apiErrorMessage(error, t('reminders.recordPaymentError')),
          );
        }
      },
    });
  };

  const handleDeletePress = () => {
    hapticFeedback.light();
    void confirm({
      title: t('reminders.deleteTitle'),
      message: t('reminders.deleteMessage', { title: reminder.title }),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      destructive: true,
      icon: 'trash-outline',
      onConfirm: async () => {
        try {
          hapticFeedback.warning();
          await deleteReminder(reminder.id);
        } catch (error) {
          Alert.alert(
            t('common.error'),
            apiErrorMessage(error, t('reminders.deleteError')),
          );
        }
      },
    });
  };

  // Human readable due date text in English
  const getDueStatusText = () => {
    if (reminder.isPaidThisMonth) {
      return {
        label: t('reminders.paidThisMonth'),
        color: colors.success,
        bg: colors.incomeBg,
        icon: 'checkmark-circle' as const,
      };
    }
    if (reminder.status === 'DUE_TODAY') {
      return {
        label: t('reminders.dueToday'),
        color: colors.danger,
        bg: colors.expenseBg,
        icon: 'alert-circle' as const,
      };
    }
    if (reminder.status === 'OVERDUE') {
      return {
        label: t('reminders.overdueSince', { day: reminder.dueDate }),
        color: colors.danger,
        bg: colors.expenseBg,
        icon: 'warning' as const,
      };
    }
    if (reminder.status === 'DUE_SOON') {
      return {
        label: t('reminders.dueSoon', {
          day: reminder.dueDate,
          days: reminder.daysUntilDue,
        }),
        color: colors.warning,
        bg: colors.warningBg,
        icon: 'time' as const,
      };
    }
    return {
      label: t('reminders.dueMonthly', { day: reminder.dueDate }),
      color: colors.textSecondary,
      bg: colors.surfaceSecondary,
      icon: 'calendar-outline' as const,
    };
  };

  const dueInfo = getDueStatusText();

  return (
    <View style={styles.card}>
      {/* Top Row: Icon + Title + Delete button */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <IconBadge
            icon={meta.icon}
            color={meta.color}
            backgroundColor={meta.bgColor}
            style={styles.iconBox}
          />
          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={1}>
              {reminder.title}
            </Text>
            <Text style={styles.categoryLabel}>{meta.label}</Text>
          </View>
        </View>

        <Pressable
          onPress={handleDeletePress}
          style={styles.deleteBtn}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('reminders.deleteA11y', {
            title: reminder.title,
          })}
        >
          <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
        </Pressable>
      </View>

      {/* Middle Row: Amount & Status Badge */}
      <View style={styles.amountRow}>
        <Text style={styles.amount}>{formatCurrency(reminder.amount)}</Text>

        <View style={[styles.statusBadge, { backgroundColor: dueInfo.bg }]}>
          <Ionicons
            name={dueInfo.icon}
            size={13}
            color={dueInfo.color}
            style={{ marginRight: 4 }}
          />
          <Text style={[styles.statusBadgeText, { color: dueInfo.color }]}>
            {dueInfo.label}
          </Text>
        </View>
      </View>

      {/* Bottom Row: 1-Tap Pay Action */}
      {!reminder.isPaidThisMonth && (
        <View style={styles.actionRow}>
          <Button
            title={t('reminders.markPaid')}
            onPress={handlePayPress}
            size="md"
            style={styles.payButton}
          />
        </View>
      )}
      {confirmDialog}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.base,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    marginRight: spacing.md,
  },
  textCol: {
    flex: 1,
  },
  title: {
    ...typography.headline,
    fontWeight: '700',
    color: colors.text,
  },
  categoryLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  deleteBtn: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  amount: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: colors.text,
    ...typography.tabular,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.full,
  },
  statusBadgeText: {
    ...typography.caption,
    fontWeight: '700',
  },
  actionRow: {
    marginTop: spacing.md,
  },
  payButton: {
    backgroundColor: colors.primary,
  },
});
