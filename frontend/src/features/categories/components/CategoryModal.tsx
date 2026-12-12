import React, { useState } from 'react';
import { Modal } from '@/components/ui';
import { Category } from '@/store/category.store';
import {
  CategoryForm,
  CategoryType,
} from '@/features/categories/components/CategoryForm';
import { useTranslation } from '@/i18n';

export interface CategoryModalProps {
  visible: boolean;
  onClose: () => void;
  initialType?: CategoryType;
  onCreated?: (category: Category) => void;
  /** Edits an existing category instead of creating one. */
  editing?: Category | null;
  onUpdated?: (category: Category) => void;
}

export function CategoryModal({
  visible,
  onClose,
  initialType = 'EXPENSE',
  onCreated,
  editing = null,
  onUpdated,
}: CategoryModalProps) {
  const resolvedInitialType =
    (editing?.type as CategoryType | undefined) ?? initialType;
  const [type, setType] = useState<CategoryType>(resolvedInitialType);
  const [wasVisible, setWasVisible] = useState(visible);
  const { t } = useTranslation();

  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setType(resolvedInitialType);
  }

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={editing ? t('categories.editTitle') : t('categories.newTitle')}
      subtitle={
        editing ? t('categories.editSubtitle') : t('categories.newSubtitle')
      }
    >
      <CategoryForm
        // Remount when the target changes so the inputs pick up its values.
        key={editing?.id ?? 'new'}
        type={type}
        onTypeChange={setType}
        initial={editing}
        onCreated={(created) => {
          onCreated?.(created);
          onClose();
        }}
        onUpdated={(updated) => {
          onUpdated?.(updated);
          onClose();
        }}
      />
    </Modal>
  );
}
