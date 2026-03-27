/**
 * Cliente HTTP para a API JapStation (/api/japstation).
 * Importe e use nos módulos de serviços (ex.: projects.service.ts).
 */
import axios from 'axios';
import { getToken } from '@japhub/shared';

const baseURL =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : '/api';

export const japApi = axios.create({
  baseURL: `${baseURL}/japstation`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

japApi.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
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
