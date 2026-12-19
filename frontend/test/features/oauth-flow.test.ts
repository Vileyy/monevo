import {
  beginSsoFlow,
  endSsoFlow,
  isSignedOutClerkError,
  isSsoFlowPending,
} from '../../src/features/auth/utils/auth-helpers';

describe('Google OAuth hand-off helpers', () => {
  it('tracks when the login screen SSO flow owns the nonce', () => {
    expect(isSsoFlowPending()).toBe(false);
    beginSsoFlow();
    expect(isSsoFlowPending()).toBe(true);
    endSsoFlow();
    expect(isSsoFlowPending()).toBe(false);
  });

  it('detects the signed_out error Clerk returns for a duplicate reload', () => {
    expect(
      isSignedOutClerkError({
        errors: [{ code: 'signed_out', longMessage: 'You are signed out' }],
      }),
    ).toBe(true);
    expect(isSignedOutClerkError(new Error('You are signed out'))).toBe(true);
    expect(isSignedOutClerkError({ errors: [{ message: 'signed out' }] })).toBe(
      true,
    );
  });

  it('does not swallow unrelated sign-in errors', () => {
    expect(isSignedOutClerkError(new Error('Network Error'))).toBe(false);
    expect(
      isSignedOutClerkError({ errors: [{ code: 'form_param_missing' }] }),
    ).toBe(false);
    expect(isSignedOutClerkError(null)).toBe(false);
  });
});
