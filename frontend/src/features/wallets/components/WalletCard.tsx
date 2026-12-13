import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { a11yBalanceValue, displayBalance } from '@/lib/balance-visibility';
import { WalletIcon } from '@/components/ui';
import { getWalletMeta } from '@/lib/categories';
import { Wallet } from '@/store/wallet.store';
import { hapticFeedback } from '@/lib/haptics';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useTranslation } from '@/i18n';
import { useSettingsStore } from '@/store/settings.store';

export interface WalletCardProps {
  wallet: Wallet;
  onPress?: () => void;
  style?: ViewStyle;
  compact?: boolean;
  isSelected?: boolean;
}

export const WalletCard = memo(function WalletCard({
  wallet,
  onPress,
  style,
  compact = false,
  isSelected = false,
}: WalletCardProps) {
  const { t } = useTranslation();
  const hideBalance = useSettingsStore((state) => state.hideBalance);
  useDisplayCurrency();
  const meta = getWalletMeta(wallet.type);

  const handlePress = () => {
    hapticFeedback.selection();
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        compact ? styles.compactCard : styles.standardCard,
        isSelected && styles.cardSelected,
        pressed && styles.pressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={t('wallets.walletBalanceA11y', {
        name: wallet.name,
        amount: a11yBalanceValue(
          hideBalance,
          wallet.balance,
          t('wallets.hidden'),
        ),
      })}
    >
      <View style={styles.topRow}>
        <WalletIcon type={wallet.type} size="sm" />

        <View style={styles.typeBadge}>
          <Text style={[styles.typeText, { color: meta.color }]}>
            {meta.label}
          </Text>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <Text style={styles.name} numberOfLines={1}>
          {wallet.name}
        </Text>
        <Text style={styles.balance}>
          {displayBalance(hideBalance, wallet.balance)}
        </Text>
      </View>
    </Pressable>
  );
});

export const AddWalletCardButton = memo(function AddWalletCardButton({
  onPress,
}: {
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const handlePress = () => {
    hapticFeedback.light();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        styles.compactCard,
        styles.addCompactCard,
        styles.addCard,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={t('wallets.addWalletA11y')}
    >
      <View style={styles.addIconCircle}>
        <Ionicons name="add" size={24} color={colors.primary} />
      </View>
      <Text style={styles.addTitle}>{t('wallets.newLabel')}</Text>
      <Text style={styles.addSubtitle}>{t('wallets.walletLabel')}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'space-between',
    ...shadows.sm,
  },
  standardCard: {
    width: '100%',
    minHeight: 120,
    marginBottom: spacing.md,
  },
  compactCard: {
    width: 170,
    height: 130,
  },
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryMuted,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSecondary,
  },
  typeText: {
    ...typography.caption,
    fontWeight: '600',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  bottomSection: {
    marginTop: spacing.md,
  },
  name: {
    ...typography.subhead,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  balance: {
    ...typography.headline,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
    ...typography.tabular,
  },
  addCompactCard: {
    width: 104,
  },
  addCard: {
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  addTitle: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.primary,
  },
  addSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
});
