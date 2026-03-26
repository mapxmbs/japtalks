import { Form, FormSubmission } from '../types/form'
import { ApiClient, ErrorHandler, ApiError } from '@japhub/shared'
import { getMockFormById, MOCK_FORM_IDS } from '../data/mockData'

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

class FormApiService {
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

  async getPublicForms(): Promise<Form[]> {
    try {
      const response = await this.apiClient.get<Form[]>('/public/forms')
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/public/forms')
      console.error('Erro ao buscar formulários públicos:', apiError)
      throw apiError
    }
  }

  async getForm(id: string): Promise<Form> {
    try {
      const response = await this.apiClient.get<Form>(`/public/forms/${id}`)
      if (!response) {
        throw new Error('Formulário não encontrado')
      }
      return response
    } catch (error) {
      const mockForm = getMockFormById(id)
      if (mockForm) {
        return mockForm
      }
      const apiError = this.errorHandler.handle(error, `/public/forms/${id}`)
      console.error('Erro ao buscar formulário:', apiError)
      throw apiError
    }
  }

  async submitForm(submissionData: any): Promise<FormSubmission> {
    try {
      const response = await this.apiClient.post<FormSubmission>('/public/submissions', submissionData)
      if (!response) {
        throw new Error('Erro ao processar submissão')
      }
      return response
    } catch (error) {
      const formId = submissionData?.formId
      if (formId && MOCK_FORM_IDS.includes(formId)) {
        const mockForm = getMockFormById(formId)
        const fakeSubmission: FormSubmission = {
          id: `mock-submission-${Date.now()}`,
          formId,
          submittedBy: submissionData.submittedBy || 'anonymous',
          submissionData: submissionData.submissionData || {},
          status: 'pending',
          isApproved: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          form: {
            id: formId,
            title: mockForm?.title ?? 'Formulário',
            description: mockForm?.description,
          },
          submitter: {
            id: submissionData.submittedBy || 'anonymous',
            name: 'Usuário (demonstração)',
            email: 'demo@local.dev',
          },
        }
        return fakeSubmission
      }
      if (error instanceof ApiError) {
        console.error('Erro ao enviar formulário:', error)
        throw error
      }
      const apiError = this.errorHandler.handle(error, '/public/submissions')
      console.error('Erro ao enviar formulário:', apiError)
      throw apiError
    }
  }

  async getSubmission(id: string): Promise<FormSubmission> {
    try {
      const response = await this.apiClient.get<FormSubmission>(`/public/submissions/${id}`, {
        headers: this.getAuthHeaders()
      })
      if (!response) {
        throw new Error('Submissão não encontrada')
      }
      return response
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/${id}`)
      console.error('Erro ao buscar submissão:', apiError)
      throw apiError
    }
  }

  async getUserSubmissions(userId: string): Promise<FormSubmission[]> {
    try {
      const response = await this.apiClient.get<{ submissions: FormSubmission[]; pagination: any }>(`/public/submissions/user/${userId}`, {
        headers: this.getAuthHeaders()
      })
      return response?.submissions || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/public/submissions/user/${userId}`)
      console.error('Erro ao buscar submissões do usuário:', apiError)
      throw apiError
    }
  }

  async getSectors(): Promise<any[]> {
    try {
      const response = await this.apiClient.get<any[]>('/public/sectors')
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/public/sectors')
      console.error('Erro ao buscar setores:', apiError)
      throw apiError
    }
  }

  // ===== AUTO-INCREMENT =====

  async getNextSequence(formId: string, fieldId: string): Promise<number | null> {
    try {
      const response = await this.apiClient.get<{ nextNumber: number }>(
        `/public/forms/${formId}/next-sequence/${fieldId}`
      )
      return response?.nextNumber ?? null
    } catch (error) {
      console.error('Erro ao buscar próximo número sequencial:', error)
      return null
    }
  }

  // ===== RASCUNHOS =====

  async saveDraft(formId: string, submissionData: Record<string, any>): Promise<any> {
    try {
      const response = await this.apiClient.post<any>('/submissions/draft', {
        formId,
        submissionData
      }, {
        headers: this.getAuthHeaders()
      })
      return response
    } catch (error) {
      if (MOCK_FORM_IDS.includes(formId)) {
        return { id: `mock-draft-${formId}` }
      }
      const apiError = this.errorHandler.handle(error, '/submissions/draft')
      console.error('Erro ao salvar rascunho:', apiError)
      throw apiError
    }
  }

  async getDraft(formId: string): Promise<any | null> {
    try {
      const response = await this.apiClient.get<any>(`/submissions/draft/${formId}`, {
        headers: this.getAuthHeaders()
      })
      return response || null
    } catch (error) {
      if (MOCK_FORM_IDS.includes(formId)) {
        return null
      }
      const apiError = this.errorHandler.handle(error, `/submissions/draft/${formId}`)
      if ((apiError as any).status === 404 || (apiError as any).statusCode === 404) {
        return null
      }
      console.error('Erro ao carregar rascunho:', apiError)
      throw apiError
    }
  }

  async deleteDraft(formId: string): Promise<void> {
    if (MOCK_FORM_IDS.includes(formId)) {
      return
    }
    try {
      await this.apiClient.delete(`/submissions/draft/${formId}`, {
        headers: this.getAuthHeaders()
      })
    } catch (error) {
      const apiError = this.errorHandler.handle(error, `/submissions/draft/${formId}`)
      console.error('Erro ao deletar rascunho:', apiError)
      throw apiError
    }
  }
}

export const formApi = new FormApiService()
