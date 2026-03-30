import React, { useEffect, useRef, useMemo, memo, useState, useCallback } from 'react';
import { X, Check, CheckCheck, Trash2, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import { DesignTokens } from '@japhub/shared';

interface NotificationCardProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef?: React.RefObject<HTMLButtonElement>;
  // Receber notificações via props para evitar múltiplas instâncias do hook
  notifications?: any[];
  unreadCount?: number;
  isLoading?: boolean;
  markAsRead?: (id: string) => Promise<void>;
  markAllAsRead?: () => Promise<void>;
  deleteNotification?: (id: string) => Promise<void>;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 text-success-600" />;
    case 'error':
      return <AlertCircle className="h-4 w-4 text-error-600" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-warning-600" />;
    case 'action':
      return <Info className="h-4 w-4 text-info-600" />;
    default:
      return <Info className="h-4 w-4 text-japhub-gray-medium" />;
  }
};

// Componente memoizado para item de notificação
interface NotificationItemProps {
  notification: any;
  onMarkAsRead: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClick: (notification: any) => void;
}

const NotificationItem = memo<NotificationItemProps>(({ notification, onMarkAsRead, onDelete, onClick }) => {
  const formattedDate = useMemo(
    () => formatDistanceToNow(new Date(notification.createdAt), {
      addSuffix: true,
      locale: ptBR,
    }),
    [notification.createdAt]
  );

  return (
    <div
      className={clsx(
        'p-4 hover:bg-japhub-gray-light/50 transition-colors cursor-pointer',
        !notification.isRead && 'bg-info-50/30'
      )}
      onClick={() => onClick(notification)}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getNotificationIcon(notification.type)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className={clsx(
              'text-sm font-medium',
              notification.isRead ? 'text-japhub-text' : 'text-japhub-text'
            )}>
              {notification.title}
            </h4>
            {!notification.isRead && (
              <span className="flex-shrink-0 h-2 w-2 rounded-full bg-info-600" />
            )}
          </div>
          <p className="text-xs text-japhub-gray-medium mt-1 line-clamp-2">
            {notification.message}
          </p>
          <p className="text-[10px] text-japhub-gray-medium mt-2">
            {formattedDate}
          </p>
        </div>
        <div className="flex-shrink-0 flex gap-1">
          {!notification.isRead && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onMarkAsRead(notification.id);
              }}
              className="p-1 rounded hover:bg-japhub-gray-light"
              aria-label="Marcar como lida"
            >
              <Check className="h-3 w-3 text-japhub-gray-medium" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="p-1 rounded hover:bg-error-50"
            aria-label="Deletar"
          >
            <Trash2 className="h-3 w-3 text-error-600" />
          </button>
        </div>
      </div>
    </div>
  );
});

NotificationItem.displayName = 'NotificationItem';

