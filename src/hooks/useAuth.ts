'use client';

import { create } from 'zustand';
import { api, authApi, refreshAccessToken, setAuthFailureHandler, getApiError } from '@/lib/api';
import { setAccessToken } from '@/lib/token';
import type { AuthUser, LoginResult } from '@/types/api';

// ─── Auth store ───────────────────────────────────────
//
// Nothing about the session is persisted in the browser (no localStorage): on every full page load the
// app asks the server for a fresh access token with the HttpOnly refresh cookie and then loads the profile.
// The access token itself lives in memory (see lib/token.ts).

/** `unreachable`: the server did not answer (not started yet, crashed, wrong URL): different from "not signed in". */
type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'unreachable';

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  bootstrap: () => Promise<void>;
  /** Tries again after `unreachable`. */
  retryBootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
  hasRole: (role: string) => boolean;
  isAdmin: () => boolean;
  isAdvisor: () => boolean;
  isSuperAdmin: () => boolean;
}

let bootstrapPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  status: 'loading',

  /** Restores the session once per page load (safe to call from several components). */
  bootstrap: () => {
    if (get().status !== 'loading') return Promise.resolve();
    if (!bootstrapPromise) {
      bootstrapPromise = (async () => {
        try {
          await refreshAccessToken();
          const res = await api.get<{ data: AuthUser }>('/auth/me');
          set({ user: res.data.data, status: 'authenticated' });
        } catch (err) {
          const code = getApiError(err).code;
          if (code === 'NETWORK_ERROR' || code === 'TIMEOUT' || code === 'BACKEND_UNAVAILABLE') {
            // The server is down or still starting: do NOT send the user to the login page as if signed out
            set({ user: null, status: 'unreachable' });
          } else {
            setAccessToken(null);
            set({ user: null, status: 'anonymous' });
          }
        }
      })();
    }
    return bootstrapPromise;
  },

  retryBootstrap: () => {
    bootstrapPromise = null;
    set({ status: 'loading' });
    return get().bootstrap();
  },

  login: async (email, password) => {
    const res = await authApi.post<{ data: LoginResult }>('/auth/login', { email, password });
    setAccessToken(res.data.data.accessToken);
    bootstrapPromise = Promise.resolve();
    set({ user: res.data.data.user, status: 'authenticated' });
    return res.data.data.user;
  },

  setUser: (user) => set({ user, status: user ? 'authenticated' : 'anonymous' }),

  logout: async () => {
    try {
      await authApi.post('/auth/logout');
    } catch (err) {
      // Even if the server can't be reached, drop the local session
      void getApiError(err);
    }
    setAccessToken(null);
    bootstrapPromise = Promise.resolve();
    set({ user: null, status: 'anonymous' });
  },

  hasRole: (role) => get().user?.roles.includes(role) ?? false,
  isAdmin: () => get().user?.roles.some((r) => r === 'ADMIN' || r === 'SUPER_ADMIN') ?? false,
  isAdvisor: () =>
    get().user?.roles.some((r) => r === 'ADVISOR' || r === 'ADMIN' || r === 'SUPER_ADMIN') ?? false,
  isSuperAdmin: () => get().user?.roles.includes('SUPER_ADMIN') ?? false,
}));

// If a refresh fails mid-session (revoked, expired, suspended), go back to anonymous;
// the dashboard layout then redirects to /login with a client-side navigation.
setAuthFailureHandler(() => {
  useAuthStore.setState({ user: null, status: 'anonymous' });
});
