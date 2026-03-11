/**
 * Hook personalizado para gerenciar estado do histórico de submissões
 * Estados: loading, error, data, filters, pagination
 * Métodos: fetchSubmissions, applyFilters, search, loadMore
 * Cache: localStorage para persistência de filtros
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { FormSubmission } from '../types/form'
import { submissionHistoryApi, SubmissionFilters, PaginationParams } from '../services/submissionHistoryApi'
import { useSubmissionCache } from './useSubmissionCache'
import { SortOption } from '../components/submissions/SortOptions'

interface UseSubmissionHistoryState {
  // Estados de dados
  submissions: FormSubmission[]
  stats: {
    total: number
    pending: number
    approved: number
    rejected: number
    thisMonth: number
    lastMonth: number
  } | null
  
  // Estados de UI
  isLoading: boolean
  isRefreshing: boolean
  isLoadingMore: boolean
  error: string | null
  
  // Estados de filtros e paginação
  filters: SubmissionFilters
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  
  // Estados de busca e ordenação
  searchQuery: string
  isSearching: boolean
  sortOption: SortOption
  
  // Estados computados
  hasMore: boolean
  isEmpty: boolean
  hasError: boolean
}

interface UseSubmissionHistoryActions {
  // Ações de dados
  fetchSubmissions: () => Promise<void>
  refreshSubmissions: () => Promise<void>
  loadMore: () => Promise<void>
  fetchStats: () => Promise<void>
  
  // Ações de filtros
  applyFilters: (newFilters: Partial<SubmissionFilters>) => void
  clearFilters: () => void
  setStatusFilter: (status: 'pending' | 'approved' | 'rejected' | 'all') => void
  setDateRangeFilter: (start: string, end: string) => void
  setFormFilter: (formId: string | undefined) => void
  
  // Ações de busca e ordenação
  search: (query: string) => void
  clearSearch: () => void
  setSortOption: (sort: SortOption) => void
  
  // Ações de paginação
  goToPage: (page: number) => void
  setPageSize: (limit: number) => void
  
  // Ações de cache
  invalidateCache: () => void
  preloadData: () => Promise<void>
  
  // Ações de erro
  clearError: () => void
  retry: () => Promise<void>
}

interface UseSubmissionHistoryOptions {
  userId: string
  initialFilters?: Partial<SubmissionFilters>
  initialPagination?: Partial<PaginationParams>
  autoFetch?: boolean
  cacheKey?: string
}

const STORAGE_PREFIX = 'japhub_submission_history_'

export function useSubmissionHistory({
  userId,
  initialFilters = {},
  initialPagination = { page: 1, limit: 10 },
  autoFetch = true,
  cacheKey = 'default'
}: UseSubmissionHistoryOptions): UseSubmissionHistoryState & UseSubmissionHistoryActions {
  
  // Cache inteligente
  const cache = useSubmissionCache({
    ttl: 5 * 60 * 1000, // 5 minutos
    maxSize: 10 * 1024 * 1024, // 10MB
    version: '1.0.0'
  })
  
  // Estados principais
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [stats, setStats] = useState<UseSubmissionHistoryState['stats']>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Estados de filtros e paginação
  const [filters, setFilters] = useState<SubmissionFilters>({
    status: 'all',
    ...initialFilters
  })
  const [pagination, setPagination] = useState({
    page: initialPagination.page || 1,
    limit: initialPagination.limit || 10,
    total: 0,
    totalPages: 0
  })
  
  // Estados de busca e ordenação
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [sortOption, setSortOption] = useState<SortOption>({
    field: 'createdAt',
    direction: 'desc',
    label: 'Data (mais recente)',
    icon: null
  })

  // Cache key para localStorage
  const storageKey = `${STORAGE_PREFIX}${cacheKey}_${userId}`

  // Carregar filtros salvos do localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const { filters: savedFilters, pagination: savedPagination } = JSON.parse(saved)
        if (savedFilters) {
          setFilters(prev => ({ ...prev, ...savedFilters }))
        }
        if (savedPagination) {
          setPagination(prev => ({ ...prev, ...savedPagination }))
        }
      }
    } catch (error) {
      console.warn('Erro ao carregar filtros salvos:', error)
    }
  }, [storageKey])

  // Salvar filtros no localStorage
  const saveToStorage = useCallback((newFilters: SubmissionFilters, newPagination: typeof pagination) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        filters: newFilters,
        pagination: newPagination
      }))
    } catch (error) {
      console.warn('Erro ao salvar filtros:', error)
    }
  }, [storageKey])

  // Função principal para buscar submissões
  const fetchSubmissions = useCallback(async (isRefresh = false, isLoadMore = false) => {
    if (!userId) return

    try {
      if (isRefresh) {
        setIsRefreshing(true)
      } else if (isLoadMore) {
        setIsLoadingMore(true)
      } else {
        setIsLoading(true)
      }
      
      setError(null)

      const response = await submissionHistoryApi.getSubmissions(
        userId,
        { ...filters, search: searchQuery || undefined, sortBy: sortOption.field, sortOrder: sortOption.direction },
        { page: pagination.page, limit: pagination.limit }
      )

      if (isLoadMore) {
        setSubmissions(prev => [...prev, ...response.submissions])
      } else {
        setSubmissions(response.submissions)
      }
      
      setPagination(response.pagination)
      
      // Salvar estado no localStorage
      saveToStorage(filters, response.pagination)
      
    } catch (error: any) {
      setError(error.message || 'Erro ao carregar histórico de submissões')
      console.error('Erro ao buscar submissões:', error)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
      setIsLoadingMore(false)
    }
  }, [userId, filters, searchQuery, pagination.page, pagination.limit, sortOption.field, sortOption.direction, saveToStorage])

  // Buscar estatísticas
  const fetchStats = useCallback(async () => {
    if (!userId) return

    try {
      const statsData = await submissionHistoryApi.getSubmissionStats(userId)
      setStats(statsData)
    } catch (error: any) {
      console.error('Erro ao buscar estatísticas:', error)
    }
  }, [userId])

  // Aplicar filtros
  const applyFilters = useCallback((newFilters: Partial<SubmissionFilters>) => {
    setFilters(prev => {
      const updated = { ...prev, ...newFilters }
      saveToStorage(updated, pagination)
      return updated
    })
    setPagination(prev => ({ ...prev, page: 1 })) // Reset para primeira página
  }, [pagination, saveToStorage])

  // Limpar filtros
  const clearFilters = useCallback(() => {
    const clearedFilters = { status: 'all' as const }
    setFilters(clearedFilters)
    setPagination(prev => ({ ...prev, page: 1 }))
    saveToStorage(clearedFilters, pagination)
  }, [pagination, saveToStorage])

  // Filtros específicos
  const setStatusFilter = useCallback((status: 'pending' | 'approved' | 'rejected' | 'all') => {
    applyFilters({ status })
  }, [applyFilters])

  const setDateRangeFilter = useCallback((start: string, end: string) => {
    applyFilters({ dateRange: { start, end } })
  }, [applyFilters])

  const setFormFilter = useCallback((formId: string | undefined) => {
    applyFilters({ formId })
  }, [applyFilters])

  // Busca
  const search = useCallback((query: string) => {
    setSearchQuery(query)
    setIsSearching(query.length > 0)
    setPagination(prev => ({ ...prev, page: 1 })) // Reset para primeira página
  }, [])

  const clearSearch = useCallback(() => {
    setSearchQuery('')
    setIsSearching(false)
  }, [])

  // Ordenação
  const handleSortOptionChange = useCallback((sort: SortOption) => {
    setSortOption(sort)
    setPagination(prev => ({ ...prev, page: 1 })) // Reset para primeira página
  }, [])

  // Paginação
  const goToPage = useCallback((page: number) => {
    setPagination(prev => {
      const updated = { ...prev, page }
      saveToStorage(filters, updated)
      return updated
    })
  }, [filters, saveToStorage])

  const setPageSize = useCallback((limit: number) => {
    setPagination(prev => {
      const updated = { ...prev, limit, page: 1 }
      saveToStorage(filters, updated)
      return updated
    })
  }, [filters, saveToStorage])

  // Refs para evitar stale closures e controlar fetch unificado
  const fetchRef = useRef(fetchSubmissions)
  const fetchStatsRef = useRef(fetchStats)
  useEffect(() => { fetchRef.current = fetchSubmissions }, [fetchSubmissions])
  useEffect(() => { fetchStatsRef.current = fetchStats }, [fetchStats])
  const isFirstRenderRef = useRef(true)
  const isLoadMoreRef = useRef(false)

  // Carregar mais (paginação infinita)
  const loadMore = useCallback(() => {
    if (pagination.page < pagination.totalPages && !isLoadingMore) {
      isLoadMoreRef.current = true
      setPagination(prev => ({ ...prev, page: prev.page + 1 }))
    }
  }, [pagination.page, pagination.totalPages, isLoadingMore])

  // Refresh manual
  const refreshSubmissions = useCallback(async () => {
    await fetchSubmissions(true)
  }, [fetchSubmissions])

  // Limpar erro
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Retry
  const retry = useCallback(async () => {
    await fetchSubmissions()
  }, [fetchSubmissions])

  // Cache
  const invalidateCache = useCallback(() => {
    cache.invalidate()
  }, [cache])

  const preloadData = useCallback(async () => {
    if (!userId) return
    
    try {
      // Pré-carregar submissões
      await cache.preload(
        `submissions_${userId}`,
        () => submissionHistoryApi.getSubmissions(userId, filters, { page: 1, limit: 50 })
      )
      
      // Pré-carregar estatísticas
      await cache.preload(
        `stats_${userId}`,
        () => submissionHistoryApi.getSubmissionStats(userId)
      )
    } catch (error) {
      console.warn('Erro ao pré-carregar dados:', error)
    }
  }, [userId, filters, cache])

  // Effect unificado: mount, filtros, paginação e load more — evita double-fetch
  useEffect(() => {
    if (!userId) return

    const isLoadMore = isLoadMoreRef.current
    isLoadMoreRef.current = false

    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      if (autoFetch) {
        fetchRef.current()
        fetchStatsRef.current()
      }
      return
    }

    fetchRef.current(false, isLoadMore)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, autoFetch, filters, searchQuery, pagination.page, pagination.limit])

  // Valores computados
  const hasMore = pagination.page < pagination.totalPages
  const isEmpty = !isLoading && submissions.length === 0
  const hasError = !!error

  // Memoizar ações para evitar re-renders desnecessários
  const actions = useMemo(() => ({
    fetchSubmissions: () => fetchSubmissions(),
    refreshSubmissions,
    loadMore,
    fetchStats,
    applyFilters,
    clearFilters,
    setStatusFilter,
    setDateRangeFilter,
    setFormFilter,
    search,
    clearSearch,
    setSortOption: handleSortOptionChange,
    goToPage,
    setPageSize,
    invalidateCache,
    preloadData,
    clearError,
    retry
  }), [
    fetchSubmissions,
    refreshSubmissions,
    loadMore,
    fetchStats,
    applyFilters,
    clearFilters,
    setStatusFilter,
    setDateRangeFilter,
    setFormFilter,
    search,
    clearSearch,
    handleSortOptionChange,
    goToPage,
    setPageSize,
    invalidateCache,
    preloadData,
    clearError,
    retry
  ])

  return {
    // Estados
    submissions,
    stats,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    filters,
    pagination,
    searchQuery,
    isSearching,
    sortOption,
    
    // Ações
    ...actions,
    
    // Estados computados
    hasMore,
    isEmpty,
    hasError
  }
}
