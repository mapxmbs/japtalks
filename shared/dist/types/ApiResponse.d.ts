/**
 * Tipos de resposta padronizados para todas as aplicações
 */
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    error?: {
        type: string;
        message: string;
        userMessage: string;
        statusCode?: number;
    };
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    metadata?: {
        timestamp: string;
        version: string;
        requestId?: string;
    };
}
export interface ApiRequestConfig {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    headers?: Record<string, string>;
    body?: any;
    timeout?: number;
    retries?: number;
    retryDelay?: number;
    skipAuth?: boolean;
    signal?: AbortSignal;
}
export interface ApiClientConfig {
    baseURL: string;
    timeout: number;
    retries: number;
    retryDelay: number;
    defaultHeaders: Record<string, string>;
}
export interface LoadingState {
    isLoading: boolean;
    isRefreshing?: boolean;
    isRetrying?: boolean;
}
export interface ErrorState {
    error: any | null;
    hasError: boolean;
    retryCount: number;
    lastRetryAt?: string;
}
//# sourceMappingURL=ApiResponse.d.ts.map