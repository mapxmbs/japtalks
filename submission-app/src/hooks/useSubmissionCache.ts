/**
 * Cache inteligente para submissões
 * LocalStorage para persistência
 * Invalidação automática
 * Compressão de dados
 * TTL (Time To Live)
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { FormSubmission } from '../types/form'

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
  version: string
}

interface CacheConfig {
  ttl: number // Time to live em ms
  maxSize: number // Tamanho máximo do cache
  version: string // Versão do cache para invalidação
  compression: boolean // Se deve comprimir dados
}

interface SubmissionCacheState {
  submissions: FormSubmission[]
  stats: any
  filters: any
  lastUpdated: number
  isStale: boolean
}

const DEFAULT_CONFIG: CacheConfig = {
  ttl: 5 * 60 * 1000, // 5 minutos
  maxSize: 10 * 1024 * 1024, // 10MB
  version: '1.0.0',
  compression: true
}

const CACHE_KEYS = {
  SUBMISSIONS: 'japhub_submissions_cache',
  STATS: 'japhub_stats_cache',
  FILTERS: 'japhub_filters_cache',
  CONFIG: 'japhub_cache_config'
}

export const useSubmissionCache = (config: Partial<CacheConfig> = {}) => {
  const finalConfig = { ...DEFAULT_CONFIG, ...config }
  const [cache, setCache] = useState<SubmissionCacheState>({
    submissions: [],
    stats: null,
    filters: {},
    lastUpdated: 0,
    isStale: false
  })

  const cacheRef = useRef<Map<string, CacheEntry<any>>>(new Map())
  const cleanupRef = useRef<NodeJS.Timeout>()

  // Compressão simples (base64 + JSON)
  const compress = useCallback((data: any): string => {
    if (!finalConfig.compression) return JSON.stringify(data)
    
    try {
      const jsonString = JSON.stringify(data)
      return btoa(jsonString)
    } catch (error) {
      console.warn('Erro ao comprimir dados:', error)
      return JSON.stringify(data)
    }
  }, [finalConfig.compression])

  // Descompressão
  const decompress = useCallback((compressedData: string): any => {
    if (!finalConfig.compression) return JSON.parse(compressedData)
    
    try {
      const jsonString = atob(compressedData)
      return JSON.parse(jsonString)
    } catch (error) {
      console.warn('Erro ao descomprimir dados:', error)
      return JSON.parse(compressedData)
    }
  }, [finalConfig.compression])

  // Verificar se entrada é válida
  const isValidEntry = useCallback((entry: CacheEntry<any>): boolean => {
    const now = Date.now()
    return (now - entry.timestamp) < entry.ttl && entry.version === finalConfig.version
  }, [finalConfig.version])

  // Limpar cache expirado
  const cleanupExpired = useCallback(() => {
    const entries = Array.from(cacheRef.current.entries())
    
    entries.forEach(([key, entry]) => {
      if (!isValidEntry(entry)) {
        cacheRef.current.delete(key)
      }
    })
  }, [isValidEntry])

  // Calcular tamanho do cache
  const getCacheSize = useCallback((): number => {
    let size = 0
    cacheRef.current.forEach((entry) => {
      size += JSON.stringify(entry).length
    })
    return size
  }, [])

  // Limpar cache se exceder tamanho máximo
  const enforceMaxSize = useCallback(() => {
    if (getCacheSize() > finalConfig.maxSize) {
      // Remover entradas mais antigas primeiro
      const entries = Array.from(cacheRef.current.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)
      
      let removedSize = 0
      const targetRemoval = finalConfig.maxSize * 0.3 // Remover 30%
      
      for (const [key, entry] of entries) {
        if (removedSize >= targetRemoval) break
        
        cacheRef.current.delete(key)
        removedSize += JSON.stringify(entry).length
      }
    }
  }, [finalConfig.maxSize, getCacheSize])

  // Salvar no localStorage
  const saveToStorage = useCallback((key: string, data: any) => {
    try {
      const compressed = compress(data)
      localStorage.setItem(key, compressed)
    } catch (error) {
      console.warn('Erro ao salvar no localStorage:', error)
    }
  }, [compress])

  // Carregar do localStorage
  const loadFromStorage = useCallback((key: string): any => {
    try {
      const compressed = localStorage.getItem(key)
      if (!compressed) return null
      
      return decompress(compressed)
    } catch (error) {
      console.warn('Erro ao carregar do localStorage:', error)
      return null
    }
  }, [decompress])

  // Obter dados do cache
  const get = useCallback(<T>(key: string): T | null => {
    const entry = cacheRef.current.get(key)
    
    if (!entry || !isValidEntry(entry)) {
      cacheRef.current.delete(key)
      return null
    }
    
    return entry.data as T
  }, [isValidEntry])

  // Definir dados no cache
  const set = useCallback(<T>(key: string, data: T, ttl?: number) => {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || finalConfig.ttl,
      version: finalConfig.version
    }
    
    cacheRef.current.set(key, entry)
    enforceMaxSize()
    
    // Salvar no localStorage para persistência
    saveToStorage(key, entry)
  }, [finalConfig.ttl, finalConfig.version, enforceMaxSize, saveToStorage])

  // Invalidar cache
  const invalidate = useCallback((key?: string) => {
    if (key) {
      cacheRef.current.delete(key)
      localStorage.removeItem(key)
    } else {
      cacheRef.current.clear()
      Object.values(CACHE_KEYS).forEach(key => {
        localStorage.removeItem(key)
      })
    }
  }, [])

  // Invalidar cache por padrão
  const invalidatePattern = useCallback((pattern: string) => {
    const regex = new RegExp(pattern)
    const keysToDelete: string[] = []
    
    cacheRef.current.forEach((_, key) => {
      if (regex.test(key)) {
        keysToDelete.push(key)
      }
    })
    
    keysToDelete.forEach(key => {
      cacheRef.current.delete(key)
      localStorage.removeItem(key)
    })
  }, [])

  // Cache específico para submissões
  const cacheSubmissions = useCallback((submissions: FormSubmission[], filters: any = {}) => {
    const key = `${CACHE_KEYS.SUBMISSIONS}_${JSON.stringify(filters)}`
    set(key, submissions)
    
    setCache(prev => ({
      ...prev,
      submissions,
      filters,
      lastUpdated: Date.now(),
      isStale: false
    }))
  }, [set])

  // Cache para estatísticas
  const cacheStats = useCallback((stats: any) => {
    set(CACHE_KEYS.STATS, stats)
    
    setCache(prev => ({
      ...prev,
      stats,
      lastUpdated: Date.now()
    }))
  }, [set])

  // Obter submissões do cache
  const getCachedSubmissions = useCallback((filters: any = {}): FormSubmission[] | null => {
    const key = `${CACHE_KEYS.SUBMISSIONS}_${JSON.stringify(filters)}`
    return get<FormSubmission[]>(key)
  }, [get])

  // Obter estatísticas do cache
  const getCachedStats = useCallback((): any => {
    return get<any>(CACHE_KEYS.STATS)
  }, [get])

  // Verificar se cache está atualizado
  const isCacheStale = useCallback((maxAge: number = finalConfig.ttl): boolean => {
    return (Date.now() - cache.lastUpdated) > maxAge
  }, [cache.lastUpdated, finalConfig.ttl])

  // Pré-carregar dados
  const preload = useCallback(async (key: string, fetcher: () => Promise<any>, ttl?: number) => {
    const cached = get(key)
    if (cached) return cached
    
    try {
      const data = await fetcher()
      set(key, data, ttl)
      return data
    } catch (error) {
      console.warn('Erro ao pré-carregar dados:', error)
      return null
    }
  }, [get, set])

  // Limpeza automática
  useEffect(() => {
    cleanupRef.current = setInterval(cleanupExpired, 60000) // A cada minuto
    
    return () => {
      if (cleanupRef.current) {
        clearInterval(cleanupRef.current)
      }
    }
  }, [cleanupExpired])

  // Carregar cache do localStorage na inicialização
  useEffect(() => {
    const loadCache = () => {
      const submissions = loadFromStorage(CACHE_KEYS.SUBMISSIONS)
      const stats = loadFromStorage(CACHE_KEYS.STATS)
      const filters = loadFromStorage(CACHE_KEYS.FILTERS)
      
      if (submissions) {
        setCache(prev => ({
          ...prev,
          submissions,
          stats,
          filters: filters || {},
          lastUpdated: Date.now(),
          isStale: false
        }))
      }
    }
    
    loadCache()
  }, [loadFromStorage])

  // Estatísticas do cache
  const getCacheStats = useCallback(() => {
    return {
      size: getCacheSize(),
      entries: cacheRef.current.size,
      maxSize: finalConfig.maxSize,
      utilization: (getCacheSize() / finalConfig.maxSize) * 100,
      lastUpdated: cache.lastUpdated,
      isStale: cache.isStale
    }
  }, [getCacheSize, finalConfig.maxSize, cache.lastUpdated, cache.isStale])

  return {
    // Estado
    cache,
    
    // Operações básicas
    get,
    set,
    invalidate,
    invalidatePattern,
    
    // Operações específicas
    cacheSubmissions,
    cacheStats,
    getCachedSubmissions,
    getCachedStats,
    
    // Utilitários
    isCacheStale,
    preload,
    getCacheStats,
    
    // Configuração
    config: finalConfig
  }
}

// Hook para cache de filtros
export const useFilterCache = () => {
  const [filters, setFilters] = useState<any>({})
  
  const saveFilters = useCallback((newFilters: any) => {
    setFilters(newFilters)
    try {
      localStorage.setItem('japhub_submission_filters', JSON.stringify(newFilters))
    } catch (error) {
      console.warn('Erro ao salvar filtros:', error)
    }
  }, [])
  
  const loadFilters = useCallback(() => {
    try {
      const saved = localStorage.getItem('japhub_submission_filters')
      if (saved) {
        const parsed = JSON.parse(saved)
        setFilters(parsed)
        return parsed
      }
    } catch (error) {
      console.warn('Erro ao carregar filtros:', error)
    }
    return {}
  }, [])
  
  const clearFilters = useCallback(() => {
    setFilters({})
    localStorage.removeItem('japhub_submission_filters')
  }, [])
  
  return {
    filters,
    saveFilters,
    loadFilters,
    clearFilters
  }
}

export default useSubmissionCache
