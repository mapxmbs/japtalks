import { ReactNode, useEffect, useState, useRef } from 'react';
import { BellRing, LogOut, CalendarDays, ChevronDown, Settings } from 'lucide-react';
import { clearAuth, redirectTo } from '@japhub/shared';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';

interface TopbarProps {
  user?: {
    name?: string;
    email?: string;
    department?: string;
    avatar?: string;
  } | null;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  notificationCount?: number;
  onNotificationClick?: () => void;
}

export const Topbar = ({ 
  user, 
  title, 
  subtitle, 
  actions,
  notificationCount = 0,
  onNotificationClick
}: TopbarProps) => {
  const [today, setToday] = useState<string>('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    });
    setToday(formatter.format(new Date()));
  }, []);

  // Fechar menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserMenuOpen]);

  const handleLogout = async () => {
    if (!showLogoutConfirm) {
      setShowLogoutConfirm(true);
      setIsUserMenuOpen(false);
      return;
    }
    await clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.login();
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
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md shadow-sm transition-shadow duration-300">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 px-4 sm:px-6 md:px-8 lg:px-10 py-3 sm:py-4 md:py-5">
        {/* Left Section - Data e Título */}
        <div className="space-y-1.5 sm:space-y-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-neutral-200 bg-white px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-japhub-gray-dark shadow-sm">
              <CalendarDays className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-info-600 flex-shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{today}</span>
              <span className="sm:hidden">{new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
            </span>
          </div>
          <div className="space-y-0.5">
            <h2 className="font-sans text-xl sm:text-2xl md:text-3xl font-semibold text-japhub-black truncate leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs sm:text-sm text-japhub-gray-medium line-clamp-2 max-w-2xl">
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
              <div className="hidden sm:block h-8 w-px bg-gradient-to-b from-transparent via-neutral-200 to-transparent" />
            </>
          )}

          {/* Botão de Notificações - Alinhado ao Design System */}
          <button
            type="button"
            className="relative rounded-full border border-neutral-200 bg-white p-2 sm:p-2.5 text-japhub-gray-dark shadow-sm transition-all duration-200 hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black hover:shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2"
            aria-label={`Notificações${notificationCount > 0 ? `: ${notificationCount} não lidas` : ''}`}
            onClick={onNotificationClick}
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

          <div className="hidden sm:block h-8 w-px bg-gradient-to-b from-transparent via-neutral-200 to-transparent" />

          {/* Perfil do Usuário */}
          <div className="relative" ref={menuRef}>
            <div className="flex items-center gap-2 sm:gap-3 rounded-full border border-neutral-200 bg-white px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 shadow-sm">
              <div 
                className="flex h-8 w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 items-center justify-center rounded-full bg-japhub-gray-dark font-semibold uppercase text-white text-xs sm:text-sm flex-shrink-0 ring-2 ring-white shadow-sm"
                aria-hidden="true"
              >
                {user?.avatar ? (
                  <img 
                    src={user.avatar} 
                    alt={user.name || 'Usuário'} 
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  getInitials(user?.name)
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

              {/* Menu Dropdown Trigger - Desktop */}
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="hidden lg:flex items-center text-japhub-gray-medium hover:text-japhub-black transition-colors focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 rounded-md p-1"
                aria-label="Menu do usuário"
                aria-expanded={isUserMenuOpen}
              >
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Botão Logout - Mobile/Tablet */}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                aria-label="Sair do sistema"
                className="lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.6} aria-hidden="true" />
              </Button>
            </div>

            {/* Dropdown Menu - Desktop - Alinhado ao Design System */}
            {isUserMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsUserMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 mt-2 w-56 rounded-lg border border-neutral-200 bg-white shadow-lg z-50 animate-fade-in">
                  <div className="p-2">
                    <div className="px-3 py-2 border-b border-neutral-200">
                      <p className="text-sm font-medium text-japhub-black truncate">
                        {user?.name ?? 'Usuário JAP'}
                      </p>
                      <p className="text-xs text-japhub-gray-medium truncate mt-0.5">
                        {user?.email ?? 'email@japura.com.br'}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        // Navegar para configurações - implementar quando necessário
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-japhub-gray-dark hover:bg-japhub-gray-light rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-1"
                    >
                      <Settings className="h-4 w-4" />
                      Configurações
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error-600 hover:bg-error-50 rounded-md transition-colors mt-1 focus:outline-none focus:ring-2 focus:ring-error-400 focus:ring-offset-1"
                    >
                      <LogOut className="h-4 w-4" />
                      {showLogoutConfirm ? 'Confirmar saída' : 'Sair'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirmação de Logout - Mobile */}
      {showLogoutConfirm && !isUserMenuOpen && (
        <div className="px-4 pb-3 border-t border-neutral-200 bg-japhub-gray-light">
          <div className="flex items-center gap-2 text-sm text-japhub-gray-dark">
            <span>Deseja realmente sair?</span>
            <Button
              variant="error"
              size="sm"
              onClick={handleLogout}
              className="ml-auto"
            >
              Sim
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowLogoutConfirm(false)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </header>
  );
};

