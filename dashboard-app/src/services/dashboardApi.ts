import { DashboardStats, RecentActivity } from '../types/dashboard'
import { FormSubmission } from '../types/form'
import { ensureValidToken, getUser } from '@japhub/shared'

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

// Tipos para tratamento de erros
interface ApiError {
  message: string;
  status?: number;
  type?: string;
  userMessage?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
}

class DashboardApiService {
  private readonly baseURL: string;
  private readonly timeout: number = 10000; // 10 segundos

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  /**
   * Retorna headers com autenticação se token estiver disponível
   * Agora com auto-refresh de token
   */
  private async getHeaders(): Promise<HeadersInit> {
    try {
      const token = await ensureValidToken()
      
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      
      return headers;
    } catch (error) {
      console.error('❌ [dashboardApi] Erro ao obter headers:', error);
      return {
        'Content-Type': 'application/json'
      };
    }
  }

  /**
   * Cria AbortController com timeout
   */
  private createAbortController(): AbortController {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), this.timeout);
    return controller;
  }

  /**
   * Trata erros de forma padronizada
   */
  private handleError(error: any, context: string): never {
    console.error(`❌ [dashboardApi] Erro em ${context}:`, error);

    // Erro de timeout
    if (error.name === 'AbortError') {
      throw new Error('A operação demorou muito para responder. Tente novamente.');
    }

    // Erro de rede
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Erro de conexão. Verifique sua internet e tente novamente.');
    }

    // Erro HTTP — apenas propaga; o AuthContext e ApiClient cuidam de 401/refresh
    if (error.status || error.statusCode) {
      const status = error.status || error.statusCode;
      switch (status) {
        case 401:
          throw new Error('Sessão expirada. Faça login novamente.');
        case 403:
          throw new Error('Acesso negado. Permissão insuficiente.');
        case 404:
          throw new Error('Recurso não encontrado.');
        case 500:
          throw new Error('Erro interno do servidor. Tente novamente em alguns minutos.');
        default:
          throw new Error(`Erro HTTP ${status}: ${error.message || 'Erro desconhecido'}`);
      }
    }

    // Erro genérico
    throw new Error(error.message || 'Ocorreu um erro inesperado. Tente novamente.');
  }

  /**
   * Executa requisição com tratamento de erros padronizado
   */
  private async makeRequest<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const controller = this.createAbortController();
    
    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          ...await this.getHeaders(),
          ...options.headers
        }
      });

      // Verificar se a resposta é ok
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const error = new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
        (error as any).status = response.status;
        (error as any).response = errorData;
        throw error;
      }

      const result: ApiResponse<T> = await response.json();
      
      // Verificar se a resposta da API indica sucesso
      if (!result.success) {
        const error = new Error(result.error?.message || result.message || 'Erro na resposta da API');
        (error as any).status = result.error?.status || 500;
        throw error;
      }

      return result.data as T;
    } catch (error) {
      this.handleError(error, `requisição para ${endpoint}`);
    }
  }

  /**
   * Busca estatísticas do dashboard
   */
  async getStats(): Promise<DashboardStats> {
    return this.makeRequest<DashboardStats>('/dashboard/stats');
  }

  /**
   * Busca atividades recentes
   */
  async getRecentActivity(): Promise<RecentActivity[]> {
    return this.makeRequest<RecentActivity[]>('/dashboard/activity');
  }

  /**
   * Busca ações rápidas disponíveis
   */
  async getQuickActions(): Promise<any[]> {
    return this.makeRequest<any[]>('/dashboard/quick-actions');
  }

  /**
   * Busca lista de formulários
   */
  async getForms(includeStats: boolean = false): Promise<any[]> {
    const endpoint = includeStats ? '/forms?include=stats' : '/forms';
    return this.makeRequest<any[]>(endpoint);
  }

  /**
   * Busca respostas de um formulário específico
   * Nota: Enviamos o userId para que o backend calcule o indicador de não lidas por usuário
   */
  async getFormResponses(formId: string, userId?: string): Promise<FormSubmission[]> {
    const resolvedUserId = userId ?? getUser()?.id
    const params = new URLSearchParams({ formId, limit: '500' });
    if (resolvedUserId) {
      params.append('userId', resolvedUserId);
    }

    const endpoint = `/submissions?${params.toString()}`;
    return this.makeRequest<FormSubmission[]>(endpoint);
  }

  /**
   * Busca todas as submissões de todos os formulários em uma única requisição.
   * Substitui o loop N+1 de getFormResponses por formulário.
   */
  async getAllSubmissions(userId?: string): Promise<FormSubmission[]> {
    const resolvedUserId = userId ?? getUser()?.id
    const params = new URLSearchParams({ limit: '500' });
    if (resolvedUserId) {
      params.append('userId', resolvedUserId);
    }
    return this.makeRequest<FormSubmission[]>(`/submissions?${params.toString()}`);
  }

  /**
   * Busca submissões com suporte a paginação real.
   * Retorna os dados junto com metadados de paginação (hasNextPage, total).
   */
  async getSubmissionsPage(params: {
    formId?: string
    userId?: string
    page: number
    pageSize: number
  }): Promise<{ submissions: FormSubmission[]; hasNextPage: boolean; total: number }> {
    const resolvedUserId = params.userId ?? getUser()?.id
    const qp = new URLSearchParams({
      page: String(params.page),
      limit: String(params.pageSize),
    })
    if (params.formId) qp.append('formId', params.formId)
    if (resolvedUserId) qp.append('userId', resolvedUserId)

    const controller = this.createAbortController()
    const headers = await this.getHeaders()

    const response = await fetch(`${this.baseURL}/submissions?${qp.toString()}`, {
      signal: controller.signal,
      headers,
    })

    if (!response.ok) {
      const err = await response.json().catch(() => ({}))
      const error = new Error(err.message || `HTTP ${response.status}`)
      ;(error as any).status = response.status
      throw error
    }

    const result = await response.json()
    if (!result.success) {
      const error = new Error(result.message || 'Erro ao carregar submissões')
      ;(error as any).status = response.status
      throw error
    }
    const submissions: FormSubmission[] = result.data ?? []
    const pagination = result.pagination ?? {}
    const total: number = pagination.total ?? submissions.length
    const totalPages: number = pagination.totalPages ?? 1
    const hasNextPage = params.page < totalPages

    return { submissions, hasNextPage, total }
  }

  /**
   * Salva seleções do usuário no inbox
   */
  async saveSelection(selectedIds: string[], starredIds: string[]): Promise<void> {
    await this.makeRequest<void>('/submissions/selection', {
      method: 'POST',
      body: JSON.stringify({ selectedIds, starredIds }),
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Carrega seleções salvas do usuário
   */
  async getSelection(): Promise<{ selectedIds: string[]; starredIds: string[] }> {
    const response = await this.makeRequest<{ selectedIds: string[]; starredIds: string[] }>('/submissions/selection');
    return response || { selectedIds: [], starredIds: [] };
  }

  /**
   * Atualiza dados de uma submissão
   */
  async updateSubmission(submissionId: string, data: Record<string, any>): Promise<void> {
    return this.makeRequest<void>(`/submissions/${submissionId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  /**
   * Aprova ou rejeita uma submissão.
   * Nota: O approverId é obtido automaticamente do token no backend,
   * não é necessário enviar pelo body (e não deve ser enviado para evitar spoofing).
   */
  async approveSubmission(submissionId: string, approved: boolean, comments?: string): Promise<void> {
    const endpoint = approved 
      ? `/submissions/${submissionId}/approve`
      : `/submissions/${submissionId}/reject`;
    
    // O backend extrai o userId do token de autenticação automaticamente
    const body = JSON.stringify({ comments });
    
    return this.makeRequest<void>(endpoint, {
      method: 'POST',
      body
    });
  }

  /**
   * Marca uma submissão como lida
   * Nota: Enviamos o userId para registrar a visualização por usuário
   */
  async markSubmissionAsRead(submissionId: string, userId?: string): Promise<void> {
    try {
      const resolvedUserId = userId ?? getUser()?.id
      if (!resolvedUserId) {
        console.warn('⚠️ markSubmissionAsRead chamado sem userId disponível');
        return;
      }

      return await this.makeRequest<void>(`/submissions/${submissionId}/mark-read`, {
        method: 'POST',
        body: JSON.stringify({ userId: resolvedUserId })
      });
    } catch (error) {
      console.error('Erro ao marcar submissão como lida:', error);
      // Não fazer throw para não bloquear a navegação
    }
  }

  /**
   * Busca contador de submissões não lidas
   * Nota: O userId não é necessário como parâmetro, pois o backend obtém do token de autenticação
   */
  async getUnreadCount(): Promise<number> {
    try {
      const result = await this.makeRequest<{ unreadCount: number; total: number }>('/submissions/unread-count');
      return result.unreadCount || 0;
    } catch (error) {
      console.error('Erro ao buscar contador de não lidas:', error);
      return 0;
    }
  }

  async markAllAsRead(): Promise<void> {
    return this.makeRequest<void>('/submissions/mark-all-read', {
      method: 'POST'
    });
  }

  async getSubmissionChanges(submissionId: string): Promise<FieldChange[]> {
    try {
      const result = await this.makeRequest<FieldChange[]>(`/submissions/${submissionId}/changes`);
      return result ?? [];
    } catch {
      return [];
    }
  }

  async getSubmissionComments(submissionId: string): Promise<SubmissionCommentResponse[]> {
    try {
      const result = await this.makeRequest<SubmissionCommentResponse[]>(`/submissions/${submissionId}/comments`);
      return result ?? [];
    } catch {
      return [];
    }
  }

  async addSubmissionComment(submissionId: string, text: string): Promise<SubmissionCommentResponse> {
    return this.makeRequest<SubmissionCommentResponse>(`/submissions/${submissionId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  }
}

export interface FieldChange {
  id: string;
  field: string;
  oldValue: any;
  newValue: any;
  changedBy: string;
  changedById: string | null;
  changedAt: string;
}

export interface SubmissionCommentResponse {
  id: string;
  submissionId: string;
  userId: string;
  text: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export const dashboardApi = new DashboardApiService()
