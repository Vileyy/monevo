export const bankSync: Record<string, string> = {
  'bankSync.title': 'Bank Notification Sync',
  'bankSync.subtitle':
    'Automatically detect income and expenses from transfers and incoming payments',
  'bankSync.autoDetect': 'Auto-detect',
  'bankSync.autoDetectSubtitle':
    'Read balance changes from bank app notifications',
  'bankSync.autoSave': 'Auto-save to wallet',
  'bankSync.autoSaveSubtitle':
    'Apply amounts instantly without opening the app to confirm',
  'bankSync.settingsTitle': 'System Settings',
  'bankSync.settingsMessage':
    'Please open device Settings > Apps > Special access > Notification access and allow Monevo.',
  'bankSync.permissionA11y': 'Open Android notification access settings',
  'bankSync.permissionTitle': 'Android Notification Access',
  'bankSync.permissionSubtitle': 'Processed 100% on device, fully private',
  'bankSync.permissionEnabled': 'Enabled',
  'bankSync.permissionOpenSettings': 'Settings',
  'bankSync.supportedBanks': 'Supported banks & wallets ({count})',
  'bankSync.bannerMultiple': '{count} new bank transactions',
  'bankSync.bannerDetected': 'Detected: {name}',
  'bankSync.bannerBadge': '{count} new',
  'bankSync.bannerTapToSave': 'Tap to save to wallet',
  'bankSync.modalTitle': 'Transactions from notifications',
  'bankSync.modalSubtitleMultiple':
    'Item {index} of {count} transactions to review',
  'bankSync.modalSubtitleSingle': 'Confirm to record it in your ledger',
  'bankSync.balanceIncrease': 'Balance increased',
  'bankSync.balanceDecrease': 'Balance decreased',
  'bankSync.noteLabel': 'Transaction note',
  'bankSync.notePlaceholder': 'Enter a note for this transaction',
  'bankSync.walletLabel': 'Save to wallet',
  'bankSync.walletPlaceholder': 'Select a wallet',
  'bankSync.categoryLabel': 'Category',
  'bankSync.categoryPlaceholder': 'Select a category',
  'bankSync.consentTitle': 'Before you turn this on',
  'bankSync.consentIntro':
    'Bank sync reads notifications posted by the banking apps you choose. Please read this before giving access.',
  'bankSync.consentReadTitle': 'What Monevo reads',
  'bankSync.consentReadBody':
    'Only notifications from the banks you select: the app name, title, text and time. Amount, direction and note are extracted on this device.',
  'bankSync.consentDeviceTitle': 'What stays on this device',
  'bankSync.consentDeviceBody':
    'Raw notification text never leaves your phone. Only the transaction you save (amount, direction, note, date, bank name) is stored in your account.',
  'bankSync.consentRevokeTitle': 'You stay in control',
  'bankSync.consentRevokeBody':
    'Withdrawing consent stops syncing immediately, clears pending items and turns off the Android notification access Monevo asked for.',
  'bankSync.consentAccept': 'I understand, continue',
  'bankSync.consentCancel': 'Not now',
  'bankSync.withdrawConsent': 'Withdraw consent',
  'bankSync.withdrawTitle': 'Withdraw bank sync consent?',
  'bankSync.withdrawMessage':
    'Syncing stops right away and pending transactions are discarded. Saved transactions stay in your ledger.',
  'bankSync.withdrawConfirm': 'Withdraw',
  'bankSync.withdrawCancel': 'Keep it on',
};
