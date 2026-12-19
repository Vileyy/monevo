import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/ui';
import { ReminderItem } from '@/store/reminder.store';
import { ReminderCard } from './ReminderCard';
import { ReminderModal } from './ReminderModal';
import { useTranslation } from '@/i18n';
import { AdBanner } from '@/features/ads/AdBanner';

export interface ReminderSectionProps {
  reminders: ReminderItem[];
  onChanged?: () => void;
}

export function ReminderSection({
  reminders,
  onChanged,
}: ReminderSectionProps) {
  const { t } = useTranslation();
  const [showModal, setShowModal] = useState(false);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('reminders.sectionTitle')}</Text>

        <Pressable
          onPress={() => setShowModal(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('reminders.addA11y')}
        >
          <Text style={styles.sectionLink}>{t('reminders.add')}</Text>
        </Pressable>
      </View>

      {reminders.length === 0 ? (
        <EmptyState
          variant="compact"
          icon="notifications-outline"
          title={t('reminders.emptyTitle')}
          description={t('reminders.emptyDescription')}
          accessibilityLabel={t('reminders.addFirstA11y')}
          onAction={() => setShowModal(true)}
          style={styles.emptyState}
        />
      ) : (
        reminders.map((reminder) => (
          <ReminderCard
            key={reminder.id}
            reminder={reminder}
            onPaySuccess={onChanged}
          />
        ))
      )}

      <AdBanner />

      {/* Reminder Modal */}
      <ReminderModal visible={showModal} onClose={() => setShowModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.base,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.title3,
    color: colors.text,
  },
  sectionLink: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyState: {
    marginBottom: spacing.sm,
  },
});