export const NotificationCard: React.FC<NotificationCardProps> = memo(({
  isOpen,
  onClose,
  anchorRef,
  notifications: propNotifications,
  unreadCount: propUnreadCount,
  isLoading: propIsLoading,
  markAsRead: propMarkAsRead,
  markAllAsRead: propMarkAllAsRead,
  deleteNotification: propDeleteNotification,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [displayedCount, setDisplayedCount] = useState(15); // Mostrar 15 inicialmente
  
  // Se as props foram fornecidas, usar elas. Caso contrário, usar o hook (fallback)
  // Nota: Hooks devem ser chamados incondicionalmente, mas só usamos se props não existirem
  // Lazy loading: só carregar quando o modal abrir
  const hookData = useNotifications(false); // false = não carregar imediatamente
  
  const notifications = propNotifications ?? hookData.notifications;
  const unreadCount = propUnreadCount ?? hookData.unreadCount;
  const isLoading = propIsLoading ?? hookData.isLoading;
  const markAsRead = propMarkAsRead ?? hookData.markAsRead;
  const markAllAsRead = propMarkAllAsRead ?? hookData.markAllAsRead;
  const deleteNotification = propDeleteNotification ?? hookData.deleteNotification;
  const loadNotifications = hookData.loadNotifications;
  
  
  // Lazy loading: carregar notificações quando o modal abrir
  useEffect(() => {
    if (isOpen && !propNotifications && loadNotifications) {
      loadNotifications();
    }
  }, [isOpen, propNotifications, loadNotifications]);
  
  // Reset displayedCount quando modal fechar
  useEffect(() => {
    if (!isOpen) {
      setDisplayedCount(15);
    }
  }, [isOpen]);
  
  // Ajustar displayedCount quando notificações mudarem e modal estiver aberto
  useEffect(() => {
    if (isOpen && notifications.length > 0) {
      // Se tem menos de 15, mostrar todas. Se tem mais, mostrar 15 inicialmente
      setDisplayedCount(prev => {
        if (notifications.length <= 15) {
          return notifications.length;
        } else if (prev < 15) {
          return 15;
        }
        // Se uma nova notificação chegou e já estamos mostrando mais de 15, 
        // garantir que a nova notificação seja visível
        if (notifications.length > prev) {
          return Math.min(prev + 1, notifications.length);
        }
        return prev;
      });
    }
  }, [isOpen, notifications.length]);
  
  // Scroll infinito: carregar mais itens ao fazer scroll próximo ao final
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const threshold = 100; // Carregar mais quando estiver a 100px do final
    
    if (scrollHeight - scrollTop - clientHeight < threshold) {
      if (displayedCount < notifications.length) {
        setDisplayedCount(prev => Math.min(prev + 10, notifications.length));
      }
    }
  }, [displayedCount, notifications.length]);
  
  // Notificações a serem exibidas (limitadas pelo scroll infinito)
  const displayedNotifications = useMemo(() => {
    return notifications.slice(0, displayedCount);
  }, [notifications, displayedCount]);

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        cardRef.current &&
        !cardRef.current.contains(event.target as Node) &&
        anchorRef?.current &&
        !anchorRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, anchorRef]);

  // Fechar ao pressionar ESC
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  const handleNotificationClick = async (notification: any) => {
    // Marcar como lida
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }

    // Fechar modal primeiro para evitar conflitos
    onClose();

    // Pequeno delay para garantir que o modal feche antes da navegação
    setTimeout(() => {
      // Navegar se tiver URL
      if (notification.data?.actionUrl) {
        const actionUrl = notification.data.actionUrl;
        const resourceId = notification.data?.resourceId;
        
        // Se actionUrl já contém o ID no path (notificações antigas), remover e usar apenas a base
        let basePath = actionUrl.startsWith('/') ? actionUrl : `/${actionUrl}`;
        
        // Remover ID do path se existir (ex: /jappay/compliance/ID -> /jappay/compliance)
        const pathParts = basePath.split('/');
        const lastPart = pathParts[pathParts.length - 1];
        // Se a última parte parece ser um UUID (36 caracteres com hífens), remover
        if (lastPart && lastPart.length === 36 && lastPart.includes('-')) {
          basePath = pathParts.slice(0, -1).join('/');
        }
        
        // Se tiver resourceId, adicionar como query param (nome do param conforme resourceType)
        if (resourceId) {
          const separator = basePath.includes('?') ? '&' : '?';
          const paramName = notification.data?.resourceType === 'subscription' ? 'subscriptionId' : 'requestId';
          const targetPath = `${basePath}${separator}${paramName}=${resourceId}`;
          navigate(targetPath, { replace: false });
        } else {
          navigate(basePath, { replace: false });
        }
      } else if (notification.data?.resourceId && notification.data?.resourceType === 'subscription') {
        navigate(`/jappay/subscriptions?subscriptionId=${notification.data.resourceId}`, { replace: false });
      } else if (notification.data?.resourceId && notification.data?.resourceType === 'payment_request') {
        // Fallback: se tiver resourceId mas não actionUrl, navegar para requests com query param
        const fallbackPath = `/jappay/requests?requestId=${notification.data.resourceId}`;
        navigate(fallbackPath, { replace: false });
      }
    }, 100);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Card - sem overlay para não afetar outros elementos */}
      <div
        ref={cardRef}
        className={clsx(
          'fixed w-[90vw] sm:w-96 max-w-md',
          DesignTokens.layer.dropdown,
          'bg-white rounded-xl shadow-2xl border border-neutral-200',
          'animate-fade-in',
          'overflow-hidden',
          'top-16 right-4 sm:right-6 md:right-8 lg:right-10',
          'max-h-[80vh] flex flex-col'
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Notificações"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 bg-gradient-to-r from-japhub-gray-light/50 to-transparent">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-japhub-gray-dark text-white">
              <AlertCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-japhub-text">Notificações</h3>
              {unreadCount > 0 && (
                <p className="text-xs text-japhub-gray-medium">{unreadCount} não lidas</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-japhub-gray-medium transition-all duration-200 hover:bg-japhub-gray-light hover:text-japhub-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 active:scale-95"
            aria-label="Fechar notificações"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Conteúdo */}
        <div 
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto"
          onScroll={handleScroll}
        >
          {isLoading ? (
            <div className="p-6 text-center">
              <p className="text-sm text-japhub-gray-medium">Carregando...</p>
            </div>
          ) : displayedNotifications.length === 0 ? (
            <div className="p-6 text-center">
              <div className="rounded-full bg-japhub-gray-light p-4 w-fit mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-japhub-gray-medium" />
            </div>
              <p className="text-sm text-japhub-gray-medium">Nenhuma notificação</p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {displayedNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onMarkAsRead={markAsRead}
                  onDelete={deleteNotification}
                  onClick={handleNotificationClick}
                />
              ))}
              {displayedCount < notifications.length && (
                <div className="p-4 text-center">
                  <p className="text-xs text-japhub-gray-medium">
                    Mostrando {displayedCount} de {notifications.length} notificações
                  </p>
                  <p className="text-[10px] text-japhub-gray-medium mt-1">
                    Role para ver mais
                  </p>
                </div>
              )}
          </div>
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && unreadCount > 0 && (
        <div className="px-5 py-3 border-t border-neutral-200 bg-japhub-gray-light/30">
            <button
              onClick={handleMarkAllAsRead}
              className="w-full flex items-center justify-center gap-2 text-xs font-medium text-japhub-text hover:text-japhub-text transition-colors"
            >
              <CheckCheck className="h-4 w-4" />
              Marcar todas como lidas
            </button>
        </div>
        )}
      </div>
    </>
  );
}, (prevProps, nextProps) => {
  // Comparação customizada para garantir re-render quando notificações mudarem
  const prevNotifications = prevProps.notifications ?? [];
  const nextNotifications = nextProps.notifications ?? [];
  
  // Se o número de notificações mudou, re-renderizar
  if (prevNotifications.length !== nextNotifications.length) {
    return false; // false = re-renderizar
  }
  
  // Se o unreadCount mudou, re-renderizar
  if (prevProps.unreadCount !== nextProps.unreadCount) {
    return false;
  }
  
  // Se o isOpen mudou, re-renderizar
  if (prevProps.isOpen !== nextProps.isOpen) {
    return false;
  }
  
  // Comparar IDs das primeiras notificações para detectar novas notificações
  if (prevNotifications.length > 0 && nextNotifications.length > 0) {
    const prevFirstId = prevNotifications[0]?.id;
    const nextFirstId = nextNotifications[0]?.id;
    if (prevFirstId !== nextFirstId) {
      return false;
    }
  }
  
  // Se nada mudou, não re-renderizar
  return true; // true = não re-renderizar
});

NotificationCard.displayName = 'NotificationCard';
