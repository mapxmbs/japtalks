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

  /** Resumo de todos os cobradores (meta, arrecadado, pendentes, notas) para o painel admin. */
  async getCobradoresResumo(signal?: AbortSignal): Promise<import('./types').CobradorResumoItem[]> {
    const { data } = await api.get<{ success: boolean; data: import('./types').CobradorResumoItem[] }>(`${PREFIX}/cobradores/resumo`, { signal });
    return data.success ? data.data : [];
  },

  /** Detalhe de um cobrador (resumo + desempenho mensal + metas por semana por mês). Requer admin para ver outro cobrador. */
  async getCobradorDetalhe(cobradorId: string, signal?: AbortSignal): Promise<import('./types').CobradorDetalhe | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').CobradorDetalhe }>(`${PREFIX}/cobradores/${encodeURIComponent(cobradorId)}/detalhe`, { signal });
    return data.success ? data.data : null;
  },

  /** Detalhe do cobrador logado (mesmo formato que getCobradorDetalhe). Qualquer usuário com acesso JAPReceive pode chamar. */
  async getCobradorMeDetalhe(signal?: AbortSignal): Promise<import('./types').CobradorDetalhe | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').CobradorDetalhe }>(`${PREFIX}/cobradores/me/detalhe`, { signal });
    return data.success ? data.data : null;
  },

  /** Atualizar meta e/ou notas do cobrador no período. */
  async patchCobradorMeta(cobradorId: string, payload: { periodo?: string; metaValor?: number; notas?: string }, signal?: AbortSignal): Promise<void> {
    await api.patch(`${PREFIX}/cobradores/${encodeURIComponent(cobradorId)}/meta`, payload, { signal });
  },

  /** Estatísticas do dashboard admin. */
  async getDashboardStats(signal?: AbortSignal): Promise<import('./types').JapReceiveDashboardStats | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveDashboardStats }>(`${PREFIX}/dashboard/stats`, { signal });
    return data.success ? data.data : null;
  },

  /** Tarefas da régua do cobrador logado (fila de cobrança). */
  async getTarefas(signal?: AbortSignal): Promise<import('./types').JapReceiveTarefaItem[]> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveTarefaItem[] }>(`${PREFIX}/regua/tarefas`, { signal });
    return data.success ? data.data : [];
  },

  /** Ligações reativas (cliente ligou) para o cobrador. */
  async getLigacoesReativas(signal?: AbortSignal): Promise<import('./types').JapReceiveLigacaoReativaItem[]> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveLigacaoReativaItem[] }>(`${PREFIX}/ligacoes-reativas`, { signal });
    return data.success ? data.data : [];
  },
};
