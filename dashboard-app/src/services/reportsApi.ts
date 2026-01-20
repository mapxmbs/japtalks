import { FormSubmission } from '../types/form'
import { ChartData, TimeSeriesData, ExportOptions } from '../types/dashboard'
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

const API_BASE_URL = getApiBaseURL();

// Tipos para filtros de relatórios
export interface ReportFilters {
  dateRange?: {
    start: string;
    end: string;
  };
  status?: 'pending' | 'approved' | 'rejected';
  sector?: string;
  submittedBy?: string;
}

// Tipos para dados de gráficos
export interface ChartDataPoint {
  name: string;
  value: number;
  color: string;
}

// Tipos para séries temporais
export interface TimeSeriesPoint {
  date: string;
  value: number;
  label: string;
}

class ReportsApiService {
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

  async getSubmissions(filters: ReportFilters = {}): Promise<FormSubmission[]> {
    try {
      const queryParams = new URLSearchParams()
      
      if (filters.dateRange?.start) queryParams.append('startDate', filters.dateRange.start)
      if (filters.dateRange?.end) queryParams.append('endDate', filters.dateRange.end)
      if (filters.status) queryParams.append('status', filters.status)
      if (filters.sector) queryParams.append('sector', filters.sector)

      const url = `/dashboard/reports/submissions?${queryParams}`
      const response = await this.apiClient.get<FormSubmission[]>(url)
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/reports/submissions')
      console.error('Erro ao buscar submissões para relatórios:', apiError)
      // Retornar dados mockados em caso de erro
      return this.getMockSubmissions()
    }
  }

  async getChartData(chartType: string, filters: ReportFilters = {}): Promise<ChartData[]> {
    try {
      const queryParams = new URLSearchParams()
      queryParams.append('chartType', chartType)
      
      if (filters.dateRange?.start) queryParams.append('startDate', filters.dateRange.start)
      if (filters.dateRange?.end) queryParams.append('endDate', filters.dateRange.end)

      const url = `/dashboard/reports/charts?${queryParams}`
      const response = await this.apiClient.get<ChartData[]>(url)
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/reports/charts')
      console.error('Erro ao buscar dados do gráfico:', apiError)
      return this.getMockChartData(chartType)
    }
  }

  async getTimeSeriesData(metric: string, filters: ReportFilters = {}): Promise<TimeSeriesData[]> {
    try {
      const queryParams = new URLSearchParams()
      queryParams.append('metric', metric)
      
      if (filters.dateRange?.start) queryParams.append('startDate', filters.dateRange.start)
      if (filters.dateRange?.end) queryParams.append('endDate', filters.dateRange.end)

      const url = `/dashboard/reports/timeseries?${queryParams}`
      const response = await this.apiClient.get<TimeSeriesData[]>(url)
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/reports/timeseries')
      console.error('Erro ao buscar dados de série temporal:', apiError)
      return this.getMockTimeSeriesData(metric)
    }
  }

  async exportData(filters: ReportFilters, format: 'excel' | 'pdf' | 'csv'): Promise<void> {
    try {
      // Fazer requisição com responseType blob para receber arquivo
      const response = await fetch(`${API_BASE_URL}/dashboard/reports/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('japhub_token') || ''}`
        },
        body: JSON.stringify({
          format,
          filters
        })
      })

      if (!response.ok) {
        throw new Error(`Erro ao exportar: ${response.statusText}`)
      }

      // Verificar se a resposta é um arquivo (blob)
      const contentType = response.headers.get('content-type') || ''
      const contentDisposition = response.headers.get('content-disposition') || ''
      
      // Extrair nome do arquivo do header Content-Disposition
      let filename = `export_${new Date().toISOString().split('T')[0]}`
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '')
          // Decodificar URI se necessário
          try {
            filename = decodeURIComponent(filename)
          } catch {
            // Se falhar, usar como está
          }
        }
      }

      // Adicionar extensão se não tiver
      if (!filename.includes('.')) {
        const extensions: Record<string, string> = {
          excel: '.xlsx',
          pdf: '.pdf',
          csv: '.csv'
        }
        filename += extensions[format] || ''
      }

      // Criar blob e fazer download
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/reports/export')
      console.error('Erro ao exportar dados:', apiError)
      throw apiError
    }
  }

  private getMockSubmissions(): FormSubmission[] {
    return [
      {
        id: 'sub-1',
        formId: 'form-1',
        submittedBy: 'user-1',
        submissionData: { nome: 'João Silva', departamento: 'TI' },
        status: 'approved',
        submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        isApproved: true,
        approvedBy: 'admin-1',
        approvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        form: { id: 'form-1', title: 'Solicitação de Férias', description: 'Formulário de férias' },
        submitter: { id: 'user-1', name: 'João Silva', email: 'joao@japura.com.br' }
      },
      {
        id: 'sub-2',
        formId: 'form-2',
        submittedBy: 'user-2',
        submissionData: { nome: 'Maria Santos', departamento: 'RH' },
        status: 'rejected',
        submittedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        isApproved: false,
        approvedBy: 'admin-1',
        approvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        form: { id: 'form-2', title: 'Solicitação de Material', description: 'Formulário de material' },
        submitter: { id: 'user-2', name: 'Maria Santos', email: 'maria@japura.com.br' }
      }
    ]
  }

  private getMockChartData(chartType: string): ChartData[] {
    switch (chartType) {
      case 'submissions_by_status':
        return [
          { name: 'Aprovadas', value: 45, color: '#22c55e' },
          { name: 'Pendentes', value: 12, color: '#f59e0b' },
          { name: 'Rejeitadas', value: 8, color: '#ef4444' }
        ]
      case 'submissions_by_department':
        return [
          { name: 'TI', value: 25, color: '#3b82f6' },
          { name: 'RH', value: 18, color: '#8b5cf6' },
          { name: 'Financeiro', value: 15, color: '#06b6d4' },
          { name: 'Vendas', value: 12, color: '#10b981' }
        ]
      default:
        return []
    }
  }

  private getMockTimeSeriesData(metric: string): TimeSeriesData[] {
    const data: TimeSeriesData[] = []
    const now = new Date()
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      data.push({
        date: date.toISOString().split('T')[0],
        value: Math.floor(Math.random() * 20) + 5,
        label: date.toLocaleDateString('pt-BR')
      })
    }
    
    return data
  }
}

export const reportsApi = new ReportsApiService()
