/**
 * Cliente HTTP para a API JapStation (/api/japstation).
 * Importe e use nos módulos de serviços (ex.: projects.service.ts).
 */
import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';

export const japApi = axios.create({
  baseURL: `${APP_CONFIG.API_BASE_URL}/japstation`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

japApi.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // FormData precisa de multipart com boundary; o default application/json quebra upload (multer não recebe file/taskId).
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    const h = config.headers;
    if (h && typeof (h as { delete?: (k: string) => void }).delete === 'function') {
      (h as { delete: (k: string) => void }).delete('Content-Type');
    } else {
      delete (h as Record<string, unknown>)['Content-Type'];
    }
  }
  return config;
});

japApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Opcional: redirecionar para login ou renovar token
    }
    return Promise.reject(err);
  }
);
