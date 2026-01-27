/**
 * Cliente HTTP unificado para todas as aplicações
 */

import { ApiResponse, ApiRequestConfig, ApiClientConfig } from '../types/ApiResponse';
import { ApiError } from '../types/ApiError';
import { ErrorHandler } from './ErrorHandler';
import { APP_CONFIG } from '../utils/config';
import { ensureValidToken } from '../utils/tokenValidation';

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
    
    // Log da configuração para debug
    console.log('🔧 [ApiClient] Configuração:', {
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      retries: this.config.retries
    });
  }

  /**
   * Obtém headers de autenticação
   * Agora retorna Promise para permitir renovação automática
   */
  private async getAuthHeaders(): Promise<Record<string, string>> {
    // Primeiro, tentar buscar token diretamente do localStorage (mais rápido e confiável)
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('japhub_token');
      if (token && token.trim()) {
        console.log('✅ [ApiClient] Token encontrado no localStorage');
        return {
          'Authorization': `Bearer ${token.trim()}`
        };
      }
    }
    
    // Se não encontrou no localStorage, tentar ensureValidToken (pode renovar token expirado)
    try {
      const token = await ensureValidToken();
      if (token) {
        console.log('✅ [ApiClient] Token obtido via ensureValidToken');
        return {
          'Authorization': `Bearer ${token}`
        };
      }
    } catch (error) {
      console.warn('⚠️ [ApiClient] Erro ao obter token via ensureValidToken:', error);
    }
    
    console.warn('⚠️ [ApiClient] Nenhum token encontrado');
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
    
    // Construir URL final
    const finalURL = `${baseURL}${cleanEndpoint}`;
    
    console.log('🔗 [ApiClient] Construindo URL:', {
      originalBaseURL: this.config.baseURL,
      cleanedBaseURL: baseURL,
      originalEndpoint: endpoint,
      cleanEndpoint,
      finalURL
    });
    
    return finalURL;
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

    // Só adiciona headers de autenticação se não for especificado para não incluir
    if (!config.skipAuth) {
      const authHeaders = await this.getAuthHeaders();
      const hasAuth = Object.keys(authHeaders).length > 0;
      
      console.log('🔐 [ApiClient] Headers de autenticação:', {
        hasAuthHeaders: hasAuth,
        authKeys: Object.keys(authHeaders),
        authHeaderPreview: hasAuth ? (authHeaders['Authorization']?.substring(0, 30) + '...') : 'N/A'
      });
      
      if (hasAuth) {
        Object.assign(headers, authHeaders);
      } else {
        console.error('❌ [ApiClient] ATENÇÃO: Requisição será enviada SEM token de autenticação!');
      }
    } else {
      console.log('⏭️ [ApiClient] Autenticação ignorada (skipAuth=true)');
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
   * Executa requisição com retry automático
   */
  private async executeWithRetry<T>(
    endpoint: string, 
    config: ApiRequestConfig, 
    retryCount = 0
  ): Promise<T> {
    try {
      const url = this.buildURL(endpoint);
      const fetchConfig = await this.createFetchConfig(config);
      
      const headersObj = fetchConfig.headers as Record<string, string>;
      const authHeader = headersObj?.['Authorization'] || headersObj?.['authorization'];
      
      console.log('🌐 [ApiClient] Fazendo requisição:', {
        method: config.method,
        url,
        endpoint,
        baseURL: this.config.baseURL,
        hasAuth: !!authHeader,
        authHeader: authHeader ? authHeader.substring(0, 30) + '...' : undefined,
        allHeaders: Object.keys(headersObj || {}),
        body: config.body ? JSON.stringify(config.body).substring(0, 100) : undefined
      });
      
      // Verificar se o token realmente está sendo enviado
      if (!authHeader && !config.skipAuth) {
        console.error('❌ [ApiClient] ERRO CRÍTICO: Requisição sendo enviada SEM token!', {
          url,
          method: config.method,
          localStorageToken: typeof window !== 'undefined' ? (localStorage.getItem('japhub_token') ? 'Present' : 'Missing') : 'N/A (SSR)'
        });
      }
      
      const response = await fetch(url, fetchConfig);
      
      console.log('📡 [ApiClient] Resposta recebida:', {
        url,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });
      
      return await this.processResponse<T>(response, endpoint);
    } catch (error) {
      // Se é erro de rede e ainda temos tentativas, tenta novamente
      if (
        retryCount < this.config.retries && 
        ((error as any).name === 'TypeError' && (error as any).message.includes('fetch')) ||
        (error as any).message.includes('ERR_INSUFFICIENT_RESOURCES') ||
        (error as any).message.includes('Failed to fetch')
      ) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.executeWithRetry(endpoint, config, retryCount + 1);
      }

      // Se é erro de timeout e ainda temos tentativas, tenta novamente
      if (
        retryCount < this.config.retries && 
        (error as any).name === 'AbortError'
      ) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.executeWithRetry(endpoint, config, retryCount + 1);
      }

      // Se não é um erro de rede/timeout, ou esgotaram as tentativas, trata o erro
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
