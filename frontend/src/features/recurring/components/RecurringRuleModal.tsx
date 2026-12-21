import React, { useEffect, useMemo, useState } from 'react';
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
  CategoryIcon,
  CurrencyInput,
  Input,
  Modal,
  SegmentedControl,
  WalletIcon,
} from '@/components/ui';
import { useRecurringStore } from '@/store/recurring.store';
import { useWalletStore } from '@/store/wallet.store';
import { useCategoryStore } from '@/store/category.store';
import { formatAmountInput, parseVndInput } from '@/lib/format';
import { amountLimitMessage } from '@/lib/wallet-balance';
import { apiErrorMessage } from '@/lib/api-error';
import { hapticFeedback } from '@/lib/haptics';
import { useTranslation } from '@/i18n';
import type {
  CreateRecurringRuleBody,
  RecurringRule,
  UpdateRecurringRuleBody,
} from '@/types/api';
import {
  dateInputToIso,
  normalizeRecurringFrequency,
  RECURRING_FREQUENCIES,
  recurrenceLabel,
  reminderLeadLabel,
  todayDateInput,
  utcDateInput,
  type RecurringFrequency,
} from '../utils/schedule';

export interface RecurringRuleModalProps {
  visible: boolean;
  rule?: RecurringRule | null;
  onClose: () => void;
}

/** Mounted only while open so every edit starts from fresh state. */
export function RecurringRuleModal({
  visible,
  rule = null,
  onClose,
}: RecurringRuleModalProps) {
  if (!visible) return null;
  return <RecurringRuleModalContent rule={rule} onClose={onClose} />;
}

