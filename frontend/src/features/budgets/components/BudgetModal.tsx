import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { Button, CategoryIcon, CurrencyInput, Modal } from '@/components/ui';
import { BudgetItem, useBudgetStore } from '@/store/budget.store';
import { useCategoryStore } from '@/store/category.store';
import { formatAmountInput, parseVndInput } from '@/lib/format';
import { apiErrorMessage } from '@/lib/api-error';
import { captureEvent } from '@/lib/analytics';
import { useTranslation } from '@/i18n';

export interface BudgetModalProps {
  visible: boolean;
  onClose: () => void;
  budgetToEdit?: BudgetItem | null;
  month: number;
  year: number;
}

interface BudgetFormProps {
  budgetToEdit?: BudgetItem | null;
  month: number;
  year: number;
  onClose: () => void;
}

function BudgetForm({ budgetToEdit, month, year, onClose }: BudgetFormProps) {
  const { t } = useTranslation();
  const { categories, fetchCategories } = useCategoryStore();
  const { createOrUpdateBudget } = useBudgetStore();

  const expenseCategories = useMemo(() => {
    return categories.filter((c) => c.type === 'EXPENSE');
  }, [categories]);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    budgetToEdit?.categoryId || expenseCategories[0]?.id || '',
  );
  const [amount, setAmount] = useState<string>(
    budgetToEdit ? formatAmountInput(budgetToEdit.amount) : '',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (categories.length === 0) {
      void fetchCategories();
    }
  }, [categories.length, fetchCategories]);

  const handleSave = async () => {
    const numericAmount = parseVndInput(amount);

    if (!selectedCategoryId) {
      Alert.alert(t('common.required'), t('budgets.requiredCategory'));
      return;
    }

    if (numericAmount <= 0) {
      Alert.alert(t('common.required'), t('budgets.requiredAmount'));
      return;
    }

    setIsSubmitting(true);
    try {
      await createOrUpdateBudget(
        selectedCategoryId,
        numericAmount,
        month,
        year,
      );
      captureEvent('budget_set', {
        is_update: Boolean(budgetToEdit),
        month,
        year,
      });
      onClose();
    } catch (error) {
      Alert.alert(
        t('common.error'),
        apiErrorMessage(error, t('budgets.saveError')),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Category Picker */}
      <Text style={styles.sectionLabel}>
        {t('budgets.selectExpenseCategory')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryChipsList}
      >
        {expenseCategories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;

          return (
            <Pressable
              key={cat.id}
              onPress={() => setSelectedCategoryId(cat.id)}
              style={({ pressed }) => [
                styles.categoryChip,
                isSelected && styles.categoryChipSelected,
                pressed && styles.categoryChipPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('budgets.selectCategoryA11y', {
                name: cat.name,
              })}
            >
              <CategoryIcon type="EXPENSE" icon={cat.icon} size="sm" />
              <Text
                style={[
                  styles.categoryChipText,
                  isSelected && styles.categoryChipTextSelected,
                ]}
                numberOfLines={1}
              >
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Amount Input */}
      <View style={styles.inputSpacing}>
        <CurrencyInput
          value={amount}
          onChangeText={setAmount}
          type="EXPENSE"
          autoFocus={!budgetToEdit}
        />
      </View>

      {/* Buttons */}
      <View style={styles.buttonRow}>
        <Button
          title={t('common.cancel')}
          variant="secondary"
          onPress={onClose}
          style={styles.button}
        />
        <Button
          title={
            budgetToEdit ? t('budgets.updateBudget') : t('budgets.setBudget')
          }
          onPress={handleSave}
          isLoading={isSubmitting}
          style={styles.button}
        />
      </View>
    </View>
  );
}

export function BudgetModal({
  visible,
  onClose,
  budgetToEdit,
  month,
  year,
}: BudgetModalProps) {
  const { t } = useTranslation();
  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={budgetToEdit ? t('budgets.editTitle') : t('budgets.setTitle')}
    >
      {visible ? (
        <BudgetForm
          key={`${budgetToEdit?.id || 'new'}-${month}-${year}`}
          budgetToEdit={budgetToEdit}
          month={month}
          year={year}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing.md,
  },
  sectionLabel: {
    ...typography.subhead,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  categoryChipsList: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  categoryChip: {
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
  categoryChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  categoryChipPressed: {
    opacity: 0.8,
  },
  categoryChipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  categoryChipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  inputSpacing: {
    marginTop: spacing.xs,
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
