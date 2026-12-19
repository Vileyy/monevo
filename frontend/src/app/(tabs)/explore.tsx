import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/FloatingTabBar';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTransactionStore } from '@/store/transaction.store';
import { BudgetItem, useBudgetStore } from '@/store/budget.store';
import { useSettingsStore } from '@/store/settings.store';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { formatCurrency } from '@/lib/format';
import {
  AnalyticsSkeleton,
  BudgetsSkeleton,
  CategoryIcon,
  EmptyState,
  Header,
  SegmentedControl,
  StatCard,
} from '@/components/ui';
import { resolveContentState } from '@/lib/view-state';
import { BudgetSummaryHero } from '@/features/budgets/components/BudgetSummaryHero';
import { BudgetCard } from '@/features/budgets/components/BudgetCard';
import { BudgetModal } from '@/features/budgets/components/BudgetModal';
import { CategoryPieChart } from '@/features/insights/components/CategoryPieChart';
import {
  DateRange,
  DateRangePickerModal,
} from '@/features/insights/components/DateRangePickerModal';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useTranslation } from '@/i18n';
import { apiClient } from '@/services/api/client';
import {
  buildExportFileName,
  buildExportQueryParams,
  withUtf8Bom,
} from '@/features/transactions/utils/export-csv';
import { saveAndShareCsv } from '@/features/transactions/utils/export-file';
import { useCurrencyStore } from '@/store/currency.store';
import { AdBanner } from '@/features/ads/AdBanner';

