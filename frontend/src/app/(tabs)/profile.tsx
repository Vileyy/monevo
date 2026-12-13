import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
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
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth.store';
import { useClerk } from '@clerk/expo';
import { useWalletStore } from '@/store/wallet.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useReminderStore } from '@/store/reminder.store';
import { useSettingsStore } from '@/store/settings.store';
import { getCurrencyConfig } from '@/lib/currencies';
import { displayBalance } from '@/lib/balance-visibility';
import { displayableEmail, getInitials } from '@/lib/user-profile';
import { formatAppVersion } from '@/lib/app-version';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { Card, Header } from '@/components/ui';
import { SettingsRow } from '@/features/profile/components/SettingsRow';
import { CurrencyPickerModal } from '@/features/profile/components/CurrencyPickerModal';
import { LegalModal } from '@/features/profile/components/LegalModal';
import { EditProfileModal } from '@/features/profile/components/EditProfileModal';
import { BankSyncModal } from '@/features/bank-sync';
import { useBankSyncStore } from '@/store/bank-sync.store';
import { useBankSyncAvailable } from '@/store/bank-sync-gate.store';
import {
  requestNotificationPermission,
  syncReminderNotifications,
} from '@/lib/notifications';
import { hapticFeedback } from '@/lib/haptics';
import { deleteUserAccount } from '@/lib/account';
import { resetSessionStores } from '@/lib/reset-session';
import { apiErrorMessage } from '@/lib/api-error';
import { useDisplayCurrency } from '@/hooks/use-display-currency';
import { useConfirm } from '@/hooks/use-confirm';
import { SUPPORTED_LANGUAGES, useTranslation } from '@/i18n';
import { LanguagePickerModal } from '@/features/profile/components/LanguagePickerModal';

