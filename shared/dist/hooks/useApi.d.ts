/**
 * Hook para facilitar chamadas de API com estados de loading e erro
 */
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
export declare function useApi<T = any>(apiCall: (apiClient: ApiClient, ...args: any[]) => Promise<T>, options?: UseApiOptions<T>): UseApiResult<T>;
/**
 * Hook específico para GET requests
 */
export declare function useGet<T = any>(endpoint: string, options?: UseApiOptions<T>): UseApiResult<T>;
/**
 * Hook específico para POST requests
 */
export declare function usePost<T = any>(endpoint: string, options?: UseApiOptions<T>): UseApiResult<T>;
/**
 * Hook específico para PUT requests
 */
export declare function usePut<T = any>(endpoint: string, options?: UseApiOptions<T>): UseApiResult<T>;
/**
 * Hook específico para DELETE requests
 */
export declare function useDelete<T = any>(endpoint: string, options?: UseApiOptions<T>): UseApiResult<T>;
export {};
//# sourceMappingURL=useApi.d.ts.map