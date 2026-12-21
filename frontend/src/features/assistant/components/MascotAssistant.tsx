import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { useTranslation } from '@/i18n';
import { Modal } from '@/components/ui';
import { useTabBarSpace } from '@/components/FloatingTabBar';
import { hapticFeedback } from '@/lib/haptics';
import { useWalletStore } from '@/store/wallet.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useBudgetStore } from '@/store/budget.store';
import { useReminderStore } from '@/store/reminder.store';
import { useSettingsStore } from '@/store/settings.store';
import { useCurrencyStore } from '@/store/currency.store';
import type { AssistantReport } from '@/types/api';
import { MascotFace } from './MascotFace';
import { AssistantReportView } from './AssistantReportView';
import {
  ASSISTANT_QUESTIONS,
  ASSISTANT_QUESTION_KEYS,
  ASSISTANT_REPORT_ID,
  ASSISTANT_REPORT_KEY,
  buildAssistantAnswer,
  type AssistantChipId,
  type AssistantSnapshot,
} from '../answers';
import { loadAssistantReport } from '../report';

const THINKING_DELAY_MS = 550;
const LAYOUT_TRANSITION = LinearTransition.duration(220);

type AssistantStatus = 'idle' | 'waiting' | 'error';

function readSnapshot(): AssistantSnapshot {
  const wallets = useWalletStore.getState().wallets;
  const transactions = useTransactionStore.getState().transactions;
  const { summary, budgets } = useBudgetStore.getState();
  const reminders = useReminderStore.getState().reminders;
  const hideBalance = useSettingsStore.getState().hideBalance;

  return {
    wallets,
    transactions,
    budgetSummary: summary,
    budgetCount: budgets.length,
    reminders,
    hideBalance,
  };
}

export function MascotAssistant() {
  const { t } = useTranslation();
  const tabBarSpace = useTabBarSpace();
  const [visible, setVisible] = useState(false);
  const [questionId, setQuestionId] = useState<AssistantChipId | null>(null);
  const [answer, setAnswer] = useState('');
  const [report, setReport] = useState<AssistantReport | null>(null);
  const [status, setStatus] = useState<AssistantStatus>('idle');
  const hideBalance = useSettingsStore((state) => state.hideBalance);

  const thinkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runId = useRef(0);

  const clearTimers = useCallback(() => {
    if (thinkTimer.current) clearTimeout(thinkTimer.current);
    thinkTimer.current = null;
  }, []);

  useEffect(
    () => () => {
      runId.current += 1;
      clearTimers();
    },
    [clearTimers],
  );

  const busy = status === 'waiting';

  const finishAfterThinking = (currentRun: number, apply: () => void) => {
    thinkTimer.current = setTimeout(() => {
      thinkTimer.current = null;
      if (runId.current !== currentRun) return;
      apply();
    }, THINKING_DELAY_MS);
  };

  const ask = async (id: AssistantChipId) => {
    if (busy) return;
    const currentRun = ++runId.current;
    clearTimers();
    hapticFeedback.selection();
    setQuestionId(id);
    setAnswer('');
    setReport(null);
    setStatus('waiting');

    if (id === ASSISTANT_REPORT_ID) {
      try {
        if (useSettingsStore.getState().hideBalance) {
          finishAfterThinking(currentRun, () => {
            setAnswer(t('assistant.answer.hidden'));
            setStatus('idle');
          });
          return;
        }
        const data = await loadAssistantReport({
          now: new Date(),
          currency: useSettingsStore.getState().currency,
          rates: useCurrencyStore.getState().rates,
        });
        if (runId.current !== currentRun) return;
        finishAfterThinking(currentRun, () => {
          setReport(data);
          setAnswer(data.answer || data.summary);
          setStatus('idle');
        });
      } catch {
        if (runId.current !== currentRun) return;
        setAnswer(t('assistant.answer.error'));
        setStatus('error');
      }
      return;
    }

    try {
      if (id === 'budget') {
        const now = new Date();
        await useBudgetStore
          .getState()
          .fetchBudgets(now.getMonth() + 1, now.getFullYear());
        const { error, summary } = useBudgetStore.getState();
        if (error && summary.totalBudget <= 0) {
          throw new Error(error);
        }
      }
      if (runId.current !== currentRun) return;

      const full = buildAssistantAnswer(id, readSnapshot(), t);

      finishAfterThinking(currentRun, () => {
        setAnswer(full);
        setStatus('idle');
      });
    } catch {
      if (runId.current !== currentRun) return;
      setAnswer(t('assistant.answer.error'));
      setStatus('error');
    }
  };

  const open = () => {
    hapticFeedback.selection();
    setVisible(true);
  };

  const close = () => {
    runId.current += 1;
    clearTimers();
    setStatus('idle');
    setQuestionId(null);
    setAnswer('');
    setReport(null);
    setVisible(false);
  };

  const reportHidden =
    hideBalance && questionId === ASSISTANT_REPORT_ID && Boolean(answer);
  const assistantText =
    status === 'waiting'
      ? t('assistant.thinking')
      : reportHidden
        ? t('assistant.answer.hidden')
        : answer || t('assistant.greeting');
  const chips: { id: AssistantChipId; label: string }[] = [
    ...ASSISTANT_QUESTIONS.map((id) => ({
      id,
      label: t(ASSISTANT_QUESTION_KEYS[id]),
    })),
    { id: ASSISTANT_REPORT_ID, label: t(ASSISTANT_REPORT_KEY) },
  ];

  return (
    <>
      {!visible && (
        <View
          pointerEvents="box-none"
          style={[styles.fabLayer, { bottom: tabBarSpace + spacing.xs }]}
        >
          <Pressable
            onPress={open}
            style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t('assistant.open')}
          >
            <MascotFace size={68} />
          </Pressable>
        </View>
      )}

      {visible && (
        <Modal
          visible
          onClose={close}
          title={t('assistant.title')}
          subtitle={t('assistant.subtitle')}
        >
          <Animated.View layout={LAYOUT_TRANSITION} style={styles.assistantRow}>
            <MascotFace size={112} />
            <Animated.View
              layout={LAYOUT_TRANSITION}
              style={styles.assistantBubble}
            >
              <Animated.Text
                key={assistantText}
                entering={FadeIn.duration(200)}
                style={styles.assistantText}
              >
                {assistantText}
              </Animated.Text>
            </Animated.View>
          </Animated.View>

          {questionId === ASSISTANT_REPORT_ID && report && !busy && (
            <Animated.View
              entering={FadeIn.duration(220).delay(80)}
              layout={LAYOUT_TRANSITION}
            >
              <AssistantReportView report={report} hideBalance={hideBalance} />
            </Animated.View>
          )}

          {!busy && (
            <Animated.View
              entering={FadeIn.duration(220).delay(80)}
              exiting={FadeOut.duration(120)}
              layout={LAYOUT_TRANSITION}
              style={styles.chips}
            >
              {chips.map(({ id, label }) => {
                const selected = questionId === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => void ask(id)}
                    style={({ pressed }) => [
                      styles.chip,
                      selected && styles.chipSelected,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </Animated.View>
          )}

          <Text style={styles.credit}>{t('assistant.credit')}</Text>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fabLayer: {
    position: 'absolute',
    right: spacing.base,
  },
  fab: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  assistantBubble: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderBottomLeftRadius: radius.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  assistantText: {
    ...typography.body,
    color: colors.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.base,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  chipText: {
    ...typography.callout,
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.primaryDark,
  },
  credit: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.base,
  },
});
