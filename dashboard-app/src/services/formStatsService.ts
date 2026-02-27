import { sharedApiClient } from './sharedApiClient';

const isDev = import.meta.env.DEV;

const CACHE_DURATION = 2 * 60 * 1000; // 2 minutos

export interface FormStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  unread: number;
  todaySubmissions: number;
  requiresApproval: boolean;
}

const EMPTY_STATS: FormStats = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  unread: 0,
  todaySubmissions: 0,
  requiresApproval: false,
};

const statsCache = new Map<string, { data: Record<string, FormStats>; timestamp: number }>();

class FormStatsService {
  /**
   * Busca estatísticas de um formulário específico
   */
  async getFormStats(formId: string): Promise<FormStats> {
    try {
      const data = await sharedApiClient.get<FormStats>(`/forms/${formId}/stats`);
      return data ?? EMPTY_STATS;
    } catch (error) {
      if (isDev) console.error('[FormStatsService] getFormStats:', error);
      return EMPTY_STATS;
    }
  }

  /**
   * Busca estatísticas em lote (uma única requisição) com cache em memória
   */
  async getMultipleFormStats(formIds: string[]): Promise<Record<string, FormStats>> {
    if (formIds.length === 0) return {};

    const sortedIds = [...formIds].sort();
    const cacheKey = sortedIds.join(',');
    const cached = statsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      if (isDev) console.log('[FormStatsService] cache hit:', cacheKey);
      return cached.data;
    }

    try {
      const params = new URLSearchParams();
      sortedIds.forEach(id => params.append('formIds', id));

      const data = await sharedApiClient.get<Record<string, FormStats>>(
        `/forms/stats/batch?${params.toString()}`
      );

      const result = data ?? {};
      statsCache.set(cacheKey, { data: result, timestamp: Date.now() });
      return result;
    } catch (error) {
      if (isDev) console.error('[FormStatsService] getMultipleFormStats:', error);
      return Object.fromEntries(sortedIds.map(id => [id, { ...EMPTY_STATS }]));
    }
  }

  /**
   * Busca submissões de um formulário com filtros opcionais
   */
  async getFormSubmissions(formId: string, status?: string, userId?: string): Promise<any[]> {
    try {
      const params = new URLSearchParams();
      if (status) params.append('status', status);
      if (userId) params.append('userId', userId);

      const qs = params.toString();
      const data = await sharedApiClient.get<any[]>(
        `/forms/${formId}/submissions${qs ? `?${qs}` : ''}`
      );
      return data ?? [];
    } catch (error) {
      if (isDev) console.error('[FormStatsService] getFormSubmissions:', error);
      return [];
    }
  }

  /** Invalida o cache de um conjunto de formulários */
  invalidateCache(formIds: string[]): void {
    const key = [...formIds].sort().join(',');
    statsCache.delete(key);
  }

  /** Limpa todo o cache (útil em testes) */
  clearAllCache(): void {
    statsCache.clear();
  }
}

export const formStatsService = new FormStatsService();
