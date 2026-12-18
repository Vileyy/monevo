import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useWalletStore } from '@/store/wallet.store';
import { Category, useCategoryStore } from '@/store/category.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useBudgetStore } from '@/store/budget.store';
import { useSettingsStore } from '@/store/settings.store';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { formatCurrency, parseVndInput } from '@/lib/format';
import { displayBalance } from '@/lib/balance-visibility';
import { apiErrorMessage } from '@/lib/api-error';
import {
  amountLimitMessage,
  insufficientFundsMessage,
} from '@/lib/wallet-balance';
import { captureEvent } from '@/lib/analytics';
import { hapticFeedback } from '@/lib/haptics';
import { calculateBudgetWarning } from '@/lib/budget-warning';
import {
  Button,
  CategoryIcon,
  CurrencyInput,
  Header,
  Input,
  WalletIcon,
} from '@/components/ui';
import { useTranslation } from '@/i18n';
import { useNoteDictation } from '@/hooks/use-note-dictation';
import { CategorySelectorModal } from '@/features/categories/components/CategorySelectorModal';
import { WalletSelectorModal } from '@/features/wallets/components/WalletSelectorModal';
import { BudgetWarningBanner } from '@/features/budgets/components/BudgetWarningBanner';
import {
  resolveCategoryId,
  selectCreatedCategory,
} from '@/features/transactions/utils/quick-transaction';
import {
  buildReceiptUploadFile,
  isReceiptTooLarge,
  type PickedReceipt,
} from '@/features/transactions/utils/receipt-image';

