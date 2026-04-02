/**
 * JapBudget API — Controle orçamentário (orçado vs. realizado).
 * Consome as rotas /api/budget/* quando implementadas no backend.
 * Ver JAPBUDGET_BACKEND_MANUAL.md no backend para contrato e regras.
 */
import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';

let API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT
  ? undefined
  : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);
if (API_BASE_URL?.endsWith('/api')) API_BASE_URL = API_BASE_URL.slice(0, -4);

const api = axios.create({
  ...(API_BASE_URL && { baseURL: API_BASE_URL }),
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// --- Tipos (espelho do que o backend deve retornar) ---

export type BudgetPeriod = 'month' | 'quarter' | 'year';

export interface BudgetSummaryFilters {
  period?: BudgetPeriod;
  year?: number;
  month?: number;
  costCenterIds?: string[];
}

export interface BudgetSummaryItem {
  costCenterId: string;
  costCenterCode: string;
  costCenterName?: string;
  orcadoAcumulado: number;
  realizadoAcumulado: number;
  saldoDisponivel: number;
  pctConsumido: number;
  status: 'ok' | 'atencao' | 'estouro';
  metaEconomiaPct?: number;
  metaEconomiaR$?: number;
  economiaRealizada?: number;
  statusMeta?: 'meta_batida' | 'no_caminho' | 'abaixo_da_meta';
}

export interface BudgetSummaryResponse {
  period: BudgetPeriod;
  year: number;
  month?: number;
  totalOrcado: number;
  totalRealizado: number;
  totalSaldo: number;
  pctConsumido: number;
  byCostCenter: BudgetSummaryItem[];
}

export interface BudgetLineItem {
  id?: string;
  itemNome: string;
  codigoCentroCusto: string;
  categoria: string;
  orcadoMes?: number;
  realizadoMes?: number;
  orcadoAcumulado: number;
  realizadoAcumulado: number;
  saldo: number;
  pctConsumido: number;
  status: 'ok' | 'atencao' | 'estouro';
}

export interface BudgetLinesFilters {
  costCenterId?: string;
  costCenterIds?: string[];
  year?: number;
  month?: number;
  category?: string;
  statusConsumo?: 'ok' | 'atencao' | 'estouro';
}

export interface BudgetTopSupplier {
  supplierName: string;
  supplierCnpj?: string;
  category?: string;
  valorTotal: number;
  numeroPagamentos: number;
  ultimoPagamento?: string;
}

export interface BudgetTopItem {
  itemNome: string;
  categoria: string;
  orcadoAcumulado: number;
  realizadoAcumulado: number;
  desvioR: number;
  desvioPct: number;
}

export interface BudgetPaymentItem {
  id: string;
  data: string;
  fornecedor: string;
  item: string;
  categoria: string;
  valor: number;
  valorLiquido?: number;
  status: string;
  tipo?: string;
  metodoPagamento?: string;
  numeroDocumento?: string;
  costCenterCode?: string;
}

export interface BudgetAlert {
  id: string;
  tipo: 'estouro' | 'pagamento_sem_orcamento' | 'saldo_inativo';
  codigoCentroCusto?: string;
  itemNome?: string;
  mes?: string;
  valorOrcado?: number;
  valorRealizado?: number;
  pct?: number;
  resolvidoEm?: string;
  createdAt: string;
}

export interface DepartmentStatsEntry {
  count: number;
  amount: number;
}

export interface DepartmentStats {
  departmentId: string;
  departmentName: string;
  description?: string;
  budget: { total: number; committed: number; spent: number; available: number };
  summary: {
    totalRequests: number;
    totalAmount: number;
    pago: DepartmentStatsEntry;
    programado: DepartmentStatsEntry;
    emAprovacao: DepartmentStatsEntry;
    cancelado: DepartmentStatsEntry;
  };
  byMethod: {
    cartao: DepartmentStatsEntry;
    pix: DepartmentStatsEntry;
    boleto: DepartmentStatsEntry;
    ted: DepartmentStatsEntry;
  };
  byStatus: Array<{ status: string; count: number; amount: number }>;
}

export interface BudgetImportResult {
  success: boolean;
  processed: number;
  rejected: number;
  errors?: Array<{ row: number; message: string }>;
}

// --- Endpoints (retornam vazio/placeholder até o backend existir) ---

const BUDGET_BASE = '/api/budget';

async function getOrThrow<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  try {
    const { data } = await api.get<{ success?: boolean; data?: T }>(url, { params });
    if (data && typeof data === 'object' && 'data' in data) return (data as any).data as T;
    return data as T;
  } catch (e: any) {
    if (e?.response?.status === 404 || e?.response?.status === 501) {
      return [] as T;
    }
    throw e;
  }
}

export const japBudgetApi = {
  async getSummary(filters: BudgetSummaryFilters): Promise<BudgetSummaryResponse> {
    try {
      const params: Record<string, unknown> = {
        period: filters.period ?? 'month',
        year: filters.year ?? new Date().getFullYear(),
      };
      if (filters.month != null) params.month = filters.month;
      if (filters.costCenterIds?.length) params.costCenterIds = filters.costCenterIds;
      const res = await api.get<{ success: boolean; data: BudgetSummaryResponse }>(`${BUDGET_BASE}/summary`, { params });
      return res.data.data;
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) {
        return {
          period: (filters.period as BudgetPeriod) ?? 'month',
          year: filters.year ?? new Date().getFullYear(),
          month: filters.month,
          totalOrcado: 0,
          totalRealizado: 0,
          totalSaldo: 0,
          pctConsumido: 0,
          byCostCenter: [],
        };
      }
      throw e;
    }
  },

  async getLines(filters: BudgetLinesFilters): Promise<BudgetLineItem[]> {
    try {
      const params: Record<string, unknown> = {};
      if (filters.costCenterId) params.costCenterId = filters.costCenterId;
      if (filters.costCenterIds?.length) params.costCenterIds = filters.costCenterIds;
      if (filters.year) params.year = filters.year;
      if (filters.month != null) params.month = filters.month;
      if (filters.category) params.category = filters.category;
      if (filters.statusConsumo) params.statusConsumo = filters.statusConsumo;
      const res = await api.get<{ success: boolean; data: BudgetLineItem[] }>(`${BUDGET_BASE}/lines`, { params });
      return res.data.data ?? [];
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) return [];
      throw e;
    }
  },

  async getTopSuppliers(filters: { costCenterIds?: string[]; year?: number; month?: number; period?: BudgetPeriod; category?: string }): Promise<BudgetTopSupplier[]> {
    try {
      const params: Record<string, unknown> = {};
      if (filters.costCenterIds?.length) params.costCenterIds = filters.costCenterIds;
      if (filters.year) params.year = filters.year;
      if (filters.month != null) params.month = filters.month;
      if (filters.period) params.period = filters.period;
      if (filters.category) params.category = filters.category;
      const res = await api.get<{ success: boolean; data: BudgetTopSupplier[] }>(`${BUDGET_BASE}/top-suppliers`, { params });
      return res.data.data ?? [];
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) return [];
      throw e;
    }
  },

  async getTopItems(filters: { costCenterIds?: string[]; year?: number; month?: number }): Promise<BudgetTopItem[]> {
    try {
      const params: Record<string, unknown> = {};
      if (filters.costCenterIds?.length) params.costCenterIds = filters.costCenterIds;
      if (filters.year) params.year = filters.year;
      if (filters.month != null) params.month = filters.month;
      const res = await api.get<{ success: boolean; data: BudgetTopItem[] }>(`${BUDGET_BASE}/top-items`, { params });
      return res.data.data ?? [];
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) return [];
      throw e;
    }
  },

  async getPayments(filters: { costCenterId?: string; costCenterIds?: string[]; year?: number; month?: number; status?: string[]; category?: string; supplierName?: string; page?: number; limit?: number }): Promise<{ data: BudgetPaymentItem[]; pagination: { page: number; limit: number; total: number } }> {
    try {
      const params: Record<string, unknown> = { ...filters };
      const res = await api.get<{ success: boolean; data: BudgetPaymentItem[]; pagination: any }>(`${BUDGET_BASE}/payments`, { params });
      return {
        data: res.data.data ?? [],
        pagination: res.data.pagination ?? { page: 1, limit: 20, total: 0 },
      };
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) {
        return { data: [], pagination: { page: 1, limit: 20, total: 0 } };
      }
      throw e;
    }
  },

  async getAlerts(filters: { costCenterIds?: string[]; year?: number; month?: number }): Promise<BudgetAlert[]> {
    try {
      const params: Record<string, unknown> = {};
      if (filters.costCenterIds?.length) params.costCenterIds = filters.costCenterIds;
      if (filters.year) params.year = filters.year;
      if (filters.month != null) params.month = filters.month;
      const res = await api.get<{ success: boolean; data: BudgetAlert[] }>(`${BUDGET_BASE}/alerts`, { params });
      return res.data.data ?? [];
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) return [];
      throw e;
    }
  },

  async resolveAlert(alertId: string, observation?: string): Promise<void> {
    await api.patch(`${BUDGET_BASE}/alerts/${alertId}`, { observation });
  },

  async importExcel(file: File): Promise<BudgetImportResult> {
    const form = new FormData();
    form.append('file', file);
    const { data } = await api.post<{ success: boolean; data?: BudgetImportResult }>(`${BUDGET_BASE}/import`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data ?? { success: false, processed: 0, rejected: 0 };
  },

  async getImportHistory(filters?: { year?: number }): Promise<Array<{ id: string; importedAt: string; importedBy: string; processed: number; rejected: number }>> {
    try {
      const params: Record<string, unknown> = {};
      if (filters?.year) params.year = filters.year;
      const res = await api.get<{ success: boolean; data: any[] }>(`${BUDGET_BASE}/history`, { params });
      return res.data.data ?? [];
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) return [];
      throw e;
    }
  },

  async getDepartmentStats(filters: { year?: number }): Promise<DepartmentStats[]> {
    try {
      const params: Record<string, unknown> = { year: filters.year ?? new Date().getFullYear() };
      const res = await api.get<{ success: boolean; data: DepartmentStats[] }>(`${BUDGET_BASE}/department-stats`, { params });
      return res.data.data ?? [];
    } catch (e: any) {
      if (e?.response?.status === 404 || e?.response?.status === 501) return [];
      throw e;
    }
  },

  async exportReport(format: 'excel' | 'pdf', filters: BudgetSummaryFilters): Promise<Blob> {
    const params: Record<string, unknown> = {
      format,
      year: filters.year ?? new Date().getFullYear(),
      period: filters.period ?? 'month',
    };
    if (filters.month != null) params.month = filters.month;
    if (filters.costCenterIds?.length) params.costCenterIds = filters.costCenterIds;
    const res = await api.get(`${BUDGET_BASE}/export`, { params, responseType: 'blob' });
    return res.data;
  },
};