export default function ProfileScreen() {
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const { t, language } = useTranslation();
  const { confirm, confirmDialog } = useConfirm();
  const { signOut } = useClerk();
  useDisplayCurrency();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { wallets, fetchWallets } = useWalletStore();
  const { transactions, fetchTransactions } = useTransactionStore();
  const { reminders } = useReminderStore();
  const {
    currency,
    hideBalance,
    toggleHideBalance,
    reminderNotifications,
    setReminderNotifications,
    shareAnalytics,
    setShareAnalytics,
  } = useSettingsStore();
  const [refreshing, setRefreshing] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showBankSyncModal, setShowBankSyncModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const bankSyncEnabled = useBankSyncStore((state) => state.isEnabled);
  const bankSyncConsent = useBankSyncStore((state) => state.hasConsent);
  // Hidden unless the build and the API both allow it.
  const bankSyncAvailable = useBankSyncAvailable();
  const appVersion = useMemo(
    () =>
      formatAppVersion({
        version: Constants.expoConfig?.version ?? Constants.nativeAppVersion,
        build:
          Constants.expoConfig?.android?.versionCode ??
          Constants.nativeBuildVersion,
      }),
    [],
  );
  const languageOption = useMemo(
    () => SUPPORTED_LANGUAGES.find((option) => option.code === language),
    [language],
  );

  const handleToggleNotifications = async () => {
    hapticFeedback.selection();
    if (!reminderNotifications) {
      const granted = await requestNotificationPermission();
      if (granted) {
        setReminderNotifications(true);
        void syncReminderNotifications(reminders);
        Alert.alert(
          t('profile.notificationsEnabledTitle'),
          t('profile.notificationsEnabledMessage'),
        );
      } else {
        Alert.alert(
          t('profile.notificationsDeniedTitle'),
          t('profile.notificationsDeniedMessage'),
        );
      }
    } else {
      setReminderNotifications(false);
      void syncReminderNotifications([]);
    }
  };

  const handleToggleAnalytics = (enabled: boolean) => {
    hapticFeedback.selection();
    setShareAnalytics(enabled);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchWallets(), fetchTransactions()]);
    setRefreshing(false);
  };

  const totalNetWorth = useMemo(() => {
    return wallets.reduce((sum, w) => sum + w.balance, 0);
  }, [wallets]);

  const currencyConfig = useMemo(() => {
    return getCurrencyConfig(currency);
  }, [currency]);

  const handleLogout = () => {
    void confirm({
      title: t('profile.signOutTitle'),
      message: t('profile.signOutMessage'),
      confirmLabel: t('profile.signOutConfirm'),
      cancelLabel: t('common.cancel'),
      destructive: true,
      icon: 'log-out-outline',
      onConfirm: async () => {
        try {
          await signOut();
        } catch (e) {
          console.warn('Clerk signOut error:', e);
        }
        resetSessionStores();
        logout();
        router.replace('/login');
      },
    });
  };

  const performAccountDeletion = async () => {
    if (isDeletingAccount) return;

    setIsDeletingAccount(true);
    try {
      await deleteUserAccount();

      // Remove local session and any scheduled bill reminders.
      void syncReminderNotifications([]);
      try {
        await signOut();
      } catch (e) {
        console.warn('Clerk signOut error after account deletion:', e);
      }
      resetSessionStores();
      logout();
      router.replace('/login');
    } catch (error) {
      Alert.alert(
        t('profile.deleteFailedTitle'),
        apiErrorMessage(error, t('profile.deleteFailedMessage')),
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleDeleteAccount = () => {
    if (isDeletingAccount) return;

    void confirm({
      title: t('profile.deleteAccountTitle'),
      message: t('profile.deleteAccountMessage'),
      confirmLabel: t('profile.deleteAccountConfirm'),
      cancelLabel: t('common.cancel'),
      destructive: true,
      icon: 'trash-outline',
      onConfirm: () => performAccountDeletion(),
    });
  };

  const displayEmail = useMemo(
    () => displayableEmail(user?.email),
    [user?.email],
  );

  const userInitials = useMemo(
    () => getInitials(user?.name, user?.email),
    [user],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        showDate
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarSpace },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* User Card */}
        <Card style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <View style={styles.avatarRing}>
              {user?.avatarUrl ? (
                <Image
                  source={{ uri: user.avatarUrl }}
                  style={styles.avatar}
                  contentFit="cover"
                  accessibilityLabel={t('profile.avatarLabel')}
                />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{userInitials}</Text>
                </View>
              )}
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || t('profile.userFallback')}
              </Text>
              <Text
                style={styles.userEmail}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {displayEmail ?? t('profile.personalAccount')}
              </Text>
            </View>

            <Pressable
              onPress={() => setShowEditProfileModal(true)}
              hitSlop={8}
              style={({ pressed }) => [
                styles.editButton,
                pressed && styles.editButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('common.edit')}
            >
              <Ionicons name="pencil" size={15} color={colors.primary} />
            </Pressable>
          </View>

          {/* Mini Stats Bar */}
          <View style={styles.statsDivider} />
          <View style={styles.statsRow}>
            <View style={[styles.statCol, styles.statColWide]}>
              <Text style={styles.statLabel}>{t('profile.netWorth')}</Text>
              <Text
                style={styles.statValue}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {displayBalance(hideBalance, totalNetWorth)}
              </Text>
            </View>
            <View style={styles.statSeparator} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>{t('profile.wallets')}</Text>
              <Text style={styles.statValue}>{wallets.length}</Text>
            </View>
            <View style={styles.statSeparator} />
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>{t('profile.records')}</Text>
              <Text style={styles.statValue}>{transactions.length}</Text>
            </View>
          </View>
        </Card>

        {/* Preferences Section */}
        <Text style={styles.sectionHeader}>{t('profile.preferences')}</Text>
        <Card style={styles.sectionCard}>
          <SettingsRow
            icon="cash-outline"
            title={t('profile.currency')}
            subtitle={t('profile.currencySubtitle')}
            value={`${currencyConfig.flag} ${currencyConfig.code}`}
            onPress={() => setShowCurrencyModal(true)}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="language-outline"
            iconColor={colors.accent}
            iconBgColor={colors.incomeBg}
            title={t('profile.language')}
            subtitle={t('profile.languageSubtitle')}
            value={
              languageOption
                ? `${languageOption.flag} ${languageOption.label}`
                : undefined
            }
            onPress={() => setShowLanguageModal(true)}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon={hideBalance ? 'eye-off-outline' : 'eye-outline'}
            iconColor={colors.info}
            iconBgColor={colors.infoBg}
            title={t('profile.hideBalance')}
            subtitle={t('profile.hideBalanceSubtitle')}
            isSwitch
            switchValue={hideBalance}
            onSwitchChange={toggleHideBalance}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="notifications-outline"
            iconColor={colors.warning}
            iconBgColor={colors.warningBg}
            title={t('profile.billReminders')}
            subtitle={t('profile.billRemindersSubtitle')}
            isSwitch
            switchValue={reminderNotifications}
            onSwitchChange={handleToggleNotifications}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="grid-outline"
            iconColor={colors.accent}
            iconBgColor={colors.incomeBg}
            title={t('profile.manageCategories')}
            subtitle={t('profile.manageCategoriesSubtitle')}
            onPress={() => router.push('/categories')}
          />
          <View style={styles.rowDivider} />
          {Platform.OS === 'android' && bankSyncAvailable && (
            <SettingsRow
              icon="notifications-circle-outline"
              iconColor={colors.primary}
              iconBgColor={colors.primaryMuted}
              title={t('profile.bankSync')}
              subtitle={t('profile.bankSyncSubtitle')}
              value={
                !bankSyncConsent
                  ? t('profile.bankSyncOff')
                  : bankSyncEnabled
                    ? t('profile.bankSyncActive')
                    : t('profile.bankSyncOff')
              }
              onPress={() => setShowBankSyncModal(true)}
            />
          )}
        </Card>

        {/* Session Section */}
        <Text style={styles.sectionHeader}>{t('profile.account')}</Text>
        <Card style={styles.sectionCard}>
          <SettingsRow
            icon="log-out-outline"
            title={t('profile.signOutTitle')}
            subtitle={t('profile.signOutSubtitle')}
            destructive
            showChevron={false}
            onPress={handleLogout}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="trash-outline"
            title={
              isDeletingAccount
                ? t('profile.deleteAccountDeleting')
                : t('profile.deleteAccount')
            }
            subtitle={t('profile.deleteAccountSubtitle')}
            destructive
            showChevron={false}
            disabled={isDeletingAccount}
            onPress={handleDeleteAccount}
          />
        </Card>

        {/* Legal Section */}
        <Text style={styles.sectionHeader}>{t('profile.privacyLegal')}</Text>
        <Card style={styles.sectionCard}>
          <SettingsRow
            icon="analytics-outline"
            iconColor={colors.accent}
            iconBgColor={colors.incomeBg}
            title={t('profile.shareAnalytics')}
            subtitle={t('profile.shareAnalyticsSubtitle')}
            isSwitch
            switchValue={shareAnalytics}
            onSwitchChange={handleToggleAnalytics}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="shield-checkmark-outline"
            iconColor={colors.info}
            iconBgColor={colors.infoBg}
            title={t('profile.legalPrivacy')}
            subtitle={t('profile.legalPrivacySubtitle')}
            onPress={() => setShowLegalModal(true)}
          />
        </Card>

        {/* About Section */}
        <Text style={styles.sectionHeader}>{t('profile.aboutSection')}</Text>
        <Card style={styles.sectionCard}>
          <SettingsRow
            icon="information-circle-outline"
            iconColor={colors.info}
            iconBgColor={colors.infoBg}
            title={t('profile.aboutApp')}
            value={appVersion}
            showChevron={false}
          />
        </Card>

        <View style={styles.footerSpacing} />
      </ScrollView>

      {/* Modals */}
      <CurrencyPickerModal
        visible={showCurrencyModal}
        onClose={() => setShowCurrencyModal(false)}
      />

      <LanguagePickerModal
        visible={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
      />

      <EditProfileModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />

      <LegalModal
        visible={showLegalModal}
        onClose={() => setShowLegalModal(false)}
      />
      <BankSyncModal
        visible={showBankSyncModal}
        onClose={() => setShowBankSyncModal(false)}
      />
      {confirmDialog}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  profileCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryMuted,
    marginRight: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.title2,
    color: colors.surface,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  userName: {
    ...typography.title3,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.text,
  },
  editButton: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  editButtonPressed: {
    backgroundColor: colors.primaryMuted,
    transform: [{ scale: 0.94 }],
  },
  userEmail: {
    ...typography.footnote,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statsDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statColWide: {
    flex: 1.5,
  },
  statLabel: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.text,
    ...typography.tabular,
  },
  statSeparator: {
    width: 1,
    height: 32,
    backgroundColor: colors.borderLight,
    marginHorizontal: spacing.xs,
  },
  sectionHeader: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  sectionCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: 70,
  },
  footerSpacing: {
    height: spacing.xl,
  },
});
