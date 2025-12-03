/**
 * Cliente HTTP unificado para todas as aplicações
 */
import { ApiRequestConfig, ApiClientConfig } from '../types/ApiResponse';
export declare class ApiClient {
    private config;
    private errorHandler;
    constructor(config?: Partial<ApiClientConfig>);
    /**
     * Obtém headers de autenticação
     * Agora retorna Promise para permitir renovação automática
     */
    private getAuthHeaders;
    /**
     * Cria URL completa
     */
    private buildURL;
    /**
     * Cria configuração de fetch com timeout
     */
    private createFetchConfig;
    /**
     * Processa resposta da API
     */
    private processResponse;
    /**
     * Executa requisição com retry automático
     */
    private executeWithRetry;
    /**
     * GET request
     */
    get<T>(endpoint: string, config?: Partial<ApiRequestConfig>): Promise<T>;
    /**
     * POST request
     */
    post<T>(endpoint: string, data?: any, config?: Partial<ApiRequestConfig>): Promise<T>;
    /**
     * PUT request
     */
    put<T>(endpoint: string, data?: any, config?: Partial<ApiRequestConfig>): Promise<T>;
    /**
     * PATCH request
     */
    patch<T>(endpoint: string, data?: any, config?: Partial<ApiRequestConfig>): Promise<T>;
    /**
     * DELETE request
     */
    delete<T>(endpoint: string, config?: Partial<ApiRequestConfig>): Promise<T>;
    /**
     * Upload de arquivo
     */
    upload<T>(endpoint: string, file: File, config?: Partial<ApiRequestConfig>): Promise<T>;
    /**
     * Verifica se o backend está online
     */
    checkHealth(): Promise<boolean>;
    /**
     * Atualiza configuração
     */
    updateConfig(newConfig: Partial<ApiClientConfig>): void;
    /**
     * Obtém configuração atual
     */
    getConfig(): ApiClientConfig;
}
//# sourceMappingURL=ApiClient.d.ts.map