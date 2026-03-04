/**
 * Hooks personalizados que usam a instância global do ApiClient
 */

import { useCallback, useEffect, useState, useRef } from 'react';
import { ApiError } from '@japhub/shared';
import { LoadingState, ErrorState } from '@japhub/shared';
import { sharedApiClient } from '../services/sharedApiClient';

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

function useApi<T = any>(
  apiCall: (...args: any[]) => Promise<T>,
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

  // Usar refs para evitar dependências instáveis
  const errorRef = useRef(error);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  // Atualizar refs quando as props mudarem
  useEffect(() => {
    errorRef.current = error;
  }, [error]);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const execute = useCallback(async (...args: any[]): Promise<T | null> => {
    setLoading({ isLoading: true });
    setError((prev: ErrorState) => ({ ...prev, error: null, hasError: false }));

    try {
      const result = await apiCall(...args);
      setData(result);
      setLoading({ isLoading: false });
      
      if (onSuccessRef.current) {
        onSuccessRef.current(result);
      }
      
      return result;
    } catch (err) {
      const apiError = err as ApiError;
      const newErrorState: ErrorState = {
        error: apiError,
        hasError: true,
        retryCount: errorRef.current.retryCount,
        lastRetryAt: new Date().toISOString()
      };

      setError(newErrorState);
      setLoading({ isLoading: false });

      if (onErrorRef.current) {
        onErrorRef.current(apiError);
      }

      return null;
    }
  }, [apiCall]);

  const retry = useCallback(async (): Promise<T | null> => {
    if (retryOnError && errorRef.current.hasError) {
      const newRetryCount = errorRef.current.retryCount + 1;
      setError((prev: ErrorState) => ({ ...prev, retryCount: newRetryCount }));
      
      // Aguardar antes de tentar novamente
      await new Promise(resolve => setTimeout(resolve, retryDelay));
      
      return execute();
    }
    return null;
  }, [execute, retryOnError, retryDelay]);

  const reset = useCallback(() => {
    setData(null);
    setLoading({ isLoading: false });
    setError({ error: null, hasError: false, retryCount: 0 });
  }, []);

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
 * Hook para GET requests usando a instância global do ApiClient
 */
export function useGet<T = any>(
  endpoint: string,
  options: any = {}
) {
  const apiCall = useCallback(
    () => sharedApiClient.get<T>(endpoint),
    [endpoint]
  );
  
  return useApi<T>(apiCall, options);
}

/**
 * Hook para POST requests usando a instância global do ApiClient
 */
export function usePost<T = any>(
  endpoint: string,
  options: any = {}
) {
  const apiCall = useCallback(
    (data?: any) => sharedApiClient.post<T>(endpoint, data),
    [endpoint]
  );
  
  return useApi<T>(apiCall, options);
}

/**
 * Hook para PUT requests usando a instância global do ApiClient
 */
export function usePut<T = any>(
  endpoint: string,
  options: any = {}
) {
  const apiCall = useCallback(
    (data?: any) => sharedApiClient.put<T>(endpoint, data),
    [endpoint]
  );
  
  return useApi<T>(apiCall, options);
}

/**
 * Hook para DELETE requests usando a instância global do ApiClient
 */
export function useDelete<T = any>(
  endpoint: string,
  options: any = {}
) {
  const apiCall = useCallback(
    () => sharedApiClient.delete<T>(endpoint),
    [endpoint]
  );
  
  return useApi<T>(apiCall, options);
}
