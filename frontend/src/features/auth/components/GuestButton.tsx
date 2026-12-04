import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';
import { useTranslation } from '@/i18n';

export interface GuestButtonProps {
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

/**
 * Secondary path next to "Continue with Google": outlined instead of filled,
 * so Google keeps the primary weight and guest entry reads as a way in for
 * people who are only here to look around.
 */
export function GuestButton({
  onPress,
  isLoading = false,
  disabled = false,
}: GuestButtonProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || isLoading}
      accessibilityRole="button"
      accessibilityLabel={t('auth.continueAsGuest')}
      style={({ pressed }) => [
        styles.button,
        pressed && !disabled && !isLoading && styles.pressed,
        (disabled || isLoading) && styles.disabled,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View style={styles.contentRow}>
          <Ionicons
            name="person-outline"
            size={17}
            color={colors.primary}
            style={styles.icon}
          />
          <Text style={styles.buttonText}>{t('auth.continueAsGuest')}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primaryLight,
    borderRadius: radius.md,
    paddingVertical: 13,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  pressed: {
    backgroundColor: colors.primaryMuted,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.6,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: spacing.sm,
  },
  buttonText: {
    ...typography.headline,
    color: colors.primary,
    fontWeight: '600',
  },
});
