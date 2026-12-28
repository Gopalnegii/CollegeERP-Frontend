import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { diagnosticsStore } from '@/lib/diagnostics-store';
import { parseApiError } from '@/lib/error-mapper';

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5287';

type TokenGetter = () => string | null;
type UnauthorizedHandler = () => void;

let getAuthToken: TokenGetter = () => null;
let onUnauthorized: UnauthorizedHandler = () => {};

/**
 * Connects the AuthProvider to the Axios client without circular imports.
 */
export function configureApiClientAuth(handlers: {
  getToken: TokenGetter;
  onUnauthorized: UnauthorizedHandler;
}): void {
  getAuthToken = handlers.getToken;
  onUnauthorized = handlers.onUnauthorized;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  // Allow enough time for Render free-tier cold-start wakeup (~30-50s)
  timeout: 65000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const headers = error.response?.headers as Record<string, unknown> | undefined;
    const normalized = parseApiError(data, status, headers);

    const requestUrl = error.config?.url ?? '';
    const requestMethod = (error.config?.method ?? 'GET').toUpperCase();

    diagnosticsStore.add({
      method: requestMethod,
      url: requestUrl,
      status: normalized.status,
      message: normalized.message,
      traceId: normalized.traceId,
      fieldErrors: Object.keys(normalized.fieldErrors).length > 0 ? normalized.fieldErrors : undefined,
    });

    // Clear auth and redirect to /login on 401 — except for the login endpoint itself
    // (where 401 simply means invalid email/password) to avoid redirect loops.
    const isLoginRequest = requestUrl.toLowerCase().includes('/api/auth/login');
    if (normalized.isUnauthorized && !isLoginRequest) {
      onUnauthorized();
    }

    return Promise.reject(normalized);
  },
);
