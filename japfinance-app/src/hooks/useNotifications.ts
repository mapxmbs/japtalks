import { useState, useEffect, useCallback, useRef } from 'react';
import { notificationApi, Notification } from '../services/notificationApi';
import { notificationStream } from '../services/notificationStream';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const fallbackIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [notificationsData, count] = await Promise.all([
        notificationApi.list({ limit: 50 }),
        notificationApi.getUnreadCount(),
      ]);
      setNotifications(notificationsData);
      setUnreadCount(count);
    } catch (err: any) {
      console.error('Erro ao buscar notificações:', err);
      setError(err?.response?.data?.message || 'Erro ao carregar notificações');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const markAsRead = useCallback(async (id: string) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err: any) {
      console.error('Erro ao marcar notificação como lida:', err);
      throw err;
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err: any) {
      console.error('Erro ao marcar todas como lidas:', err);
      throw err;
    }
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    try {
      await notificationApi.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      const deleted = notifications.find(n => n.id === id);
      if (deleted && !deleted.isRead) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err: any) {
      console.error('Erro ao deletar notificação:', err);
      throw err;
    }
  }, [notifications]);

  // Configurar SSE para notificações em tempo real
  useEffect(() => {
    // Carregar dados iniciais
    fetchNotifications();

    // Configurar listeners do SSE
    const removeConnectedListener = notificationStream.on('connected', () => {
      console.log('✅ Conectado ao stream de notificações em tempo real');
      setIsRealtimeConnected(true);
      // Parar polling quando SSE estiver conectado
      if (fallbackIntervalRef.current) {
        clearInterval(fallbackIntervalRef.current);
        fallbackIntervalRef.current = null;
      }
    });

    const removeInitialDataListener = notificationStream.on('initial-data', (data: { notifications: Notification[]; unreadCount: number }) => {
      console.log('📊 Dados iniciais recebidos via SSE');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      setIsLoading(false);
    });

    const removeNotificationListener = notificationStream.on('notification', (notification: Notification) => {
      console.log('🔔 Nova notificação recebida em tempo real:', notification);
      setNotifications((prev) => {
        // Adicionar no início se não existir
        const exists = prev.find((n) => n.id === notification.id);
        if (exists) {
          return prev;
        }
        return [notification, ...prev].slice(0, 50); // Manter apenas as 50 mais recentes
      });
      setUnreadCount((prev) => prev + 1);
    });

    const removeUnreadCountListener = notificationStream.on('unread-count', (data: { count: number }) => {
      console.log('📊 Contador atualizado via SSE:', data.count);
      setUnreadCount(data.count);
    });

    // Conectar ao stream
    notificationStream.connect();

    // Fallback: polling a cada 60 segundos se SSE não estiver conectado
    fallbackIntervalRef.current = setInterval(() => {
      if (!notificationStream.isConnected()) {
        console.log('🔄 SSE desconectado, usando polling como fallback');
        fetchNotifications();
      }
    }, 60000); // 60 segundos (mais longo já que SSE é preferencial)

    // Cleanup
    return () => {
      removeConnectedListener();
      removeInitialDataListener();
      removeNotificationListener();
      removeUnreadCountListener();
      if (fallbackIntervalRef.current) {
        clearInterval(fallbackIntervalRef.current);
      }
      // Não desconectar o stream aqui, pois pode ser usado por outros componentes
      // O stream será desconectado quando o componente que o criou for desmontado
    };
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    isRealtimeConnected,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };
};


