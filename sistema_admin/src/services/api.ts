import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import toast from 'react-hot-toast';
import { ApiClient, ErrorHandler, redirectTo } from '@japhub/shared';

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = process.env.REACT_APP_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();

// Tipos para configuração da API
interface ApiConfig {
  baseURL: string;
  timeout: number;
  retries: number;
  retryDelay: number;
}

// Tipos para fila de refresh
interface RefreshQueueItem {
  resolve: (token: string) => void;
  reject: (err: any) => void;
}

class ApiService {
  private api: AxiosInstance;
  private apiClient: ApiClient;
  private errorHandler: ErrorHandler;
  private isRefreshing: boolean = false;
  private refreshQueue: RefreshQueueItem[] = [];

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Inicializar ApiClient e ErrorHandler compartilhados
    this.apiClient = new ApiClient({
      baseURL: API_BASE_URL,
      timeout: 10000,
      retries: 3,
      retryDelay: 1000
    });
    
    this.errorHandler = ErrorHandler.getInstance();

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor para adicionar token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('japhub_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor para tratar erros
    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      async (error) => {
        // Usar ErrorHandler para categorizar e tratar o erro
        const apiError = this.errorHandler.handle(error, error.config?.url);
        
        if (error.response) {
          const { status, data, config } = error.response;
          const originalRequest = config || error.config;

          switch (status) {
            case 401:
              if (!originalRequest._retry && !String(originalRequest.url || '').includes('/auth/google/refresh')) {
                originalRequest._retry = true;
                const newToken = await this.handleTokenRefresh();
                if (newToken) {
                  originalRequest.headers = originalRequest.headers || {};
                  originalRequest.headers.Authorization = `Bearer ${newToken}`;
                  return this.api(originalRequest);
                }
              }
              localStorage.removeItem('japhub_token');
              localStorage.removeItem('japhub_refresh_token');
              redirectTo.loginWithRedirect(window.location.href);
              toast.error(apiError.userMessage);
              break;
            case 403:
              toast.error(apiError.userMessage);
              break;
            case 404:
              toast.error(apiError.userMessage);
              break;
            case 422:
              if (data.errors) {
                const errorMessages = Object.values(data.errors).flat();
                errorMessages.forEach((message: any) => {
                  toast.error(message);
                });
              } else {
                toast.error(apiError.userMessage);
              }
              break;
            case 500:
              toast.error(apiError.userMessage);
              break;
            default:
              toast.error(apiError.userMessage);
          }
        } else if (error.request) {
          console.error('Erro de conexão:', error.request);
          toast.error(apiError.userMessage);
        } else {
          console.error('Erro de configuração:', error.message);
          toast.error(apiError.userMessage);
        }

        return Promise.reject(apiError);
      }
    );
  }

  private async handleTokenRefresh(): Promise<string | null> {
    const existingRefreshToken = localStorage.getItem('japhub_refresh_token');
    if (!existingRefreshToken) return null;

    if (this.isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        this.refreshQueue.push({ resolve, reject });
      });
    }

    this.isRefreshing = true;
    try {
      const response = await this.api.post<any>('/auth/google/refresh', { refreshToken: existingRefreshToken });
      const newToken = response.data?.accessToken || response.data?.data?.token;
      const newRefresh = response.data?.data?.refreshToken;
      if (newToken) localStorage.setItem('japhub_token', newToken);
      if (newRefresh) localStorage.setItem('japhub_refresh_token', newRefresh);

      this.refreshQueue.forEach((p) => p.resolve(newToken));
      this.refreshQueue = [];
      return newToken || null;
    } catch (err) {
      this.refreshQueue.forEach((p) => p.reject(err));
      this.refreshQueue = [];
      return null;
    } finally {
      this.isRefreshing = false;
    }
  }

  // Métodos HTTP
  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.get<T>(url, config);
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.post<T>(url, data, config);
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.put<T>(url, data, config);
  }

  async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.patch<T>(url, data, config);
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.delete<T>(url, config);
  }

  // Método para upload de arquivos
  async upload<T = any>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> {
    return this.api.post<T>(url, formData, {
      ...config,
      headers: {
        'Content-Type': 'multipart/form-data',
        ...config?.headers,
      },
    });
  }

  // Método para download de arquivos
  async download(url: string, filename?: string): Promise<void> {
    const response = await this.api.get(url, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data]);
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  }

  // Método para verificar se o backend está online
  async checkHealth(): Promise<boolean> {
    try {
      const response = await this.api.get('/health');
      return response.status === 200;
    } catch (error) {
      console.error('Backend não está respondendo:', error);
      return false;
    }
  }

  // ===== MÉTODOS QUE USAM APICLIENT COMPARTILHADO =====
  
  /**
   * Método para usar ApiClient diretamente (sem interceptors específicos)
   * Útil para chamadas que não precisam de refresh token ou tratamento especial
   */
  getApiClient(): ApiClient {
    return this.apiClient;
  }

  /**
   * Método para obter ErrorHandler compartilhado
   */
  getErrorHandler(): ErrorHandler {
    return this.errorHandler;
  }
}

export const api = new ApiService();
