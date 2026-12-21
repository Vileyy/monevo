import React, { memo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { Badge, CategoryIcon } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { hapticFeedback } from '@/lib/haptics';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useTranslation } from '@/i18n';
import type { RecurringRule } from '@/types/api';
import {
  formatOccurrenceDate,
  recurrenceLabel,
  recurringRuleTitle,
  reminderLeadLabel,
} from '../utils/schedule';

export interface RecurringRuleCardProps {
  rule: RecurringRule;
  busy?: boolean;
  onEdit: (rule: RecurringRule) => void;
  onToggle: (rule: RecurringRule) => void;
  onDelete: (rule: RecurringRule) => void;
}

export const RecurringRuleCard = memo(function RecurringRuleCard({
  rule,
  busy = false,
  onEdit,
  onToggle,
  onDelete,
}: RecurringRuleCardProps) {
  const { t, locale } = useTranslation();
  useDisplayCurrency();
  const isIncome = rule.type === 'INCOME';
  const title = recurringRuleTitle(rule, t);
  const categoryName =
    rule.category?.name?.trim() || t('recurring.defaultTitle');
  const paused = !rule.isActive;
  const nextDate = formatOccurrenceDate(rule.nextOccurrence, locale);
  const schedule = recurrenceLabel(rule.frequency, rule.interval, t);
  const amount = formatCurrency(rule.amount);

  const handleEdit = () => {
    if (busy) return;
    hapticFeedback.light();
    onEdit(rule);
  };
  const handleToggle = () => {
    if (busy) return;
    hapticFeedback.selection();
    onToggle(rule);
  };
  const handleDelete = () => {
    if (busy) return;
    hapticFeedback.light();
    onDelete(rule);
  };

  return (
    <View style={[styles.card, paused && styles.cardPaused]}>
      <View
        accessible
        accessibilityLabel={t('recurring.ruleA11y', {
          title,
          amount: `${isIncome ? '+' : '−'}${amount}`,
          frequency: schedule,
        })}
      >
        <View style={styles.topRow}>
          <CategoryIcon
            type={isIncome ? 'INCOME' : 'EXPENSE'}
            icon={rule.category?.icon}
            size="md"
          />
          <View style={styles.titleCol}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {categoryName}
              {rule.wallet?.name ? ` · ${rule.wallet.name}` : ''}
            </Text>
          </View>
          <Text
            style={[
              styles.amount,
              { color: isIncome ? colors.income : colors.expense },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {`${isIncome ? '+' : '−'}${amount}`}
          </Text>
        </View>

        <View style={styles.badgeRow}>
          <Badge
            label={t(
              paused ? 'recurring.statusPaused' : 'recurring.statusActive',
            )}
            variant={paused ? 'warning' : 'success'}
            size="sm"
          />
          <Text style={styles.schedule}>{schedule}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={colors.textSecondary}
          />
          <Text style={styles.infoText}>
            {t('recurring.nextOn', { date: nextDate })}
          </Text>
          <Ionicons
            name="notifications-outline"
            size={14}
            color={colors.textSecondary}
            style={styles.infoIcon}
          />
          <Text style={styles.infoText} numberOfLines={1}>
            {reminderLeadLabel(rule.reminderLeadDays, t)}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={handleToggle}
          disabled={busy}
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.actionPressed,
            busy && styles.actionDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t(
            paused ? 'recurring.resumeA11y' : 'recurring.pauseA11y',
            { title },
          )}
          accessibilityState={{ disabled: busy }}
        >
          {busy ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons
              name={paused ? 'play-outline' : 'pause-outline'}
              size={16}
              color={colors.primary}
            />
          )}
          <Text style={styles.actionText}>
            {t(paused ? 'recurring.resume' : 'recurring.pause')}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleEdit}
          disabled={busy}
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.actionPressed,
            busy && styles.actionDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('recurring.editA11y', { title })}
          accessibilityState={{ disabled: busy }}
        >
          <Ionicons name="pencil-outline" size={16} color={colors.info} />
          <Text style={[styles.actionText, { color: colors.info }]}>
            {t('common.edit')}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleDelete}
          disabled={busy}
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.actionPressed,
            busy && styles.actionDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('recurring.deleteA11y', { title })}
          accessibilityState={{ disabled: busy }}
        >
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.danger }]}>
            {t('common.delete')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.base,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  cardPaused: {
    opacity: 0.86,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.headline,
    color: colors.text,
  },
  meta: {
    ...typography.footnote,
    color: colors.textSecondary,
    marginTop: 2,
  },
  amount: {
    ...typography.headline,
    fontWeight: '700',
    ...typography.tabular,
    flexShrink: 0,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  schedule: {
    ...typography.footnote,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  infoIcon: {
    marginLeft: spacing.sm,
  },
  infoText: {
    ...typography.caption,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  actionButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.xs,
  },
  actionPressed: {
    opacity: 0.8,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  actionText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
});
