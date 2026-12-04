import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { Button, Input, Modal } from '@/components/ui';
import { useAuthStore } from '@/store/auth.store';
import { displayableEmail } from '@/lib/user-profile';
import { apiClient } from '@/services/api/client';
import { useTranslation } from '@/i18n';

export interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

interface EditProfileFormProps {
  initialName: string;
  email: string;
  onClose: () => void;
  onSuccess: (name: string) => void;
}

function EditProfileForm({
  initialName,
  email,
  onClose,
  onSuccess,
}: EditProfileFormProps) {
  const [name, setName] = useState(initialName);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(t('profile.enterNameTitle'), t('profile.enterNameMessage'));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient.patch<{
        id: string;
        email: string;
        name: string;
      }>('/users/me', {
        name: name.trim(),
      });

      onSuccess(response.data.name);
      onClose();
    } catch {
      // Fallback: If offline / network error, update store locally
      onSuccess(name.trim());
      Alert.alert(
        t('profile.profileUpdatedTitle'),
        t('profile.profileSavedLocally'),
        [{ text: t('common.ok'), onPress: onClose }],
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.emailContainer}>
        <Text style={styles.emailLabel}>{t('profile.emailAddress')}</Text>
        <Text style={styles.emailValue}>{email || '—'}</Text>
        <Text style={styles.emailNote}>{t('profile.emailCannotChange')}</Text>
      </View>

      <Input
        label={t('profile.fullName')}
        placeholder={t('profile.fullNamePlaceholder')}
        value={name}
        onChangeText={setName}
        autoFocus
        autoCapitalize="words"
      />

      <View style={styles.buttonRow}>
        <Button
          title={t('common.cancel')}
          variant="secondary"
          onPress={onClose}
          style={styles.button}
        />
        <Button
          title={t('common.saveChanges')}
          onPress={handleSave}
          isLoading={isSubmitting}
          style={styles.button}
        />
      </View>
    </View>
  );
}

export function EditProfileModal({ visible, onClose }: EditProfileModalProps) {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const { t } = useTranslation();

  return (
    <Modal visible={visible} onClose={onClose} title={t('profile.editTitle')}>
      {visible ? (
        <EditProfileForm
          key={user?.name || 'unnamed'}
          initialName={user?.name || ''}
          email={displayableEmail(user?.email) ?? ''}
          onClose={onClose}
          onSuccess={(name) => updateUser({ name })}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing.md,
  },
  emailContainer: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  emailLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  emailValue: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
    marginTop: 2,
  },
  emailNote: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
    fontSize: 11,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  button: {
    flex: 1,
  },
});
