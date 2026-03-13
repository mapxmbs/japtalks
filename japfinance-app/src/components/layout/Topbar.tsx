import { ReactNode, useEffect, useState, useRef, useCallback, useMemo, memo } from 'react';
import { BellRing, LogOut } from 'lucide-react';
import { clearAuth, redirectTo } from '@japhub/shared';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';
import { NotificationCard } from './NotificationCard';
import { useNotifications } from '../../hooks/useNotifications';
import { icons } from '../../config/icons';

interface TopbarProps {
  user?: {
    id?: string;
    name?: string;
    email?: string;
    department?: string;
    avatar?: string;
    picture?: string; // Foto do Google OAuth
  } | null;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  notificationCount?: number;
  onNotificationClick?: () => void;
}

export const Topbar = memo<TopbarProps>(({ 
  user, 
  title, 
  subtitle, 
  actions,
  notificationCount: propNotificationCount,
  onNotificationClick
}: TopbarProps) => {
  const [avatarError, setAvatarError] = useState(false);
  const [isNotificationCardOpen, setIsNotificationCardOpen] = useState(false);
  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  
  const notificationsData = useNotifications(true);
  const { unreadCount, notifications, isLoading, markAsRead, markAllAsRead, deleteNotification } = notificationsData;
  const notificationCount = unreadCount ?? propNotificationCount ?? 0;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Usuário';

  // Atualizar título da aba com contador de notificações
  useEffect(() => {
    const baseTitle = 'JAPHub';
    const title = notificationCount > 0 
      ? `(${notificationCount}) ${baseTitle}`
      : baseTitle;
    
    document.title = title;
    
    // Cleanup: restaurar título original quando componente desmontar
    return () => {
      document.title = baseTitle;
    };
  }, [notificationCount]);

  // Resetar erro do avatar quando o avatar mudar
  useEffect(() => {
    setAvatarError(false);
  }, [user?.picture, user?.avatar]);

  // Verificar se a URL da imagem é válida (memoizada)
  const isValidImageUrl = useCallback((url?: string): boolean => {
    if (!url) return false;
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }, []);

  // Obter URL da imagem com fallback (memoizada)
  const imageUrl = useMemo(() => {
    if (user?.picture && isValidImageUrl(user.picture)) {
      if (avatarError) {
        setAvatarError(false);
      }
      return user.picture;
    }
    if (user?.avatar && isValidImageUrl(user.avatar)) {
      if (avatarError) {
        setAvatarError(false);
      }
      return user.avatar;
    }
    return null;
  }, [user?.picture, user?.avatar, avatarError, isValidImageUrl]);

  const handleLogout = async () => {
    await clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japfinance');
  };

  const getInitials = (name?: string) => {
    if (!name) return 'JF';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-japhub-gray-light transition-shadow duration-300">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 px-4 sm:px-6 md:px-8 lg:px-10 py-3 sm:py-4 md:py-5">
        {/* Header padrão (como JAPForm): Círculo Japurabilidade + Olá, [nome] + descrição */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <img
            src={icons.circuloJapurabilidade}
            alt=""
            className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
            aria-hidden
          />
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-japhub-black truncate">
              Olá, {firstName}
            </h1>
            {subtitle && (
              <p className="text-base text-japhub-gray-medium mt-0.5 line-clamp-2 max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right Section - Ações, Notificações e Perfil */}
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end flex-shrink-0">
          {actions && (
            <>
              <div className="flex items-center gap-2">{actions}</div>
              <div className="hidden sm:block h-8 w-px bg-gradient-to-b from-transparent via-gray-200 to-transparent" />
            </>
          )}

          {/* Botão de Notificações - Alinhado ao Design System */}
          <button
            ref={notificationButtonRef}
            type="button"
            className={`
              relative rounded-full border border-gray-200 bg-white p-2 sm:p-2.5 text-japhub-gray-dark shadow-sm transition-all duration-200 
              hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black hover:shadow-md 
              active:scale-95 focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2
              ${isNotificationCardOpen ? 'border-japhub-gray-medium bg-japhub-gray-light shadow-md' : ''}
            `}
            aria-label={`Notificações${notificationCount > 0 ? `: ${notificationCount} não lidas` : ''}`}
            aria-expanded={isNotificationCardOpen}
            onClick={() => {
              setIsNotificationCardOpen(!isNotificationCardOpen);
              onNotificationClick?.();
            }}
          >
            <BellRing className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.6} aria-hidden="true" />
            {notificationCount > 0 && (
              <span 
                className="absolute -right-0.5 -top-0.5 inline-flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-error-600 text-[9px] sm:text-[10px] font-bold text-white shadow-sm"
                aria-label={`${notificationCount} notificações não lidas`}
              >
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </button>

          {/* Card de Notificações */}
          <NotificationCard
            isOpen={isNotificationCardOpen}
            onClose={() => setIsNotificationCardOpen(false)}
            anchorRef={notificationButtonRef}
            notifications={notifications}
            unreadCount={unreadCount}
            isLoading={isLoading}
            markAsRead={markAsRead}
            markAllAsRead={markAllAsRead}
            deleteNotification={deleteNotification}
          />

          <div className="hidden sm:block h-8 w-px bg-gradient-to-b from-transparent via-gray-200 to-transparent" />

          {/* Perfil do Usuário */}
          <div className="flex items-center gap-2 sm:gap-3 rounded-full border border-gray-200 bg-white px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 shadow-sm">
            {/* Avatar do Usuário - Prioriza foto do Google (picture), depois avatar, fallback para iniciais */}
            <div 
              className="flex h-8 w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 items-center justify-center rounded-full bg-japhub-gray-dark font-semibold uppercase text-white text-xs sm:text-sm flex-shrink-0 ring-2 ring-white shadow-sm overflow-hidden"
              aria-hidden="true"
            >
              {imageUrl && !avatarError ? (
                <img 
                  src={imageUrl} 
                  alt={user?.name || 'Usuário'} 
                  className="h-full w-full rounded-full object-cover"
                  onError={() => setAvatarError(true)}
                  onLoad={() => {
                    if (avatarError) {
                      setAvatarError(false);
                    }
                  }}
                  loading="lazy"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  key={imageUrl}
                />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            
            {/* Informações do usuário - Desktop */}
            <div className="hidden lg:block mr-1 min-w-0">
              <p className="text-sm font-medium text-japhub-black truncate">
                {user?.name ?? 'Usuário JAP'}
              </p>
              <p className="text-xs text-japhub-gray-medium truncate">
                {user?.department ?? 'Contas a Pagar'} · {user?.email ?? 'email@japura.com.br'}
              </p>
            </div>

            {/* Informações do usuário - Tablet */}
            <div className="hidden md:block lg:hidden mr-1 min-w-0">
              <p className="text-sm font-medium text-japhub-black truncate">
                {user?.name ?? 'Usuário JAP'}
              </p>
            </div>

            {/* Botão Logout - Sempre visível */}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout}
              aria-label="Sair do sistema"
            >
              <span className="inline-flex items-center gap-1.5 sm:gap-2">
                <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.6} aria-hidden="true" />
                <span className="hidden sm:inline">Sair</span>
              </span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}, (prevProps, nextProps) => {
  // Comparação customizada: sempre re-renderizar se props importantes mudarem
  // O Topbar precisa re-renderizar quando o usuário muda ou quando há ações
  if (prevProps.user?.id !== nextProps.user?.id) {
    return false; // Re-renderizar
  }
  if (prevProps.title !== nextProps.title) {
    return false; // Re-renderizar
  }
  // Para outras props, usar comparação padrão (shallow)
  // Nota: notifications e unreadCount vêm do hook interno, não das props
  return true; // Não re-renderizar (mas o hook interno vai forçar re-render se necessário)
});

Topbar.displayName = 'Topbar';

