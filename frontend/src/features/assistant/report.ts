import { apiClient } from '@/services/api/client';
import { resolveExportRate } from '@/features/transactions/utils/export-csv';
import type { CurrencyCode } from '@/lib/currencies';
import { BASE_CURRENCY, type RateMap } from '@/lib/currency-conversion';
import type { AssistantReport } from '@/types/api';

export interface AssistantReportQuery {
  month: string;
  currency: CurrencyCode;
  /** Units of `currency` per 1 VND, the same rate the app displays with. */
  rate: number;
}

export function reportMonthKey(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function buildReportQuery(
  now: Date,
  currency: CurrencyCode,
  rates: RateMap,
): AssistantReportQuery {
  const rate = resolveExportRate(currency, rates);
  return {
    month: reportMonthKey(now),
    currency: rate === null ? BASE_CURRENCY : currency,
    rate: rate ?? 1,
  };
}

/** Fetches the signed-in user's monthly report; the API scopes it by JWT. */
export async function loadAssistantReport(params: {
  now: Date;
  currency: CurrencyCode;
  rates: RateMap;
}): Promise<AssistantReport> {
  const { data } = await apiClient.get<AssistantReport>('/assistant/report', {
    params: buildReportQuery(params.now, params.currency, params.rates),
  });
  return data;
}
