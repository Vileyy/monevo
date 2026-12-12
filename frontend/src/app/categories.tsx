import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { Button, CategoryIcon, Header, Modal } from '@/components/ui';
import { apiErrorMessage } from '@/lib/api-error';
import { hapticFeedback } from '@/lib/haptics';
import { useConfirm } from '@/hooks/use-confirm';
import { Category, useCategoryStore } from '@/store/category.store';
import { CategoryModal } from '@/features/categories/components/CategoryModal';
import {
  categoryUsageFromError,
  groupCategories,
  reassignTargets,
} from '@/features/categories/utils/category-deletion';
import { useTranslation } from '@/i18n';

export default function CategoriesScreen() {
  const { t } = useTranslation();
  const { confirm, confirmDialog } = useConfirm();
  const {
    categories,
    isLoading,
    fetchCategories,
    archiveCategory,
    deleteCategory,
  } = useCategoryStore();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [reassignSource, setReassignSource] = useState<Category | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    void fetchCategories(true);
  }, [fetchCategories]);

  const { active, archived } = useMemo(
    () => groupCategories(categories),
    [categories],
  );

  const openCreate = useCallback(() => {
    hapticFeedback.light();
    setEditing(null);
    setShowForm(true);
  }, []);

  const openEdit = useCallback((category: Category) => {
    hapticFeedback.light();
    setEditing(category);
    setShowForm(true);
  }, []);

  const handleDelete = useCallback(
    (category: Category) => {
      void confirm({
        title: t('categories.deleteTitle', { name: category.name }),
        message: t('categories.deleteMessage'),
        confirmLabel: t('categories.deleteConfirm'),
        cancelLabel: t('common.cancel'),
        destructive: true,
        icon: 'trash-outline',
        onConfirm: async () => {
          hapticFeedback.warning();
          try {
            await deleteCategory(category.id);
          } catch (error) {
            if (categoryUsageFromError(error)) {
              // Rows still belong to it: ask where they should live instead.
              setReassignSource(category);
              return;
            }
            throw error;
          }
        },
        onError: (error) => {
          Alert.alert(
            t('categories.errorTitle'),
            apiErrorMessage(error, t('categories.deleteError')),
          );
        },
      });
    },
    [confirm, deleteCategory, t],
  );

  const handleArchive = useCallback(
    (category: Category) => {
      const next = !category.isArchived;
      void confirm({
        title: t(
          next ? 'categories.archiveTitle' : 'categories.unarchiveTitle',
          { name: category.name },
        ),
        message: t(
          next ? 'categories.archiveMessage' : 'categories.unarchiveMessage',
        ),
        confirmLabel: t(
          next ? 'categories.archiveConfirm' : 'categories.unarchiveConfirm',
        ),
        cancelLabel: t('common.cancel'),
        icon: next ? 'eye-off-outline' : 'eye-outline',
        onConfirm: async () => {
          await archiveCategory(category.id, next);
        },
        onError: (error) => {
          Alert.alert(
            t('categories.errorTitle'),
            apiErrorMessage(error, t('categories.archiveError')),
          );
        },
      });
    },
    [archiveCategory, confirm, t],
  );

  const handleReassign = useCallback(
    async (target: Category) => {
      const source = reassignSource;
      if (!source) return;

      setIsWorking(true);
      try {
        await deleteCategory(source.id, target.id);
        setReassignSource(null);
        hapticFeedback.success();
      } catch (error) {
        Alert.alert(
          t('categories.errorTitle'),
          apiErrorMessage(error, t('categories.deleteError')),
        );
      } finally {
        setIsWorking(false);
      }
    },
    [deleteCategory, reassignSource, t],
  );

  const renderRow = (category: Category) => (
    <View key={category.id} style={styles.row}>
      <CategoryIcon
        type={category.type === 'INCOME' ? 'INCOME' : 'EXPENSE'}
        icon={category.icon}
        size="md"
      />
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>
          {category.name}
        </Text>
        <View style={styles.badgeRow}>
          <Text style={styles.rowType}>
            {t(
              category.type === 'INCOME'
                ? 'categories.income'
                : 'categories.expense',
            )}
          </Text>
          {category.isSystem && (
            <View style={[styles.badge, styles.systemBadge]}>
              <Text style={styles.systemBadgeText}>
                {t('categories.systemBadge')}
              </Text>
            </View>
          )}
          {category.isArchived && (
            <View style={[styles.badge, styles.archivedBadge]}>
              <Text style={styles.archivedBadgeText}>
                {t('categories.archivedBadge')}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        {!category.isSystem && (
          <Pressable
            onPress={() => openEdit(category)}
            hitSlop={8}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={t('categories.a11yEdit', {
              name: category.name,
            })}
          >
            <Ionicons name="pencil-outline" size={18} color={colors.info} />
          </Pressable>
        )}
        <Pressable
          onPress={() => handleArchive(category)}
          hitSlop={8}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={t(
            category.isArchived
              ? 'categories.a11yUnarchive'
              : 'categories.a11yArchive',
            { name: category.name },
          )}
        >
          <Ionicons
            name={category.isArchived ? 'eye-outline' : 'eye-off-outline'}
            size={19}
            color={colors.warning}
          />
        </Pressable>
        {!category.isSystem && (
          <Pressable
            onPress={() => handleDelete(category)}
            hitSlop={8}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={t('categories.a11yDelete', {
              name: category.name,
            })}
          >
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </Pressable>
        )}
      </View>
    </View>
  );

  const targets = reassignSource
    ? reassignTargets(categories, reassignSource)
    : [];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title={t('categories.manageTitle')}
        subtitle={t('categories.manageSubtitle')}
        showBack
        rightAction={
          <Pressable
            onPress={openCreate}
            hitSlop={8}
            style={styles.addButton}
            accessibilityRole="button"
            accessibilityLabel={t('categories.addNewA11y')}
          >
            <Ionicons name="add" size={22} color={colors.textInverse} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>{t('categories.activeSection')}</Text>
        <View style={styles.card}>
          {active.length === 0 ? (
            <Text style={styles.emptyText}>{t('categories.emptyActive')}</Text>
          ) : (
            active.map(renderRow)
          )}
        </View>

        {archived.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>
              {t('categories.archivedSection')}
            </Text>
            <View style={styles.card}>{archived.map(renderRow)}</View>
          </>
        )}

        {isLoading && active.length === 0 && (
          <Text style={styles.emptyText}>{t('common.loading')}</Text>
        )}
      </ScrollView>

      <CategoryModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        editing={editing}
      />

      <Modal
        visible={Boolean(reassignSource)}
        onClose={() => {
          if (!isWorking) setReassignSource(null);
        }}
        title={t('categories.reassignTitle')}
        subtitle={t('categories.reassignMessage', {
          name: reassignSource?.name ?? '',
        })}
      >
        <View style={styles.reassignList}>
          {targets.length === 0 ? (
            <Text style={styles.emptyText}>
              {t('categories.reassignEmpty')}
            </Text>
          ) : (
            targets.map((target) => (
              <Pressable
                key={target.id}
                onPress={() => void handleReassign(target)}
                disabled={isWorking}
                style={({ pressed }) => [
                  styles.reassignRow,
                  pressed && styles.reassignRowPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('categories.reassignA11y', {
                  name: target.name,
                })}
              >
                <CategoryIcon
                  type={target.type === 'INCOME' ? 'INCOME' : 'EXPENSE'}
                  icon={target.icon}
                  size="sm"
                />
                <Text style={styles.reassignName}>{target.name}</Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </Pressable>
            ))
          )}
        </View>
        <Button
          title={t('categories.reassignArchive')}
          variant="secondary"
          onPress={() => {
            const source = reassignSource;
            setReassignSource(null);
            if (source) handleArchive(source);
          }}
          style={styles.reassignArchiveButton}
        />
      </Modal>

      {confirmDialog}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.huge,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  rowText: { flex: 1, gap: 2 },
  rowName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowType: { ...typography.caption, color: colors.textMuted },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  systemBadge: { backgroundColor: colors.surfaceSecondary },
  systemBadgeText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  archivedBadge: { backgroundColor: colors.warningBg },
  archivedBadgeText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.warning,
    fontWeight: '600',
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconButton: { padding: 6, borderRadius: radius.full },
  emptyText: {
    ...typography.body,
    color: colors.textMuted,
    padding: spacing.base,
    textAlign: 'center',
  },
  reassignList: { gap: spacing.xs },
  reassignRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  reassignRowPressed: { backgroundColor: colors.surfaceSecondary },
  reassignName: { ...typography.body, color: colors.text, flex: 1 },
  reassignArchiveButton: { marginTop: spacing.base },
});
