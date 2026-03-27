/**
 * Cliente HTTP unificado para todas as aplicações
 * Inclui silent refresh automático em respostas 401
 */

import { ApiResponse, ApiRequestConfig, ApiClientConfig } from '../types/ApiResponse';
import { ApiError } from '../types/ApiError';
import { ErrorHandler } from './ErrorHandler';
import { APP_CONFIG, STORAGE_KEYS, redirectTo } from '../utils/config';
import { ensureValidToken } from '../utils/tokenValidation';
import { clearAuth, isTokenExpired } from '../utils/auth';

export class ApiClient {
  private config: ApiClientConfig;
  private errorHandler: ErrorHandler;

  constructor(config: Partial<ApiClientConfig> = {}) {
    this.config = {
      baseURL: config.baseURL || APP_CONFIG.API_BASE_URL,
      timeout: config.timeout || APP_CONFIG.API_TIMEOUT,
      retries: config.retries || APP_CONFIG.API_RETRIES,
      retryDelay: config.retryDelay || 1000,
      defaultHeaders: {
        'Content-Type': 'application/json',
        ...config.defaultHeaders
      }
    };
    this.errorHandler = ErrorHandler.getInstance();
  }

  /**
   * Obtém headers de autenticação.
   * Usa ensureValidToken para renovar automaticamente se expirado.
   */
  private async getAuthHeaders(): Promise<Record<string, string>> {
    try {
      const token = await ensureValidToken();
      if (token) {
        return { 'Authorization': `Bearer ${token}` };
      }
    } catch (error) {
      console.warn('[ApiClient] Erro ao obter token válido:', error);
    }

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (token?.trim()) {
        return { 'Authorization': `Bearer ${token.trim()}` };
      }
    }

