import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';
import { Badge, Button, CategoryIcon, Modal } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { apiErrorMessage } from '@/lib/api-error';
import { Transaction, useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';
import { useTranslation } from '@/i18n';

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
  const [isDeleting, setIsDeleting] = useState(false);

  if (!transaction) return null;

  const isIncome = transaction.type === 'INCOME';
  const categoryName =
    transaction.category?.name || translate('transactions.other');
  const amountColor = isIncome ? colors.income : colors.expense;
  const sign = isIncome ? '+' : '−';

  const txDate = new Date(transaction.date);
  const fullFormattedDate = translate('transactions.detail.dateAt', {
    date: txDate.toLocaleDateString(locale, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    time: txDate.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    }),
  });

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
        {/* Hero Amount Section */}
        <View style={styles.heroSection}>
          <CategoryIcon
            type={isIncome ? 'INCOME' : 'EXPENSE'}
            icon={transaction.category?.icon}
            size="lg"
          />
          <Text
            style={[styles.heroAmount, { color: amountColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {sign}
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
            style={{ marginTop: spacing.xs }}
          />
        </View>

        {/* Details Card */}
        <View style={styles.detailCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              {translate('transactions.label.category')}
            </Text>
            <Text style={styles.detailValue}>{categoryName}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              {translate('transactions.label.account')}
            </Text>
            <Text style={styles.detailValue}>
              {transaction.wallet?.name ||
                translate('transactions.label.account')}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              {translate('transactions.label.dateTime')}
            </Text>
            <Text style={styles.detailValue}>{fullFormattedDate}</Text>
          </View>

          {transaction.note ? (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {translate('transactions.label.note')}
                </Text>
                <Text style={styles.detailValue}>{transaction.note}</Text>
              </View>
            </>
          ) : null}
        </View>

        {/* Delete Action */}
        <Button
          title={translate('transactions.detail.deleteButton')}
          onPress={handleDelete}
          variant="danger"
          size="lg"
          isLoading={isDeleting}
          leftIcon={<Ionicons name="trash-outline" size={18} color="#FFFFFF" />}
          style={styles.deleteBtn}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.xs,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  heroAmount: {
    fontSize: 32,
    fontWeight: '800',
    marginTop: spacing.sm,
    flexShrink: 1,
    ...typography.tabular,
  },
  detailCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.xl,
    padding: spacing.base,
    marginTop: spacing.md,
  },
  detailRow: {
    paddingVertical: spacing.xs + 2,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  detailValue: {
    ...typography.headline,
    color: colors.text,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  deleteBtn: {
    marginTop: spacing.lg,
  },
});
