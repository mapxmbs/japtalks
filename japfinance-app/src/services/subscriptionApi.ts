import axios, { AxiosInstance, AxiosHeaders } from 'axios';
import { APP_CONFIG, getAuthHeaders, getToken, clearAuth, redirectTo } from '@japhub/shared';

let API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT 
  ? undefined
  : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);

if (API_BASE_URL && API_BASE_URL.endsWith('/api')) {
  API_BASE_URL = API_BASE_URL.slice(0, -4);
}

const api: AxiosInstance = axios.create({
  ...(API_BASE_URL && { baseURL: API_BASE_URL }),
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

export interface Card {
  id: string;
  name: string;
  lastDigits: string;
  userId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  subscriptions?: Subscription[];
  _count?: {
    subscriptions: number;
  };
}

export interface SubscriptionCreationProof {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number | string;
  path: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  serviceName: string;
  amount: number;
  amountUSD?: number | null;
  exchangeRate?: number | null;
  responsibleName?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  canceledAt?: string | null;
  purpose?: string | null;
  dueDay: number;
  cardId: string;
  sector: string;
  status: 'ACTIVE' | 'CANCELED';
  userId: string;
  createdAt: string;
  updatedAt: string;
  card?: {
    id: string;
    name: string;
    lastDigits: string;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
  renewals?: SubscriptionRenewal[];
  exchangeRateHistory?: ExchangeRateHistory[];
  creationProof?: SubscriptionCreationProof | null;
}

export interface SubscriptionRenewalFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: string | number;
  path: string;
  createdAt: string;
  subscriptionRenewalId?: string | null;
}

export interface SubscriptionRenewal {
  id: string;
  subscriptionId: string;
  renewalDate: string;
  amount: number;
  amountUSD?: number | null;
  exchangeRate?: number | null;
  createdAt: string;
  files?: SubscriptionRenewalFile[];
}

export interface ExchangeRateHistory {
  id: string;
  subscriptionId: string;
  date: string;
  exchangeRate: number;
  source?: string | null;
  createdAt: string;
}

export interface GroupedSubscription {
  card: {
    id: string;
    name: string;
    lastDigits: string;
  };
  subscriptions: Subscription[];
  total: number;
}

export interface CreateCardInput {
  name: string;
  lastDigits: string;
}

export interface UpdateCardInput {
  name?: string;
  isActive?: boolean;
}

export const ALLOWED_SECTORS = [
  'Inovação',
  'Financeiro',
  'Fiscal',
  'Comercial',
  'CallCenter',
  'RH',
  'DP',
  'Logística',
  'Licitação',
  'TI',
  'Infraestrutura',
  'Marketing',
  'Importação',
] as const;

export type AllowedSector = typeof ALLOWED_SECTORS[number];

/** Resposta da API de cotação USD/BRL (GET /api/subscriptions/exchange-rate) */
export interface ExchangeRateResponse {
  rate: number;
  buy: number;
  sell: number;
  date: string;
  source: string;
  previousClose?: number;
  variationPercent?: number;
}

export interface CreateSubscriptionInput {
  serviceName: string;
  amount: number;
  amountUSD?: number;
  exchangeRate?: number;
  responsibleName?: string;
  startDate?: string;
  purpose?: string;
  dueDay: number;
  cardId: string;
  sector: string;
}

export interface UpdateSubscriptionInput {
  serviceName?: string;
  amount?: number;
  amountUSD?: number | null;
  exchangeRate?: number | null;
  responsibleName?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  purpose?: string | null;
  dueDay?: number;
  cardId?: string;
  sector?: string;
  status?: 'ACTIVE' | 'CANCELED';
}

export const subscriptionApi = {
  // ===== CARDS =====
  
  async listCards(includeInactive: boolean = false): Promise<Card[]> {
    const response = await api.get('/api/subscriptions/cards', {
      params: { includeInactive },
    });
    return response.data.data;
  },

  async getCard(id: string): Promise<Card> {
    const response = await api.get(`/api/subscriptions/cards/${id}`);
    return response.data.data;
  },

  async createCard(data: CreateCardInput): Promise<Card> {
    const response = await api.post('/api/subscriptions/cards', data);
    return response.data.data;
  },

  async updateCard(id: string, data: UpdateCardInput): Promise<Card> {
    const response = await api.put(`/api/subscriptions/cards/${id}`, data);
    return response.data.data;
  },

  async deleteCard(id: string): Promise<void> {
    await api.delete(`/api/subscriptions/cards/${id}`);
  },

  // ===== SUBSCRIPTIONS =====

  /** Processar renovações automáticas (assinaturas que vencem hoje). Chamar uma vez ao entrar na página; não faz side-effect no GET. */
  async processRenewals(): Promise<{ processed: number }> {
    const response = await api.post<{ success: true; data: { processed: number } }>('/api/subscriptions/process-renewals');
    return response.data.data;
  },

  async listSubscriptions(includeCanceled: boolean = false, grouped: boolean = true): Promise<GroupedSubscription[] | Subscription[]> {
    const response = await api.get('/api/subscriptions', {
      params: { includeCanceled, grouped },
    });
    return response.data.data;
  },

  async getSubscription(id: string): Promise<Subscription> {
    const response = await api.get(`/api/subscriptions/${id}`);
    return response.data.data;
  },

  /** Criar assinatura. Aceita objeto JSON ou FormData (com campo "comprovante" opcional para anexar comprovante). */
  async createSubscription(data: CreateSubscriptionInput | FormData): Promise<Subscription> {
    if (data instanceof FormData) {
      const response = await api.post('/api/subscriptions', data);
      return response.data.data;
    }
    const response = await api.post('/api/subscriptions', data);
    return response.data.data;
  },

  async updateSubscription(id: string, data: UpdateSubscriptionInput): Promise<Subscription> {
    const response = await api.put(`/api/subscriptions/${id}`, data);
    return response.data.data;
  },

  async deleteSubscription(id: string): Promise<Subscription> {
    const response = await api.delete(`/api/subscriptions/${id}`);
    return response.data.data;
  },

  async getSubscriptionDetails(id: string): Promise<Subscription> {
    const response = await api.get(`/api/subscriptions/${id}/details`);
    return response.data.data;
  },

  /** Cotação atual USD/BRL (DolarApi/AwesomeAPI via backend). Usado na Gestão de Assinaturas. */
  async getExchangeRate(): Promise<ExchangeRateResponse> {
    const response = await api.get<{ success: true; data: ExchangeRateResponse }>('/api/subscriptions/exchange-rate');
    return response.data.data;
  },

  /** Renovação rápida: data = dia de vencimento do mês atual, cotação só se for em dólar. Retorna renewal + amountBRL e message. */
  async quickRenew(subscriptionId: string): Promise<{ renewal: { id: string; subscriptionId: string; renewalDate: string; amount: number; amountUSD?: number | null; exchangeRate?: number | null; createdAt: string }; amountBRL: number; amountUSD?: number; exchangeRate?: number; message: string }> {
    const response = await api.post(`/api/subscriptions/${subscriptionId}/renewals/quick`);
    return response.data.data;
  },

  /** Registrar renovação (com opcional comprovante). Enviar FormData: renewalDate, amount, amountUSD?, exchangeRate?, receipt? (arquivo). */
  async recordRenewal(subscriptionId: string, formData: FormData): Promise<{ id: string; subscriptionId: string; renewalDate: string; amount: number; amountUSD?: number | null; exchangeRate?: number | null; createdAt: string }> {
    const response = await api.post(`/api/subscriptions/${subscriptionId}/renewals`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  },

  /** Anexar comprovante a uma renovação existente. */
  async uploadRenewalReceipt(renewalId: string, file: File): Promise<{ id: string; filename: string; originalName: string; mimeType: string; size: number; path: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/api/subscriptions/renewals/${renewalId}/receipt`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  },

  /** Baixar arquivo (comprovante). Retorna o Blob do arquivo. */
  async downloadFile(fileId: string): Promise<Blob> {
    const response = await api.get(`/api/files/${fileId}/download`, {
      responseType: 'blob',
      validateStatus: (status) => status < 500,
    });
    if (response.status >= 400) {
      let msg = 'Arquivo não encontrado';
      try {
        const text = await (response.data as Blob).text();
        const err = text ? JSON.parse(text) : {};
        msg = err.message || msg;
      } catch {
        // ignore
      }
      const error: any = new Error(msg);
      error.response = response;
      throw error;
    }
    return response.data;
  },

  /** Deletar arquivo (comprovante). */
  async deleteFile(fileId: string): Promise<void> {
    await api.delete(`/api/files/${fileId}`);
  },
};
