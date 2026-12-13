import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { WalletIcon } from '@/components/ui';
import { getWalletMeta } from '@/lib/categories';
import { displayBalance, a11yBalanceValue } from '@/lib/balance-visibility';
import { Wallet } from '@/store/wallet.store';
import { useSettingsStore } from '@/store/settings.store';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useTranslation } from '@/i18n';

export interface WalletRowCardProps {
  wallet: Wallet;
  onPress?: () => void;
}

/**
 * One wallet in the Wallets tab list. Kept as its own component so the
 * hide-balance rule is testable and cannot be skipped by the screen.
 */
export const WalletRowCard = memo(function WalletRowCard({
  wallet,
  onPress,
}: WalletRowCardProps) {
  const { t } = useTranslation();
  const hideBalance = useSettingsStore((state) => state.hideBalance);
  useDisplayCurrency();
  const meta = getWalletMeta(wallet.type);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityLabel={t('wallets.walletRowA11y', {
        name: wallet.name,
        type: meta.label,
        amount: a11yBalanceValue(
          hideBalance,
          wallet.balance,
          t('wallets.hidden'),
        ),
      })}
    >
      <WalletIcon type={wallet.type} size="md" />

      <View style={styles.details}>
        <Text style={styles.name}>{wallet.name}</Text>
        <Text style={styles.type}>{meta.label}</Text>
      </View>

      <View style={styles.balanceCol}>
        <Text style={styles.balance}>
          {displayBalance(hideBalance, wallet.balance)}
        </Text>
        <View style={styles.editActionRow}>
          <Text style={styles.editActionText}>{t('wallets.tapToEdit')}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  rowPressed: {
    backgroundColor: colors.surfaceSecondary,
    transform: [{ scale: 0.99 }],
  },
  details: {
    flex: 1,
    marginLeft: spacing.md,
  },
  name: {
    ...typography.headline,
    color: colors.text,
  },
  type: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  balanceCol: {
    alignItems: 'flex-end',
  },
  balance: {
    ...typography.headline,
    fontWeight: '700',
    color: colors.text,
    ...typography.tabular,
  },
  editActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  editActionText: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
    marginRight: 2,
  },
});
