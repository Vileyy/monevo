import React from 'react';
import {
  Modal as RNModal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { useTranslation } from '@/i18n';
import { Button } from './Button';

export interface UpdateDialogProps {
  visible: boolean;
  /** Below the supported floor: the only way out is updating. */
  required?: boolean;
  /** Label of the build on this device, e.g. "v1.0.9 (11)". */
  installedLabel: string;
  /** Label of the build waiting on the Play Store, e.g. "v1.0.10 (12)". */
  latestLabel: string;
  onUpdate: () => void;
  onDismiss: () => void;
}

/**
 * Launch prompt that tells a tester a newer build is on the Play Store. The
 * two version labels sit in one aligned block so the gap between "what I run"
 * and "what is available" is readable at a glance; the primary action is
 * stacked above a quieter "Later" so an optional update never feels like an
 * error. When `required` is set, every dismiss path disappears.
 */
export function UpdateDialog({
  visible,
  required = false,
  installedLabel,
  latestLabel,
  onUpdate,
  onDismiss,
}: UpdateDialogProps) {
  const { t } = useTranslation();

  const handleDismiss = () => {
    if (required) return;
    onDismiss();
  };

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      hardwareAccelerated
      onRequestClose={handleDismiss}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel={t('a11y.closeOverlay')}
        />

        <View
          style={styles.card}
          accessibilityViewIsModal
          importantForAccessibility="yes"
          testID="update-dialog"
        >
          <View style={styles.iconBadge}>
            <Ionicons
              name="cloud-download-outline"
              size={20}
              color={colors.primary}
            />
          </View>

          <Text style={styles.title}>
            {required ? t('update.requiredTitle') : t('update.title')}
          </Text>
          <Text style={styles.message}>
            {required ? t('update.requiredMessage') : t('update.message')}
          </Text>

          <View style={styles.versions}>
            <View style={styles.versionRow}>
              <Text style={styles.versionLabel}>{t('update.installed')}</Text>
              <Text style={styles.versionValue}>{installedLabel}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.versionRow}>
              <Text style={styles.versionLabel}>{t('update.latest')}</Text>
              <Text style={[styles.versionValue, styles.versionValueLatest]}>
                {latestLabel}
              </Text>
            </View>
          </View>

          <Button
            title={t('update.action')}
            onPress={onUpdate}
            variant="primary"
            size="md"
            style={styles.primaryAction}
          />

          {required ? null : (
            <Button
              title={t('update.later')}
              onPress={handleDismiss}
              variant="ghost"
              size="md"
              style={styles.laterAction}
            />
          )}
        </View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.backdrop,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...shadows.lg,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title2,
    fontSize: 18,
    lineHeight: 24,
    color: colors.text,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  versions: {
    marginTop: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  versionLabel: {
    ...typography.footnote,
    color: colors.textSecondary,
  },
  versionValue: {
    ...typography.footnote,
    ...typography.tabular,
    color: colors.text,
  },
  versionValueLatest: {
    color: colors.primary,
    fontWeight: '600',
  },
  primaryAction: {
    marginTop: spacing.lg,
  },
  laterAction: {
    marginTop: spacing.xs,
  },
});
