import { japApi } from './api';

export interface JapNotificationItem {
  id: string;
  userId: string;
  tipo: string;
  conteudo: string;
  referenciaId: string | null;
  referenciaTipo: string | null;
  lida: boolean;
  projetoId: string | null;
  criadoEm: string;
}

export interface NotificationsListResponse {
  success: boolean;
  data: JapNotificationItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const notificationsService = {
  list: (params?: { page?: number; tipo?: string }) =>
    japApi.get<NotificationsListResponse>('/notifications', { params }),

  unreadCount: () =>
    japApi.get<{ success: boolean; data: { count: number } }>('/notifications/unread-count'),

  markRead: (id: string) =>
    japApi.patch<{ success: boolean }>(`/notifications/${id}/read`),

  markAllRead: () =>
    japApi.patch<{ success: boolean }>('/notifications/read-all'),
};
