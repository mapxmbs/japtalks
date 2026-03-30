import axios, { AxiosHeaders, AxiosInstance } from 'axios';
import {
  APP_CONFIG,
  getAuthHeaders,
  getToken,
  redirectTo,
  clearAuth,
} from '@japhub/shared';
import {
  BudgetEvaluationPayload,
  ComplianceReviewPayload,
  CreatePaymentRequestPayload,
  DashboardFilters,
  DashboardMetrics,
  ExecutePaymentPayload,
  ListPaymentRequestsQuery,
  ListPaymentRequestsResponse,
  PaymentRequest,
  PaymentSchedule,
  SchedulePaymentPayload,
  StatusTransitionPayload,
  TimelineData,
  UpdatePaymentRequestPayload,
} from './types';

// Em desenvolvimento, usar URLs relativas para que o proxy do Vite funcione
// Isso permite acesso tanto via localhost quanto via IP da rede

let API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT 
  ? undefined // Sem baseURL em dev - usa URLs relativas
  : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);

// Normalizar baseURL: remover /api do final se existir, pois as rotas já começam com /api/
if (API_BASE_URL && API_BASE_URL.endsWith('/api')) {
  API_BASE_URL = API_BASE_URL.slice(0, -4); // Remove '/api' do final
}

const api: AxiosInstance = axios.create({
  ...(API_BASE_URL && { baseURL: API_BASE_URL }), // Só adiciona baseURL se definido
  timeout: APP_CONFIG.API_TIMEOUT ?? 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    const headers =
      config.headers instanceof AxiosHeaders ? config.headers : AxiosHeaders.from(config.headers ?? {});
    headers.set('Authorization', `Bearer ${token}`);
    config.headers = headers;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      redirectTo.login({ endSession: true });
    }
    return Promise.reject(error);
  },
);

const normalizeQuery = (query?: ListPaymentRequestsQuery) => {
  if (!query) return undefined;
  const params: Record<string, unknown> = {};

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (Array.isArray(value)) {
      params[key] = value;
      return;
    }

    if (value instanceof Date) {
      params[key] = value.toISOString();
      return;
    }

    // Tratar strings de data no formato YYYY-MM-DD (para startDate/endDate do dashboard)
    if (typeof value === 'string' && (key === 'startDate' || key === 'endDate' || key === 'createdStart' || key === 'createdEnd' || key === 'dueStart' || key === 'dueEnd' || key === 'paidStart' || key === 'paidEnd')) {
      // Se já está no formato ISO, usar como está
      if (value.includes('T')) {
        params[key] = value;
      } else {
        // Se é apenas YYYY-MM-DD, converter para ISO string
        params[key] = value;
      }
      return;
    }

    params[key] = value;
  });

  return params;
};

