export const auth: Record<string, string> = {
  // Onboarding
  'onboarding.wallets.badge': 'WALLET MANAGEMENT',
  'onboarding.wallets.title': 'All Your Accounts\nIn One Place',
  'onboarding.wallets.subtitle':
    'Track cash, bank and card balances you enter manually. Balances update automatically as you record transactions.',
  'onboarding.transactions.badge': 'EXPENSE TRACKING',
  'onboarding.transactions.title': 'Log Spending\nIn Just a Few Seconds',
  'onboarding.transactions.subtitle':
    'Categorize daily expenses effortlessly with smart presets, custom notes, and quick amount shortcuts.',
  'onboarding.insights.badge': 'SMART INSIGHTS',
  'onboarding.insights.title':
    'See Where Your Money Goes\nAnd Plan Your Savings',
  'onboarding.insights.subtitle':
    'Review your cashflow, category breakdowns and savings progress from the records you enter.',
  'onboarding.getStarted': 'Get Started',
  'onboarding.alreadyHaveAccount': 'Already have an account? ',
  'onboarding.signIn': 'Sign in',
  'onboarding.disclaimer':
    'Monevo does not connect to your bank or move money.',
  'onboarding.skipA11y': 'Skip onboarding',

  // Onboarding mock illustrations
  'onboarding.mock.bank': 'BANK',
  'onboarding.mock.everydayBank': 'Everyday Bank',
  'onboarding.mock.cash': 'CASH',
  'onboarding.mock.dailyCash': 'Daily Cash',
  'onboarding.mock.dinnerWithFriends': 'Dinner with Friends',
  'onboarding.mock.foodCash': 'Food · Cash',
  'onboarding.mock.monthlySalary': 'Monthly Salary',
  'onboarding.mock.salaryBank': 'Salary · Bank',
  'onboarding.mock.cityTransport': 'City Transport',
  'onboarding.mock.transportCard': 'Transport · Card',
  'onboarding.mock.netSavings': 'NET SAVINGS',
  'onboarding.mock.savedPercent': '{percent}% Saved',
  'onboarding.mock.foodDining': 'Food & Dining',
  'onboarding.mock.shoppingBills': 'Shopping & Bills',

  // Sign in / sign up screen
  'auth.tagline': 'Sign in to continue',
  'auth.continueWithGoogle': 'Continue with Google',
  'auth.continueAsGuest': 'Continue as guest',
  'auth.or': 'or',
  'auth.biometricHint': 'Or continue as {name} with {biometric}',
  'auth.guestHint':
    'Explore with a temporary account. No Google sign-in needed.',
  'auth.signInHint':
    'New here? Your account is created automatically, no password needed.',
  'auth.a11y.signInWithBiometric': 'Sign in with {biometric}',

  // Legal footer
  'auth.legal.agreePrefix': 'You agree to our ',
  'auth.legal.terms': 'Terms',
  'auth.legal.privacy': 'Privacy Policy',
  'auth.legal.deleteAccount': 'Delete account',

  // Alerts
  'auth.sessionError.title': 'Session Error',
  'auth.sessionError.message':
    'Could not obtain authentication token from Clerk. Please try again.',
  'auth.googleSignIn.title': 'Google Sign-In',
  'auth.guestName': 'Guest',
  'auth.guestAccess.title': 'Guest access',
  'auth.unavailable.title': 'Unavailable',
  'auth.noSavedAccount.title': 'No Saved Account',
  'auth.noSavedAccount.message':
    'Sign in once, then you can use {biometric} next time.',
  'auth.biometricUnavailable.title': '{biometric} unavailable',
  'auth.biometricUnavailable.message':
    'Set up {biometric} in your device settings, then try again.',

  // Errors
  'auth.errors.googleSignIn':
    'Could not sign in with Google. Please try again.',
  'auth.errors.legalUnavailable': 'Could not open this page right now.',
  'auth.errors.unexpected': 'An unexpected authentication error occurred.',
  'auth.errors.emailRequired': 'Enter your email address.',
  'auth.errors.emailInvalid': 'Enter a valid email address.',
  'auth.errors.passwordRequired': 'Enter your password.',
  'auth.errors.passwordTooShort': 'Password must be at least 6 characters.',
  'auth.errors.invalidCredentials': 'Email or password is incorrect.',
  'auth.errors.emailExists':
    'An account with this email already exists. Try signing in instead.',
  'auth.errors.createAccount':
    'Could not create your account. Please try again.',
  'auth.errors.signIn': 'Could not sign you in. Please try again.',
  'auth.errors.connection':
    'Could not reach Monevo. Check your connection and try again.',
  'auth.errors.missingToken': 'Missing Clerk session token.',
  'auth.errors.noAccessToken': 'The server did not return an access token.',
  'auth.errors.guestDisabled': 'Guest access is turned off for this build.',
  'auth.errors.guestStart':
    'Could not start a guest session. Please try again.',
  'auth.errors.noGuestSession': 'The server did not return a guest session.',
};
