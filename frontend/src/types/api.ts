/** Request/response shapes from Monevo OpenAPI (`/api-json`). */

export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
};

export type AuthResponse = {
  user: AuthUser;
  accessToken: string;
};

export type LoginBody = {
  email: string;
  password: string;
};

export type RegisterBody = {
  email: string;
  password: string;
  name?: string;
};

export type WalletType = 'CASH' | 'BANK' | 'CREDIT_CARD' | string;

export type CreateWalletBody = {
  name: string;
  type: WalletType;
  balance?: number;
};

export type UpdateWalletBody = Partial<CreateWalletBody>;

export type TransactionType = 'INCOME' | 'EXPENSE';

export type CreateCategoryBody = {
  name: string;
  type: TransactionType;
  icon?: string;
};

export type UpdateCategoryBody = Partial<CreateCategoryBody> & {
  /** Archive/unarchive a category without touching its history. */
  isArchived?: boolean;
};

export type CreateTransactionBody = {
  amount: number;
  type: TransactionType;
  walletId: string;
  categoryId: string;
  note?: string;
  date?: string;
  /**
   * Bank statement imports only: the wallet balance already reflects these
   * rows, so the API must not reject them for making the balance negative.
   */
  skipBalanceCheck?: boolean;
};

export type UpdateTransactionBody = Partial<CreateTransactionBody>;

export type TransactionPageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type TransactionSummary = {
  totalIncome: number;
  totalExpense: number;
  count: number;
};

export type Paginated<T> = {
  data: T[];
  meta: TransactionPageMeta;
};

export type RecurringFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type CreateRecurringRuleBody = {
  walletId: string;
  categoryId: string;
  type: TransactionType;
  amount: number;
  note?: string;
  frequency?: RecurringFrequency;
  interval?: number;
  startDate: string;
  nextOccurrence?: string;
  isActive?: boolean;
  reminderLeadDays?: number;
};

export type UpdateRecurringRuleBody = Partial<CreateRecurringRuleBody>;

export type RecurringRule = {
  id: string;
  userId?: string;
  walletId: string;
  categoryId: string;
  type: TransactionType;
  amount: number;
  note?: string | null;
  frequency: RecurringFrequency;
  interval: number;
  startDate: string;
  nextOccurrence: string;
  isActive: boolean;
  reminderLeadDays: number;
  createdAt?: string;
  updatedAt?: string;
  wallet?: { id: string; name: string; type: string } | null;
  category?: { id: string; name: string; icon: string | null } | null;
};

export type AssistantReportCategory = {
  categoryId: string;
  name: string;
  icon: string | null;
  amount: number;
  count: number;
};

export type AssistantReport = {
  month: string;
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
  categories: AssistantReportCategory[];
  previousMonth: string;
  previousTotalIncome: number;
  previousTotalExpense: number;
  incomeChange: number;
  expenseChange: number;
  incomeChangePercent: number | null;
  expenseChangePercent: number | null;
  isEmpty: boolean;
  summary: string;
  answer: string;
  aiGenerated: boolean;
};
