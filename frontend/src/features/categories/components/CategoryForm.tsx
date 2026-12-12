import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import {
  Button,
  CategoryGlyph,
  Input,
  SegmentedControl,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api-error';
import { hapticFeedback } from '@/lib/haptics';
import { CATEGORY_ICON_OPTIONS, IconName } from '@/lib/categories';
import { Category, useCategoryStore } from '@/store/category.store';
import { useTranslation } from '@/i18n';

export type CategoryType = 'EXPENSE' | 'INCOME';

export interface CategoryFormProps {
  type: CategoryType;
  onTypeChange: (type: CategoryType) => void;
  onCreated?: (category: Category) => void;
  /** When set the form edits this category instead of creating a new one. */
  initial?: Category | null;
  onUpdated?: (category: Category) => void;
}

export function CategoryForm({
  type,
  onTypeChange,
  onCreated,
  initial,
  onUpdated,
}: CategoryFormProps) {
  const { createCategory, updateCategory } = useCategoryStore();
  const { t } = useTranslation();

  const [name, setName] = useState(initial?.name ?? '');
  const [pickedIcon, setPickedIcon] = useState<IconName | null>(
    (initial?.icon as IconName | null) ?? null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = Boolean(initial);

  const selectedIcon =
    pickedIcon ?? (type === 'INCOME' ? 'cash' : 'restaurant');

  const handleTypeChange = (nextType: CategoryType) => {
    hapticFeedback.selection();
    onTypeChange(nextType);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(t('common.required'), t('categories.nameRequiredMessage'));
      return;
    }

    setIsSubmitting(true);
    try {
      if (initial) {
        const updated = await updateCategory(initial.id, {
          name: name.trim(),
          icon: selectedIcon,
        });
        onUpdated?.(updated);
      } else {
        const created = await createCategory(name.trim(), type, selectedIcon);
        setName('');
        setPickedIcon(null);
        onCreated?.(created);
      }
    } catch (error) {
      Alert.alert(
        t('categories.errorTitle'),
        apiErrorMessage(
          error,
          isEditing ? t('categories.updateError') : t('categories.createError'),
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.form}>
      {!isEditing && (
        <View style={styles.segmentWrapper}>
          <SegmentedControl
            options={[
              { value: 'EXPENSE', label: t('categories.expense') },
              { value: 'INCOME', label: t('categories.income') },
            ]}
            value={type}
            onChange={handleTypeChange}
          />
        </View>
      )}

      <Input
        label={t('categories.nameLabel')}
        placeholder={t('categories.namePlaceholder')}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
      />

      <View style={styles.iconSection}>
        <Text style={styles.sectionLabel}>{t('categories.selectIcon')}</Text>
        <View style={styles.iconGrid}>
          {CATEGORY_ICON_OPTIONS.map((item) => {
            const isSelected = selectedIcon === item.icon;
            return (
              <Pressable
                key={item.icon}
                onPress={() => setPickedIcon(item.icon)}
                style={[
                  styles.iconTile,
                  { backgroundColor: item.bgColor },
                  isSelected && styles.iconTileSelected,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <CategoryGlyph icon={item.icon} size={22} color={item.color} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <Button
        title={
          isEditing ? t('categories.saveButton') : t('categories.createButton')
        }
        onPress={handleSave}
        isLoading={isSubmitting}
        size="lg"
        style={styles.submitBtn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    paddingTop: spacing.xs,
  },
  segmentWrapper: {
    marginBottom: spacing.base,
  },
  iconSection: {
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    ...typography.subhead,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
    justifyContent: 'center',
  },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: radius.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  iconTileSelected: {
    borderColor: colors.primary,
    transform: [{ scale: 1.06 }],
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
