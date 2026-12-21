import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import { StatCard } from '@/components/ui';
import { CategoryPieChart } from '@/features/insights/components/CategoryPieChart';
import { useTranslation } from '@/i18n';
import type { AssistantReport } from '@/types/api';

export interface AssistantReportViewProps {
  report: AssistantReport;
  hideBalance?: boolean;
}

export function AssistantReportView({
  report,
  hideBalance = false,
}: AssistantReportViewProps) {
  const { t } = useTranslation();

  // Never reveal amounts or the chart while balances are hidden.
  if (hideBalance) return null;

  return (
    <View style={styles.container}>
      <View style={styles.statsRow}>
        <StatCard
          label={t('insights.income')}
          amount={report.totalIncome}
          type="income"
        />
        <StatCard
          label={t('insights.expenses')}
          amount={report.totalExpense}
          type="expense"
        />
      </View>

      {report.isEmpty ? (
        <Text style={styles.note}>{t('assistant.report.empty')}</Text>
      ) : report.categories.length === 0 || report.totalExpense <= 0 ? (
        <Text style={styles.note}>{t('assistant.report.noSpending')}</Text>
      ) : (
        <CategoryPieChart
          items={report.categories}
          totalAmount={report.totalExpense}
          hideBalance={hideBalance}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.base,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  note: {
    ...typography.callout,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
