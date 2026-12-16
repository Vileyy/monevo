import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { BudgetSummary } from '@/store/budget.store';
import { displayAmount, displayBalance } from '@/lib/balance-visibility';
import { useSettingsStore } from '@/store/settings.store';
import { BudgetProgressBar } from './BudgetProgressBar';
import { useTranslation } from '@/i18n';

export interface BudgetSummaryHeroProps {
  summary: BudgetSummary;
  budgetCount: number;
  month: number;
  year: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onAddBudget: () => void;
}

const MONTH_KEYS = [
  'budgets.month1',
  'budgets.month2',
  'budgets.month3',
  'budgets.month4',
  'budgets.month5',
  'budgets.month6',
  'budgets.month7',
  'budgets.month8',
  'budgets.month9',
  'budgets.month10',
  'budgets.month11',
  'budgets.month12',
];

export function BudgetSummaryHero({
  summary,
  budgetCount,
  month,
  year,
  onPrevMonth,
  onNextMonth,
  onAddBudget,
}: BudgetSummaryHeroProps) {
  const { t } = useTranslation();
  const hideBalance = useSettingsStore((state) => state.hideBalance);
  const monthLabel = `${t(MONTH_KEYS[month - 1])} ${year}`;
  // The button opens the same modal either way; only the wording follows the month.
  const hasBudgets = budgetCount > 0;

  return (
    <View style={styles.container}>
      {/* Month Selector Bar */}
      <View style={styles.monthHeader}>
        <Pressable
          onPress={onPrevMonth}
          style={styles.monthArrowBtn}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('budgets.previousMonth')}
        >
          <Ionicons name="chevron-back" size={18} color={colors.text} />
        </Pressable>

        <Text style={styles.monthTitle}>{monthLabel}</Text>

        <Pressable
          onPress={onNextMonth}
          style={styles.monthArrowBtn}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('budgets.nextMonth')}
        >
          <Ionicons name="chevron-forward" size={18} color={colors.text} />
        </Pressable>
      </View>

      {/* Hero Summary Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerInfo}>
            <Text style={styles.cardSubtitle}>
              {t('budgets.monthlyBudget')}
            </Text>
            <Text style={styles.cardTotal}>
              {displayBalance(hideBalance, summary.totalBudget)}
            </Text>
          </View>

          <Pressable
            onPress={onAddBudget}
            style={styles.addButton}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={t(
              hasBudgets ? 'budgets.updateBudgetA11y' : 'budgets.setBudgetA11y',
            )}
          >
            <Ionicons name="add" size={18} color={colors.surface} />
            <Text style={styles.addButtonText} numberOfLines={1}>
              {t(hasBudgets ? 'budgets.updateBudget' : 'budgets.setBudget')}
            </Text>
          </Pressable>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <BudgetProgressBar
            percentage={summary.overallPercentage}
            height={10}
          />
          <View style={styles.progressLabelRow}>
            <Text style={styles.percentageText}>
              {t('budgets.percentUsed', {
                percentage: summary.overallPercentage,
              })}
            </Text>
          </View>
        </View>

        {/* 2-Column Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <View
              style={[styles.statDot, { backgroundColor: colors.danger }]}
            />
            <View>
              <Text style={styles.statLabel}>{t('budgets.spent')}</Text>
              <Text style={styles.statValue}>
                {displayAmount(hideBalance, summary.totalSpent)}
              </Text>
            </View>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <View
              style={[styles.statDot, { backgroundColor: colors.accent }]}
            />
            <View>
              <Text style={styles.statLabel}>{t('budgets.remaining')}</Text>
              <Text
                style={[
                  styles.statValue,
                  summary.totalRemaining < 0 && { color: colors.danger },
                ]}
              >
                {displayAmount(
                  hideBalance,
                  Math.max(summary.totalRemaining, 0),
                )}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  monthArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthTitle: {
    ...typography.headline,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.xxl,
    padding: spacing.lg,
    ...shadows.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerInfo: {
    flexShrink: 1,
  },
  cardSubtitle: {
    ...typography.subhead,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  cardTotal: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    ...typography.tabular,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.full,
    gap: 4,
    minHeight: 44,
    maxWidth: '100%',
    marginLeft: 'auto',
  },
  addButtonText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.surface,
    flexShrink: 1,
  },
  progressContainer: {
    marginTop: spacing.md,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.xs,
  },
  percentageText: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  statCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  statLabel: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  statValue: {
    ...typography.caption,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 1,
    ...typography.tabular,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: spacing.sm,
  },
});
