import axios from 'axios';
import { APP_CONFIG, getToken } from '@japhub/shared';

// Em desenvolvimento, usar URLs relativas para que o proxy do Vite funcione
// Isso permite acesso tanto via localhost quanto via IP da rede
let API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT 
  ? undefined // Sem baseURL em dev - usa URLs relativas
  : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);

// Normalizar baseURL: remover /api do final se existir, pois as rotas já começam com /api/
if (API_BASE_URL && API_BASE_URL.endsWith('/api')) {
  API_BASE_URL = API_BASE_URL.slice(0, -4); // Remove '/api' do final
}

const api = axios.create({
  ...(API_BASE_URL && { baseURL: API_BASE_URL }), // Só adiciona baseURL se definido
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'action';
  isRead: boolean;
  data?: {
    resourceType?: string;
    resourceId?: string;
    actionUrl?: string;
    [key: string]: any;
  };
  createdAt: string;
}

export interface NotificationFilters {
  isRead?: boolean;
  type?: string;
  limit?: number;
  offset?: number;
}

export const notificationApi = {
  /**
   * Listar notificações
   */
  list: async (filters?: NotificationFilters): Promise<Notification[]> => {
    const params = new URLSearchParams();
    if (filters?.isRead !== undefined) params.append('isRead', String(filters.isRead));
    if (filters?.type) params.append('type', filters.type);
    if (filters?.limit) params.append('limit', String(filters.limit));
    if (filters?.offset) params.append('offset', String(filters.offset));

    const response = await api.get(`/api/notifications?${params.toString()}`);
    return response.data.data;
  },

  /**
   * Contar notificações não lidas
   */
  getUnreadCount: async (): Promise<number> => {
    const response = await api.get('/api/notifications/unread-count');
    return response.data.count;
  },

  /**
   * Marcar como lida
   */
  markAsRead: async (id: string): Promise<void> => {
    await api.patch(`/api/notifications/${id}/read`);
  },

  /**
   * Marcar todas como lidas
   */
  markAllAsRead: async (): Promise<void> => {
    await api.patch('/api/notifications/read-all');
  },

  /**
   * Deletar notificação
   */
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/notifications/${id}`);
  },
};

