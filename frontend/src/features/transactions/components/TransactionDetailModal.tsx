import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '@/theme';
import { Badge, Button, CategoryIcon, Modal } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { apiErrorMessage } from '@/lib/api-error';
import { Transaction, useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';
import { useTranslation } from '@/i18n';
import {
  buildTransactionDetailRows,
  detailAmountSign,
} from '../utils/transaction-detail';

export interface TransactionDetailModalProps {
  visible: boolean;
  onClose: () => void;
  transaction: Transaction | null;
}

export function TransactionDetailModal({
  visible,
  onClose,
  transaction,
}: TransactionDetailModalProps) {
  const { locale, t: translate } = useTranslation();
  const { deleteTransaction } = useTransactionStore();
  const { fetchWallets } = useWalletStore();
  const insets = useSafeAreaInsets();
  const [isDeleting, setIsDeleting] = useState(false);

  if (!transaction) return null;

  const isIncome = transaction.type === 'INCOME';
  const amountColor = isIncome ? colors.income : colors.expense;
  const rows = buildTransactionDetailRows(transaction, { locale, translate });

  const handleDelete = () => {
    Alert.alert(
      translate('transactions.detail.deleteTitle'),
      translate('transactions.detail.deleteMessage'),
      [
        { text: translate('common.cancel'), style: 'cancel' },
        {
          text: translate('common.delete'),
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteTransaction(transaction.id);
              await fetchWallets();
              onClose();
            } catch (error) {
              Alert.alert(
                translate('transactions.error.title'),
                apiErrorMessage(error, translate('transactions.error.delete')),
              );
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={translate('transactions.detail.title')}
    >
      <View style={styles.content}>
        {/* Hero: icon, amount and type share one centred axis */}
        <View style={styles.hero}>
          <CategoryIcon
            type={isIncome ? 'INCOME' : 'EXPENSE'}
            icon={transaction.category?.icon}
            size="md"
          />
          <Text
            style={[styles.heroAmount, { color: amountColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {detailAmountSign(isIncome)}
            {formatCurrency(transaction.amount)}
          </Text>
          <Badge
            label={
              isIncome
                ? translate('transactions.type.income')
                : translate('transactions.type.expense')
            }
            variant={isIncome ? 'success' : 'danger'}
            size="md"
            style={styles.heroBadge}
          />
        </View>

        {/* Details: one compact horizontal row per field */}
        <View style={styles.detailCard}>
          {rows.map((row, index) => {
            const isNote = row.key === 'note';

            return (
              <View key={row.key}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <View style={[styles.detailRow, isNote && styles.detailRowTop]}>
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  <Text
                    style={[
                      styles.detailValue,
                      isNote && styles.detailValueNote,
                    ]}
                    numberOfLines={isNote ? 4 : 1}
                    adjustsFontSizeToFit={row.key === 'date'}
                    minimumFontScale={0.8}
                  >
                    {row.value}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Destructive action: quiet ghost button, still a full-width target */}
        <View
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 0) }]}
        >
          <Button
            title={translate('transactions.detail.deleteButton')}
            onPress={handleDelete}
            variant="ghost"
            size="md"
            isLoading={isDeleting}
            leftIcon={
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            }
            textStyle={styles.deleteText}
          />
        </View>
      </View>
    </Modal>
  );
}

/** Fixed label column so every value starts on the same vertical line. */
const DETAIL_LABEL_WIDTH = 82;

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.xs,
  },
  hero: {
    alignItems: 'center',
    paddingBottom: spacing.base,
  },
  heroAmount: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    marginTop: spacing.sm,
    flexShrink: 1,
    ...typography.tabular,
  },
  heroBadge: {
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
  detailCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  detailRowTop: {
    alignItems: 'flex-start',
  },
  detailLabel: {
    ...typography.subhead,
    color: colors.textSecondary,
    width: DETAIL_LABEL_WIDTH,
  },
  detailValue: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    marginLeft: spacing.sm,
  },
  detailValueNote: {
    ...typography.body,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  footer: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  deleteText: {
    color: colors.danger,
    ...typography.bodyBold,
  },
});
