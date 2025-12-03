/**
 * Cliente HTTP específico para rotas públicas do submission-app
 * Não inclui headers de autenticação
 */

import { ApiClient } from '@japhub/shared'
import { API_CONFIG } from '../utils/constants'

export class PublicApiClient extends ApiClient {
  constructor() {
    super({
      baseURL: API_CONFIG.baseURL,
      timeout: API_CONFIG.timeout,
      retries: 0, // Desabilitar retry para rotas públicas para evitar loops infinitos
      defaultHeaders: {
        'Content-Type': 'application/json'
        // Não incluir Authorization para rotas públicas
      }
    })
  }

  /**
   * Override dos métodos para sempre usar skipAuth e sem retry
   */
  public async get<T>(endpoint: string, config: any = {}): Promise<T> {
    return super.get<T>(endpoint, { ...config, skipAuth: true, retries: 0 })
  }

  public async post<T>(endpoint: string, data?: any, config: any = {}): Promise<T> {
    return super.post<T>(endpoint, data, { ...config, skipAuth: true, retries: 0 })
  }

  public async put<T>(endpoint: string, data?: any, config: any = {}): Promise<T> {
    return super.put<T>(endpoint, data, { ...config, skipAuth: true, retries: 0 })
  }

  public async patch<T>(endpoint: string, data?: any, config: any = {}): Promise<T> {
    return super.patch<T>(endpoint, data, { ...config, skipAuth: true, retries: 0 })
  }

  public async delete<T>(endpoint: string, config: any = {}): Promise<T> {
    return super.delete<T>(endpoint, { ...config, skipAuth: true, retries: 0 })
  }
}

// Instância singleton para uso em toda a aplicação
export const publicApiClient = new PublicApiClient()
