import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { hapticFeedback } from '@/lib/haptics';
import { useTranslation } from '@/i18n';

export interface WalletQuickActionsProps {
  onAddIncome: () => void;
  onAddExpense: () => void;
}

export const WalletQuickActions = memo(function WalletQuickActions({
  onAddIncome,
  onAddExpense,
}: WalletQuickActionsProps) {
  const { t } = useTranslation();
  const handleAddIncome = () => {
    hapticFeedback.light();
    onAddIncome();
  };

  const handleAddExpense = () => {
    hapticFeedback.light();
    onAddExpense();
  };

  return (
    <View style={styles.actionBar}>
      <Pressable
        onPress={handleAddIncome}
        style={({ pressed }) => [
          styles.actionButton,
          styles.incomeAction,
          pressed && styles.actionPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={t('wallets.addIncome')}
      >
        <Ionicons name="arrow-down-circle" size={20} color="#FFFFFF" />
        <Text style={styles.incomeActionText}>{t('wallets.addIncome')}</Text>
      </Pressable>

      <Pressable
        onPress={handleAddExpense}
        style={({ pressed }) => [
          styles.actionButton,
          styles.expenseAction,
          pressed && styles.actionPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={t('wallets.addExpense')}
      >
        <Ionicons name="arrow-up-circle" size={20} color={colors.expense} />
        <Text style={styles.expenseActionText}>{t('wallets.addExpense')}</Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  actionBar: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    marginHorizontal: spacing.base,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: radius.lg,
  },
  actionPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  incomeAction: {
    flex: 1,
    backgroundColor: colors.income,
    ...shadows.sm,
  },
  incomeActionText: {
    ...typography.headline,
    color: '#FFFFFF',
    marginLeft: spacing.xs,
  },
  expenseAction: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.expenseBorder,
    ...shadows.sm,
  },
  expenseActionText: {
    ...typography.headline,
    fontWeight: '700',
    color: colors.expense,
    marginLeft: spacing.xs,
  },
});
