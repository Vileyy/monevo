import React, { useState } from 'react';
import {
  Alert,
  Modal as FullscreenModal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '@/theme';
import { Badge, Button, CategoryIcon, Modal } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { apiErrorMessage } from '@/lib/api-error';
import { Transaction, useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';
import { useAuthStore } from '@/store/auth.store';
import { useTranslation } from '@/i18n';
import { useConfirm } from '@/hooks/use-confirm';
import { receiptImageSource } from '../utils/receipt-image';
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
  const token = useAuthStore((state) => state.token);
  const insets = useSafeAreaInsets();
  const { confirm, confirmDialog } = useConfirm();
  const [showReceipt, setShowReceipt] = useState(false);

  if (!transaction) return null;

  const isIncome = transaction.type === 'INCOME';
  const amountColor = isIncome ? colors.income : colors.expense;
  const rows = buildTransactionDetailRows(transaction, { locale, translate });
  const receiptSource =
    transaction.hasReceipt && !transaction.pending
      ? receiptImageSource(transaction.id, token)
      : null;

  const handleDelete = () => {
    void confirm({
      title: translate('transactions.detail.deleteTitle'),
      message: translate('transactions.detail.deleteMessage'),
      confirmLabel: translate('common.delete'),
      cancelLabel: translate('common.cancel'),
      destructive: true,
      icon: 'trash-outline',
      onConfirm: async () => {
        try {
          await deleteTransaction(transaction.id);
          await fetchWallets();
          onClose();
        } catch (error) {
          Alert.alert(
            translate('transactions.error.title'),
            apiErrorMessage(error, translate('transactions.error.delete')),
          );
        }
      },
    });
  };

  return (
    <>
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
                  <View
                    style={[styles.detailRow, isNote && styles.detailRowTop]}
                  >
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

          {receiptSource ? (
            <View style={styles.receiptSection}>
              <Text style={styles.receiptLabel}>
                {translate('transactions.detail.receiptLabel')}
              </Text>
              <Pressable
                onPress={() => setShowReceipt(true)}
                accessibilityRole="button"
                accessibilityLabel={translate(
                  'transactions.detail.receiptA11y',
                )}
              >
                <Image
                  source={receiptSource}
                  style={styles.receiptImage}
                  contentFit="cover"
                  transition={150}
                />
              </Pressable>
            </View>
          ) : null}

          {/* Destructive action: quiet ghost button, still a full-width target */}
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 0) },
            ]}
          >
            <Button
              title={translate('transactions.detail.deleteButton')}
              onPress={handleDelete}
              variant="ghost"
              size="md"
              leftIcon={
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={colors.danger}
                />
              }
              textStyle={styles.deleteText}
            />
          </View>
        </View>
        {confirmDialog}
      </Modal>
      {receiptSource ? (
        <FullscreenModal
          visible={showReceipt}
          transparent
          animationType="fade"
          onRequestClose={() => setShowReceipt(false)}
        >
          <View style={styles.receiptViewer}>
            <Image
              source={receiptSource}
              style={styles.receiptViewerImage}
              contentFit="contain"
            />
            <Pressable
              onPress={() => setShowReceipt(false)}
              style={styles.receiptClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={translate('transactions.detail.receiptClose')}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </Pressable>
          </View>
        </FullscreenModal>
      ) : null}
    </>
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
  receiptSection: {
    marginTop: spacing.base,
  },
  receiptLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  receiptImage: {
    width: '100%',
    height: 160,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceSecondary,
  },
  receiptViewer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
  },
  receiptViewerImage: {
    width: '100%',
    height: '100%',
  },
  receiptClose: {
    position: 'absolute',
    top: 48,
    right: spacing.base,
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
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
