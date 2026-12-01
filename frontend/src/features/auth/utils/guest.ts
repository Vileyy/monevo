import { apiClient } from '@/services/api/client';

/**
 * Guest access exists so testers and Play reviewers can open the app without
 * a Google account. The API creates a throwaway account per call, so guests
 * never share data with each other or with real users.
 */
export const GUEST_LOGIN_ENABLED =
  (process.env.EXPO_PUBLIC_GUEST_LOGIN_ENABLED ?? 'true')
    .trim()
    .toLowerCase() !== 'false';

export const GUEST_LOGIN_TIMEOUT_MS = 15000;

export type GuestSession = {
  user: {
    id: string;
    email: string;
    name?: string;
  };
  accessToken: string;
};

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } })?.response?.status;
}

export async function createGuestSession(): Promise<GuestSession> {
  let data: GuestSession | undefined;

  try {
    const response = await apiClient.post<GuestSession>(
      '/auth/guest',
      {},
      { timeout: GUEST_LOGIN_TIMEOUT_MS },
    );
    data = response.data;
  } catch (error: unknown) {
    if (statusOf(error) === 404) {
      throw new Error('Guest access is turned off for this build.');
    }
    throw new Error('Could not start a guest session. Please try again.');
  }

  if (!data?.accessToken || !data.user?.id) {
    throw new Error('The server did not return a guest session.');
  }

  return data;
}
