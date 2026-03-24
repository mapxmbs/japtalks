import axios from 'axios';
import { APP_CONFIG, ensureValidToken, clearAuth, redirectTo } from '@japhub/shared';

const buildApiBaseURL = (): string => {
  if (typeof window !== 'undefined' && (window.location.port === '3000' || window.location.port === '3002')) {
    return '/api';
  }
  const normalized = APP_CONFIG.API_BASE_URL.replace(/\/$/, '');
  if (normalized.endsWith('/api')) return normalized;
  return `${normalized}/api`;
};

export const API_BASE_URL = buildApiBaseURL();

export const buildApiUrl = (endpoint: string): string => {
  let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (cleanEndpoint.startsWith('/api/')) {
    cleanEndpoint = cleanEndpoint.substring(4);
    if (!cleanEndpoint.startsWith('/')) {
      cleanEndpoint = `/${cleanEndpoint}`;
    }
  }
  return `${API_BASE_URL}${cleanEndpoint}`;
};

export const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('japhub_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

let _interceptorsInstalled = false;

/**
 * Instala interceptors globais no axios para:
 * 1. Adicionar token atualizado em toda request
 * 2. Tentar refresh automático em caso de 401
 */
export function installGlobalAxiosInterceptors() {
  if (_interceptorsInstalled) return;
  _interceptorsInstalled = true;

  axios.interceptors.request.use((config) => {
    const token = localStorage.getItem('japhub_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  let interceptorRefreshFails = 0;

  axios.interceptors.response.use(
    (response) => {
      interceptorRefreshFails = 0;
      return response;
    },
    async (error) => {
      const originalRequest = error.config;
      if (
        error.response?.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !String(originalRequest.url || '').includes('/auth/')
      ) {
        originalRequest._retry = true;
        try {
          const newToken = await ensureValidToken();
          if (newToken) {
            interceptorRefreshFails = 0;
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return axios(originalRequest);
          }
        } catch {
          // refresh falhou
        }
        interceptorRefreshFails++;
        if (interceptorRefreshFails >= 3) {
          clearAuth();
          redirectTo.loginWithRedirect(window.location.href);
        }
      }
      return Promise.reject(error);
    }
  );
}