export default function ExploreScreen() {
  const router = useRouter();
  const { t, locale } = useTranslation();
  const tabBarSpace = useTabBarSpace();
  const hideBalance = useSettingsStore((state) => state.hideBalance);
  const displayCurrency = useSettingsStore((state) => state.currency);
  const currencyRates = useCurrencyStore((state) => state.rates);
  useDisplayCurrency();
  const {
    transactions,
    fetchTransactions,
    isLoading: isTransactionsLoading,
  } = useTransactionStore();
  const {
    budgets,
    summary: budgetSummary,
    selectedMonth: budgetMonth,
    selectedYear: budgetYear,
    fetchBudgets,
    deleteBudget,
    setSelectedDate,
    isLoading: isBudgetsLoading,
  } = useBudgetStore();

  const [activeTab, setActiveTab] = useState<'ANALYTICS' | 'BUDGETS'>(
    'ANALYTICS',
  );
  const [refreshing, setRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [customRange, setCustomRange] = useState<DateRange>(() => {
    const now = new Date();
    return {
      startDate: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      endDate: new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0,
        23,
        59,
        59,
        999,
      ),
    };
  });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetToEdit, setBudgetToEdit] = useState<BudgetItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      await Promise.all([
        fetchTransactions(),
        fetchBudgets(budgetMonth, budgetYear),
      ]);
    } finally {
      setHasLoaded(true);
    }
  }, [fetchTransactions, fetchBudgets, budgetMonth, budgetYear]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handlePrevMonth = () => {
    let nextMonth = budgetMonth - 1;
    let nextYear = budgetYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    }
    setSelectedDate(nextMonth, nextYear);
  };

  const handleNextMonth = () => {
    let nextMonth = budgetMonth + 1;
    let nextYear = budgetYear;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setSelectedDate(nextMonth, nextYear);
  };

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    const startMs = customRange.startDate.getTime();
    const endMs = customRange.endDate.getTime();
    return transactions.filter((tx) => {
      const d = new Date(tx.date).getTime();
      return d >= startMs && d <= endMs;
    });
  }, [transactions, customRange]);

  // Compute analytics
  const analytics = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;

    const expenseCategoryMap: Record<
      string,
      { name: string; icon: string | null; amount: number; count: number }
    > = {};

    const incomeCategoryMap: Record<
      string,
      { name: string; icon: string | null; amount: number; count: number }
    > = {};

    for (const tx of filteredTransactions) {
      const catName = tx.category?.name || t('insights.other');
      const catIcon = tx.category?.icon ?? null;
      if (tx.type === 'INCOME') {
        totalIncome += tx.amount;
        incomeCategoryMap[catName] = incomeCategoryMap[catName] || {
          name: catName,
          icon: catIcon,
          amount: 0,
          count: 0,
        };
        incomeCategoryMap[catName].amount += tx.amount;
        incomeCategoryMap[catName].count += 1;
      } else {
        totalExpense += tx.amount;
        expenseCategoryMap[catName] = expenseCategoryMap[catName] || {
          name: catName,
          icon: catIcon,
          amount: 0,
          count: 0,
        };
        expenseCategoryMap[catName].amount += tx.amount;
        expenseCategoryMap[catName].count += 1;
      }
    }

    const expenseBreakdown = Object.values(expenseCategoryMap).sort(
      (a, b) => b.amount - a.amount,
    );

    const incomeBreakdown = Object.values(incomeCategoryMap).sort(
      (a, b) => b.amount - a.amount,
    );

    const netSavings = totalIncome - totalExpense;
    const savingsRate =
      totalIncome > 0
        ? Math.max(0, Math.round((netSavings / totalIncome) * 100))
        : 0;

    return {
      totalIncome,
      totalExpense,
      netSavings,
      savingsRate,
      expenseBreakdown,
      incomeBreakdown,
      topExpense: expenseBreakdown[0] || null,
    };
  }, [filteredTransactions, t]);

  const formatDateShort = (d: Date) => {
    return d.toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const handleExportCsv = useCallback(async () => {
    if (isExporting || isTransactionsLoading) return;
    if (filteredTransactions.length === 0) {
      Alert.alert(
        t('insights.exportEmptyTitle'),
        t('insights.exportEmptyMessage'),
      );
      return;
    }

    setIsExporting(true);
    try {
      const response = await apiClient.get<string>('/transactions/export', {
        params: buildExportQueryParams(
          customRange,
          displayCurrency,
          currencyRates,
        ),
        responseType: 'text',
        transformResponse: [(data: string) => data],
        // Streaming a long history can outlast the default 10s budget.
        timeout: 60000,
      });
      await saveAndShareCsv(
        buildExportFileName(customRange),
        withUtf8Bom(String(response.data)),
      );
    } catch (error) {
      console.error('Failed to export transactions:', error);
      Alert.alert(
        t('insights.exportFailedTitle'),
        t('insights.exportFailedMessage'),
      );
    } finally {
      setIsExporting(false);
    }
  }, [
    currencyRates,
    customRange,
    displayCurrency,
    filteredTransactions.length,
    isExporting,
    isTransactionsLoading,
    t,
  ]);

  const analyticsState = resolveContentState({
    hasLoaded,
    isLoading: isTransactionsLoading,
    itemCount: transactions.length,
  });

  const budgetState = resolveContentState({
    hasLoaded,
    isLoading: isBudgetsLoading,
    itemCount: budgets.length,
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title={t('insights.title')}
        subtitle={t('insights.subtitle')}
        showDate
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarSpace },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Top Feature Switcher: Analytics vs Budgets */}
        <View style={styles.segmentContainer}>
          <SegmentedControl
            options={[
              { value: 'ANALYTICS', label: t('insights.tabAnalytics') },
              { value: 'BUDGETS', label: t('insights.tabBudgets') },
            ]}
            value={activeTab}
            onChange={setActiveTab}
          />
        </View>

        {activeTab === 'BUDGETS' ? (
          /* ================= BUDGETS TAB ================= */
          budgetState === 'loading' ? (
            <BudgetsSkeleton />
          ) : (
            <View>
              <BudgetSummaryHero
                summary={budgetSummary}
                budgetCount={budgets.length}
                month={budgetMonth}
                year={budgetYear}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onAddBudget={() => {
                  setBudgetToEdit(null);
                  setShowBudgetModal(true);
                }}
              />

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {t('insights.categoryBudgets')}
                </Text>

                {budgets.length === 0 ? (
                  <EmptyState
                    icon="pie-chart-outline"
                    title={t('insights.noBudgetsTitle')}
                    description={t('insights.noBudgetsDescription')}
                    actionTitle={t('insights.setCategoryBudget')}
                    onAction={() => {
                      setBudgetToEdit(null);
                      setShowBudgetModal(true);
                    }}
                  />
                ) : (
                  budgets.map((item) => (
                    <BudgetCard
                      key={item.id}
                      budget={item}
                      onEdit={() => {
                        setBudgetToEdit(item);
                        setShowBudgetModal(true);
                      }}
                      onDelete={() => void deleteBudget(item.id)}
                    />
                  ))
                )}
              </View>
            </View>
          )
        ) : (
          /* ================= ANALYTICS TAB ================= */
          <View>
            {/* Date Range Selector + CSV export */}
            <View style={styles.dateRangeRow}>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={({ pressed }) => [
                  styles.dateRangeBadge,
                  pressed && styles.dateRangeBadgePressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('insights.changeDateRange')}
              >
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color={colors.primary}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.dateRangeText}>
                  {formatDateShort(customRange.startDate)} –{' '}
                  {formatDateShort(customRange.endDate)}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={14}
                  color={colors.textSecondary}
                  style={{ marginLeft: 6 }}
                />
              </Pressable>

              <Pressable
                onPress={() => void handleExportCsv()}
                disabled={isExporting}
                style={({ pressed }) => [
                  styles.exportButton,
                  pressed && styles.exportButtonPressed,
                  isExporting && styles.exportButtonDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('insights.exportCsv')}
                accessibilityHint={t('insights.exportCsvHint')}
                accessibilityState={{ busy: isExporting }}
              >
                {isExporting ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons
                    name="download-outline"
                    size={18}
                    color={colors.primary}
                  />
                )}
              </Pressable>
            </View>

            {analyticsState === 'loading' ? (
              <AnalyticsSkeleton />
            ) : (
              <>
                {/* Income & Expense Stat Cards */}
                <View style={styles.statsRow}>
                  <StatCard
                    label={t('insights.income')}
                    amount={analytics.totalIncome}
                    type="income"
                  />
                  <StatCard
                    label={t('insights.expenses')}
                    amount={analytics.totalExpense}
                    type="expense"
                  />
                </View>

                {/* Animated Donut Chart for Category Spending */}
                {analytics.expenseBreakdown.length > 0 ? (
                  <CategoryPieChart
                    items={analytics.expenseBreakdown}
                    totalAmount={analytics.totalExpense}
                    hideBalance={hideBalance}
                  />
                ) : (
                  <EmptyState
                    icon="pie-chart-outline"
                    title={t('insights.noExpenseTitle')}
                    description={t('insights.noExpenseDescription')}
                    actionTitle={t('insights.addExpense')}
                    onAction={() => router.push('/add-transaction')}
                  />
                )}

                {/* Income Sources List */}
                {analytics.incomeBreakdown.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                      {t('insights.incomeSources')}
                    </Text>
                    {analytics.incomeBreakdown.map((item) => {
                      const percent =
                        analytics.totalIncome > 0
                          ? Math.round(
                              (item.amount / analytics.totalIncome) * 100,
                            )
                          : 0;

                      return (
                        <View key={item.name} style={styles.breakdownCard}>
                          <View style={styles.breakdownHeader}>
                            <View style={styles.catInfoRow}>
                              <CategoryIcon
                                icon={item.icon}
                                type="INCOME"
                                size="sm"
                              />
                              <View style={{ marginLeft: spacing.sm }}>
                                <Text style={styles.catName}>{item.name}</Text>
                                <Text style={styles.catTxCount}>
                                  {t(
                                    item.count === 1
                                      ? 'insights.recordCountOne'
                                      : 'insights.recordCountMany',
                                    { count: item.count },
                                  )}
                                </Text>
                              </View>
                            </View>

                            <View style={{ alignItems: 'flex-end' }}>
                              <Text
                                style={[
                                  styles.catAmount,
                                  { color: colors.income },
                                ]}
                              >
                                +{formatCurrency(item.amount)}
                              </Text>
                              <Text style={styles.catPercent}>
                                {t('insights.percentOfIncome', { percent })}
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </View>
        )}
        <AdBanner />
      </ScrollView>

      {/* Date Range Picker Modal */}
      <DateRangePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        initialRange={customRange}
        onApplyRange={(range) => {
          setCustomRange(range);
        }}
      />

      {/* Budget Modal */}
      <BudgetModal
        visible={showBudgetModal}
        onClose={() => setShowBudgetModal(false)}
        budgetToEdit={budgetToEdit}
        month={budgetMonth}
        year={budgetYear}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
  },
  segmentContainer: {
    marginBottom: spacing.sm,
  },
  dateRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  dateRangeBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.base,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  dateRangeBadgePressed: {
    backgroundColor: colors.surfaceSecondary,
    transform: [{ scale: 0.99 }],
  },
  exportButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  exportButtonPressed: {
    backgroundColor: colors.surfaceSecondary,
    transform: [{ scale: 0.97 }],
  },
  exportButtonDisabled: {
    opacity: 0.6,
  },
  dateRangeText: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.title3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  breakdownCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm + 2,
    ...shadows.sm,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catName: {
    ...typography.headline,
    color: colors.text,
  },
  catTxCount: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  catAmount: {
    ...typography.headline,
    fontWeight: '700',
    color: colors.text,
    ...typography.tabular,
  },
  catPercent: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
