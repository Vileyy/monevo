import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { BudgetItem } from '@/store/budget.store';
import { formatCurrency } from '@/lib/format';
import { CategoryIcon } from '@/components/ui';
import { BudgetProgressBar } from './BudgetProgressBar';
import { hapticFeedback } from '@/lib/haptics';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useConfirm } from '@/hooks/use-confirm';
import { useTranslation } from '@/i18n';

export interface BudgetCardProps {
  budget: BudgetItem;
  onEdit: () => void;
  onDelete: () => void;
}

export const BudgetCard = memo(function BudgetCard({
  budget,
  onEdit,
  onDelete,
}: BudgetCardProps) {
  const { t } = useTranslation();
  useDisplayCurrency();
  const { confirm, confirmDialog } = useConfirm();
  const displayName = budget.category.name;

  const isOverBudget = budget.spent > budget.amount;
  const isNearLimit = budget.percentage >= 80 && !isOverBudget;

  const handleEdit = () => {
    hapticFeedback.light();
    onEdit();
  };

  const handleDeletePress = () => {
    hapticFeedback.light();
    void confirm({
      title: t('budgets.deleteTitle'),
      message: t('budgets.deleteMessage', { name: displayName }),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      destructive: true,
      icon: 'trash-outline',
      onConfirm: () => {
        hapticFeedback.warning();
        onDelete();
      },
    });
  };

  return (
    <View style={styles.card}>
      {/* Top Row: Category info & actions */}
      <View style={styles.topRow}>
        <View style={styles.categoryInfo}>
          <CategoryIcon type="EXPENSE" icon={budget.category.icon} size="sm" />
          <View style={styles.nameContainer}>
            <Text style={styles.categoryName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.limitSubtitle}>
              {t('budgets.limit')} {formatCurrency(budget.amount)}
            </Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <Pressable
            onPress={handleEdit}
            style={styles.actionBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('budgets.editBudgetA11y', {
              name: displayName,
            })}
          >
            <Ionicons name="pencil" size={15} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            onPress={handleDeletePress}
            style={styles.actionBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('budgets.deleteBudgetA11y', {
              name: displayName,
            })}
          >
            <Ionicons name="trash-outline" size={15} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      {/* Progress Section */}
      <View style={styles.progressSection}>
        <BudgetProgressBar percentage={budget.percentage} height={8} />

        <View style={styles.progressMeta}>
          <Text style={styles.spentText}>
            {t('budgets.spentColon')}{' '}
            <Text style={styles.spentAmount}>
              {formatCurrency(budget.spent)}
            </Text>
          </Text>
          <Text
            style={[
              styles.statusText,
              isOverBudget && styles.overBudgetText,
              isNearLimit && styles.nearLimitText,
            ]}
          >
            {isOverBudget
              ? t('budgets.overBy', {
                  amount: formatCurrency(budget.spent - budget.amount),
                })
              : t('budgets.percentageUsed', {
                  percentage: budget.percentage,
                })}
          </Text>
        </View>
      </View>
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  nameContainer: {
    marginLeft: spacing.md,
    flex: 1,
  },
  categoryName: {
    ...typography.headline,
    color: colors.text,
  },
  limitSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressSection: {
    marginTop: spacing.md,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs + 2,
  },
  spentText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  spentAmount: {
    fontWeight: '700',
    color: colors.text,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  nearLimitText: {
    color: colors.warning,
  },
  overBudgetText: {
    color: colors.danger,
    fontWeight: '700',
  },
});
