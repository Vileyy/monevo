import { en } from './en';
import { vi } from './vi';
import { LanguageCode } from '../types';

export const dictionaries: Record<LanguageCode, Record<string, string>> = {
  en,
  vi,
};

export { en, vi };
