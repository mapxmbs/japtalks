import { FormSubmission } from '../types/form'
import { ApiClient, ErrorHandler, ensureValidToken } from '@japhub/shared'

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

class ApprovalApiService {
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

  async getPendingSubmissions(filters: any = {}): Promise<FormSubmission[]> {
    try {
      const queryParams = new URLSearchParams()
      
      if (filters.status) queryParams.append('status', filters.status)
      if (filters.sector) queryParams.append('sector', filters.sector)
      if (filters.dateRange?.start) queryParams.append('startDate', filters.dateRange.start)
      if (filters.dateRange?.end) queryParams.append('endDate', filters.dateRange.end)

      const url = `/dashboard/submissions?${queryParams}`
      const response = await this.apiClient.get<FormSubmission[]>(url)
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/submissions')
      console.error('Erro ao buscar submissões pendentes:', apiError)
      throw apiError
    }
  }

  /**
   * Versão paginada — retorna submissions + metadados de paginação.
   * Usa fetch direto pois ApiClient.get descarta o campo `pagination` da resposta.
   */
  async getPendingSubmissionsPaged(params: {
    status?: string
    sector?: string
    search?: string
    dateRange?: { start: string; end: string }
    page: number
    pageSize: number
  }): Promise<{ submissions: FormSubmission[]; hasNextPage: boolean; total: number }> {
    const qp = new URLSearchParams({ page: String(params.page), limit: String(params.pageSize) })
    if (params.status) qp.append('status', params.status)
    if (params.sector) qp.append('sector', params.sector)
    if (params.search?.trim()) qp.append('search', params.search.trim())
    if (params.dateRange?.start) qp.append('startDate', params.dateRange.start)
    if (params.dateRange?.end) qp.append('endDate', params.dateRange.end)

    const token = await ensureValidToken().catch(() => null)
    const response = await fetch(`${API_BASE_URL}/dashboard/submissions?${qp.toString()}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    if (!response.ok) {
      const err = await response.json().catch(() => ({}))
      throw new Error(err.message || `HTTP ${response.status}`)
    }

    const result = await response.json()
    const submissions: FormSubmission[] = result.data ?? []
    const pagination = result.pagination ?? {}
    const total: number = pagination.total ?? submissions.length
    const pages: number = pagination.pages ?? 1
    const hasNextPage = params.page < pages

    return { submissions, hasNextPage, total }
  }

  async approveSubmission(submissionId: string, approved: boolean, comments?: string): Promise<void> {
    try {
      const endpoint = approved 
        ? `/submissions/${submissionId}/approve`
        : `/submissions/${submissionId}/reject`
      
      await this.apiClient.post(endpoint, { 
        comments
      })
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/submissions/${submissionId}/${approved ? 'approve' : 'reject'}`)
      console.error('Erro ao aprovar submissão:', apiError)
      throw apiError
    }
  }

  async rejectSubmission(submissionId: string, reason: string): Promise<void> {
    try {
      await this.apiClient.post(`/submissions/${submissionId}/reject`, { 
        comments: reason
      })
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/submissions/${submissionId}/reject`)
      console.error('Erro ao rejeitar submissão:', apiError)
      throw apiError
    }
  }

  /**
   * Busca aprovações pendentes para o usuário logado
   */
  async getMyPendingApprovals(): Promise<FormSubmission[]> {
    try {
      const response = await this.apiClient.get<FormSubmission[]>('/approvals/my-pending')
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/approvals/my-pending')
      console.error('Erro ao buscar minhas aprovações:', apiError)
      throw apiError
    }
  }

  /**
   * Busca estatísticas de aprovações
   */
  async getApprovalStats(): Promise<any> {
    try {
      const response = await this.apiClient.get('/approvals/stats')
      return response || {}
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/approvals/stats')
      console.error('Erro ao buscar estatísticas:', apiError)
      return {}
    }
  }

  async getSubmissionDetails(submissionId: string): Promise<FormSubmission> {
    try {
      const response = await this.apiClient.get<FormSubmission>(`/dashboard/submissions/${submissionId}`)
      return response
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/dashboard/submissions/${submissionId}`)
      console.error('Erro ao buscar detalhes da submissão:', apiError)
      throw apiError
    }
  }

  async getApprovalHistory(submissionId: string): Promise<any[]> {
    try {
      const response = await this.apiClient.get<any[]>(`/dashboard/submissions/${submissionId}/history`)
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/dashboard/submissions/${submissionId}/history`)
      console.error('Erro ao buscar histórico de aprovação:', apiError)
      return []
    }
  }
}

export const approvalApi = new ApprovalApiService()
