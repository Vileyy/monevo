import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/FloatingTabBar';
import { Ionicons } from '@expo/vector-icons';
import { useWalletStore, Wallet } from '@/store/wallet.store';
import { useSettingsStore } from '@/store/settings.store';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { formatCurrency } from '@/lib/format';
import { getWalletMeta } from '@/lib/categories';
import {
  Button,
  EmptyState,
  Header,
  SegmentedControl,
  WalletIcon,
  WalletSkeletonCard,
} from '@/components/ui';
import { WalletModal } from '@/features/wallets/components/WalletModal';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useTranslation } from '@/i18n';

export default function WalletsScreen() {
  const { wallets, isLoading, fetchWallets } = useWalletStore();
  const hideBalance = useSettingsStore((state) => state.hideBalance);
  const tabBarSpace = useTabBarSpace();
  const { t } = useTranslation();
  useDisplayCurrency();
  const [refreshing, setRefreshing] = useState(false);
  const [typeFilter, setTypeFilter] = useState<
    'ALL' | 'CASH' | 'BANK' | 'CREDIT_CARD'
  >('ALL');
  const [showModal, setShowModal] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null);

  useEffect(() => {
    fetchWallets();
  }, [fetchWallets]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchWallets();
    setRefreshing(false);
  };

  const filteredWallets = useMemo(() => {
    if (typeFilter === 'ALL') return wallets;
    return wallets.filter((w) => w.type === typeFilter);
  }, [wallets, typeFilter]);

  const totalNetWorth = wallets.reduce((sum, w) => sum + w.balance, 0);

  const stats = useMemo(() => {
    let cash = 0;
    let bank = 0;
    let card = 0;
    for (const w of wallets) {
      if (w.type === 'CASH') cash += w.balance;
      else if (w.type === 'BANK') bank += w.balance;
      else if (w.type === 'CREDIT_CARD') card += w.balance;
    }
    return { cash, bank, card };
  }, [wallets]);

  const { currentLabel, currentBalance } = useMemo(() => {
    switch (typeFilter) {
      case 'CASH':
        return {
          currentLabel: t('wallets.cashBalance'),
          currentBalance: stats.cash,
        };
      case 'BANK':
        return {
          currentLabel: t('wallets.bankBalance'),
          currentBalance: stats.bank,
        };
      case 'CREDIT_CARD':
        return {
          currentLabel: t('wallets.cardsBalance'),
          currentBalance: stats.card,
        };
      case 'ALL':
      default:
        return {
          currentLabel: t('wallets.totalNetWorth'),
          currentBalance: totalNetWorth,
        };
    }
  }, [typeFilter, stats, totalNetWorth, t]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title={t('wallets.title')}
        showDate
        subtitle={t(
          wallets.length === 1
            ? 'wallets.subtitleOne'
            : 'wallets.subtitleOther',
          { count: wallets.length },
        )}
        rightAction={
          <Pressable
            onPress={() => {
              setSelectedWallet(null);
              setShowModal(true);
            }}
            style={styles.addBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('wallets.addWallet')}
          >
            <Ionicons name="add" size={22} color={colors.primary} />
          </Pressable>
        }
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
        {/* Net Worth Summary Card */}
        <View style={styles.netWorthCard}>
          <Text style={styles.netWorthLabel}>{currentLabel}</Text>
          <Text style={styles.netWorthValue}>
            {hideBalance ? '••••••••' : formatCurrency(currentBalance)}
          </Text>

          <View style={styles.assetBreakdownRow}>
            <Pressable
              style={styles.assetCol}
              onPress={() =>
                setTypeFilter((prev) => (prev === 'CASH' ? 'ALL' : 'CASH'))
              }
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('wallets.filterCashA11y', {
                amount: formatCurrency(stats.cash),
              })}
            >
              <View style={[styles.assetDot, { backgroundColor: '#10B981' }]} />
              <Text style={styles.assetType}>{t('wallets.typeCash')}</Text>
              <Text style={styles.assetAmount}>
                {hideBalance ? '••••' : formatCurrency(stats.cash)}
              </Text>
            </Pressable>

            <View style={styles.assetDivider} />

            <Pressable
              style={styles.assetCol}
              onPress={() =>
                setTypeFilter((prev) => (prev === 'BANK' ? 'ALL' : 'BANK'))
              }
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('wallets.filterBankA11y', {
                amount: formatCurrency(stats.bank),
              })}
            >
              <View style={[styles.assetDot, { backgroundColor: '#3B82F6' }]} />
              <Text style={styles.assetType}>{t('wallets.typeBank')}</Text>
              <Text style={styles.assetAmount}>
                {hideBalance ? '••••' : formatCurrency(stats.bank)}
              </Text>
            </Pressable>

            <View style={styles.assetDivider} />

            <Pressable
              style={styles.assetCol}
              onPress={() =>
                setTypeFilter((prev) =>
                  prev === 'CREDIT_CARD' ? 'ALL' : 'CREDIT_CARD',
                )
              }
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('wallets.filterCardsA11y', {
                amount: formatCurrency(stats.card),
              })}
            >
              <View style={[styles.assetDot, { backgroundColor: '#8B5CF6' }]} />
              <Text style={styles.assetType}>{t('wallets.typeCards')}</Text>
              <Text style={styles.assetAmount}>
                {hideBalance ? '••••' : formatCurrency(stats.card)}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Filter Segment */}
        <View style={styles.segmentContainer}>
          <SegmentedControl
            options={[
              { value: 'ALL', label: t('wallets.filterAll') },
              { value: 'CASH', label: t('wallets.typeCash') },
              { value: 'BANK', label: t('wallets.typeBank') },
              { value: 'CREDIT_CARD', label: t('wallets.typeCards') },
            ]}
            value={typeFilter}
            onChange={setTypeFilter}
          />
        </View>

        {/* Wallets List */}
        <View style={styles.listContainer}>
          {isLoading && wallets.length === 0 ? (
            <View style={{ gap: spacing.md }}>
              <WalletSkeletonCard />
              <WalletSkeletonCard />
            </View>
          ) : filteredWallets.length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title={t('wallets.emptyTitle')}
              description={
                typeFilter === 'ALL'
                  ? t('wallets.emptyDescription')
                  : t('wallets.emptyFiltered')
              }
              actionTitle={t('wallets.createWallet')}
              onAction={() => {
                setSelectedWallet(null);
                setShowModal(true);
              }}
            />
          ) : (
            filteredWallets.map((wallet) => {
              const meta = getWalletMeta(wallet.type);

              return (
                <Pressable
                  key={wallet.id}
                  onPress={() => {
                    setSelectedWallet(wallet);
                    setShowModal(true);
                  }}
                  style={({ pressed }) => [
                    styles.walletRowCard,
                    pressed && styles.walletRowCardPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t('wallets.walletRowA11y', {
                    name: wallet.name,
                    type: meta.label,
                    amount: formatCurrency(wallet.balance),
                  })}
                >
                  <WalletIcon type={wallet.type} size="md" />

                  <View style={styles.walletDetails}>
                    <Text style={styles.walletName}>{wallet.name}</Text>
                    <Text style={styles.walletType}>{meta.label}</Text>
                  </View>

                  <View style={styles.walletBalanceCol}>
                    <Text style={styles.walletBalance}>
                      {formatCurrency(wallet.balance)}
                    </Text>
                    <View style={styles.editActionRow}>
                      <Text style={styles.editActionText}>
                        {t('wallets.tapToEdit')}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={14}
                        color={colors.textMuted}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Add Wallet Button at Bottom */}
        <View style={styles.bottomAction}>
          <Button
            title={t('wallets.addNewWallet')}
            onPress={() => {
              setSelectedWallet(null);
              setShowModal(true);
            }}
            variant="outline"
            size="lg"
          />
        </View>
      </ScrollView>

      {/* Wallet Add / Edit Modal */}
      <WalletModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        walletToEdit={selectedWallet}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
  },
  netWorthCard: {
    backgroundColor: colors.surfaceDark,
    borderRadius: radius.xxl,
    padding: spacing.xl,
    marginTop: spacing.xs,
    marginBottom: spacing.base,
    ...shadows.md,
  },
  netWorthLabel: {
    ...typography.subhead,
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'uppercase',
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  netWorthValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: spacing.xs,
    letterSpacing: -0.5,
    ...typography.tabular,
  },
  assetBreakdownRow: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  assetCol: {
    flex: 1,
    alignItems: 'center',
  },
  assetDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 4,
  },
  assetType: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  assetAmount: {
    ...typography.footnote,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 2,
    ...typography.tabular,
  },
  assetDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  segmentContainer: {
    marginBottom: spacing.base,
  },
  listContainer: {
    gap: spacing.md,
  },
  walletRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  walletRowCardPressed: {
    backgroundColor: colors.surfaceSecondary,
    transform: [{ scale: 0.99 }],
  },
  walletDetails: {
    flex: 1,
    marginLeft: spacing.md,
  },
  walletName: {
    ...typography.headline,
    color: colors.text,
  },
  walletType: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  walletBalanceCol: {
    alignItems: 'flex-end',
  },
  walletBalance: {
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
  bottomAction: {
    marginTop: spacing.xl,
  },
});
