import { Form } from '../types/form'

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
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

// Cache para stats
const statsCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutos

export interface FormStats {
  total: number
  pending: number
  approved: number
  rejected: number
  unread: number
  todaySubmissions: number
  requiresApproval: boolean
}

class FormStatsService {
  /**
   * Busca estatísticas de um formulário específico
   */
  async getFormStats(formId: string): Promise<FormStats> {
    try {
      const token = localStorage.getItem('japhub_token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      
      const response = await fetch(`${API_BASE_URL}/forms/${formId}/stats`, {
        headers
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const result = await response.json()
      return result.data
    } catch (error) {
      console.error('Erro ao buscar estatísticas do formulário:', error)
      // Retornar estatísticas vazias em caso de erro
      return {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        unread: 0,
        todaySubmissions: 0,
        requiresApproval: false
      }
    }
  }

  /**
   * Busca estatísticas de múltiplos formulários (otimizado - uma única requisição)
   */
  async getMultipleFormStats(formIds: string[]): Promise<Record<string, FormStats>> {
    try {
      if (formIds.length === 0) {
        return {}
      }

      // Verificar cache primeiro
      const cacheKey = formIds.sort().join(',');
      const cached = statsCache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        console.log('📊 [FormStatsService] Usando cache para stats múltiplas');
        return cached.data;
      }

      // Usar endpoint em lote para evitar muitas requisições
      const params = new URLSearchParams()
      formIds.forEach(id => params.append('formIds', id))
      
      const token = localStorage.getItem('japhub_token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      
      const response = await fetch(`${API_BASE_URL}/forms/stats/batch?${params.toString()}`, {
        headers
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const result = await response.json()
      const data = result.data || {}
      
      // Salvar no cache
      statsCache.set(cacheKey, {
        data: data,
        timestamp: Date.now()
      });
      
      return data
    } catch (error) {
      console.error('Erro ao buscar estatísticas de múltiplos formulários:', error)
      // Fallback: retornar estatísticas vazias para todos os formulários
      const fallbackStats: Record<string, FormStats> = {}
      formIds.forEach(id => {
        fallbackStats[id] = {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          unread: 0,
          todaySubmissions: 0,
          requiresApproval: false
        }
      })
      return fallbackStats
    }
  }

  /**
   * Busca submissões de um formulário específico
   */
  async getFormSubmissions(formId: string, status?: string, userId?: string): Promise<any[]> {
    try {
      const params = new URLSearchParams()
      if (status) params.append('status', status)
      if (userId) params.append('userId', userId)
      
      const token = localStorage.getItem('japhub_token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      
      const url = `${API_BASE_URL}/forms/${formId}/submissions${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url, {
        headers
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const result = await response.json()
      return result.data || []
    } catch (error) {
      console.error('Erro ao buscar submissões do formulário:', error)
      return []
    }
  }
}

export const formStatsService = new FormStatsService()
