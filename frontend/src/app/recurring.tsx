import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '@/theme';
import { EmptyState, Header } from '@/components/ui';
import { useRecurringStore } from '@/store/recurring.store';
import { RecurringRuleCard } from '@/features/recurring/components/RecurringRuleCard';
import { RecurringRuleModal } from '@/features/recurring/components/RecurringRuleModal';
import { useConfirm } from '@/hooks/use-confirm';
import { hapticFeedback } from '@/lib/haptics';
import { apiErrorMessage } from '@/lib/api-error';
import { useTranslation } from '@/i18n';
import type { RecurringRule } from '@/types/api';
import { recurringRuleTitle } from '@/features/recurring/utils/schedule';

export default function RecurringScreen() {
  const { t } = useTranslation();
  const { confirm, confirmDialog } = useConfirm();
  const {
    rules,
    isLoading,
    hasFetched,
    error,
    fetchRules,
    updateRule,
    deleteRule,
  } = useRecurringStore();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<RecurringRule | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void fetchRules();
  }, [fetchRules]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchRules();
    } finally {
      setRefreshing(false);
    }
  }, [fetchRules]);

  const openCreate = useCallback(() => {
    hapticFeedback.light();
    setEditing(null);
    setShowForm(true);
  }, []);

  const openEdit = useCallback((rule: RecurringRule) => {
    setEditing(rule);
    setShowForm(true);
  }, []);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditing(null);
  }, []);

  const handleToggle = useCallback(
    async (rule: RecurringRule) => {
      if (busyId) return;
      setBusyId(rule.id);
      try {
        await updateRule(rule.id, { isActive: !rule.isActive });
      } catch (err: unknown) {
        hapticFeedback.error();
        Alert.alert(
          t('common.error'),
          apiErrorMessage(err, t('recurring.toggleError')),
        );
      } finally {
        setBusyId(null);
      }
    },
    [busyId, t, updateRule],
  );

  const handleDelete = useCallback(
    (rule: RecurringRule) => {
      const title = recurringRuleTitle(rule, t);
      void confirm({
        title: t('recurring.deleteTitle'),
        message: t('recurring.deleteMessage', { title }),
        confirmLabel: t('common.delete'),
        cancelLabel: t('common.cancel'),
        destructive: true,
        icon: 'trash-outline',
        onConfirm: async () => {
          await deleteRule(rule.id);
        },
        onError: (err: unknown) => {
          hapticFeedback.error();
          Alert.alert(
            t('common.error'),
            apiErrorMessage(err, t('recurring.deleteError')),
          );
        },
      });
    },
    [confirm, deleteRule, t],
  );

  const active = rules.filter((rule) => rule.isActive);
  const paused = rules.filter((rule) => !rule.isActive);
  const showLoading = !hasFetched || (isLoading && rules.length === 0);
  const showError =
    hasFetched && !isLoading && Boolean(error) && rules.length === 0;
  const showEmpty = hasFetched && !isLoading && !error && rules.length === 0;

  const renderRule = (rule: RecurringRule) => (
    <RecurringRuleCard
      key={rule.id}
      rule={rule}
      busy={busyId === rule.id}
      onEdit={openEdit}
      onToggle={(item) => void handleToggle(item)}
      onDelete={handleDelete}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title={t('recurring.title')}
        subtitle={t('recurring.subtitle')}
        showBack
        rightAction={
          <Pressable
            onPress={openCreate}
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.addButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('recurring.addA11y')}
          >
            <Ionicons name="add" size={24} color={colors.textInverse} />
          </Pressable>
        }
      />

      {showLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t('recurring.loading')}</Text>
        </View>
      ) : showError ? (
        <View style={styles.stateWrapper}>
          <EmptyState
            icon="cloud-offline-outline"
            title={t('recurring.loadErrorTitle')}
            description={error ?? t('recurring.loadError')}
            actionTitle={t('common.retry')}
            onAction={() => void fetchRules()}
          />
        </View>
      ) : showEmpty ? (
        <View style={styles.stateWrapper}>
          <EmptyState
            icon="repeat-outline"
            title={t('recurring.emptyTitle')}
            description={t('recurring.emptyDescription')}
            actionTitle={t('recurring.emptyAction')}
            onAction={openCreate}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void onRefresh()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons
                name="warning-outline"
                size={18}
                color={colors.warning}
              />
              <Text style={styles.errorBannerText}>
                {t('recurring.refreshError')}
              </Text>
              <Pressable
                onPress={() => void fetchRules()}
                style={styles.retryButton}
                accessibilityRole="button"
                accessibilityLabel={t('common.retry')}
              >
                <Text style={styles.retryText}>{t('common.retry')}</Text>
              </Pressable>
            </View>
          ) : null}

          {active.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>
                {t('recurring.activeSection')}
              </Text>
              {active.map(renderRule)}
            </>
          )}

          {paused.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>
                {t('recurring.pausedSection')}
              </Text>
              {paused.map(renderRule)}
            </>
          )}
        </ScrollView>
      )}

      <RecurringRuleModal
        visible={showForm}
        rule={editing}
        onClose={closeForm}
      />

      {confirmDialog}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xs,
    paddingBottom: spacing.huge,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonPressed: {
    opacity: 0.85,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  loadingText: {
    ...typography.callout,
    color: colors.textSecondary,
  },
  stateWrapper: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningBg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    ...typography.footnote,
    color: colors.text,
    flex: 1,
  },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  retryText: {
    ...typography.footnote,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  sectionLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.base,
    marginBottom: spacing.sm,
  },
});
