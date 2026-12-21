jest.mock('@/services/api/client', () => ({
  apiClient: { get: jest.fn() },
}));

import { apiClient } from '@/services/api/client';
import {
  buildReportQuery,
  loadAssistantReport,
  reportMonthKey,
} from '@/features/assistant/report';
import type { AssistantReport } from '@/types/api';

const mockedGet = apiClient.get as jest.Mock;

const report: AssistantReport = {
  month: '2026-12',
  totalIncome: 5_000_000,
  totalExpense: 500_000,
  transactionCount: 3,
  categories: [],
  previousMonth: '2026-11',
  previousTotalIncome: 0,
  previousTotalExpense: 400_000,
  incomeChange: 5_000_000,
  expenseChange: 100_000,
  incomeChangePercent: null,
  expenseChangePercent: 25,
  isEmpty: false,
  summary: 'summary',
  answer: 'answer',
  aiGenerated: true,
};

describe('assistant report helpers', () => {
  beforeEach(() => {
    mockedGet.mockReset();
  });

  it('builds the local YYYY-MM month key', () => {
    expect(reportMonthKey(new Date(2026, 11, 21, 12))).toBe('2026-12');
    expect(reportMonthKey(new Date(2026, 0, 1, 0, 30))).toBe('2026-01');
  });

  it('passes the display currency rate to the API', () => {
    const now = new Date(2026, 11, 21, 12);
    expect(buildReportQuery(now, 'VND', { USD: 0.00004 })).toEqual({
      month: '2026-12',
      currency: 'VND',
      rate: 1,
    });
    expect(buildReportQuery(now, 'USD', { USD: 0.00004 })).toEqual({
      month: '2026-12',
      currency: 'USD',
      rate: 0.00004,
    });
  });

  it('falls back to VND when the display rate has not loaded yet', () => {
    expect(buildReportQuery(new Date(2026, 11, 21, 12), 'USD', {})).toEqual({
      month: '2026-12',
      currency: 'VND',
      rate: 1,
    });
  });

  it('loads the report through the authenticated client', async () => {
    mockedGet.mockResolvedValue({ data: report });
    const now = new Date(2026, 11, 21, 12);

    const result = await loadAssistantReport({
      now,
      currency: 'USD',
      rates: { USD: 0.00004 },
    });

    expect(mockedGet).toHaveBeenCalledWith('/assistant/report', {
      params: { month: '2026-12', currency: 'USD', rate: 0.00004 },
    });
    expect(result).toEqual(report);
  });

  it('propagates request failures so the assistant can show its error state', async () => {
    mockedGet.mockRejectedValue(new Error('network down'));
    await expect(
      loadAssistantReport({
        now: new Date(2026, 11, 21, 12),
        currency: 'VND',
        rates: {},
      }),
    ).rejects.toThrow('network down');
  });
});
