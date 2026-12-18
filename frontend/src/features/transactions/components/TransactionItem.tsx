import React, { memo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';
import { formatCurrency } from '@/lib/format';
import { CategoryIcon } from '@/components/ui';
import { Transaction } from '@/store/transaction.store';
import { hapticFeedback } from '@/lib/haptics';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useTranslation } from '@/i18n';

export interface TransactionItemProps {
  transaction: Transaction;
  onPress?: () => void;
  style?: ViewStyle;
}

export const TransactionItem = memo(function TransactionItem({
  transaction,
  onPress,
  style,
}: TransactionItemProps) {
  const { t, locale } = useTranslation();
  useDisplayCurrency();
  const isIncome = transaction.type === 'INCOME';
  const { width } = useWindowDimensions();
  const compact = width < 360;
  const amountFontSize = compact ? 14 : 16;
  const amountLineHeight = compact ? 18 : 22;
  const categoryName = transaction.category?.name || t('transactions.other');
  const amountColor = isIncome ? colors.income : colors.expense;
  const sign = isIncome ? '+' : '−';

  // Format date nicely
  const txDate = new Date(transaction.date);
  const isToday = new Date().toDateString() === txDate.toDateString();
  const formattedTime = txDate.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = isToday
    ? t('transactions.item.todayAt', { time: formattedTime })
    : `${txDate.toLocaleDateString(locale, { month: 'short', day: 'numeric' })} · ${formattedTime}`;

  const handlePress = () => {
    hapticFeedback.light();
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, style]}
      accessibilityRole="button"
      accessibilityLabel={t('transactions.item.a11y', {
        category: categoryName,
        note: transaction.note || '',
        amount: `${sign}${formatCurrency(transaction.amount)}`,
      })}
    >
      <CategoryIcon
        type={isIncome ? 'INCOME' : 'EXPENSE'}
        icon={transaction.category?.icon}
        size="md"
      />

      <View style={styles.contentCol}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {categoryName}
          </Text>
          {transaction.pending && (
            <View style={styles.pendingChip}>
              <Ionicons
                name="cloud-upload-outline"
                size={10}
                color={colors.warning}
              />
              <Text style={styles.pendingText}>
                {t('transactions.item.pendingSync')}
              </Text>
            </View>
          )}
        </View>
        {(transaction.wallet?.name ||
          transaction.note ||
          transaction.hasReceipt) && (
          <View style={styles.metaRow}>
            {transaction.hasReceipt && (
              <Ionicons
                name="image-outline"
                size={12}
                color={colors.textMuted}
              />
            )}
            {transaction.wallet?.name && (
              <Text style={styles.walletTag} numberOfLines={1}>
                {transaction.wallet.name}
              </Text>
            )}
            {transaction.note && (
              <Text style={styles.note} numberOfLines={1}>
                {transaction.wallet?.name
                  ? `· ${transaction.note}`
                  : transaction.note}
              </Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.amountCol}>
        <Text
          style={[
            styles.amount,
            {
              color: amountColor,
              fontSize: amountFontSize,
              lineHeight: amountLineHeight,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {sign}
          {formatCurrency(transaction.amount)}
        </Text>
        <Text style={styles.dateSubtext} numberOfLines={1}>
          {formattedDate}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs + 2,
  },
  pressed: {
    backgroundColor: colors.surfaceSecondary,
    transform: [{ scale: 0.99 }],
  },
  contentCol: {
    flex: 1,
    minWidth: 0,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    ...typography.headline,
    color: colors.text,
    flexShrink: 1,
  },
  pendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.warningBg,
  },
  pendingText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
    color: colors.warning,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  walletTag: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primary,
  },
  note: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: 2,
    flexShrink: 1,
  },
  amountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    maxWidth: '55%',
  },
  amount: {
    ...typography.headline,
    fontWeight: '700',
    ...typography.tabular,
  },
  dateSubtext: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
});
