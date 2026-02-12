import axios, { AxiosHeaders, AxiosInstance } from 'axios';
import {
  APP_CONFIG,
  getToken,
  redirectTo,
  clearAuth,
} from '@japhub/shared';
import type {
  JapReceiveHealthResponse,
  JapReceiveConfigResponse,
} from './types';

/**
 * Base URL do backend JAPReceive.
 * Em desenvolvimento usa o mesmo host (proxy Vite).
 * Opcionalmente VITE_JAPRECEIVE_API_URL para apontar para um serviço externo no futuro.
 */
const getBaseURL = (): string | undefined => {
  const explicit = import.meta.env.VITE_JAPRECEIVE_API_URL;
  if (explicit) return explicit;
  if (APP_CONFIG.IS_DEVELOPMENT) return undefined;
  const base = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
  if (base && base.endsWith('/api')) return base.slice(0, -4);
  return base;
};

const api: AxiosInstance = axios.create({
  ...(getBaseURL() && { baseURL: getBaseURL() }),
  timeout: APP_CONFIG.API_TIMEOUT ?? 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    const headers =
      config.headers instanceof AxiosHeaders ? config.headers : AxiosHeaders.from(config.headers ?? {});
    headers.set('Authorization', `Bearer ${token}`);
    config.headers = headers;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      redirectTo.login();
    }
    return Promise.reject(error);
  }
);

/** Prefixo das rotas JAPReceive no backend */
const PREFIX = '/api/japreceive';

export const japreceiveApi = {
  /** Health check do módulo (útil para monitoramento e futuras integrações) */
  async getHealth(signal?: AbortSignal): Promise<JapReceiveHealthResponse> {
    const { data } = await api.get<JapReceiveHealthResponse>(`${PREFIX}/health`, { signal });
    return data;
  },

  /** Configuração do módulo (features, integrações ativas) */
  async getConfig(signal?: AbortSignal): Promise<JapReceiveConfigResponse> {
    const { data } = await api.get<JapReceiveConfigResponse>(`${PREFIX}/config`, { signal });
    return data;
  },

  /** Lista de cobradores (para admin escolher qual usuário ver). Requer canAccessJapReceiveAdmin. */
  async getCobradores(signal?: AbortSignal): Promise<{ id: string; name: string; email: string }[]> {
    const { data } = await api.get<{ success: boolean; data: { id: string; name: string; email: string }[] }>(`${PREFIX}/cobradores`, { signal });
    return data.success ? data.data : [];
  },

  /**
   * Futuros métodos (descomentar e implementar quando os endpoints existirem):
   * - getMetas(query): Promise<MetasResponse>
   * - getCobrancaResumo(query): Promise<CobrancaResumoResponse>
   * - postIntegracaoSync(integrationId): Promise<SyncResponse>
   */
};
