import { t as translateKey, type TranslationParams } from '@/i18n';
import { getWalletMeta, type IconName } from '@/lib/categories';

export type SortOption = 'DATE_DESC' | 'AMOUNT_DESC' | 'AMOUNT_ASC';

export type FilterOption<T extends string> = {
  value: T;
  label: string;
  icon?: IconName;
};

type Translate = (key: string, params?: TranslationParams) => string;

type SortDefinition = {
  value: SortOption;
  labelKey: string;
  icon: IconName;
};

const SORT_DEFINITIONS: SortDefinition[] = [
  {
    value: 'DATE_DESC',
    labelKey: 'transactions.sort.latest',
    icon: 'time-outline',
  },
  {
    value: 'AMOUNT_DESC',
    labelKey: 'transactions.sort.highToLow',
    icon: 'trending-down-outline',
  },
  {
    value: 'AMOUNT_ASC',
    labelKey: 'transactions.sort.lowToHigh',
    icon: 'trending-up-outline',
  },
];

export function sortOptions(
  t: Translate = translateKey,
): (FilterOption<SortOption> & { icon: IconName })[] {
  return SORT_DEFINITIONS.map(({ labelKey, ...option }) => ({
    ...option,
    label: t(labelKey),
  }));
}

export const SORT_OPTIONS: (FilterOption<SortOption> & { icon: IconName })[] =
  sortOptions();

export function sortOptionFor(
  sortBy: SortOption,
  t: Translate = translateKey,
): FilterOption<SortOption> & { icon: IconName } {
  const options = sortOptions(t);
  return options.find((option) => option.value === sortBy) ?? options[0];
}

export function walletFilterOptions(
  wallets: { id: string; name: string; type: string }[],
  t: Translate = translateKey,
): FilterOption<string>[] {
  return [
    {
      value: 'ALL',
      label: t('transactions.sort.allAccounts'),
      icon: 'wallet-outline',
    },
    ...wallets.map((wallet) => ({
      value: wallet.id,
      label: wallet.name,
      icon: getWalletMeta(wallet.type).icon,
    })),
  ];
}

export function walletFilterLabel(
  wallets: { id: string; name: string }[],
  selectedId: string,
  t: Translate = translateKey,
): string {
  if (selectedId === 'ALL') return t('transactions.sort.allAccounts');
  return (
    wallets.find((wallet) => wallet.id === selectedId)?.name ??
    t('transactions.sort.allAccounts')
  );
}