function RecurringRuleModalContent({
  rule,
  onClose,
}: {
  rule: RecurringRule | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { createRule, updateRule } = useRecurringStore();
  const { wallets, fetchWallets } = useWalletStore();
  const { categories, fetchCategories } = useCategoryStore();

  const [type, setType] = useState<'EXPENSE' | 'INCOME'>(
    rule?.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
  );
  const [amount, setAmount] = useState(
    rule ? formatAmountInput(rule.amount) : '',
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    rule?.categoryId ?? null,
  );
  const [walletId, setWalletId] = useState<string | null>(
    rule?.walletId ?? null,
  );
  const [note, setNote] = useState(rule?.note ?? '');
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    normalizeRecurringFrequency(rule?.frequency),
  );
  const [interval, setIntervalValue] = useState(
    rule && rule.interval >= 1 ? rule.interval : 1,
  );
  const [startDate, setStartDate] = useState(
    rule ? utcDateInput(rule.startDate) : todayDateInput(),
  );
  const [reminderLeadDays, setReminderLeadDays] = useState(
    rule?.reminderLeadDays ?? 1,
  );
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    void fetchWallets();
    void fetchCategories();
  }, [fetchWallets, fetchCategories]);

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (category) => category.type === type && !category.isArchived,
      ),
    [categories, type],
  );
  const selectedCategoryId =
    categoryId && visibleCategories.some((c) => c.id === categoryId)
      ? categoryId
      : (visibleCategories[0]?.id ?? null);
  const selectedWalletId =
    walletId && wallets.some((wallet) => wallet.id === walletId)
      ? walletId
      : (wallets[0]?.id ?? null);

  const stepInterval = (delta: number) => {
    hapticFeedback.selection();
    setIntervalValue((value) => Math.min(365, Math.max(1, value + delta)));
  };

  const stepReminder = (delta: number) => {
    hapticFeedback.selection();
    setReminderLeadDays((value) => Math.min(30, Math.max(0, value + delta)));
  };

  const handleSave = async () => {
    const baseAmount = parseVndInput(amount);
    let hasError = false;
    if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
      setAmountError(t('recurring.enterAmount'));
      hasError = true;
    } else {
      const limitError = amountLimitMessage(baseAmount);
      if (limitError) {
        setAmountError(limitError);
        hasError = true;
      } else {
        setAmountError(undefined);
      }
    }

    const startIso = dateInputToIso(startDate);
    if (!startIso) {
      setDateError(t('recurring.invalidDate'));
      hasError = true;
    } else {
      setDateError(undefined);
    }
    if (hasError || !startIso) return;

    if (!selectedCategoryId) {
      Alert.alert(
        t('recurring.missingInfoTitle'),
        t('recurring.chooseCategory'),
      );
      return;
    }
    if (!selectedWalletId) {
      Alert.alert(t('recurring.missingInfoTitle'), t('recurring.chooseWallet'));
      return;
    }

    const payload: CreateRecurringRuleBody = {
      walletId: selectedWalletId,
      categoryId: selectedCategoryId,
      type,
      amount: baseAmount,
      note: note.trim() || undefined,
      frequency,
      interval,
      startDate: startIso,
      reminderLeadDays,
    };

    setIsSubmitting(true);
    try {
      if (rule) {
        // Send the trimmed note even when empty so clearing it is persisted.
        const update: UpdateRecurringRuleBody = {
          ...payload,
          note: note.trim(),
        };
        if (utcDateInput(rule.startDate) === startDate.trim()) {
          delete update.startDate;
        } else {
          update.nextOccurrence = startIso;
        }
        await updateRule(rule.id, update);
      } else {
        await createRule(payload);
      }
      hapticFeedback.success();
      onClose();
    } catch (error) {
      hapticFeedback.error();
      Alert.alert(
        t('common.error'),
        apiErrorMessage(error, t('recurring.saveError')),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible
      onClose={onClose}
      title={t(rule ? 'recurring.editTitle' : 'recurring.addTitle')}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
      >
        <SegmentedControl
          options={[
            {
              value: 'EXPENSE',
              label: t('transactions.type.expense'),
              activeColor: colors.expense,
              activeBgColor: colors.expenseBg,
            },
            {
              value: 'INCOME',
              label: t('transactions.type.income'),
              activeColor: colors.income,
              activeBgColor: colors.incomeBg,
            },
          ]}
          value={type}
          onChange={(nextType) => {
            hapticFeedback.selection();
            setType(nextType);
            setCategoryId(null);
          }}
          style={styles.segment}
        />

        <CurrencyInput
          value={amount}
          onChangeText={(text) => {
            setAmount(text);
            if (amountError) setAmountError(undefined);
          }}
          type={type}
          error={amountError}
        />

        <Text style={styles.fieldLabel}>
          {t('transactions.label.category')}
        </Text>
        {visibleCategories.length === 0 ? (
          <Text style={styles.hint}>{t('recurring.noCategory')}</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            keyboardShouldPersistTaps="handled"
          >
            {visibleCategories.map((category) => {
              const selected = category.id === selectedCategoryId;
              return (
                <Pressable
                  key={category.id}
                  onPress={() => {
                    hapticFeedback.selection();
                    setCategoryId(category.id);
                  }}
                  style={({ pressed }) => [
                    styles.categoryChip,
                    selected && styles.chipSelected,
                    pressed && styles.chipPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={category.name}
                  accessibilityState={{ selected }}
                >
                  <CategoryIcon type={type} icon={category.icon} size="sm" />
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {category.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <Text style={styles.fieldLabel}>{t('transactions.label.account')}</Text>
        {wallets.length === 0 ? (
          <Text style={styles.hint}>{t('recurring.chooseWallet')}</Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            keyboardShouldPersistTaps="handled"
          >
            {wallets.map((wallet) => {
              const selected = wallet.id === selectedWalletId;
              return (
                <Pressable
                  key={wallet.id}
                  onPress={() => {
                    hapticFeedback.selection();
                    setWalletId(wallet.id);
                  }}
                  style={({ pressed }) => [
                    styles.categoryChip,
                    selected && styles.chipSelected,
                    pressed && styles.chipPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={wallet.name}
                  accessibilityState={{ selected }}
                >
                  <WalletIcon type={wallet.type} size="xs" />
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {wallet.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.inputSpacing}>
          <Input
            label={t('transactions.add.noteLabel')}
            placeholder={t('transactions.add.notePlaceholder')}
            value={note}
            onChangeText={setNote}
            maxLength={500}
          />
        </View>

        <Text style={styles.fieldLabel}>{t('recurring.frequencyLabel')}</Text>
        <View style={styles.frequencyRow}>
          {RECURRING_FREQUENCIES.map((option) => {
            const selected = frequency === option;
            const label = t(`recurring.frequency.${option.toLowerCase()}`);
            return (
              <Pressable
                key={option}
                onPress={() => {
                  hapticFeedback.selection();
                  setFrequency(option);
                }}
                style={({ pressed }) => [
                  styles.frequencyChip,
                  selected && styles.chipSelected,
                  pressed && styles.chipPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.fieldLabel}>{t('recurring.intervalLabel')}</Text>
        <View style={styles.stepperRow}>
          <Pressable
            onPress={() => stepInterval(-1)}
            style={styles.stepperButton}
            accessibilityRole="button"
            accessibilityLabel={t('recurring.decreaseValue', {
              label: t('recurring.intervalLabel'),
            })}
          >
            <Ionicons name="remove" size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.stepperValue}>
            {recurrenceLabel(frequency, interval, t)}
          </Text>
          <Pressable
            onPress={() => stepInterval(1)}
            style={styles.stepperButton}
            accessibilityRole="button"
            accessibilityLabel={t('recurring.increaseValue', {
              label: t('recurring.intervalLabel'),
            })}
          >
            <Ionicons name="add" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.inputSpacing}>
          <Input
            label={t('recurring.startDateLabel')}
            placeholder={t('recurring.startDatePlaceholder')}
            value={startDate}
            onChangeText={(text) => {
              setStartDate(text);
              if (dateError) setDateError(undefined);
            }}
            error={dateError}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={styles.hint}>{t('recurring.startDateHint')}</Text>
        </View>

        <Text style={styles.fieldLabel}>{t('recurring.reminderLabel')}</Text>
        <View style={styles.stepperRow}>
          <Pressable
            onPress={() => stepReminder(-1)}
            style={styles.stepperButton}
            accessibilityRole="button"
            accessibilityLabel={t('recurring.decreaseValue', {
              label: t('recurring.reminderLabel'),
            })}
          >
            <Ionicons name="remove" size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.stepperValue}>
            {reminderLeadLabel(reminderLeadDays, t)}
          </Text>
          <Pressable
            onPress={() => stepReminder(1)}
            style={styles.stepperButton}
            accessibilityRole="button"
            accessibilityLabel={t('recurring.increaseValue', {
              label: t('recurring.reminderLabel'),
            })}
          >
            <Ionicons name="add" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.buttonRow}>
          <Button
            title={t('common.cancel')}
            variant="secondary"
            onPress={onClose}
            disabled={isSubmitting}
            style={styles.button}
          />
          <Button
            title={t(rule ? 'recurring.saveChanges' : 'recurring.save')}
            onPress={() => void handleSave()}
            isLoading={isSubmitting}
            disabled={isSubmitting}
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
  segment: {
    marginBottom: spacing.base,
  },
  fieldLabel: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
  },
  inputSpacing: {
    marginTop: spacing.md,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  categoryChip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  frequencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  frequencyChip: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  chipPressed: {
    opacity: 0.8,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.xl,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperValue: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.primaryDark,
    flex: 1,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  button: {
    flex: 1,
  },
});
