import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { formatCurrency } from '@/lib/format';
import { CategoryIcon } from '@/components/ui';
import { useTranslation } from '@/i18n';

export interface CategoryBreakdownItem {
  name: string;
  icon?: string | null;
  amount: number;
  count: number;
}

export interface CategoryPieChartProps {
  items: CategoryBreakdownItem[];
  totalAmount: number;
  hideBalance?: boolean;
}

const PALETTE = [
  '#0D9488',
  '#F59E0B',
  '#EC4899',
  '#3B82F6',
  '#8B5CF6',
  '#10B981',
  '#EF4444',
  '#6366F1',
  '#14B8A6',
  '#F97316',
];

// Top categories keep their own slice; the rest are folded into "Other"
// so the donut always sums up to the total.
const MAX_SLICES = 5;

export function CategoryPieChart({
  items,
  totalAmount,
  hideBalance = false,
}: CategoryPieChartProps) {
  const { t } = useTranslation();

  if (items.length === 0 || totalAmount <= 0) {
    return null;
  }

  const top = items.slice(0, MAX_SLICES);
  const rest = items.slice(MAX_SLICES);
  const slices: CategoryBreakdownItem[] =
    rest.length > 0
      ? [
          ...top,
          {
            name: t('insights.other'),
            icon: null,
            amount: rest.reduce((sum, item) => sum + item.amount, 0),
            count: rest.reduce((sum, item) => sum + item.count, 0),
          },
        ]
      : top;

  const chartData = slices.map((item, index) => {
    const percent = Math.round((item.amount / totalAmount) * 100);
    return {
      value: item.amount,
      color: PALETTE[index % PALETTE.length],
      text: percent >= 6 ? `${percent}%` : '',
      textColor: colors.surface,
      textSize: 11,
    };
  });

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t('insights.spendingDistribution')}</Text>

      {/* Donut Chart Container */}
      <View style={styles.chartWrapper}>
        <PieChart
          data={chartData}
          donut
          isAnimated
          animationDuration={700}
          radius={88}
          innerRadius={58}
          innerCircleColor={colors.surface}
          centerLabelComponent={() => {
            return (
              <View style={styles.centerLabel}>
                <Text style={styles.centerSub}>{t('insights.total')}</Text>
                <Text style={styles.centerAmount} numberOfLines={1}>
                  {hideBalance ? '••••' : formatCurrency(totalAmount)}
                </Text>
              </View>
            );
          }}
        />
      </View>

      {/* Legend / Breakdown List */}
      <View style={styles.legendContainer}>
        {slices.map((item, index) => {
          const color = PALETTE[index % PALETTE.length];
          const percent =
            totalAmount > 0 ? Math.round((item.amount / totalAmount) * 100) : 0;
          return (
            <View key={item.name} style={styles.legendRow}>
              <View style={styles.legendLeft}>
                <View
                  style={[styles.colorIndicator, { backgroundColor: color }]}
                />
                <CategoryIcon icon={item.icon} type="EXPENSE" size="sm" />
                <View style={styles.legendTextCol}>
                  <Text style={styles.legendName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.legendTxCount}>
                    {t(
                      item.count === 1
                        ? 'insights.txCountOne'
                        : 'insights.txCountMany',
                      { count: item.count },
                    )}
                  </Text>
                </View>
              </View>

              <View style={styles.legendRight}>
                <Text style={styles.legendAmount}>
                  {hideBalance ? '••••' : formatCurrency(item.amount)}
                </Text>
                <Text style={styles.legendPercent}>{percent}%</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  cardTitle: {
    ...typography.headline,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 100,
  },
  centerSub: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    fontSize: 10,
    fontWeight: '600',
  },
  centerAmount: {
    ...typography.caption,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
    fontSize: 13,
    ...typography.tabular,
  },
  legendContainer: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.xs,
  },
  colorIndicator: {
    width: 4,
    height: 24,
    borderRadius: radius.full,
    marginRight: 2,
  },
  legendTextCol: {
    flex: 1,
  },
  legendName: {
    ...typography.subhead,
    color: colors.text,
    fontWeight: '600',
  },
  legendTxCount: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
  legendRight: {
    alignItems: 'flex-end',
  },
  legendAmount: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.text,
    ...typography.tabular,
  },
  legendPercent: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
    fontSize: 11,
  },
});
