import { describe, it, expect, vi, beforeEach } from 'vitest';

// The network layer is mocked: these tests cover the store's own logic.
const post = vi.fn();
const get = vi.fn();
const refresh = vi.fn();

vi.mock('@/lib/api', () => ({
  api: { get: (...a: unknown[]) => get(...a) },
  authApi: { post: (...a: unknown[]) => post(...a) },
  refreshAccessToken: () => refresh(),
  setAuthFailureHandler: vi.fn(),
  getApiError: (e: unknown) => ({ code: (e as { apiCode?: string } | null)?.apiCode ?? 'X', message: 'x' }),
}));

import { useAuthStore } from '@/hooks/useAuth';
import { getAccessToken, setAccessToken } from '@/lib/token';

const baseUser = {
  id: 'u1',
  email: 'a@b.co',
  firstName: 'Ana',
  lastName: 'Pérez',
  phone: null,
  status: 'ACTIVE',
  emailVerifiedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function reset() {
  setAccessToken(null);
  useAuthStore.setState({ user: null, status: 'loading' });
}

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    post.mockReset();
    get.mockReset();
    refresh.mockReset();
    reset();
  });

  it('starts unauthenticated while the session is being restored', () => {
    const s = useAuthStore.getState();
    expect(s.user).toBeNull();
    expect(s.status).toBe('loading');
  });

  it('login keeps the access token in memory and marks the user authenticated', async () => {
    post.mockResolvedValue({ data: { data: { accessToken: 'tok', user: { ...baseUser, roles: ['USER'] } } } });
    const user = await useAuthStore.getState().login('a@b.co', 'Abcdef@123');
    expect(user.id).toBe('u1');
    expect(getAccessToken()).toBe('tok');
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(window.localStorage.length).toBe(0);
  });

  it('role helpers follow the hierarchy', () => {
    const as = (roles: string[]) => {
      useAuthStore.setState({ user: { ...baseUser, roles } as never, status: 'authenticated' });
      const s = useAuthStore.getState();
      return [s.isAdvisor(), s.isAdmin(), s.isSuperAdmin()];
    };
    expect(as(['USER'])).toEqual([false, false, false]);
    expect(as(['ADVISOR'])).toEqual([true, false, false]);
    expect(as(['ADMIN'])).toEqual([true, true, false]);
    expect(as(['SUPER_ADMIN'])).toEqual([true, true, true]);
  });

  it('logout always clears local state, even when the server is unreachable', async () => {
    setAccessToken('tok');
    useAuthStore.setState({ user: { ...baseUser, roles: ['USER'] } as never, status: 'authenticated' });
    post.mockRejectedValue(new Error('offline'));
    await useAuthStore.getState().logout();
    expect(getAccessToken()).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  it('bootstrap falls back to anonymous when there is no valid refresh cookie', async () => {
    refresh.mockRejectedValue(new Error('401'));
    await useAuthStore.getState().bootstrap();
    expect(useAuthStore.getState().status).toBe('anonymous');
    expect(getAccessToken()).toBeNull();
  });

  it('bootstrap reports "unreachable" (not "anonymous") when the server does not answer', async () => {
    refresh.mockRejectedValue(Object.assign(new Error('down'), { apiCode: 'BACKEND_UNAVAILABLE' }));
    await useAuthStore.getState().retryBootstrap(); // resets the cached bootstrap promise
    expect(useAuthStore.getState().status).toBe('unreachable');
  });

  it('retryBootstrap recovers once the server is back', async () => {
    refresh.mockRejectedValueOnce(Object.assign(new Error('down'), { apiCode: 'NETWORK_ERROR' }));
    await useAuthStore.getState().retryBootstrap(); // resets the cached bootstrap promise
    expect(useAuthStore.getState().status).toBe('unreachable');
    refresh.mockResolvedValue('tok');
    get.mockResolvedValue({ data: { data: { ...baseUser, roles: ['USER'] } } });
    await useAuthStore.getState().retryBootstrap();
    expect(useAuthStore.getState().status).toBe('authenticated');
  });
});
