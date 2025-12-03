/**
 * Hook para facilitar chamadas de API com estados de loading e erro
 */
import { useState, useEffect, useCallback } from 'react';
import { ApiClient } from '../services/ApiClient';
export function useApi(apiCall, options = {}) {
    const { immediate = false, onSuccess, onError, retryOnError = true, retryDelay = 1000 } = options;
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState({
        isLoading: false
    });
    const [error, setError] = useState({
        error: null,
        hasError: false,
        retryCount: 0
    });
    const apiClient = new ApiClient();
    const execute = useCallback(async (...args) => {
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
        }
        catch (err) {
            const apiError = err;
            const newErrorState = {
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
    const retry = useCallback(async () => {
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
        }
        catch (err) {
            const apiError = err;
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
export function useGet(endpoint, options = {}) {
    return useApi((apiClient) => apiClient.get(endpoint), options);
}
/**
 * Hook específico para POST requests
 */
export function usePost(endpoint, options = {}) {
    return useApi((apiClient, data) => apiClient.post(endpoint, data), options);
}
/**
 * Hook específico para PUT requests
 */
export function usePut(endpoint, options = {}) {
    return useApi((apiClient, data) => apiClient.put(endpoint, data), options);
}
/**
 * Hook específico para DELETE requests
 */
export function useDelete(endpoint, options = {}) {
    return useApi((apiClient) => apiClient.delete(endpoint), options);
}
//# sourceMappingURL=useApi.js.map