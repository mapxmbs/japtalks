/**
 * Sistema de Cache em Memória para Otimização de Performance
 * 
 * Este módulo fornece cache com TTL (Time To Live) para resultados de queries pesadas.
 * Ideal para dados que não precisam ser 100% real-time (ex: métricas de dashboard).
 */

import NodeCache from 'node-cache';
import { logger } from './logger';

// Cache para métricas de dashboard (TTL: 60 segundos)
export const metricsCache = new NodeCache({
  stdTTL: 60, // 60 segundos
  checkperiod: 120, // Verificar itens expirados a cada 2 minutos
  useClones: false, // Performance: não clonar objetos
  deleteOnExpire: true
});

// Cache para listagem de requests (TTL: 30 segundos)
export const requestsCache = new NodeCache({
  stdTTL: 30, // 30 segundos
  checkperiod: 60,
  useClones: false,
  maxKeys: 100 // Máximo de 100 combinações de filtros em cache
});

// Cache para timeline (TTL: 45 segundos)
export const timelineCache = new NodeCache({
  stdTTL: 45,
  checkperiod: 90,
  useClones: false
});

/**
 * Wrapper genérico para executar função com cache
 */
export async function withCache<T>(
  cache: NodeCache,
  key: string,
  fn: () => Promise<T>,
  options?: { ttl?: number }
): Promise<T> {
  // Tentar buscar do cache
  const cached = cache.get<T>(key);
  if (cached !== undefined) {
    logger.info('📦 Cache hit', { 
      key: key.substring(0, 50) + (key.length > 50 ? '...' : ''),
      cacheStats: cache.getStats()
    });
    return cached;
  }

  // Cache miss - executar função
  logger.info('🔍 Cache miss - executando query', { 
    key: key.substring(0, 50) + (key.length > 50 ? '...' : '')
  });
  
  const startTime = Date.now();
  const result = await fn();
  const duration = Date.now() - startTime;

  logger.info('⏱️ Query executada', { 
    duration: `${duration}ms`,
    willCache: true
  });

  // Salvar no cache
  if (options?.ttl) {
    cache.set(key, result, options.ttl);
  } else {
    cache.set(key, result);
  }

  return result;
}

/**
 * Gera chave de cache normalizada a partir de objeto
 * Normaliza datas para garantir que a mesma chave seja gerada para os mesmos filtros
 */
export function generateCacheKey(prefix: string, data: any): string {
  // Função recursiva para normalizar datas
  const normalizeValue = (value: any): any => {
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (value && typeof value === 'object' && !Array.isArray(value) && value.constructor === Object) {
      const normalized: any = {};
      for (const [k, v] of Object.entries(value)) {
        normalized[k] = normalizeValue(v);
      }
      return normalized;
    }
    if (Array.isArray(value)) {
      return value.map(normalizeValue);
    }
    return value;
  };

  const normalizedData = normalizeValue(data);
  const normalized = JSON.stringify(normalizedData);
  const key = `${prefix}:${normalized}`;
  
  // Log apenas para debug (pode ser removido depois)
  if (prefix === 'dashboard-metrics' && normalizedData.filters) {
    logger.debug('🔑 Chave de cache gerada (dashboard)', {
      startDate: normalizedData.filters.startDate,
      endDate: normalizedData.filters.endDate,
      keyPreview: key.substring(0, 150)
    });
  }
  
  return key;
}

/**
 * Invalida cache com base em padrão
 */
export function invalidateCache(cache: NodeCache, pattern: string): number {
  const keys = cache.keys();
  let invalidated = 0;

  keys.forEach(key => {
    if (key.includes(pattern)) {
      cache.del(key);
      invalidated++;
    }
  });

  if (invalidated > 0) {
    logger.info('🗑️ Cache invalidado', { pattern, count: invalidated });
  }

  return invalidated;
}

/**
 * Invalida todos os caches relacionados a payment requests
 */
export function invalidatePaymentRequestCache(requestId?: string): void {
  if (requestId) {
    // Invalidar cache específico
    invalidateCache(metricsCache, requestId);
    invalidateCache(requestsCache, requestId);
    invalidateCache(timelineCache, requestId);
    // Também invalidar todas as métricas de dashboard (pois podem incluir esta solicitação)
    invalidateCache(metricsCache, 'dashboard-metrics');
  } else {
    // Invalidar todos os caches de payment requests
    // Para métricas, invalidar todas as chaves que começam com 'dashboard-metrics'
    invalidateCache(metricsCache, 'dashboard-metrics');
    metricsCache.flushAll(); // Também limpar tudo para garantir
    requestsCache.flushAll();
    timelineCache.flushAll();
    logger.info('🗑️ Todos os caches de payment requests invalidados');
  }
}

/**
 * Retorna estatísticas de todos os caches
 */
export function getCacheStats() {
  return {
    metrics: metricsCache.getStats(),
    requests: requestsCache.getStats(),
    timeline: timelineCache.getStats()
  };
}

// Event listeners para monitorar cache
metricsCache.on('set', (key) => {
  logger.debug('Cache set', { cache: 'metrics', key: key.substring(0, 30) });
});

metricsCache.on('expired', (key) => {
  logger.debug('Cache expired', { cache: 'metrics', key: key.substring(0, 30) });
});

requestsCache.on('set', (key) => {
  logger.debug('Cache set', { cache: 'requests', key: key.substring(0, 30) });
});

timelineCache.on('set', (key) => {
  logger.debug('Cache set', { cache: 'timeline', key: key.substring(0, 30) });
});

logger.info('✅ Sistema de cache inicializado', {
  metrics: { ttl: 60, maxKeys: 'unlimited' },
  requests: { ttl: 30, maxKeys: 100 },
  timeline: { ttl: 45, maxKeys: 'unlimited' }
});

