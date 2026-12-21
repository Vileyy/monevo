import { home } from './home';
import { wallets } from './wallets';
import { budgets } from './budgets';
import { reminders } from './reminders';
import { transactions } from './transactions';
import { insights } from './insights';
import { auth } from './auth';
import { categories } from './categories';
import { bankSync } from './bankSync';
import { common } from './common';
import { tabs } from './tabs';
import { profile } from './profile';
import { assistant } from './assistant';
import { recurring } from './recurring';
import { api } from './api';

/** Vietnamese dictionary, merged from one file per feature. */
export const vi: Record<string, string> = {
  ...common,
  ...tabs,
  ...profile,
  ...home,
  ...wallets,
  ...budgets,
  ...reminders,
  ...recurring,
  ...transactions,
  ...insights,
  ...auth,
  ...categories,
  ...assistant,
  ...bankSync,
  ...api,
};
