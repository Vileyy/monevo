import { t } from '@/i18n/core';
import type { Ionicons } from '@expo/vector-icons';
import { ReminderCategory } from '@/store/reminder.store';

export interface ReminderCategoryMeta {
  category: ReminderCategory;
  label: string;
  defaultTitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
}

export const REMINDER_PRESETS: ReminderCategoryMeta[] = [
  {
    category: 'MEDICINE',
    get label() {
      return t('reminders.preset.medicine.label');
    },
    get defaultTitle() {
      return t('reminders.preset.medicine.title');
    },
    icon: 'medkit',
    color: '#B91C1C',
    bgColor: '#FEF2F2',
  },
  {
    category: 'ELECTRICITY',
    get label() {
      return t('reminders.preset.electricity.label');
    },
    get defaultTitle() {
      return t('reminders.preset.electricity.title');
    },
    icon: 'flash',
    color: '#B45309',
    bgColor: '#FFFBEB',
  },
  {
    category: 'WATER',
    get label() {
      return t('reminders.preset.water.label');
    },
    get defaultTitle() {
      return t('reminders.preset.water.title');
    },
    icon: 'water',
    color: '#0369A1',
    bgColor: '#F0F9FF',
  },
  {
    category: 'RENT',
    get label() {
      return t('reminders.preset.rent.label');
    },
    get defaultTitle() {
      return t('reminders.preset.rent.title');
    },
    icon: 'home',
    color: '#4338CA',
    bgColor: '#EEF2FF',
  },
  {
    category: 'INTERNET',
    get label() {
      return t('reminders.preset.internet.label');
    },
    get defaultTitle() {
      return t('reminders.preset.internet.title');
    },
    icon: 'wifi',
    color: '#047857',
    bgColor: '#ECFDF5',
  },
  {
    category: 'PHONE',
    get label() {
      return t('reminders.preset.mobile.label');
    },
    get defaultTitle() {
      return t('reminders.preset.mobile.title');
    },
    icon: 'call',
    color: '#6D28D9',
    bgColor: '#F5F3FF',
  },
  {
    category: 'OTHER',
    get label() {
      return t('reminders.preset.other.label');
    },
    get defaultTitle() {
      return t('reminders.preset.other.title');
    },
    icon: 'receipt',
    color: '#0F766E',
    bgColor: '#F0FDFA',
  },
];

export function getReminderCategoryMeta(
  category?: string,
): ReminderCategoryMeta {
  const found = REMINDER_PRESETS.find((p) => p.category === category);
  return found || REMINDER_PRESETS[REMINDER_PRESETS.length - 1];
}