export default function AddTransactionScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const hideBalance = useSettingsStore((state) => state.hideBalance);
  const {
    wallets,
    hasFetched: walletsFetched,
    fetchWallets,
    createWallet,
  } = useWalletStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { createTransaction, fetchTransactions, attachReceipt } =
    useTransactionStore();
  const { budgets, fetchBudgets } = useBudgetStore();

  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [walletId, setWalletId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [showCategorySelector, setShowCategorySelector] = useState(false);
  const [showWalletSelector, setShowWalletSelector] = useState(false);
  const [receipt, setReceipt] = useState<PickedReceipt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const didSeed = useRef(false);
  const scrollRef = useRef<ScrollView>(null);
  const noteFocusedRef = useRef(false);

  const {
    isListening,
    isSupported: dictationSupported,
    toggle: toggleDictation,
    stop: stopDictation,
    handleChangeText: handleNoteChange,
  } = useNoteDictation({
    value: note,
    onChangeText: setNote,
    onError: (message) => {
      Alert.alert(t('transactions.dictation.errorTitle'), message);
    },
  });

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (noteFocusedRef.current) {
        scrollRef.current?.scrollToEnd({ animated: true });
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    fetchWallets();
    fetchCategories();
    fetchBudgets();
  }, [fetchWallets, fetchCategories, fetchBudgets]);

  // A fresh account still needs somewhere to put money; categories are user-made.
  useEffect(() => {
    if (didSeed.current || !walletsFetched || wallets.length > 0) return;

    didSeed.current = true;
    void createWallet(t('wallets.defaultCashName'), 'CASH', 0).catch(() => {
      didSeed.current = false;
    });
  }, [createWallet, wallets.length, walletsFetched, t]);

  const selectedWalletId =
    walletId && wallets.some((w) => w.id === walletId)
      ? walletId
      : (wallets[0]?.id ?? null);

  const selectedWallet = useMemo(() => {
    return wallets.find((w) => w.id === selectedWalletId) || wallets[0] || null;
  }, [wallets, selectedWalletId]);

  const selectedCategoryId = resolveCategoryId(categories, categoryId, type);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId],
  );

  const selectedCategoryName = useMemo(() => {
    return selectedCategory
      ? selectedCategory.name
      : t('transactions.add.selectCategory');
  }, [selectedCategory, t]);

  const matchingBudget = useMemo(() => {
    if (type !== 'EXPENSE' || !selectedCategoryId) return undefined;
    return budgets.find((b) => b.categoryId === selectedCategoryId);
  }, [type, selectedCategoryId, budgets]);

  const parsedAmount = useMemo(() => parseVndInput(amount) || 0, [amount]);

  const budgetWarning = useMemo(() => {
    if (type !== 'EXPENSE' || !matchingBudget) return null;
    return calculateBudgetWarning(matchingBudget, parsedAmount);
  }, [type, matchingBudget, parsedAmount]);

  const handleSelectCategoryFromModal = (cat: Category) => {
    const selection = selectCreatedCategory(cat);
    setCategoryId(selection.categoryId);
    setType(selection.type);
  };

  const handleSelectWalletFromModal = (id: string | null) => {
    if (id) {
      setWalletId(id);
    }
  };

  const acceptReceipt = (asset: ImagePicker.ImagePickerAsset) => {
    if (isReceiptTooLarge(asset)) {
      hapticFeedback.warning();
      Alert.alert(
        t('transactions.add.receiptTooLargeTitle'),
        t('transactions.add.receiptTooLargeMessage'),
      );
      return;
    }
    hapticFeedback.light();
    setReceipt({
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      fileSize: asset.fileSize,
    });
  };

  const pickReceiptFromCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        t('transactions.add.receiptPermissionTitle'),
        t('transactions.add.receiptPermissionCamera'),
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) acceptReceipt(result.assets[0]);
  };

  const pickReceiptFromLibrary = async () => {
    // Android's system photo picker needs no storage permission; asking for
    // one would fail on devices where we intentionally block that permission.
    if (Platform.OS === 'ios') {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('transactions.add.receiptPermissionTitle'),
          t('transactions.add.receiptPermissionLibrary'),
        );
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) acceptReceipt(result.assets[0]);
  };

  const openReceiptChooser = () => {
    hapticFeedback.light();
    Alert.alert(t('transactions.add.receiptSourceTitle'), undefined, [
      {
        text: t('transactions.add.receiptCamera'),
        onPress: () => void pickReceiptFromCamera(),
      },
      {
        text: t('transactions.add.receiptLibrary'),
        onPress: () => void pickReceiptFromLibrary(),
      },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  };

  const executeSave = async (amountToSave: number) => {
    stopDictation();
    setIsSubmitting(true);
    try {
      const created = await createTransaction({
        amount: amountToSave,
        type,
        note: note.trim() || undefined,
        walletId: selectedWalletId!,
        categoryId: selectedCategoryId!,
      });

      let receiptFailed = false;
      if (receipt) {
        if (created.pending) {
          // Offline queue stores only the fields; tell the user the photo wasn't kept.
          receiptFailed = true;
        } else {
          try {
            await attachReceipt(created.id, buildReceiptUploadFile(receipt));
          } catch {
            receiptFailed = true;
          }
        }
      }

      hapticFeedback.success();
      captureEvent('transaction_created', {
        type,
        category: selectedCategory?.name ?? null,
        has_note: note.trim().length > 0,
        has_receipt: Boolean(receipt),
      });
      await Promise.all([fetchWallets(), fetchTransactions(), fetchBudgets()]);
      if (receiptFailed) {
        Alert.alert(
          t('transactions.add.receiptFailedTitle'),
          t('transactions.add.receiptFailedMessage'),
        );
      }
      router.back();
    } catch (error) {
      hapticFeedback.error();
      Alert.alert(
        t('transactions.error.title'),
        apiErrorMessage(error, t('transactions.error.save')),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSave = async () => {
    const validAmount = parseVndInput(amount);
    if (!validAmount || validAmount <= 0) {
      hapticFeedback.warning();
      Alert.alert(
        t('transactions.error.invalidAmountTitle'),
        t('transactions.error.amountPositive'),
      );
      return;
    }

    const limitError = amountLimitMessage(validAmount);
    if (limitError) {
      hapticFeedback.warning();
      Alert.alert(t('transactions.error.invalidAmountTitle'), limitError);
      return;
    }

    if (!selectedWalletId) {
      hapticFeedback.warning();
      Alert.alert(
        t('transactions.error.noWalletTitle'),
        t('transactions.error.noWalletMessage'),
      );
      return;
    }

    if (!selectedCategoryId || selectedCategory?.type !== type) {
      hapticFeedback.warning();
      Alert.alert(
        t('transactions.error.noCategoryTitle'),
        t('transactions.error.noCategoryMessage'),
      );
      return;
    }

    const fundsError = insufficientFundsMessage(
      selectedWallet,
      validAmount,
      type,
    );
    if (fundsError) {
      hapticFeedback.warning();
      Alert.alert(t('transactions.error.insufficientTitle'), fundsError);
      return;
    }

    // Budget overspending warning check
    if (type === 'EXPENSE' && budgetWarning?.status === 'EXCEEDED') {
      hapticFeedback.warning();
      const catDisplayName = selectedCategory
        ? selectedCategory.name
        : t('transactions.add.thisCategory');
      Alert.alert(
        t('transactions.error.budgetTitle'),
        t('transactions.error.budgetMessage', {
          name: catDisplayName,
          amount: formatCurrency(budgetWarning.overAmount),
        }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('transactions.action.proceed'),
            style: 'destructive',
            onPress: () => {
              void executeSave(validAmount);
            },
          },
        ],
      );
      return;
    }

    await executeSave(validAmount);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={t('transactions.add.title')}
        showBack
        onBack={() => {
          hapticFeedback.light();
          router.back();
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. Hero Amount Keypad Input */}
          <View style={styles.amountSection}>
            <CurrencyInput
              value={amount}
              onChangeText={setAmount}
              type={type}
              autoFocus
            />
          </View>

          {/* 2. Budget Warning Banner */}
          {type === 'EXPENSE' &&
            budgetWarning &&
            budgetWarning.status !== 'NONE' && (
              <View style={styles.budgetBannerSection}>
                <BudgetWarningBanner
                  warning={budgetWarning}
                  categoryName={selectedCategory?.name}
                />
              </View>
            )}

          {/* 3. Form Selection Card (Category & Account Rows) */}
          <View style={styles.formCard}>
            {/* Category Row */}
            <Pressable
              onPress={() => {
                hapticFeedback.light();
                setShowCategorySelector(true);
              }}
              style={({ pressed }) => [
                styles.formRow,
                pressed && styles.formRowPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('transactions.add.a11yCategory', {
                name: selectedCategoryName,
              })}
            >
              <View style={styles.rowLeft}>
                <CategoryIcon
                  type={type}
                  icon={selectedCategory?.icon}
                  size="md"
                />
                <View style={styles.rowTextCol}>
                  <Text style={styles.rowLabel}>
                    {t('transactions.label.category')}
                  </Text>
                  <Text style={styles.rowValue} numberOfLines={1}>
                    {selectedCategoryName}
                  </Text>
                </View>
              </View>

              <View style={styles.rowRight}>
                <View
                  style={[
                    styles.typeBadge,
                    type === 'INCOME'
                      ? styles.typeBadgeIncome
                      : styles.typeBadgeExpense,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBadgeText,
                      type === 'INCOME'
                        ? styles.typeBadgeTextIncome
                        : styles.typeBadgeTextExpense,
                    ]}
                  >
                    {type === 'INCOME'
                      ? t('transactions.type.income')
                      : t('transactions.type.expense')}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </View>
            </Pressable>

            <View style={styles.divider} />

            {/* Wallet Row */}
            <Pressable
              onPress={() => {
                hapticFeedback.light();
                setShowWalletSelector(true);
              }}
              style={({ pressed }) => [
                styles.formRow,
                pressed && styles.formRowPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('transactions.add.a11yWallet', {
                name: selectedWallet?.name || t('transactions.add.wallet'),
              })}
            >
              <View style={styles.rowLeft}>
                <WalletIcon type={selectedWallet?.type ?? 'CASH'} size="sm" />
                <View style={styles.rowTextCol}>
                  <Text style={styles.rowLabel}>
                    {type === 'INCOME'
                      ? t('transactions.add.addTo')
                      : t('transactions.add.recordFrom')}
                  </Text>
                  <Text style={styles.rowValue} numberOfLines={1}>
                    {selectedWallet?.name || t('transactions.add.selectWallet')}
                  </Text>
                </View>
              </View>

              <View style={styles.rowRight}>
                <Text style={styles.walletBalanceText}>
                  {displayBalance(hideBalance, selectedWallet?.balance || 0)}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </View>
            </Pressable>
          </View>

          {/* 4. Note Input */}
          <View style={styles.noteSection}>
            <Input
              label={t('transactions.add.noteLabel')}
              placeholder={t('transactions.add.notePlaceholder')}
              value={note}
              onChangeText={handleNoteChange}
              onFocus={() => {
                noteFocusedRef.current = true;
              }}
              onBlur={() => {
                noteFocusedRef.current = false;
              }}
              leftIcon={
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={20}
                  color={colors.primary}
                />
              }
              rightIcon={
                dictationSupported ? (
                  <Pressable
                    onPress={toggleDictation}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isListening
                        ? t('transactions.dictation.stop')
                        : t('transactions.dictation.start')
                    }
                    style={styles.micButton}
                  >
                    <Ionicons
                      name={isListening ? 'mic' : 'mic-outline'}
                      size={20}
                      color={isListening ? colors.danger : colors.textMuted}
                    />
                  </Pressable>
                ) : undefined
              }
            />
          </View>

          {/* 5. Optional Receipt Photo */}
          <View style={styles.receiptSection}>
            <Text style={styles.receiptLabel}>
              {t('transactions.add.receiptLabel')}
            </Text>
            {receipt ? (
              <View style={styles.receiptCard}>
                <Image
                  source={{ uri: receipt.uri }}
                  style={styles.receiptThumb}
                  contentFit="cover"
                  transition={150}
                />
                <View style={styles.receiptInfo}>
                  <Text style={styles.receiptStatus} numberOfLines={1}>
                    {t('transactions.add.receiptSelected')}
                  </Text>
                  <View style={styles.receiptActions}>
                    <Pressable
                      onPress={openReceiptChooser}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t('transactions.add.receiptChange')}
                    >
                      <Text style={styles.receiptActionText}>
                        {t('transactions.add.receiptChange')}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        hapticFeedback.light();
                        setReceipt(null);
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t('transactions.add.receiptRemove')}
                    >
                      <Text style={styles.receiptRemoveText}>
                        {t('transactions.add.receiptRemove')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={openReceiptChooser}
                style={({ pressed }) => [
                  styles.receiptPicker,
                  pressed && styles.formRowPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={t('transactions.add.receiptAdd')}
              >
                <Ionicons
                  name="camera-outline"
                  size={22}
                  color={colors.primary}
                />
                <Text style={styles.receiptPickerText}>
                  {t('transactions.add.receiptAdd')}
                </Text>
              </Pressable>
            )}
          </View>

          {/* 6. Save Button */}
          <Button
            title={t('transactions.add.save')}
            onPress={handleSave}
            isLoading={isSubmitting}
            size="lg"
            style={styles.saveBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Selector Bottom Sheet Modal */}
      <CategorySelectorModal
        visible={showCategorySelector}
        onClose={() => setShowCategorySelector(false)}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={handleSelectCategoryFromModal}
        initialType={type}
      />

      {/* Account / Wallet Selector Bottom Sheet Modal */}
      <WalletSelectorModal
        visible={showWalletSelector}
        onClose={() => setShowWalletSelector(false)}
        wallets={wallets}
        selectedWalletId={selectedWalletId}
        onSelectWallet={handleSelectWalletFromModal}
        allowAllAccounts={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.huge,
  },
  amountSection: {
    marginBottom: spacing.base,
  },
  budgetBannerSection: {
    marginBottom: spacing.base,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.base,
    ...shadows.sm,
    overflow: 'hidden',
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    backgroundColor: colors.surface,
  },
  formRowPressed: {
    backgroundColor: colors.surfaceSecondary,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  rowTextCol: {
    marginLeft: spacing.md,
    flex: 1,
  },
  rowLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 12,
  },
  rowValue: {
    ...typography.subhead,
    color: colors.text,
    fontWeight: '700',
    marginTop: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: spacing.base + 40,
  },
  typeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  typeBadgeExpense: {
    backgroundColor: colors.expenseBg,
  },
  typeBadgeIncome: {
    backgroundColor: colors.incomeBg,
  },
  typeBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  typeBadgeTextExpense: {
    color: colors.expense,
  },
  typeBadgeTextIncome: {
    color: colors.income,
  },
  walletBalanceText: {
    ...typography.subhead,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  noteSection: {
    marginBottom: spacing.base,
  },
  receiptSection: {
    marginBottom: spacing.base,
  },
  receiptLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  receiptPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 56,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  receiptPickerText: {
    ...typography.subhead,
    color: colors.text,
    fontWeight: '600',
  },
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  receiptThumb: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
  },
  receiptInfo: {
    flex: 1,
  },
  receiptStatus: {
    ...typography.subhead,
    color: colors.text,
    fontWeight: '600',
  },
  receiptActions: {
    flexDirection: 'row',
    gap: spacing.base,
    marginTop: spacing.xs,
  },
  receiptActionText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  receiptRemoveText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '700',
  },
  micButton: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtn: {
    marginTop: spacing.xs,
  },
});
