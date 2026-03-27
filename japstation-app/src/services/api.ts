/**
 * Cliente HTTP para a API JapStation (/api/japstation).
 * Importe e use nos módulos de serviços (ex.: projects.service.ts).
 */
import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';

// #region agent log
const _resolvedBase = `${APP_CONFIG.API_BASE_URL}/japstation`;
console.log('[JAPSTATION_DEBUG] API baseURL =', _resolvedBase);
console.log('[JAPSTATION_DEBUG] APP_CONFIG.API_BASE_URL =', APP_CONFIG.API_BASE_URL);
console.log('[JAPSTATION_DEBUG] window.location.origin =', window.location.origin);
// #endregion

export const japApi = axios.create({
  baseURL: _resolvedBase,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

japApi.interceptors.request.use((config) => {
  const token = getToken();
  // #region agent log
  console.log('[JAPSTATION_DEBUG] REQ', config.method?.toUpperCase(), config.baseURL! + config.url!, 'hasToken=', !!token);
  // #endregion
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

japApi.interceptors.response.use(
  (res) => {
    // #region agent log
    console.log('[JAPSTATION_DEBUG] OK', res.status, res.config.url, JSON.stringify(res.data).slice(0, 300));
    // #endregion
    return res;
  },
  (err) => {
    // #region agent log
    console.error('[JAPSTATION_DEBUG] ERR', err.config?.url, 'status=', err.response?.status, 'msg=', err.message, 'data=', JSON.stringify(err.response?.data)?.slice(0, 300));
    // #endregion
    if (err.response?.status === 401) {
      // Opcional: redirecionar para login ou renovar token
    }
    return Promise.reject(err);
  }
);
