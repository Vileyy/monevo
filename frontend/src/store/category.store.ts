import { create } from 'zustand';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/auth.store';
import { CreateCategoryBody, UpdateCategoryBody } from '@/types/api';

export type Category = {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE' | string;
  icon: string | null;
  /** Seeded starter category: can be archived, never deleted. */
  isSystem: boolean;
  /** Hidden from pickers but kept in history. */
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DeleteCategoryResult = {
  deleted: boolean;
  reassignedTransactions: number;
  reassignedBudgets: number;
  droppedBudgets: number;
};

type CategoryState = {
  categories: Category[];
  isLoading: boolean;
  hasFetched: boolean;
  /** Archived rows are only fetched by the management screen. */
  fetchCategories: (includeArchived?: boolean) => Promise<void>;
  createCategory: (
    name: string,
    type: 'INCOME' | 'EXPENSE',
    icon?: string,
  ) => Promise<Category>;
  updateCategory: (id: string, data: UpdateCategoryBody) => Promise<Category>;
  archiveCategory: (id: string, archived?: boolean) => Promise<Category>;
  deleteCategory: (
    id: string,
    reassignTo?: string,
  ) => Promise<DeleteCategoryResult>;
  reset: () => void;
};

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,
  hasFetched: false,

  fetchCategories: async (includeArchived = false) => {
    if (!useAuthStore.getState().token) return;

    set({ isLoading: true });
    try {
      const response = await apiClient.get<Category[]>('/categories', {
        params: includeArchived ? { includeArchived: 'true' } : undefined,
      });
      set({ categories: response.data, hasFetched: true });
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      set({ hasFetched: true });
    } finally {
      set({ isLoading: false });
    }
  },

  createCategory: async (name, type, icon) => {
    const payload: CreateCategoryBody = {
      name,
      type,
      icon: icon || undefined,
    };
    const response = await apiClient.post<Category>('/categories', payload);
    set({ categories: [...get().categories, response.data] });
    return response.data;
  },

  updateCategory: async (id, data) => {
    const response = await apiClient.patch<Category>(`/categories/${id}`, data);
    set({
      categories: get().categories.map((c) =>
        c.id === id ? response.data : c,
      ),
    });
    return response.data;
  },

  archiveCategory: async (id, archived = true) => {
    const response = await apiClient.patch<Category>(`/categories/${id}`, {
      isArchived: archived,
    });
    set({
      categories: get().categories.map((c) =>
        c.id === id ? response.data : c,
      ),
    });
    return response.data;
  },

  deleteCategory: async (id, reassignTo) => {
    const response = await apiClient.delete<DeleteCategoryResult>(
      `/categories/${id}`,
      { params: reassignTo ? { reassignTo } : undefined },
    );
    set({ categories: get().categories.filter((c) => c.id !== id) });
    return response.data;
  },

  reset: () => set({ categories: [], isLoading: false, hasFetched: false }),
}));
