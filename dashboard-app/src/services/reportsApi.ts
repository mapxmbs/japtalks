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

      // Usar endpoint de dashboard/submissions que já existe
      const url = `/dashboard/submissions?${queryParams}`
      const response = await this.apiClient.get<FormSubmission[]>(url)
      return response || []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/submissions')
      console.error('Erro ao buscar submissões para relatórios:', apiError)
      throw apiError
    }
  }

  async getChartData(chartType: string, filters: ReportFilters = {}): Promise<ChartData[]> {
    try {
      // Buscar submissões e calcular dados do gráfico localmente
      // TODO: Implementar endpoint específico no backend quando necessário
      const submissions = await this.getSubmissions(filters)
      
      // Calcular dados do gráfico baseado no tipo
      if (chartType === 'submissions_by_status') {
        const statusCounts = submissions.reduce((acc, sub) => {
          acc[sub.status] = (acc[sub.status] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        
        const statusColors: Record<string, string> = {
          approved: '#22c55e',
          pending: '#f59e0b',
          rejected: '#ef4444'
        }
        
        return Object.entries(statusCounts).map(([status, count]) => ({
          name: status === 'approved' ? 'Aprovadas' : status === 'pending' ? 'Pendentes' : 'Rejeitadas',
          value: count,
          color: statusColors[status] || '#6b7280'
        }))
      }
      
      if (chartType === 'submissions_by_department') {
        // Extrair departamento dos dados de submissão
        const deptCounts = submissions.reduce((acc, sub) => {
          const dept = (sub.submissionData as any)?.departamento || 'Outros'
          acc[dept] = (acc[dept] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        
        const colors = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b']
        let colorIndex = 0
        
        return Object.entries(deptCounts)
          .sort(([, a], [, b]) => b - a)
          .map(([dept, count]) => ({
            name: dept,
            value: count,
            color: colors[colorIndex++ % colors.length]
          }))
      }
      
      return []
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/reports/charts')
      console.error('Erro ao buscar dados do gráfico:', apiError)
      throw apiError
    }
  }

  async getTimeSeriesData(metric: string, filters: ReportFilters = {}): Promise<TimeSeriesData[]> {
    try {
      // Buscar submissões e calcular série temporal localmente
      // TODO: Implementar endpoint específico no backend quando necessário
      const submissions = await this.getSubmissions(filters)
      
      // Agrupar por data
      const dateGroups = submissions.reduce((acc, sub) => {
        if (!sub.submittedAt) return acc
        
        const date = new Date(sub.submittedAt)
        const dateKey = date.toISOString().split('T')[0] // YYYY-MM-DD
        
        if (!acc[dateKey]) {
          acc[dateKey] = 0
        }
        acc[dateKey]++
        return acc
      }, {} as Record<string, number>)
      
      // Converter para array e ordenar por data
      return Object.entries(dateGroups)
        .map(([date, value]) => ({
          date,
          value,
          label: new Date(date).toLocaleDateString('pt-BR')
        }))
        .sort((a, b) => a.date.localeCompare(b.date))
    } catch (error) {
      const apiError = this.errorHandler.handle(error, '/dashboard/reports/timeseries')
      console.error('Erro ao buscar dados de série temporal:', apiError)
      throw apiError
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

}

export const reportsApi = new ReportsApiService()
