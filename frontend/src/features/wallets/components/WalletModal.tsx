import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';
import { Button, Input, Modal } from '@/components/ui';
import { formatAmountInput, formatVndInput, parseVndInput } from '@/lib/format';
import { getCurrencyConfig } from '@/lib/currencies';
import { apiErrorMessage } from '@/lib/api-error';
import { useWalletStore, Wallet } from '@/store/wallet.store';
import { useSettingsStore } from '@/store/settings.store';
import { useTranslation } from '@/i18n';

export interface WalletModalProps {
  visible: boolean;
  onClose: () => void;
  walletToEdit?: Wallet | null;
}

const WALLET_TYPES = [
  { type: 'CASH', labelKey: 'wallets.typeCash', icon: 'cash' as const },
  { type: 'BANK', labelKey: 'wallets.typeBank', icon: 'business' as const },
  {
    type: 'CREDIT_CARD',
    labelKey: 'wallets.typeCreditCard',
    icon: 'card' as const,
  },
];

function WalletForm({
  walletToEdit,
  onClose,
}: {
  walletToEdit?: Wallet | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { createWallet, updateWallet, deleteWallet } = useWalletStore();
  const currency = useSettingsStore((state) => state.currency);
  const currencySymbol = getCurrencyConfig(currency).symbol;

  const [name, setName] = useState(walletToEdit?.name ?? '');
  const [type, setType] = useState(walletToEdit?.type ?? 'CASH');
  const [balance, setBalance] = useState(
    walletToEdit ? formatAmountInput(walletToEdit.balance) : '',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert(t('common.required'), t('wallets.enterNameMessage'));
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedBalance = parseVndInput(balance);
      if (walletToEdit) {
        await updateWallet(walletToEdit.id, {
          name: name.trim(),
          type,
          balance: parsedBalance,
        });
      } else {
        await createWallet(name.trim(), type, parsedBalance);
      }
      onClose();
    } catch (error) {
      Alert.alert(
        t('common.error'),
        apiErrorMessage(error, t('wallets.saveError')),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!walletToEdit) return;

    Alert.alert(
      t('wallets.deleteWallet'),
      `${t('wallets.deleteConfirm', {
        name: walletToEdit.name,
      })} ${t('wallets.deleteConfirmWarning')}`,
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteWallet(walletToEdit.id);
              onClose();
            } catch (error) {
              Alert.alert(
                t('common.error'),
                apiErrorMessage(error, t('wallets.deleteError')),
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
    <View style={styles.form}>
      <Input
        label={t('wallets.walletName')}
        placeholder={t('wallets.walletNamePlaceholder')}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
      />

      <Input
        label={t('wallets.startingBalance')}
        placeholder="0"
        value={balance}
        onChangeText={(text) => setBalance(formatVndInput(text))}
        keyboardType="numeric"
        rightIcon={
          <Text
            style={{
              fontSize: 16,
              fontWeight: '700',
              color: colors.textSecondary,
            }}
          >
            {currencySymbol}
          </Text>
        }
      />

      <View style={styles.typeGroup}>
        <Text style={styles.typeLabel}>{t('wallets.walletType')}</Text>
        <View style={styles.typeRow}>
          {WALLET_TYPES.map((item) => {
            const isSelected = type === item.type;
            return (
              <Pressable
                key={item.type}
                onPress={() => setType(item.type)}
                style={[styles.typeBtn, isSelected && styles.typeBtnSelected]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={isSelected ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    isSelected && styles.typeBtnTextSelected,
                  ]}
                >
                  {t(item.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Button
        title={
          walletToEdit ? t('common.saveChanges') : t('wallets.createWallet')
        }
        onPress={handleSubmit}
        isLoading={isSubmitting}
        size="lg"
        style={styles.submitBtn}
      />

      {walletToEdit && (
        <Button
          title={t('wallets.deleteWallet')}
          onPress={handleDelete}
          variant="danger"
          size="md"
          isLoading={isDeleting}
          style={styles.deleteBtn}
        />
      )}
    </View>
  );
}

export function WalletModal({
  visible,
  onClose,
  walletToEdit,
}: WalletModalProps) {
  const { t } = useTranslation();
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={walletToEdit ? t('wallets.editTitle') : t('wallets.newTitle')}
      subtitle={
        walletToEdit ? t('wallets.editSubtitle') : t('wallets.newSubtitle')
      }
    >
      <WalletForm
        key={walletToEdit?.id ?? 'new'}
        walletToEdit={walletToEdit}
        onClose={onClose}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: {
    paddingTop: spacing.xs,
  },
  typeGroup: {
    marginBottom: spacing.lg,
  },
  typeLabel: {
    ...typography.subhead,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
  },
  typeBtnSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  typeBtnText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 4,
  },
  typeBtnTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
  deleteBtn: {
    marginTop: spacing.md,
  },
});
