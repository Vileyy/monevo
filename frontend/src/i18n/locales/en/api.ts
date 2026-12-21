export const api: Record<string, string> = {
  'api.errors.insufficientBalance':
    'This wallet does not have enough money for this transaction.',
  'api.errors.amountTooLarge':
    'That amount is too large. Please enter a smaller value.',
  'api.errors.walletNotFound': 'That wallet no longer exists.',
  'api.errors.categoryNotFound': 'That category no longer exists.',
  'api.errors.transactionNotFound': 'That transaction no longer exists.',
  'api.errors.receiptInvalid':
    'That receipt photo is not valid. Use a JPEG, PNG or WebP image under 5 MB.',
  'api.errors.receiptNotFound': 'This transaction has no receipt photo.',
  'api.errors.reminderNotFound': 'That reminder no longer exists.',
  'api.errors.recurringRuleNotFound': 'That recurring rule no longer exists.',
  'api.errors.budgetNotFound': 'That budget no longer exists.',
  'api.errors.userNotFound': 'That account could not be found.',
  'api.errors.categoryTypeMismatch':
    'This category cannot be used with that transaction type.',
  'api.errors.categoryArchived': 'That category is archived. Pick another one.',
  'api.errors.categoryReassignInvalid':
    'Choose a different category to move the transactions to.',
  'api.errors.categoryInUse':
    'This category is still used by transactions or budgets.',
  'api.errors.systemCategoryLocked':
    'Default categories cannot be renamed or deleted. Archive it instead.',
  'api.errors.noWalletForPayment':
    'Add a wallet before recording this payment.',
  'api.errors.emailAlreadyExists': 'An account with this email already exists.',
};
