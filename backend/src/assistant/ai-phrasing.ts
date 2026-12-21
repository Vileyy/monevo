import type { AppLocale } from '../common/locale';
import type { MonthlyReport } from './monthly-report';
import { formatReportMoney, type ReportMoneyFormat } from './report-summary';

export const DEFAULT_AI_BASE_URL = 'https://api.openai.com/v1';
export const DEFAULT_AI_MODEL = 'gpt-4o-mini';
export const AI_TIMEOUT_MS = 5_000;
export const MAX_AI_ANSWER_LENGTH = 600;

export interface AiConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
}

export type AiPhraseOutcome =
  { ok: true; text: string } | { ok: false; reason: string };

/** Reads the provider config; no key means the deterministic summary is used. */
export function readAiConfig(
  read: (key: string) => string | undefined,
): AiConfig | null {
  const apiKey = (read('AI_API_KEY') ?? '').trim();
  if (!apiKey) return null;
  const baseUrl =
    (read('AI_BASE_URL') ?? '').trim().replace(/\/+$/, '') ||
    DEFAULT_AI_BASE_URL;
  const model = (read('AI_MODEL') ?? '').trim() || DEFAULT_AI_MODEL;
  const rawTimeout = Number((read('AI_TIMEOUT_MS') ?? '').trim());
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout >= 100 && rawTimeout <= 30_000
      ? rawTimeout
      : AI_TIMEOUT_MS;
  return { apiKey, baseUrl, model, timeoutMs };
}

function numericTokens(text: string): string[] {
  const matches: string[] = text.match(/\d[\d.,]*/g) ?? [];
  return matches.map((token) => token.replace(/\D/g, '')).filter(Boolean);
}

/**
 * Every figure the model may mention has to come from the computed report.
 * Tokens are compared after stripping separators so `2.500.000 ₫` matches
 * 2500000 from the report, while an invented total is rejected.
 */
export function isAiPhrasingGrounded(
  text: string,
  report: MonthlyReport,
  format: ReportMoneyFormat,
): boolean {
  const allowed = new Set<string>(['0']);
  const add = (value: string | number) => {
    for (const token of numericTokens(String(value))) allowed.add(token);
  };
  const addMoney = (baseAmount: number) => {
    add(Math.abs(baseAmount));
    add(formatReportMoney(Math.abs(baseAmount), format));
  };

  addMoney(report.totalIncome);
  addMoney(report.totalExpense);
  addMoney(report.previousTotalIncome);
  addMoney(report.previousTotalExpense);
  addMoney(report.incomeChange);
  addMoney(report.expenseChange);
  add(report.transactionCount);
  add(report.month);
  add(report.previousMonth);
  for (const percent of [
    report.incomeChangePercent,
    report.expenseChangePercent,
  ]) {
    if (percent !== null) add(Math.abs(percent));
  }
  for (const category of report.categories) {
    addMoney(category.amount);
    add(category.count);
    add(category.name);
  }

  return numericTokens(text).every((token) => allowed.has(token));
}

function buildPrompt(
  report: MonthlyReport,
  summary: string,
  locale: AppLocale,
  format: ReportMoneyFormat,
): { system: string; user: string } {
  const language = locale === 'vi' ? 'Vietnamese' : 'English';
  const system =
    `You are Kiko, Monevo's personal-finance mascot. ` +
    `Rewrite the monthly report into one or two short friendly sentences in ${language}. ` +
    `Use only numbers that already appear in the report; never invent, round or change figures. ` +
    `Plain text only, no lists or markdown.`;

  const payload = {
    month: report.month,
    previousMonth: report.previousMonth,
    summary,
    totalIncome: formatReportMoney(report.totalIncome, format),
    totalExpense: formatReportMoney(report.totalExpense, format),
    previousTotalIncome: formatReportMoney(report.previousTotalIncome, format),
    previousTotalExpense: formatReportMoney(
      report.previousTotalExpense,
      format,
    ),
    expenseChange: formatReportMoney(report.expenseChange, format),
    expenseChangePercent: report.expenseChangePercent,
    categories: report.categories.slice(0, 5).map((category) => ({
      name: category.name,
      amount: formatReportMoney(category.amount, format),
      count: category.count,
    })),
  };

  return { system, user: JSON.stringify(payload) };
}

interface ChatCompletionResponse {
  choices?: { message?: { content?: unknown } }[];
}

/**
 * Asks an OpenAI-compatible provider to phrase the report. Never throws: any
 * failure returns a machine reason so the caller can fall back safely without
 * logging prompt content, keys or tokens.
 */
export async function phraseMonthlyReport(params: {
  report: MonthlyReport;
  summary: string;
  locale: AppLocale;
  format: ReportMoneyFormat;
  config: AiConfig;
  fetchImpl?: typeof fetch;
}): Promise<AiPhraseOutcome> {
  const { report, summary, locale, format, config } = params;
  const fetchImpl = params.fetchImpl ?? fetch;
  const prompt = buildPrompt(report, summary, locale, format);

  try {
    const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
        temperature: 0.2,
        max_tokens: 220,
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) return { ok: false, reason: `http_${response.status}` };

    const payload = (await response.json()) as ChatCompletionResponse;
    const raw = payload?.choices?.[0]?.message?.content;
    if (typeof raw !== 'string') {
      return { ok: false, reason: 'invalid_payload' };
    }
    const text = raw.replace(/\s+/g, ' ').trim();
    if (!text) return { ok: false, reason: 'empty' };
    if (text.length > MAX_AI_ANSWER_LENGTH) {
      return { ok: false, reason: 'too_long' };
    }
    if (!isAiPhrasingGrounded(text, report, format)) {
      return { ok: false, reason: 'ungrounded_figures' };
    }
    return { ok: true, text };
  } catch (error: unknown) {
    const name = error instanceof Error ? error.name : '';
    return {
      ok: false,
      reason:
        name === 'TimeoutError' || name === 'AbortError'
          ? 'timeout'
          : 'network_error',
    };
  }
}
