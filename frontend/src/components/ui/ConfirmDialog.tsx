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
import { IconName } from '@/lib/categories';
import { Button } from './Button';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Uses the danger palette and the trash glyph by default. */
  destructive?: boolean;
  /** Shows a spinner on the confirm button and blocks every dismiss path. */
  loading?: boolean;
  /**
   * Whether the dialog can be dismissed. Defaults to `!loading`, so a running
   * action owns the dialog unless the caller overrides it (safety timeout).
   */
  dismissible?: boolean;
  /** Glyph in the tinted badge; defaults by variant. */
  icon?: IconName;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Themed replacement for `Alert.alert` confirmations: a small card centred over
 * a dimmed backdrop, with both actions side by side at the bottom. All copy
 * comes from the caller, all colour/type from `@/theme`.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  dismissible,
  icon,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const glyph: IconName =
    icon ?? (destructive ? 'trash-outline' : 'help-circle-outline');
  const canDismiss = dismissible ?? !loading;

  // A pending async action owns the dialog: no cancel, no backdrop, no re-submit.
  const handleConfirm = () => {
    if (loading) return;
    onConfirm();
  };

  const handleCancel = () => {
    if (!canDismiss) return;
    onCancel();
  };

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      hardwareAccelerated
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={handleCancel}
          accessibilityRole="button"
          accessibilityLabel={t('a11y.closeOverlay')}
        />

        <View
          style={styles.card}
          accessibilityViewIsModal
          importantForAccessibility="yes"
          testID="confirm-dialog"
        >
          <View style={styles.header}>
            <View
              style={[
                styles.iconBadge,
                destructive ? styles.iconBadgeDanger : styles.iconBadgeBrand,
              ]}
            >
              <Ionicons
                name={glyph}
                size={18}
                color={destructive ? colors.danger : colors.primary}
              />
            </View>
            <Text style={styles.title}>{title}</Text>
          </View>

          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.actions}>
            <Button
              title={cancelLabel}
              onPress={handleCancel}
              variant="secondary"
              size="md"
              disabled={!canDismiss}
              fullWidth={false}
              style={styles.action}
            />
            <Button
              title={confirmLabel}
              onPress={handleConfirm}
              variant={destructive ? 'danger' : 'primary'}
              size="md"
              isLoading={loading}
              fullWidth={false}
              style={styles.action}
            />
          </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeBrand: {
    backgroundColor: colors.primaryMuted,
  },
  iconBadgeDanger: {
    backgroundColor: colors.expenseBg,
  },
  title: {
    ...typography.title2,
    fontSize: 18,
    lineHeight: 24,
    color: colors.text,
    flex: 1,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  action: {
    flex: 1,
  },
});
