import React, { useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Modal } from '@/components/ui/Modal';
import { Card } from '@/components/ui/Card';
import { useBankSyncStore } from '@/store/bank-sync.store';
import {
  isNotificationListenerEnabled,
  openNotificationListenerSettings,
} from '../services/notificationListener';
import { SUPPORTED_BANKS } from '../utils/bankParsers';
import { BankIcon } from './BankIcon';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing, typography } from '@/theme';
import { hapticFeedback } from '@/lib/haptics';
import { useTranslation } from '@/i18n';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function BankSyncModal({ visible, onClose }: Props) {
  const {
    isEnabled,
    autoSave,
    hasConsent,
    acceptConsent,
    withdrawConsent,
    setEnabled,
    setAutoSave,
  } = useBankSyncStore();
  const [hasPermission, setHasPermission] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    let cancelled = false;

    const checkPermission = () => {
      void isNotificationListenerEnabled().then((granted) => {
        if (!cancelled) setHasPermission(granted);
      });
    };

    checkPermission();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkPermission();
      }
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [visible]);

  const handleToggleEnable = (value: boolean) => {
    hapticFeedback.selection();
    setEnabled(value);
  };

  const handleToggleAutoSave = (value: boolean) => {
    hapticFeedback.selection();
    setAutoSave(value);
  };

  const handleOpenAndroidSettings = async () => {
    hapticFeedback.selection();
    const success = await openNotificationListenerSettings();
    if (!success) {
      Alert.alert(t('bankSync.settingsTitle'), t('bankSync.settingsMessage'));
    }
  };

  const supportedBankList = Object.values(SUPPORTED_BANKS).filter(
    (b) => b.code !== 'GENERIC',
  );

  const handleAcceptConsent = () => {
    hapticFeedback.selection();
    acceptConsent();
    setEnabled(true);
  };

  const handleWithdrawConsent = () => {
    hapticFeedback.selection();
    Alert.alert(t('bankSync.withdrawTitle'), t('bankSync.withdrawMessage'), [
      { text: t('bankSync.withdrawCancel'), style: 'cancel' },
      {
        text: t('bankSync.withdrawConfirm'),
        style: 'destructive',
        onPress: () => withdrawConsent(),
      },
    ]);
  };

  // Consent must come before any toggle, or the listener would subscribe.
  if (!hasConsent) {
    return (
      <Modal
        visible={visible}
        onClose={onClose}
        title={t('bankSync.consentTitle')}
        subtitle={t('bankSync.subtitle')}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Card style={styles.consentCard}>
            <Text style={styles.consentIntro}>
              {t('bankSync.consentIntro')}
            </Text>

            {(
              [
                ['eye-outline', 'consentRead'],
                ['phone-portrait-outline', 'consentDevice'],
                ['shield-checkmark-outline', 'consentRevoke'],
              ] as const
            ).map(([icon, key]) => (
              <View key={key} style={styles.consentBlock}>
                <View style={styles.consentHeader}>
                  <Ionicons name={icon} size={16} color={colors.primary} />
                  <Text style={styles.consentTitle}>
                    {t(`bankSync.${key}Title`)}
                  </Text>
                </View>
                <Text style={styles.consentBody}>
                  {t(`bankSync.${key}Body`)}
                </Text>
              </View>
            ))}
          </Card>

          <Button
            title={t('bankSync.consentAccept')}
            onPress={handleAcceptConsent}
            style={styles.consentAction}
          />
          <Button
            title={t('bankSync.consentCancel')}
            variant="ghost"
            onPress={onClose}
          />
        </ScrollView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('bankSync.title')}
      subtitle={t('bankSync.subtitle')}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Main Controls Card */}
        <Card style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.iconBg,
                  { backgroundColor: colors.primaryMuted },
                ]}
              >
                <Ionicons
                  name="notifications"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.textCol}>
                <Text style={styles.rowTitle}>{t('bankSync.autoDetect')}</Text>
                <Text style={styles.rowSubtitle}>
                  {t('bankSync.autoDetectSubtitle')}
                </Text>
              </View>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={handleToggleEnable}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View
                style={[styles.iconBg, { backgroundColor: colors.incomeBg }]}
              >
                <Ionicons
                  name="flash-outline"
                  size={20}
                  color={colors.income}
                />
              </View>
              <View style={styles.textCol}>
                <Text style={styles.rowTitle}>{t('bankSync.autoSave')}</Text>
                <Text style={styles.rowSubtitle}>
                  {t('bankSync.autoSaveSubtitle')}
                </Text>
              </View>
            </View>
            <Switch
              value={autoSave}
              onValueChange={handleToggleAutoSave}
              trackColor={{ false: colors.border, true: colors.income }}
              thumbColor={colors.surface}
            />
          </View>
        </Card>

        {/* Android Permission Row */}
        <Card style={styles.permissionCard}>
          <Pressable
            onPress={handleOpenAndroidSettings}
            style={({ pressed }) => [
              styles.permissionRow,
              pressed && styles.permissionRowPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('bankSync.permissionA11y')}
          >
            <View style={[styles.iconBg, { backgroundColor: colors.infoBg }]}>
              <Ionicons name="shield-checkmark" size={18} color={colors.info} />
            </View>
            <View style={styles.textCol}>
              <Text style={styles.rowTitle}>
                {t('bankSync.permissionTitle')}
              </Text>
              <Text style={styles.rowSubtitle}>
                {t('bankSync.permissionSubtitle')}
              </Text>
            </View>
            <View
              style={[
                styles.permissionAction,
                hasPermission && styles.permissionActionGranted,
              ]}
            >
              <Text
                style={[
                  styles.permissionActionText,
                  hasPermission && styles.permissionActionTextGranted,
                ]}
              >
                {hasPermission
                  ? t('bankSync.permissionEnabled')
                  : t('bankSync.permissionOpenSettings')}
              </Text>
              <Ionicons
                name={hasPermission ? 'checkmark-circle' : 'chevron-forward'}
                size={14}
                color={hasPermission ? colors.income : colors.primary}
              />
            </View>
          </Pressable>
        </Card>

        {/* Supported Banks Grid */}
        <Text style={styles.sectionHeader}>
          {t('bankSync.supportedBanks', { count: supportedBankList.length })}
        </Text>
        <View style={styles.bankGrid}>
          {supportedBankList.map((bank) => (
            <View
              key={bank.code}
              style={styles.bankTile}
              accessibilityLabel={bank.name}
            >
              <BankIcon code={bank.code} width={116} height={26} />
            </View>
          ))}
        </View>

        <Pressable
          onPress={handleWithdrawConsent}
          style={({ pressed }) => [
            styles.withdrawRow,
            pressed && styles.withdrawRowPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('bankSync.withdrawConsent')}
        >
          <Text style={styles.withdrawText}>
            {t('bankSync.withdrawConsent')}
          </Text>
        </Pressable>

        <View style={{ height: spacing.lg }} />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.base,
  },
  card: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  permissionCard: {
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  iconBg: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  textCol: {
    flex: 1,
  },
  rowTitle: {
    ...typography.subhead,
    fontWeight: '600',
    color: colors.text,
  },
  rowSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm + 2,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  permissionRowPressed: {
    opacity: 0.72,
  },
  permissionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    marginLeft: spacing.sm,
  },
  permissionActionText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  permissionActionGranted: {
    backgroundColor: colors.incomeBg,
  },
  permissionActionTextGranted: {
    color: colors.income,
  },
  consentCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  consentIntro: {
    ...typography.subhead,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  consentBlock: {
    marginBottom: spacing.md,
  },
  consentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: 4,
  },
  consentTitle: {
    ...typography.subhead,
    fontWeight: '600',
    color: colors.text,
  },
  consentBody: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  consentAction: {
    marginBottom: spacing.xs,
  },
  withdrawRow: {
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
  },
  withdrawRowPressed: {
    opacity: 0.7,
  },
  withdrawText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.danger,
  },
  bankGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  bankTile: {
    width: '48.5%',
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
});
