import { apiClient } from '@/services/api/client';
import {
  createGuestSession,
  GUEST_LOGIN_TIMEOUT_MS,
} from '@/features/auth/utils/guest';

jest.mock('@/services/api/client', () => ({
  apiClient: {
    post: jest.fn(),
  },
}));

const apiPost = apiClient.post as jest.Mock;

const guestSession = {
  user: { id: 'guest-1', email: 'guest@guest.monevo.app', name: 'Guest' },
  accessToken: 'guest_token',
};

describe('createGuestSession', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the guest session from the API', async () => {
    apiPost.mockResolvedValue({ data: guestSession });

    await expect(createGuestSession()).resolves.toEqual(guestSession);
    expect(apiPost).toHaveBeenCalledWith(
      '/auth/guest',
      {},
      { timeout: GUEST_LOGIN_TIMEOUT_MS },
    );
  });

  it('explains that guest access is off when the API hides the route', async () => {
    apiPost.mockRejectedValue(
      Object.assign(new Error('Not Found'), { response: { status: 404 } }),
    );

    await expect(createGuestSession()).rejects.toThrow(
      'Guest access is turned off for this build.',
    );
  });

  it('does not hand back a half-built session', async () => {
    apiPost.mockResolvedValue({ data: { user: { id: 'guest-1' } } });

    await expect(createGuestSession()).rejects.toThrow(
      'The server did not return a guest session.',
    );
  });
});
