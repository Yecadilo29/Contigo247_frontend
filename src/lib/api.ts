import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { getAccessToken, setAccessToken } from './token';

// ─── Axios instance ───────────────────────────────────
//
// Same-origin requests: in development Next proxies /api/* to the backend (see next.config.ts) and in
// production Nginx does. That removes the CORS preflight (an extra round trip) that every
// cross-origin call with an Authorization header used to pay, and lets the refresh cookie be first-party.

export const API_BASE = '/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // HttpOnly refresh cookie
  headers: { 'Content-Type': 'application/json' },
  timeout: 20_000,
});

// A separate instance for the auth endpoints that must never go through the 401 → refresh logic
const bare = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20_000,
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// ─── Request: attach the in-memory access token ───────

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// ─── Session refresh (single flight) ──────────────────

type AuthFailureHandler = () => void;
let onAuthFailure: AuthFailureHandler = () => undefined;

/** The auth store registers what to do when the session can't be recovered. */
export function setAuthFailureHandler(handler: AuthFailureHandler): void {
  onAuthFailure = handler;
}

let refreshPromise: Promise<string> | null = null;

async function doRefresh(): Promise<string> {
  // The backend answers REFRESH_IN_PROGRESS (401) when another tab/request rotated the token a moment ago:
  // wait a little and retry, the new cookie is already on its way.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await bare.post<{ data: { accessToken: string } }>('/auth/refresh');
      const token = res.data.data.accessToken;
      setAccessToken(token);
      return token;
    } catch (err) {
      const code = getApiError(err).code;
      if (code === 'REFRESH_IN_PROGRESS' && attempt < 2) {
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw new Error('No se pudo renovar la sesión');
}

/**
 * Gets a new access token using the refresh cookie. Concurrent callers share one request, and
 * across browser tabs a Web Lock serialises them so the rotating refresh token isn't raced.
 */
export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const run = async (): Promise<string> =>
      typeof navigator !== 'undefined' && 'locks' in navigator
        ? await navigator.locks.request('contigo247-refresh', doRefresh)
        : doRefresh();

    refreshPromise = run().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// ─── Response: on 401, refresh once and replay ────────

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;

    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      try {
        const token = await refreshAccessToken();
        original.headers.set('Authorization', `Bearer ${token}`);
        return await api(original);
      } catch (refreshError) {
        setAccessToken(null);
        onAuthFailure();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

// ─── Auth calls that bypass the refresh logic ─────────

export const authApi = bare;

// ─── Typed error helpers ──────────────────────────────

export interface ApiError {
  code: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
}

export function getApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: ApiError } | undefined;
    if (data?.error) return data.error;
    if (err.code === 'ECONNABORTED') return { code: 'TIMEOUT', message: 'El servidor tardó demasiado en responder' };
    if (!err.response) return { code: 'NETWORK_ERROR', message: 'No hay conexión con el servidor' };
    // The backend always answers errors as JSON ({ error }). A 5xx WITHOUT that body is the Next/Nginx proxy
    // reporting that the backend is not reachable (not started yet, crashed, wrong BACKEND_INTERNAL_URL).
    if (err.response.status >= 500) {
      return {
        code: 'BACKEND_UNAVAILABLE',
        message: 'No se pudo contactar el servidor. Verifica que el backend esté encendido y vuelve a intentarlo.',
      };
    }
    return { code: `HTTP_${err.response.status}`, message: 'Ocurrió un error inesperado' };
  }
  return { code: 'UNKNOWN', message: 'Error inesperado' };
}

/** Message ready to show in the UI. */
export function getErrorMessage(err: unknown): string {
  const e = getApiError(err);
  const first = e.details?.[0];
  return first ? `${first.message}` : e.message;
}
