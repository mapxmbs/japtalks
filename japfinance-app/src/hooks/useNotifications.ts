import { useState, useEffect, useCallback, useRef } from 'react';
import { notificationApi, Notification } from '../services/notificationApi';
import { notificationStream } from '../services/notificationStream';

// Variável estática compartilhada para garantir que apenas uma instância gerencie o SSE
let globalSseInitialized = false;
let globalSseListenersCount = 0;

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const fallbackIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchNotifications = useCallback(async () => {
    let timeoutId: NodeJS.Timeout | null = null;
    
    try {
      setIsLoading(true);
      setError(null);
      
      // Timeout de 8 segundos para evitar travamento
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('Timeout ao buscar notificações'));
        }, 8000);
      });
      
      const [notificationsData, count] = await Promise.race([
        Promise.all([
          notificationApi.list({ limit: 50 }),
          notificationApi.getUnreadCount(),
        ]),
        timeoutPromise,
      ]) as [Notification[], number];
      
      // Cancelar timeout se a requisição completou com sucesso
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      
      setNotifications(notificationsData);
      setUnreadCount(count);
    } catch (err: any) {
      // Cancelar timeout em caso de erro também
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      
      // Manter apenas logs de erro importantes
      if (process.env.NODE_ENV === 'development') {
        console.error('Erro ao buscar notificações:', err?.message);
      }
      setError(err?.response?.data?.message || err?.message || 'Erro ao carregar notificações');
      // Garantir que sempre definimos valores padrão mesmo em caso de erro
      setNotifications([]);
      setUnreadCount(0);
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
      if (process.env.NODE_ENV === 'development') {
        console.error('Erro ao marcar notificação como lida:', err);
      }
      throw err;
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Erro ao marcar todas como lidas:', err);
      }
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
      if (process.env.NODE_ENV === 'development') {
        console.error('Erro ao deletar notificação:', err);
      }
      throw err;
    }
  }, [notifications]);

  // Configurar SSE para notificações em tempo real
  useEffect(() => {
    globalSseListenersCount++;
    const isFirstInstance = !globalSseInitialized;
    
    if (isFirstInstance) {
      globalSseInitialized = true;
    }
    
    let isMounted = true;
    let loadingTimeout: NodeJS.Timeout | null = null;

    // Timeout de segurança: garantir que isLoading sempre vira false
    loadingTimeout = setTimeout(() => {
      if (isMounted) {
        setIsLoading(false);
      }
    }, 10000); // 10 segundos máximo

    // Carregar dados iniciais
    fetchNotifications().finally(() => {
      if (isMounted && loadingTimeout) {
        clearTimeout(loadingTimeout);
        loadingTimeout = null;
      }
    });

    // Configurar listeners do SSE
    const removeConnectedListener = notificationStream.on('connected', () => {
      setIsRealtimeConnected(true);
      // Parar polling quando SSE estiver conectado
      if (fallbackIntervalRef.current) {
        clearInterval(fallbackIntervalRef.current);
        fallbackIntervalRef.current = null;
      }
    });

    const removeInitialDataListener = notificationStream.on('initial-data', (data: { notifications: Notification[]; unreadCount: number }) => {
      if (isMounted) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
        setIsLoading(false);
        if (loadingTimeout) {
          clearTimeout(loadingTimeout);
          loadingTimeout = null;
        }
      }
    });

    const removeNotificationListener = notificationStream.on('notification', (notification: Notification) => {
      console.log('🔔 [useNotifications] LISTENER CHAMADO!', {
        notificationId: notification.id,
        title: notification.title,
        isMounted,
        timestamp: new Date().toISOString()
      });
      
      if (!isMounted) {
        console.warn('⚠️ [useNotifications] Componente desmontado, ignorando notificação');
        return;
      }
      
      setNotifications((prev) => {
        const exists = prev.find((n) => n.id === notification.id);
        if (exists) {
          console.log('⚠️ [useNotifications] Notificação já existe, ignorando');
          return prev;
        }
        console.log('✅ [useNotifications] Adicionando nova notificação', {
          prevCount: prev.length,
          newCount: prev.length + 1
        });
        return [notification, ...prev].slice(0, 50); // Manter apenas as 50 mais recentes
      });
      
      setUnreadCount((prev) => {
        console.log('✅ [useNotifications] Incrementando unreadCount', {
          prev,
          new: prev + 1
        });
        return prev + 1;
      });
    });

    const removeUnreadCountListener = notificationStream.on('unread-count', (data: { count: number }) => {
      setUnreadCount(data.count);
    });

    // Conectar ao stream (apenas uma vez, mesmo com múltiplas instâncias do hook)
    if (isFirstInstance && !notificationStream.isConnected()) {
      notificationStream.connect();
      
      // Verificar conexão após 2 segundos
      setTimeout(() => {
        const isConnected = notificationStream.isConnected();
        const readyState = (notificationStream as any).eventSource?.readyState;
        console.log('🔍 [useNotifications] Status da conexão SSE:', {
          isConnected,
          readyState,
          readyStateText: readyState === 0 ? 'CONNECTING' : readyState === 1 ? 'OPEN' : 'CLOSED',
          timestamp: new Date().toISOString()
        });
      }, 2000);
    }

    // Fallback: polling a cada 60 segundos se SSE não estiver conectado
    fallbackIntervalRef.current = setInterval(() => {
      if (!notificationStream.isConnected()) {
        fetchNotifications();
      }
    }, 60000); // 60 segundos (mais longo já que SSE é preferencial)

    // Cleanup
    return () => {
      globalSseListenersCount--;
      const wasLastInstance = globalSseListenersCount === 0;
      
      isMounted = false;
      if (loadingTimeout) {
        clearTimeout(loadingTimeout);
      }
      removeConnectedListener();
      removeInitialDataListener();
      removeNotificationListener();
      removeUnreadCountListener();
      if (fallbackIntervalRef.current) {
        clearInterval(fallbackIntervalRef.current);
        fallbackIntervalRef.current = null;
      }
      
      // Se foi a última instância, desconectar o SSE
      if (wasLastInstance) {
        globalSseInitialized = false;
        notificationStream.disconnect();
      }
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


