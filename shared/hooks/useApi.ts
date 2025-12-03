/**
 * Hook para facilitar chamadas de API com estados de loading e erro
 */

import { useState, useEffect, useCallback } from 'react';
import { ApiClient } from '../services/ApiClient';
import { ApiError } from '../types/ApiError';
import { LoadingState, ErrorState } from '../types/ApiResponse';

interface UseApiOptions<T> {
  immediate?: boolean;
  onSuccess?: (data: T) => void;
  onError?: (error: ApiError) => void;
  retryOnError?: boolean;
  retryDelay?: number;
}

interface UseApiResult<T> {
  data: T | null;
  loading: LoadingState;
  error: ErrorState;
  execute: (...args: any[]) => Promise<T | null>;
  retry: () => Promise<T | null>;
  reset: () => void;
}

export function useApi<T = any>(
  apiCall: (apiClient: ApiClient, ...args: any[]) => Promise<T>,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  const {
    immediate = false,
    onSuccess,
    onError,
    retryOnError = true,
    retryDelay = 1000
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<LoadingState>({
    isLoading: false
  });
  const [error, setError] = useState<ErrorState>({
    error: null,
    hasError: false,
    retryCount: 0
  });

  const apiClient = new ApiClient();

  const execute = useCallback(async (...args: any[]): Promise<T | null> => {
    setLoading({ isLoading: true });
    setError({ error: null, hasError: false, retryCount: error.retryCount });

    try {
      const result = await apiCall(apiClient, ...args);
      setData(result);
      setLoading({ isLoading: false });
      
      if (onSuccess) {
        onSuccess(result);
      }
      
      return result;
    } catch (err) {
      const apiError = err as ApiError;
      const newErrorState: ErrorState = {
        error: apiError,
        hasError: true,
        retryCount: error.retryCount,
        lastRetryAt: new Date().toISOString()
      };

      setError(newErrorState);
      setLoading({ isLoading: false });

      if (onError) {
        onError(apiError);
      }

      return null;
    }
  }, [apiCall, apiClient, onSuccess, onError, error.retryCount]);

  const retry = useCallback(async (): Promise<T | null> => {
    if (!retryOnError || error.retryCount >= 3) {
      return null;
    }

    setLoading({ isLoading: true, isRetrying: true });
    setError(prev => ({
      ...prev,
      retryCount: prev.retryCount + 1,
      lastRetryAt: new Date().toISOString()
    }));

    // Aguarda um pouco antes de tentar novamente
    await new Promise(resolve => setTimeout(resolve, retryDelay));

    try {
      const result = await apiCall(apiClient);
      setData(result);
      setLoading({ isLoading: false, isRetrying: false });
      setError({ error: null, hasError: false, retryCount: 0 });
      
      if (onSuccess) {
        onSuccess(result);
      }
      
      return result;
    } catch (err) {
      const apiError = err as ApiError;
      setError(prev => ({
        ...prev,
        error: apiError,
        hasError: true
      }));
      setLoading({ isLoading: false, isRetrying: false });

      if (onError) {
        onError(apiError);
      }

      return null;
    }
  }, [apiCall, apiClient, retryOnError, retryDelay, onSuccess, onError, error.retryCount]);

  const reset = useCallback(() => {
    setData(null);
    setLoading({ isLoading: false });
    setError({ error: null, hasError: false, retryCount: 0 });
  }, []);

  // Executa imediatamente se solicitado
  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [immediate, execute]);

  return {
    data,
    loading,
    error,
    execute,
    retry,
    reset
  };
}

/**
 * Hook específico para GET requests
 */
export function useGet<T = any>(
  endpoint: string,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  return useApi<T>(
    (apiClient: ApiClient) => apiClient.get<T>(endpoint),
    options
  );
}

/**
 * Hook específico para POST requests
 */
export function usePost<T = any>(
  endpoint: string,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  return useApi<T>(
    (apiClient: ApiClient, data?: any) => apiClient.post<T>(endpoint, data),
    options
  );
}

/**
 * Hook específico para PUT requests
 */
export function usePut<T = any>(
  endpoint: string,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  return useApi<T>(
    (apiClient: ApiClient, data?: any) => apiClient.put<T>(endpoint, data),
    options
  );
}

/**
 * Hook específico para DELETE requests
 */
export function useDelete<T = any>(
  endpoint: string,
  options: UseApiOptions<T> = {}
): UseApiResult<T> {
  return useApi<T>(
    (apiClient: ApiClient) => apiClient.delete<T>(endpoint),
    options
  );
}
