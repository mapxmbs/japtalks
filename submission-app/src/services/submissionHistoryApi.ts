/**
 * Serviço para gerenciar histórico de submissões
 * Integração com ApiClient da biblioteca compartilhada
 * Métodos: getSubmissions, getSubmission, searchSubmissions
 * Filtros: status, dateRange, formId, search
 * Paginação: page, limit, total
 */

import { FormSubmission } from '../types/form'
import { ApiClient, ErrorHandler } from '@japhub/shared'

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

const API_BASE_URL = getApiBaseURL()

// Tipos para filtros e paginação
export interface SubmissionFilters {
  status?: 'pending' | 'approved' | 'rejected' | 'all'
  dateRange?: {
    start: string
    end: string
  }
  formId?: string
  search?: string
}

export interface PaginationParams {
  page?: number
  limit?: number
}

export interface SubmissionHistoryResponse {
  submissions: FormSubmission[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  filters: SubmissionFilters
}

class SubmissionHistoryApiService {
  private apiClient: ApiClient
  private errorHandler: ErrorHandler

  constructor() {
    this.apiClient = new ApiClient({
      baseURL: API_BASE_URL,
      timeout: 10000,
      retries: 3,
      retryDelay: 1000
    })
    
    this.errorHandler = ErrorHandler.getInstance()
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('japhub_token')
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }

  /**
   * Busca histórico de submissões do usuário com filtros e paginação
   */
  async getSubmissions(
    userId: string,
    filters: SubmissionFilters = {},
    pagination: PaginationParams = {}
  ): Promise<SubmissionHistoryResponse> {
    try {
      const queryParams = new URLSearchParams()
      
      // Adicionar filtros à query
      if (filters.status && filters.status !== 'all') {
        queryParams.append('status', filters.status)
      }
      
      if (filters.dateRange?.start) {
        queryParams.append('startDate', filters.dateRange.start)
      }
      
      if (filters.dateRange?.end) {
        queryParams.append('endDate', filters.dateRange.end)
      }
      
      if (filters.formId) {
        queryParams.append('formId', filters.formId)
      }
      
      if (filters.search) {
        queryParams.append('search', filters.search)
      }
      
      // Adicionar paginação
      if (pagination.page) {
        queryParams.append('page', pagination.page.toString())
      }
      
      if (pagination.limit) {
        queryParams.append('limit', pagination.limit.toString())
      }

      const endpoint = `/public/submissions/user/${userId}?${queryParams.toString()}`
      
      const response = await this.apiClient.get<FormSubmission[]>(endpoint, {
        headers: this.getAuthHeaders()
      })

      // Lista retornada (backend pode ou não filtrar por status; garantimos filtro no frontend)
      let submissions: FormSubmission[] = Array.isArray(response) ? response : []
      if (filters.status && filters.status !== 'all') {
        if (filters.status === 'pending') {
          // Pendente = qualquer uma que não seja aprovada nem rejeitada (evita total ≠ soma dos cards)
          submissions = submissions.filter(s => s.status !== 'approved' && s.status !== 'rejected')
        } else {
          submissions = submissions.filter(s => s.status === filters.status)
        }
      }

      // Paginação no frontend
      const page = pagination.page || 1
      const limit = pagination.limit || 10
      const startIndex = (page - 1) * limit
      const endIndex = startIndex + limit
      const paginatedSubmissions = submissions.slice(startIndex, endIndex)

      return {
        submissions: paginatedSubmissions,
        pagination: {
          page,
          limit,
          total: submissions.length,
          totalPages: Math.ceil(submissions.length / limit)
        },
        filters
      }
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/user/${userId}`)
      console.error('Erro ao buscar histórico de submissões:', apiError)
      throw apiError
    }
  }

  /**
   * Busca uma submissão específica por ID
   */
  async getSubmission(submissionId: string): Promise<FormSubmission> {
    try {
      const response = await this.apiClient.get<FormSubmission>(
        `/public/submissions/${submissionId}`,
        {
          headers: this.getAuthHeaders()
        }
      )
      
      if (!response) {
        throw new Error('Submissão não encontrada')
      }
      
      return response
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/${submissionId}`)
      console.error('Erro ao buscar submissão:', apiError)
      throw apiError
    }
  }

