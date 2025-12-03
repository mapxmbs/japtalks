/**
 * Hook personalizado para chamadas de API com configuração específica do submission-app
 * 
 * Este hook utiliza a biblioteca compartilhada @japhub/shared para fornecer:
 * - ApiClient unificado com configuração padronizada
 * - ErrorHandler para conversão automática de erros JavaScript para ApiError
 * - Estados de loading, error e retry consistentes
 * - Integração completa com ErrorToast e outros componentes compartilhados
 * 
 * @author JAPHub Team
 * @version 1.0.0
 * @since 2025-10-02
 */

import { useState, useEffect, useCallback } from 'react'
import { ErrorHandler, ApiError } from '@japhub/shared'
import { publicApiClient } from '../services/PublicApiClient'

/**
 * Opções de configuração para o hook useApiWithConfig
 */
interface UseApiWithConfigOptions {
  /** Executa a chamada imediatamente ao montar o componente */
  immediate?: boolean
  /** Callback executado quando a chamada é bem-sucedida */
  onSuccess?: (data: any) => void
  /** Callback executado quando ocorre um erro */
  onError?: (error: ApiError) => void
  /** Habilita retry automático em caso de erro */
  retryOnError?: boolean
  /** Delay entre tentativas de retry em milissegundos */
  retryDelay?: number
}

/**
 * Hook principal para chamadas de API com configuração específica
 * 
 * @template T Tipo de dados retornado pela API
 * @param apiCall Função que executa a chamada da API usando o ApiClient
 * @param options Opções de configuração do hook
 * @returns Objeto com dados, estados de loading/error e funções de controle
 * 
 * @example
 * ```typescript
 * const { data, loading, error, execute, retry } = useApiWithConfig<Form[]>(
 *   (apiClient) => apiClient.get('/public/forms'),
 *   { immediate: true, retryOnError: true }
 * )
 * ```
 */
export function useApiWithConfig<T = any>(
  apiCall: (apiClient: typeof publicApiClient, ...args: any[]) => Promise<T>,
  options: UseApiWithConfigOptions = {}
) {
  const { 
    immediate = false, 
    onSuccess, 
    onError, 
    retryOnError = true, 
    retryDelay = 1000 
  } = options

  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState({ isLoading: false, isRetrying: false })
  const [error, setError] = useState({
    error: null as ApiError | null,
    hasError: false,
    retryCount: 0
  })

  // Usar PublicApiClient para rotas públicas (sem autenticação)
  const apiClient = publicApiClient
  const errorHandler = ErrorHandler.getInstance()

  const execute = useCallback(async (...args: any[]) => {
    setLoading({ isLoading: true, isRetrying: false })
    setError({ error: null, hasError: false, retryCount: error.retryCount })
    
    try {
      const result = await apiCall(apiClient, ...args)
      setData(result)
      setLoading({ isLoading: false, isRetrying: false })
      
      if (onSuccess) {
        onSuccess(result)
      }
      
      return result
    } catch (err) {
      // Converter erro JavaScript nativo para ApiError usando ErrorHandler
      const apiError = errorHandler.handle(err, 'api-call')
      const newErrorState = {
        error: apiError,
        hasError: true,
        retryCount: error.retryCount,
        lastRetryAt: new Date().toISOString()
      }
      
      setError(newErrorState)
      setLoading({ isLoading: false, isRetrying: false })
      
      if (onError) {
        onError(apiError)
      }
      
      return null
    }
  }, [apiCall, apiClient, errorHandler, onSuccess, onError, error.retryCount])

  const retry = useCallback(async () => {
    if (!retryOnError || error.retryCount >= 3) {
      return null
    }
    
    setLoading({ isLoading: true, isRetrying: true })
    setError(prev => ({
      ...prev,
      retryCount: prev.retryCount + 1,
      lastRetryAt: new Date().toISOString()
    }))
    
    await new Promise(resolve => setTimeout(resolve, retryDelay))
    
    try {
      const result = await apiCall(apiClient)
      setData(result)
      setLoading({ isLoading: false, isRetrying: false })
      setError({ error: null, hasError: false, retryCount: 0 })
      
      if (onSuccess) {
        onSuccess(result)
      }
      
      return result
    } catch (err) {
      // Converter erro JavaScript nativo para ApiError usando ErrorHandler
      const apiError = errorHandler.handle(err, 'api-call-retry')
      setError(prev => ({
        ...prev,
        error: apiError,
        hasError: true
      }))
      setLoading({ isLoading: false, isRetrying: false })
      
      if (onError) {
        onError(apiError)
      }
      
      return null
    }
  }, [apiCall, apiClient, errorHandler, retryOnError, retryDelay, onSuccess, onError, error.retryCount])

  const reset = useCallback(() => {
    setData(null)
    setLoading({ isLoading: false, isRetrying: false })
    setError({ error: null, hasError: false, retryCount: 0 })
  }, [])

  // Executa imediatamente se solicitado
  useEffect(() => {
    if (immediate) {
      execute()
    }
  }, [immediate]) // Removido execute das dependências para evitar loop infinito

  return {
    data,
    loading,
    error,
    execute,
    retry,
    reset
  }
}

/**
 * Hook específico para requisições GET com configuração padronizada
 * 
 * @template T Tipo de dados retornado pela API
 * @param endpoint Endpoint da API (ex: '/public/forms' - sem /api pois já está no baseURL)
 * @param options Opções de configuração do hook
 * @returns Objeto com dados, estados de loading/error e funções de controle
 * 
 * @example
 * ```typescript
 * const { data: forms, loading, error } = useGetWithConfig<Form[]>(
 *   '/public/forms',
 *   { immediate: true }
 * )
 * ```
 */
export function useGetWithConfig<T = any>(endpoint: string, options: UseApiWithConfigOptions = {}) {
  return useApiWithConfig<T>(
    (apiClient) => apiClient.get(endpoint),
    options
  )
}

/**
 * Hook específico para requisições POST com configuração padronizada
 * 
 * @template T Tipo de dados retornado pela API
 * @param endpoint Endpoint da API (ex: '/public/submissions' - sem /api pois já está no baseURL)
 * @param options Opções de configuração do hook
 * @returns Objeto com dados, estados de loading/error e funções de controle
 * 
 * @example
 * ```typescript
 * const { data: submission, loading, error, execute } = usePostWithConfig<FormSubmission>(
 *   '/public/submissions',
 *   { retryOnError: true }
 * )
 * 
 * // Para enviar dados
 * const handleSubmit = (formData) => {
 *   execute(formData)
 * }
 * ```
 */
export function usePostWithConfig<T = any>(endpoint: string, options: UseApiWithConfigOptions = {}) {
  return useApiWithConfig<T>(
    (apiClient, data: any) => apiClient.post(endpoint, data),
    options
  )
}
