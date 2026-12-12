import type { Category } from '@/store/category.store';

export type CategoryUsage = { transactionCount: number; budgetCount: number };

type ErrorShape = {
  response?: {
    status?: number;
    data?: {
      code?: string;
      transactionCount?: number;
      budgetCount?: number;
    };
  };
};

/**
 * The API answers 409 with `{ code: 'CATEGORY_IN_USE', transactionCount,
 * budgetCount }` when a category still owns rows and no replacement was
 * supplied. Returns null for every other failure.
 */
export function categoryUsageFromError(error: unknown): CategoryUsage | null {
  const response = (error as ErrorShape | null)?.response;
  if (response?.status !== 409 || response.data?.code !== 'CATEGORY_IN_USE') {
    return null;
  }

  return {
    transactionCount: Number(response.data.transactionCount ?? 0) || 0,
    budgetCount: Number(response.data.budgetCount ?? 0) || 0,
  };
}

/** Categories that may receive the rows of `source` (same type, not archived). */
export function reassignTargets(
  categories: Category[],
  source: Category,
): Category[] {
  return categories.filter(
    (category) =>
      category.id !== source.id &&
      category.type === source.type &&
      !category.isArchived,
  );
}

/** Splits the list into the sections the management screen renders. */
export function groupCategories(categories: Category[]): {
  active: Category[];
  archived: Category[];
} {
  return {
    active: categories.filter((category) => !category.isArchived),
    archived: categories.filter((category) => category.isArchived),
  };
}
