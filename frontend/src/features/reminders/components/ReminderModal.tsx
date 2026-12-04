import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';
import {
  Button,
  CurrencyInput,
  IconBadge,
  Input,
  Modal,
} from '@/components/ui';
import { useReminderStore } from '@/store/reminder.store';
import { REMINDER_PRESETS, ReminderCategoryMeta } from '@/lib/reminders';
import { parseVndInput } from '@/lib/format';
import { apiErrorMessage } from '@/lib/api-error';
import { amountLimitMessage } from '@/lib/wallet-balance';
import { captureEvent } from '@/lib/analytics';
import { useTranslation } from '@/i18n';

export interface ReminderModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ReminderModal({ visible, onClose }: ReminderModalProps) {
  const { t } = useTranslation();
  const { createReminder } = useReminderStore();

  const [selectedPreset, setSelectedPreset] = useState<ReminderCategoryMeta>(
    REMINDER_PRESETS[0],
  );
  const [title, setTitle] = useState(REMINDER_PRESETS[0].defaultTitle);
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectPreset = (preset: ReminderCategoryMeta) => {
    setSelectedPreset(preset);
    setTitle(preset.defaultTitle);
  };

  const handleSave = async () => {
    const numericAmount = parseVndInput(amount);

    if (!title.trim()) {
      Alert.alert(t('reminders.missingInfoTitle'), t('reminders.enterTitle'));
      return;
    }

    if (numericAmount <= 0) {
      Alert.alert(
        t('reminders.missingInfoTitle'),
        t('reminders.enterValidAmount'),
      );
      return;
    }

    const limitError = amountLimitMessage(numericAmount);
    if (limitError) {
      Alert.alert(t('reminders.invalidAmountTitle'), limitError);
      return;
    }

    setIsSubmitting(true);
    try {
      await createReminder({
        title: title.trim(),
        amount: numericAmount,
        dueDate: dueDay,
        category: selectedPreset.category,
      });
      captureEvent('reminder_created', {
        category: selectedPreset.category,
      });
      setTitle(REMINDER_PRESETS[0].defaultTitle);
      setAmount('');
      setDueDay(10);
      onClose();
    } catch (error) {
      Alert.alert(
        t('common.error'),
        apiErrorMessage(error, t('reminders.createError')),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} onClose={onClose} title={t('reminders.addTitle')}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* Quick Pick Templates */}
        <Text style={styles.sectionLabel}>{t('reminders.selectCategory')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetsList}
        >
          {REMINDER_PRESETS.map((preset) => {
            const isSelected = selectedPreset.category === preset.category;
            return (
              <Pressable
                key={preset.category}
                onPress={() => handleSelectPreset(preset)}
                style={({ pressed }) => [
                  styles.presetChip,
                  isSelected && styles.presetChipSelected,
                  pressed && styles.presetChipPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={preset.label}
              >
                <IconBadge
                  icon={preset.icon}
                  color={preset.color}
                  backgroundColor={preset.bgColor}
                  size="xs"
                />
                <Text
                  style={[
                    styles.presetChipText,
                    isSelected && styles.presetChipTextSelected,
                  ]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Title Input */}
        <Input
          label={t('reminders.titleLabel')}
          placeholder={t('reminders.titlePlaceholder')}
          value={title}
          onChangeText={setTitle}
        />

        {/* Amount Input */}
        <View style={styles.inputSpacing}>
          <CurrencyInput
            value={amount}
            onChangeText={setAmount}
            type="EXPENSE"
          />
        </View>

        {/* Due Day Selector (Day of month 1 - 31) */}
        <View style={styles.dueDayContainer}>
          <Text style={styles.sectionLabel}>{t('reminders.dueDayLabel')}</Text>
          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => setDueDay((d) => Math.max(1, d - 1))}
              style={styles.stepperBtn}
              hitSlop={8}
            >
              <Ionicons name="remove" size={20} color={colors.text} />
            </Pressable>

            <View style={styles.dueDayBadge}>
              <Text style={styles.dueDayText}>
                {t('reminders.dayValue', { day: dueDay })}
              </Text>
              <Text style={styles.dueDaySub}>{t('reminders.everyMonth')}</Text>
            </View>

            <Pressable
              onPress={() => setDueDay((d) => Math.min(31, d + 1))}
              style={styles.stepperBtn}
              hitSlop={8}
            >
              <Ionicons name="add" size={20} color={colors.text} />
            </Pressable>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonRow}>
          <Button
            title={t('common.cancel')}
            variant="secondary"
            onPress={onClose}
            style={styles.button}
          />
          <Button
            title={t('reminders.saveReminder')}
            onPress={handleSave}
            isLoading={isSubmitting}
            style={styles.button}
          />
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing.md,
  },
  sectionLabel: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  presetsList: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    gap: spacing.xs,
  },
  presetChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  presetChipPressed: {
    opacity: 0.8,
  },
  presetChipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  presetChipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  inputSpacing: {
    marginTop: spacing.xs,
  },
  dueDayContainer: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.xl,
    padding: spacing.sm,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  dueDayBadge: {
    alignItems: 'center',
  },
  dueDayText: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    color: colors.primary,
  },
  dueDaySub: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  button: {
    flex: 1,
  },
});
