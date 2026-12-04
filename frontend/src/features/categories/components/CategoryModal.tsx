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
}

export function CategoryModal({
  visible,
  onClose,
  initialType = 'EXPENSE',
  onCreated,
}: CategoryModalProps) {
  const [type, setType] = useState<CategoryType>(initialType);
  const [wasVisible, setWasVisible] = useState(visible);
  const { t } = useTranslation();

  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setType(initialType);
  }

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('categories.newTitle')}
      subtitle={t('categories.newSubtitle')}
    >
      <CategoryForm
        type={type}
        onTypeChange={setType}
        onCreated={(created) => {
          onCreated?.(created);
          onClose();
        }}
      />
    </Modal>
  );
}
