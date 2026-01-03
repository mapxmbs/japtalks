import axios from 'axios';
import { APP_CONFIG, getToken } from '@japhub/shared';

const API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT 
  ? undefined 
  : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);

const api = axios.create({
  ...(API_BASE_URL && { baseURL: API_BASE_URL }),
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