  /**
   * Busca submissões com filtro de texto (busca em título do formulário e dados)
   */
  async searchSubmissions(
    userId: string,
    searchQuery: string,
    filters: Omit<SubmissionFilters, 'search'> = {},
    pagination: PaginationParams = {}
  ): Promise<SubmissionHistoryResponse> {
    return this.getSubmissions(userId, { ...filters, search: searchQuery }, pagination)
  }

  /**
   * Busca submissões por status específico
   */
  async getSubmissionsByStatus(
    userId: string,
    status: 'pending' | 'approved' | 'rejected',
    pagination: PaginationParams = {}
  ): Promise<SubmissionHistoryResponse> {
    return this.getSubmissions(userId, { status }, pagination)
  }

  /**
   * Busca submissões por formulário específico
   */
  async getSubmissionsByForm(
    userId: string,
    formId: string,
    pagination: PaginationParams = {}
  ): Promise<SubmissionHistoryResponse> {
    return this.getSubmissions(userId, { formId }, pagination)
  }

  /**
   * Busca submissões por período
   */
  async getSubmissionsByDateRange(
    userId: string,
    startDate: string,
    endDate: string,
    pagination: PaginationParams = {}
  ): Promise<SubmissionHistoryResponse> {
    return this.getSubmissions(userId, { 
      dateRange: { start: startDate, end: endDate } 
    }, pagination)
  }

  /**
   * Busca estatísticas do histórico do usuário
   */
  async getSubmissionStats(userId: string): Promise<{
    total: number
    pending: number
    approved: number
    rejected: number
    thisMonth: number
    lastMonth: number
  }> {
    try {
      const response = await this.apiClient.get<FormSubmission[]>(
        `/public/submissions/user/${userId}`,
        {
          headers: this.getAuthHeaders()
        }
      )

      const submissions = response || []
      const now = new Date()
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

      // Contagens por status — garantir que pending + approved + rejected = total
      // Qualquer valor que não seja 'approved' ou 'rejected' conta como pendente
      const approved = submissions.filter(s => s.status === 'approved').length
      const rejected = submissions.filter(s => s.status === 'rejected').length
      const pending = submissions.length - approved - rejected

      return {
        total: submissions.length,
        pending: pending >= 0 ? pending : 0,
        approved,
        rejected,
        thisMonth: submissions.filter(s => new Date(s.createdAt) >= thisMonth).length,
        lastMonth: submissions.filter(s => 
          new Date(s.createdAt) >= lastMonth && 
          new Date(s.createdAt) <= lastMonthEnd
        ).length
      }
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/user/${userId}/stats`)
      console.error('Erro ao buscar estatísticas:', apiError)
      throw apiError
    }
  }

  /**
   * Reenvia uma submissão pendente (futura funcionalidade)
   */
  async resubmitSubmission(submissionId: string): Promise<FormSubmission> {
    try {
      const response = await this.apiClient.post<FormSubmission>(
        `/public/submissions/${submissionId}/resubmit`,
        {},
        {
          headers: this.getAuthHeaders()
        }
      )
      
      return response
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/${submissionId}/resubmit`)
      console.error('Erro ao reenviar submissão:', apiError)
      throw apiError
    }
  }

  /**
   * Cancela uma submissão pendente (futura funcionalidade)
   */
  async cancelSubmission(submissionId: string): Promise<FormSubmission> {
    try {
      const response = await this.apiClient.put<FormSubmission>(
        `/public/submissions/${submissionId}/cancel`,
        {},
        {
          headers: this.getAuthHeaders()
        }
      )
      
      return response
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/${submissionId}/cancel`)
      console.error('Erro ao cancelar submissão:', apiError)
      throw apiError
    }
  }
}

export const submissionHistoryApi = new SubmissionHistoryApiService()
