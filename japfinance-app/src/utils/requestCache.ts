/**
 * Cache simples em memória para detalhes de solicitações
 * Evita requisições duplicadas quando abrindo modais
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class RequestCache {
  private cache = new Map<string, CacheEntry<any>>();
  private defaultTTL = 30000; // 30 segundos

  set<T>(key: string, data: T, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now() + (ttl || this.defaultTTL)
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Verificar se expirou
    if (Date.now() > entry.timestamp) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  invalidate(key: string): void {
    this.cache.delete(key);
  }

  invalidatePattern(pattern: string): void {
    const keys = Array.from(this.cache.keys());
    keys.forEach(key => {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    });
  }

  clear(): void {
    this.cache.clear();
  }

  // Limpar entradas expiradas periodicamente
  cleanup(): void {
    const now = Date.now();
    const keys = Array.from(this.cache.keys());
    keys.forEach(key => {
      const entry = this.cache.get(key);
      if (entry && now > entry.timestamp) {
        this.cache.delete(key);
      }
    });
  }
}

export const requestCache = new RequestCache();

// Limpar cache expirado a cada 60 segundos
setInterval(() => {
  requestCache.cleanup();
}, 60000);
