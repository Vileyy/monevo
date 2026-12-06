import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { Button } from './Button';
import { IconName } from '@/lib/categories';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
  style?: ViewStyle;
  /**
   * `default` is the full-width block used inside empty lists and charts.
   * `compact` is a single pressable row for inline sections such as reminders.
   */
  variant?: 'default' | 'compact';
  /** Accessibility label for the compact variant; defaults to `actionTitle`. */
  accessibilityLabel?: string;
}

export function EmptyState({
  icon = 'wallet-outline',
  title,
  description,
  actionTitle,
  onAction,
  style,
  variant = 'default',
  accessibilityLabel,
}: EmptyStateProps) {
  if (variant === 'compact') {
    const content = (
      <>
        <View style={styles.compactIconBox}>
          <Ionicons name={icon} size={18} color={colors.primary} />
        </View>

        <View style={styles.compactTextCol}>
          <Text style={styles.compactTitle}>{title}</Text>
          <Text style={styles.compactDescription} numberOfLines={1}>
            {description}
          </Text>
        </View>

        {onAction && (
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        )}
      </>
    );

    if (!onAction) {
      return <View style={[styles.compactContainer, style]}>{content}</View>;
    }

    return (
      <Pressable
        onPress={onAction}
        style={({ pressed }) => [
          styles.compactContainer,
          pressed && styles.compactPressed,
          style,
        ]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? actionTitle ?? title}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={36} color={colors.primary} />
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {actionTitle && onAction && (
        <View style={styles.actionContainer}>
          <Button
            title={actionTitle}
            onPress={onAction}
            variant="primary"
            size="md"
            fullWidth={false}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  title: {
    ...typography.title3,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  description: {
    ...typography.subhead,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  actionContainer: {
    marginTop: spacing.lg,
  },
  compactContainer: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  compactPressed: {
    backgroundColor: colors.surfaceSecondary,
  },
  compactIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactTextCol: {
    flex: 1,
    marginLeft: spacing.md,
  },
  compactTitle: {
    ...typography.subhead,
    color: colors.text,
    fontWeight: '700',
  },
  compactDescription: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
});
