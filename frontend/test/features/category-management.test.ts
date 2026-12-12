import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/auth.store';
import { useCategoryStore, type Category } from '@/store/category.store';
import {
  categoryUsageFromError,
  groupCategories,
  reassignTargets,
} from '@/features/categories/utils/category-deletion';

jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockedApi = apiClient as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  patch: jest.Mock;
  delete: jest.Mock;
};

const category = (overrides: Partial<Category> = {}): Category => ({
  id: 'c1',
  name: 'Coffee',
  type: 'EXPENSE',
  icon: 'cafe',
  isSystem: false,
  isArchived: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('category deletion helpers', () => {
  it('reads the usage counts out of a 409 answer', () => {
    const usage = categoryUsageFromError({
      response: {
        status: 409,
        data: {
          code: 'CATEGORY_IN_USE',
          transactionCount: 12,
          budgetCount: 2,
        },
      },
    });

    expect(usage).toEqual({ transactionCount: 12, budgetCount: 2 });
  });

  it('ignores other failures', () => {
    expect(categoryUsageFromError(new Error('network'))).toBeNull();
    expect(
      categoryUsageFromError({ response: { status: 500, data: {} } }),
    ).toBeNull();
    expect(
      categoryUsageFromError({
        response: { status: 409, data: { code: 'SOMETHING_ELSE' } },
      }),
    ).toBeNull();
  });

  it('only offers active categories of the same type as a target', () => {
    const source = category({ id: 'c1', type: 'EXPENSE' });
    const targets = reassignTargets(
      [
        source,
        category({ id: 'c2', type: 'EXPENSE' }),
        category({ id: 'c3', type: 'INCOME' }),
        category({ id: 'c4', type: 'EXPENSE', isArchived: true }),
      ],
      source,
    );

    expect(targets.map((target) => target.id)).toEqual(['c2']);
  });

  it('splits active and archived rows', () => {
    const grouped = groupCategories([
      category({ id: 'a' }),
      category({ id: 'b', isArchived: true }),
    ]);

    expect(grouped.active.map((row) => row.id)).toEqual(['a']);
    expect(grouped.archived.map((row) => row.id)).toEqual(['b']);
  });
});

describe('category.store management actions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCategoryStore.setState({
      categories: [
        category({ id: 'c1' }),
        category({ id: 'c2', name: 'Groceries' }),
      ],
      isLoading: false,
      hasFetched: true,
    });
  });

  it('asks for archived rows explicitly', async () => {
    useAuthStore.setState({ token: 'jwt' });
    mockedApi.get.mockResolvedValue({ data: [] });

    await useCategoryStore.getState().fetchCategories(true);

    expect(mockedApi.get).toHaveBeenCalledWith('/categories', {
      params: { includeArchived: 'true' },
    });
  });

  it('archives a category and keeps it in the list', async () => {
    mockedApi.patch.mockResolvedValue({
      data: category({ id: 'c1', isArchived: true }),
    });

    await useCategoryStore.getState().archiveCategory('c1', true);

    expect(mockedApi.patch).toHaveBeenCalledWith('/categories/c1', {
      isArchived: true,
    });
    expect(useCategoryStore.getState().categories).toHaveLength(2);
    expect(
      useCategoryStore.getState().categories.find((c) => c.id === 'c1')
        ?.isArchived,
    ).toBe(true);
  });

  it('deletes without a target when the category is unused', async () => {
    mockedApi.delete.mockResolvedValue({
      data: {
        deleted: true,
        reassignedTransactions: 0,
        reassignedBudgets: 0,
        droppedBudgets: 0,
      },
    });

    const result = await useCategoryStore.getState().deleteCategory('c1');

    expect(mockedApi.delete).toHaveBeenCalledWith('/categories/c1', {
      params: undefined,
    });
    expect(result.deleted).toBe(true);
    expect(useCategoryStore.getState().categories.map((c) => c.id)).toEqual([
      'c2',
    ]);
  });

  it('passes reassignTo and drops the row locally', async () => {
    mockedApi.delete.mockResolvedValue({
      data: {
        deleted: true,
        reassignedTransactions: 3,
        reassignedBudgets: 1,
        droppedBudgets: 0,
      },
    });

    await useCategoryStore.getState().deleteCategory('c1', 'c2');

    expect(mockedApi.delete).toHaveBeenCalledWith('/categories/c1', {
      params: { reassignTo: 'c2' },
    });
    expect(useCategoryStore.getState().categories.map((c) => c.id)).toEqual([
      'c2',
    ]);
  });
});
