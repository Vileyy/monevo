export const transactions: Record<string, string> = {
  // Screen
  'transactions.title': 'Transaction History',
  'transactions.recordsFound': '{count} records found',
  'transactions.searchPlaceholder': 'Search notes...',
  'transactions.filter.all': 'All',
  'transactions.filter.expenses': 'Expenses',
  'transactions.filter.income': 'Income',
  'transactions.summary.totalIncome': 'Total Income',
  'transactions.summary.totalExpense': 'Total Expense',
  'transactions.showingAll': 'Showing all {count} records',
  'transactions.group.today': 'Today',
  'transactions.group.yesterday': 'Yesterday',
  'transactions.sorted.highToLow': 'Sorted: Highest → Lowest',
  'transactions.sorted.lowToHigh': 'Sorted: Lowest → Highest',
  'transactions.other': 'Other',
  'transactions.type.income': 'Income',
  'transactions.type.expense': 'Expense',

  // Empty state
  'transactions.empty.title': 'No Transactions Found',
  'transactions.empty.description':
    "Try adjusting your search query, sorting, or filters to find what you're looking for.",
  'transactions.empty.resetFilters': 'Reset Filters',
  'transactions.empty.addTransaction': 'Add Transaction',

  // Filters & sorting
  'transactions.sort.latest': 'Latest',
  'transactions.sort.highToLow': 'High → Low',
  'transactions.sort.lowToHigh': 'Low → High',
  'transactions.sort.allAccounts': 'All accounts',

  // Shared labels
  'transactions.label.category': 'Category',
  'transactions.label.account': 'Account',
  'transactions.label.note': 'Note',
  'transactions.label.dateTime': 'Date & Time',
  'transactions.label.addTo': 'Add to',
  'transactions.label.recordFrom': 'Record from',
  'transactions.action.proceed': 'Proceed',

  // Row item
  'transactions.item.todayAt': 'Today · {time}',
  'transactions.item.a11y': '{category}, {note}, {amount}',

  // Detail modal
  'transactions.detail.title': 'Transaction Details',
  'transactions.detail.dateAt': '{date} at {time}',
  'transactions.detail.deleteTitle': 'Delete Transaction',
  'transactions.detail.deleteMessage':
    'Are you sure you want to delete this record? Your wallet balance will be adjusted accordingly.',
  'transactions.detail.deleteButton': 'Delete Transaction',
  'transactions.detail.receiptLabel': 'Receipt',
  'transactions.detail.receiptA11y': 'View receipt photo',
  'transactions.detail.receiptClose': 'Close receipt photo',

  // Add screen
  'transactions.add.title': 'Add Transaction',
  'transactions.add.selectCategory': 'Select Category',
  'transactions.add.wallet': 'Wallet',
  'transactions.add.selectWallet': 'Select Wallet',
  'transactions.add.addTo': 'Add To',
  'transactions.add.recordFrom': 'Record From',
  'transactions.add.noteLabel': 'Note (Optional)',
  'transactions.add.notePlaceholder': 'e.g. Lunch with team, Groceries...',
  'transactions.add.save': 'Save Transaction',
  'transactions.add.thisCategory': 'this category',
  'transactions.add.a11yCategory': 'Category: {name}',
  'transactions.add.a11yWallet': 'Wallet: {name}',
  'transactions.add.receiptLabel': 'Receipt photo (optional)',
  'transactions.add.receiptAdd': 'Add receipt photo',
  'transactions.add.receiptSourceTitle': 'Add receipt photo',
  'transactions.add.receiptCamera': 'Take a photo',
  'transactions.add.receiptLibrary': 'Choose from library',
  'transactions.add.receiptChange': 'Change photo',
  'transactions.add.receiptRemove': 'Remove photo',
  'transactions.add.receiptSelected': 'Receipt photo attached',
  'transactions.add.receiptTooLargeTitle': 'Photo too large',
  'transactions.add.receiptTooLargeMessage':
    'Please choose a receipt photo smaller than 5 MB.',
  'transactions.add.receiptPermissionTitle': 'Permission needed',
  'transactions.add.receiptPermissionCamera':
    'Monevo needs camera access to photograph your receipt. You can turn it on in your phone settings.',
  'transactions.add.receiptPermissionLibrary':
    'Monevo needs photo library access to attach your receipt. You can turn it on in your phone settings.',
  'transactions.add.receiptFailedTitle': 'Transaction saved',
  'transactions.add.receiptFailedMessage':
    'The receipt photo could not be uploaded. You can add it again later.',

  // Note dictation
  'transactions.dictation.start': 'Dictate the note',
  'transactions.dictation.stop': 'Stop dictating',
  'transactions.dictation.errorTitle': 'Could not dictate',
  'transactions.dictation.permissionDenied':
    'Monevo needs microphone access to hear you. You can turn it back on in your phone settings.',
  'transactions.dictation.error.noSpeech':
    'Nothing was picked up. Try speaking closer to the microphone.',
  'transactions.dictation.error.network':
    'Speech recognition needs a connection. Check Wi-Fi or mobile data and try again.',
  'transactions.dictation.error.language':
    'This phone cannot recognise the selected language yet. Download its language pack in settings.',
  'transactions.dictation.error.service':
    'No speech recognition service on this device. You can still type the note.',
  'transactions.dictation.error.generic':
    'Speech was not recognised. Try again or type the note.',

  // Quick add modal
  'transactions.quick.newCategoryTitle': 'New Category',
  'transactions.quick.newCategorySubtitle':
    'Create a custom spending or income category',
  'transactions.quick.incomeTitle': 'Add income',
  'transactions.quick.expenseTitle': 'Add expense',
  'transactions.quick.subtitle': 'Saved to your records instantly',
  'transactions.quick.moneyIn': 'Money in',
  'transactions.quick.moneyOut': 'Money out',
  'transactions.quick.noAccountTitle': 'No account yet',
  'transactions.quick.noAccountMessage':
    'Open the full form to set up your account first.',
  'transactions.quick.openFullForm': 'Open full form',
  'transactions.quick.noCategoryHint':
    'No category yet. Tap New to name one and pick its icon.',
  'transactions.quick.a11yNewCategory': 'New category',
  'transactions.quick.new': 'New',
  'transactions.quick.noteLabel': 'Note (optional)',
  'transactions.quick.notePlaceholderIncome':
    'e.g. October salary, Freelance project',
  'transactions.quick.notePlaceholderExpense':
    'e.g. Lunch with team, Taxi ride',
  'transactions.quick.missingDetailsTitle': 'Missing Details',
  'transactions.quick.missingDetailsMessage':
    'Select an account and category before saving.',
  'transactions.quick.proceedConfirm':
    '{message}\n\nDo you still want to proceed?',
  'transactions.quick.moreDetails': 'Add a date or more details',

  // Errors & alerts
  'transactions.error.title': 'Error',
  'transactions.error.save': 'Could not save transaction.',
  'transactions.error.delete': 'Could not delete transaction.',
  'transactions.error.invalidAmountTitle': 'Invalid Amount',
  'transactions.error.amountPositive': 'Please enter an amount greater than 0.',
  'transactions.error.noWalletTitle': 'No Wallet Selected',
  'transactions.error.noWalletMessage':
    'Please select a wallet or wait a moment for the default wallet to initialize.',
  'transactions.error.noCategoryTitle': 'No Category Selected',
  'transactions.error.noCategoryMessage':
    'Please select a category for this transaction.',
  'transactions.error.insufficientTitle': 'Not Enough Balance',
  'transactions.error.budgetTitle': 'Budget Limit Exceeded',
  'transactions.error.budgetMessage':
    'This expense will exceed your monthly budget for "{name}" by {amount}.\n\nDo you still want to proceed?',

  // Accessibility labels
  'transactions.a11y.addTransaction': 'Add transaction',
  'transactions.a11y.filterByAccount': 'Filter by account',
  'transactions.a11y.sortTransactions': 'Sort transactions',
  'transactions.a11y.closeMenu': 'Close menu',
  'transactions.item.pendingSync': 'Syncing',
};