    return {};
  }

  /**
   * Cria URL completa
   */
  private buildURL(endpoint: string): string {
    // Remover barra final do baseURL se existir
    const baseURL = this.config.baseURL.replace(/\/$/, '');
    
    // Garantir que o endpoint comece com /
    let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    
    // Remover prefixo /api/ se o endpoint começar com ele (baseURL já contém /api)
    // Isso previne duplicação: /api/api/users -> /api/users
    if (cleanEndpoint.startsWith('/api/')) {
      cleanEndpoint = cleanEndpoint.substring(4); // Remove '/api'
      // Garantir que ainda comece com /
      if (!cleanEndpoint.startsWith('/')) {
        cleanEndpoint = `/${cleanEndpoint}`;
      }
    }
    
    return `${baseURL}${cleanEndpoint}`;
  }

  /**
   * Cria configuração de fetch com timeout
   */
  private async createFetchConfig(config: ApiRequestConfig): Promise<RequestInit> {
    // Se um signal externo foi fornecido, usar ele. Caso contrário, criar um novo para timeout
    let signal: AbortSignal;
    let timeoutId: NodeJS.Timeout | null = null;
    
    if (config.signal) {
      // Usar signal externo (permite cancelamento externo)
      signal = config.signal;
    } else {
      // Criar novo controller apenas para timeout
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
      signal = controller.signal;
    }

    const headers = {
      ...this.config.defaultHeaders,
      ...config.headers
    };

    if (!config.skipAuth) {
      const authHeaders = await this.getAuthHeaders();
      Object.assign(headers, authHeaders);
    }

    return {
      method: config.method,
      headers,
      body: config.body ? JSON.stringify(config.body) : undefined,
      signal
    };
  }

  /**
   * Processa resposta da API
   */
  private async processResponse<T>(response: Response, endpoint: string): Promise<T> {
    clearTimeout(this.config.timeout);

    if (!response.ok) {
      let errorData: any = {};
      const contentType = response.headers.get('content-type');
      
      try {
        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json();
        } else {
          const text = await response.text();
          if (text) {
            try {
              errorData = JSON.parse(text);
            } catch {
              errorData = { message: text || `HTTP ${response.status}` };
            }
          } else {
            errorData = { message: `HTTP ${response.status}: ${response.statusText}` };
          }
        }
      } catch (parseError) {
        errorData = { message: `HTTP ${response.status}: ${response.statusText}` };
      }
      
      const error = new Error(errorData.message || `HTTP ${response.status}`);
      (error as any).status = response.status;
      (error as any).response = { data: errorData };
      throw error;
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      throw new Error(`Resposta não é JSON válido: ${text.substring(0, 100)}`);
    }

    const data: ApiResponse<T> = await response.json();
    
    if (!data.success) {
      const error = new Error(data.error?.message || 'Erro na resposta da API');
      (error as any).status = data.error?.statusCode || 500;
      (error as any).response = { data: data.error };
      throw error;
    }

    return data.data as T;
  }

  /**
   * Executa requisição com retry automático e silent refresh em 401
   */
  private async executeWithRetry<T>(
    endpoint: string, 
    config: ApiRequestConfig, 
    retryCount = 0,
    hasRetriedAuth = false
  ): Promise<T> {
    try {
      const url = this.buildURL(endpoint);
      const fetchConfig = await this.createFetchConfig(config);
      
      const response = await fetch(url, fetchConfig);

      // Silent refresh: se 401 e ainda não tentou refresh, renova e re-executa
      if (response.status === 401 && !hasRetriedAuth && !config.skipAuth) {
        console.log('[ApiClient] 401 recebido, tentando silent refresh...');
        try {
          const newToken = await ensureValidToken();
          if (newToken) {
            return this.executeWithRetry(endpoint, config, retryCount, true);
          }
        } catch {
          // refresh falhou, continua para tratar como 401 normal
        }

        // Refresh falhou — limpar auth e redirecionar
        clearAuth();
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          redirectTo.login({ endSession: true });
        }
      }
      
      return await this.processResponse<T>(response, endpoint);
    } catch (error) {
      // Se é erro 401 e não tentou refresh ainda
      if ((error as any).status === 401 && !hasRetriedAuth && !config.skipAuth) {
        try {
          const newToken = await ensureValidToken();
          if (newToken) {
            return this.executeWithRetry(endpoint, config, retryCount, true);
          }
        } catch {
          // refresh falhou
        }

        clearAuth();
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          redirectTo.login({ endSession: true });
        }
        throw this.errorHandler.handle(error, endpoint);
      }

      // Retry em erros de rede
      if (
        retryCount < this.config.retries && 
        ((error as any).name === 'TypeError' && (error as any).message?.includes('fetch')) ||
        (error as any).message?.includes('ERR_INSUFFICIENT_RESOURCES') ||
        (error as any).message?.includes('Failed to fetch')
      ) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.executeWithRetry(endpoint, config, retryCount + 1, hasRetriedAuth);
      }

      // Retry em timeout
      if (
        retryCount < this.config.retries && 
        (error as any).name === 'AbortError'
      ) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.executeWithRetry(endpoint, config, retryCount + 1, hasRetriedAuth);
      }

      throw this.errorHandler.handle(error, endpoint);
    }
  }

  /**
   * GET request
   */
  public async get<T>(endpoint: string, config: Partial<ApiRequestConfig> = {}): Promise<T> {
    return this.executeWithRetry<T>(endpoint, {
      method: 'GET',
      ...config
    });
  }

  /**
   * POST request
   */
  public async post<T>(endpoint: string, data?: any, config: Partial<ApiRequestConfig> = {}): Promise<T> {
    return this.executeWithRetry<T>(endpoint, {
      method: 'POST',
      body: data,
      ...config
    });
  }

  /**
   * PUT request
   */
  public async put<T>(endpoint: string, data?: any, config: Partial<ApiRequestConfig> = {}): Promise<T> {
    return this.executeWithRetry<T>(endpoint, {
      method: 'PUT',
      body: data,
      ...config
    });
  }

  /**
   * PATCH request
   */
  public async patch<T>(endpoint: string, data?: any, config: Partial<ApiRequestConfig> = {}): Promise<T> {
    return this.executeWithRetry<T>(endpoint, {
      method: 'PATCH',
      body: data,
      ...config
    });
  }

  /**
   * DELETE request
   */
  public async delete<T>(endpoint: string, config: Partial<ApiRequestConfig> = {}): Promise<T> {
    return this.executeWithRetry<T>(endpoint, {
      method: 'DELETE',
      ...config
    });
  }

  /**
   * Upload de arquivo
   */
  public async upload<T>(endpoint: string, file: File, config: Partial<ApiRequestConfig> = {}): Promise<T> {
    const formData = new FormData();
    formData.append('file', file);

    return this.executeWithRetry<T>(endpoint, {
      method: 'POST',
      body: formData,
      headers: {
        // Remove Content-Type para permitir que o browser defina o boundary
        'Content-Type': undefined as any,
        ...config.headers
      }
    });
  }

  /**
   * Verifica se o backend está online
   */
  public async checkHealth(): Promise<boolean> {
    try {
      await this.get('/health');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Atualiza configuração
   */
  public updateConfig(newConfig: Partial<ApiClientConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Obtém configuração atual
   */
  public getConfig(): ApiClientConfig {
    return { ...this.config };
  }
}