export const japFinanceApi = {
  async listRequests(
    query?: ListPaymentRequestsQuery,
    signal?: AbortSignal
  ): Promise<ListPaymentRequestsResponse> {
    const { data } = await api.get<ListPaymentRequestsResponse>('/api/japfinance/requests', {
      params: normalizeQuery(query),
      signal, // Suporte a cancelamento de requisições
    });
    return data;
  },

  async getRequest(id: string, viewMode: 'full' | 'modal' = 'full'): Promise<PaymentRequest> {
    const { data } = await api.get<{ success: boolean; data: PaymentRequest }>(`/api/japfinance/requests/${id}`, {
      params: viewMode === 'modal' ? { view: 'modal' } : undefined
    });
    return data.data;
  },

  async getRequestsSummary(
    query?: ListPaymentRequestsQuery,
    signal?: AbortSignal
  ): Promise<{
    total: number;
    totalAmount: number;
    countsByStatus: Array<{ status: string; count: number; amount: number }>;
    tabs: {
      pending: number;
      completed: number;
      inProgress: number;
      all: number;
    };
  }> {
    const { data } = await api.get<{ success: boolean; data: any }>('/api/japfinance/requests/summary', {
      params: normalizeQuery(query),
      signal,
    });
    return data.data;
  },

  async createRequest(payload: CreatePaymentRequestPayload): Promise<PaymentRequest> {
    // Aumentar timeout para criação de solicitações (pode demorar mais devido a validações e transações)
    const { data } = await api.post<{ success: boolean; data: PaymentRequest }>(
      '/api/japfinance/requests', 
      payload,
      { timeout: 30000 } // 30 segundos para criação
    );
    return data.data;
  },

  async recordBudgetEvaluation(requestId: string, payload: BudgetEvaluationPayload) {
    const { data } = await api.post<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${requestId}/budget`,
      payload,
    );
    return data.data;
  },

  async recordCompliance(requestId: string, payload: ComplianceReviewPayload) {
    const { data } = await api.post<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${requestId}/compliance`,
      payload,
    );
    return data.data;
  },

  async schedulePayment(requestId: string, payload: SchedulePaymentPayload) {
    const { data } = await api.post<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${requestId}/schedule`,
      payload,
    );
    return data.data;
  },

  async executePayment(scheduleId: string, payload: ExecutePaymentPayload) {
    const { data } = await api.post<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/schedules/${scheduleId}/execute`,
      payload,
    );
    return data.data;
  },

  async updatePayment(scheduleId: string, payload: { executedDate?: string; paidAmount?: number; notes?: string; paymentMethod?: string }) {
    const { data } = await api.patch<{ success: boolean; data: PaymentRequest; schedule: PaymentSchedule }>(
      `/api/japfinance/schedules/${scheduleId}`,
      payload,
    );
    return data;
  },

  async updateInstallment(installmentId: string, payload: { paidAt?: string; paidAmount?: number; dueDate?: string }) {
    const { data } = await api.patch<{ success: boolean; data: PaymentRequest; installment: any }>(
      `/api/japfinance/installments/${installmentId}`,
      payload,
    );
    return data;
  },

  async updateStatus(requestId: string, payload: StatusTransitionPayload) {
    const { data } = await api.patch<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${requestId}/status`,
      payload,
    );
    return data.data;
  },

  async getDashboardMetrics(filters?: DashboardFilters): Promise<DashboardMetrics> {
    const { data } = await api.get<{ success: boolean; data: DashboardMetrics }>(
      '/api/japfinance/dashboard/metrics',
      {
        params: normalizeQuery(filters as unknown as ListPaymentRequestsQuery),
      },
    );
    return data.data;
  },

  async getTimelineData(filters?: DashboardFilters): Promise<TimelineData> {
    const normalizedParams = normalizeQuery(filters as unknown as ListPaymentRequestsQuery);
    
    const { data } = await api.get<{ success: boolean; data: TimelineData }>(
      '/api/japfinance/dashboard/timeline',
      {
        params: normalizedParams,
      },
    );
    return data.data;
  },

  async getPipelineData(startDate?: string, endDate?: string) {
    const { data } = await api.get<{ success: boolean; data: any }>(
      '/api/japfinance/dashboard/pipeline',
      {
        params: {
          startDate,
          endDate,
        },
      },
    );
    return data.data;
  },

  async getConsumptionData(costCenterId?: string, departmentId?: string, year?: number) {
    const { data } = await api.get<{ success: boolean; data: any }>(
      '/api/japfinance/dashboard/consumption',
      {
        params: {
          costCenterId,
          departmentId,
          year,
        },
      },
    );
    return data.data;
  },

  async submitDraft(id: string): Promise<PaymentRequest> {
    const { data } = await api.post<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${id}/submit-draft`,
      {},
      { timeout: 30000 }
    );
    return data.data;
  },

  async deleteDraft(id: string): Promise<void> {
    await api.delete(`/api/japfinance/requests/${id}/draft`);
  },

  async cancelRequest(id: string, reason: string) {
    const { data } = await api.patch<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${id}/cancel`,
      { reason }
    );
    return data.data;
  },

  async updateRequest(id: string, payload: UpdatePaymentRequestPayload) {
    const { data } = await api.put<{ success: boolean; data: PaymentRequest }>(
      `/api/japfinance/requests/${id}`,
      payload
    );
    return data.data;
  },

  async markCardInvoiceAsPaid(dueDate: string, paymentDate?: string, cardId?: string, cardLastDigits?: string) {
    // Codificar dueDate para URL (pode ser formato YYYY-MM ou data ISO)
    const encodedDueDate = encodeURIComponent(dueDate);
    const { data } = await api.patch<{ success: boolean; data: PaymentRequest[] }>(
      `/api/japfinance/card-invoices/${encodedDueDate}/mark-paid`,
      { paymentDate, cardLastDigits }
    );
    return data.data;
  },

  getAuthHeaders,
};

export const filesApi = {
  async upload(file: File, options?: { paymentRequestId?: string; paymentScheduleId?: string }) {
    const formData = new FormData();
    formData.append('file', file);
    if (options?.paymentRequestId) formData.append('paymentRequestId', options.paymentRequestId);
    if (options?.paymentScheduleId) formData.append('paymentScheduleId', options.paymentScheduleId);

    // Aumentar timeout para uploads (arquivos podem ser grandes - até 10MB cada)
    const { data } = await api.post<{ success: boolean; data: any }>('/api/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000, // 60 segundos para uploads de arquivos
    });
    return data.data;
  },

  async getFile(id: string) {
    const { data } = await api.get<{ success: boolean; data: any }>(`/api/files/${id}`);
    return data.data;
  },

  async downloadFile(id: string) {
    try {
      const response = await api.get(`/api/files/${id}/download`, {
        responseType: 'blob',
        timeout: 60000, // 60 segundos para download de arquivos (pode demorar no Supabase Storage)
        validateStatus: (status) => status < 500, // Não lançar erro para 4xx, vamos tratar manualmente
      });
      
      // Verificar se a resposta é um erro (status >= 400)
      if (response.status >= 400) {
        // Tentar ler o blob como texto JSON para obter a mensagem de erro
        let errorMessage = 'Arquivo não encontrado';
        
        try {
          const text = await response.data.text();
          if (text) {
            const errorData = JSON.parse(text);
            errorMessage = errorData.message || errorMessage;
          }
        } catch {
          // Se não for JSON válido, usar mensagem padrão
        }
        
        const error: any = new Error(errorMessage);
        error.response = response;
        error.status = response.status;
        throw error;
      }
      
      return response.data;
    } catch (error: any) {
      // Se for um erro do Axios com response e blob, tentar extrair a mensagem
      if (error.response && error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          if (text) {
            const errorData = JSON.parse(text);
            const newError: any = new Error(errorData.message || 'Arquivo não encontrado');
            newError.response = error.response;
            newError.status = error.response.status;
            throw newError;
          }
        } catch {
          // Se não conseguir parsear, usar mensagem padrão
        }
      }
      
      // Re-lançar o erro com a mensagem apropriada
      if (error.message) {
        throw error;
      }
      
      throw new Error(error.message || 'Erro ao baixar arquivo');
    }
  },

  async deleteFile(id: string) {
    const { data } = await api.delete<{ success: boolean }>(`/api/files/${id}`);
    return data;
  },

  async getFilesByPaymentRequest(requestId: string) {
    const { data } = await api.get<{ success: boolean; data: any[] }>(
      `/api/files/payment-request/${requestId}`
    );
    return data.data;
  },

  async getFilesByPaymentSchedule(scheduleId: string) {
    const { data } = await api.get<{ success: boolean; data: any[] }>(
      `/api/files/payment-schedule/${scheduleId}`
    );
    return data.data;
  },
};

export const costCentersApi = {
  async listDepartments(moduleName?: 'japfinance' | 'jappay') {
    const params: Record<string, unknown> = {};
    if (moduleName) params.moduleName = moduleName;
    
    const { data } = await api.get<{ success: boolean; data: any[] }>('/api/cost-centers/departments', {
      params,
    });
    return data.data;
  },

  async getDepartment(id: string, moduleName?: 'japfinance' | 'jappay') {
    const params: Record<string, unknown> = {};
    if (moduleName) params.moduleName = moduleName;
    
    const { data } = await api.get<{ success: boolean; data: any }>(`/api/cost-centers/departments/${id}`, {
      params,
    });
    return data.data;
  },

  async listCostCenters(departmentId?: string, budgetYear?: number, moduleName?: 'japfinance' | 'jappay') {
    const params: Record<string, unknown> = {};
    if (departmentId) params.departmentId = departmentId;
    if (budgetYear) params.budgetYear = budgetYear;
    if (moduleName) params.moduleName = moduleName;

    const { data } = await api.get<{ success: boolean; data: any[] }>('/api/cost-centers/cost-centers', {
      params,
    });
    return data.data;
  },

  async getCostCenter(id: string) {
    const { data } = await api.get<{ success: boolean; data: any }>(`/api/cost-centers/cost-centers/${id}`);
    return data.data;
  },

  async getCostCenterByCode(code: string, budgetYear?: number) {
    const params: Record<string, unknown> = {};
    if (budgetYear) params.budgetYear = budgetYear;

    const { data } = await api.get<{ success: boolean; data: any }>(`/api/cost-centers/cost-centers/code/${code}`, {
      params,
    });
    return data.data;
  },

  async getCostCenterBalance(costCenterId: string, budgetYear?: number) {
    const params: Record<string, unknown> = {};
    if (budgetYear) params.budgetYear = budgetYear;

    const { data } = await api.get<{ success: boolean; data: any }>(
      `/api/cost-centers/balances/${costCenterId}`,
      {
        params,
      },
    );
    return data.data;
  },

  async validateBudget(costCenterId: string, requestedAmount: number, budgetYear?: number) {
    const { data } = await api.post<{ success: boolean; data: any }>('/api/cost-centers/validate-budget', {
      costCenterId,
      requestedAmount,
      budgetYear,
    });
    return data.data;
  },

  async listExpenseItems(filters?: { costCenterId?: string; departmentId?: string; search?: string; limit?: number; activeOnly?: boolean }) {
    const params: Record<string, unknown> = {};
    if (filters?.costCenterId) params.costCenterId = filters.costCenterId;
    if (filters?.departmentId) params.departmentId = filters.departmentId;
    if (filters?.search) params.search = filters.search;
    if (filters?.limit) params.limit = filters.limit;
    if (filters?.activeOnly) params.activeOnly = filters.activeOnly;

    const { data } = await api.get<{ success: boolean; data: any[] }>('/api/cost-centers/expense-items', {
      params,
    });
    return data.data;
  },

  async listExpenseUnits(filters?: { isActive?: boolean; search?: string }) {
    const params: Record<string, unknown> = {};
    if (filters?.isActive !== undefined) params.isActive = filters.isActive;
    if (filters?.search) params.search = filters.search;

    const { data } = await api.get<{ success: boolean; data: any[] }>('/api/cost-centers/expense-units', {
      params,
    });
    return data.data;
  },

  async getBudgetVsActual(costCenterId: string, year?: number) {
    const params: Record<string, unknown> = {};
    if (year) params.year = year;

    const { data } = await api.get<{ success: boolean; data: any }>(
      `/api/cost-centers/cost-centers/${costCenterId}/budget-vs-actual`,
      { params },
    );
    return data.data;
  },

  async listCostCenterRequests(filters: {
    costCenterId: string;
    year?: number;
    dueStart?: string;
    dueEnd?: string;
    itemId?: string;
    category?: string;
    supplierName?: string;
    status?: string[];
    page?: number;
    limit?: number;
  }) {
    const params: Record<string, unknown> = {};
    if (filters.year) params.year = filters.year;
    if (filters.dueStart) params.dueStart = filters.dueStart;
    if (filters.dueEnd) params.dueEnd = filters.dueEnd;
    if (filters.itemId) params.itemId = filters.itemId;
    if (filters.category) params.category = filters.category;
    if (filters.supplierName) params.supplierName = filters.supplierName;
    if (filters.status) params.status = filters.status;
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;

    const { data } = await api.get<{ 
      success: boolean; 
      data: any[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
      summaryByStatus: Array<{
        status: string;
        count: number;
        totalAmount: number;
      }>;
      topItems: Array<{
        itemId: string | null;
        itemName: string;
        count: number;
        totalAmount: number;
      }>;
      topCategories: Array<{
        category: string;
        count: number;
        totalAmount: number;
      }>;
      topSuppliers: Array<{
        supplierName: string;
        count: number;
        totalAmount: number;
      }>;
    }>(`/api/cost-centers/cost-centers/${filters.costCenterId}/requests`, {
      params,
    });
    return data;
  },
};

export const sectorsApi = {
  async listSectors() {
    const { data } = await api.get<{ success: boolean; data: any[] }>('/api/sectors');
    return data.data;
  },
};

