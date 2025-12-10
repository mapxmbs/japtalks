import { ReactNode, useEffect, useState } from 'react';
import { BellRing, LogOut, CalendarDays } from 'lucide-react';
import { clearAuth, redirectTo } from '@japhub/shared';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';

interface TopbarProps {
  user?: {
    name?: string;
    email?: string;
    department?: string;
  } | null;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export const Topbar = ({ user, title, subtitle, actions }: TopbarProps) => {
  const [today, setToday] = useState<string>('');

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
    });
    setToday(formatter.format(new Date()));
  }, []);

  const handleLogout = async () => {
    await clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.login();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 sm:px-6 md:px-10 py-4 sm:py-6">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-neutral-200 bg-white px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] sm:tracking-[0.3em] text-japhub-gray-medium">
              <CalendarDays className="h-3 w-3 text-info-600 flex-shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{today}</span>
              <span className="sm:hidden">{new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
            </span>
          </div>
          <h2 className="font-sans text-2xl sm:text-3xl md:text-4xl font-semibold text-japhub-black truncate">{title}</h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-japhub-gray-medium line-clamp-2">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto justify-end">
          {actions}
          <button
            type="button"
            className="relative rounded-full border border-neutral-200 bg-white p-2 sm:p-3 text-japhub-gray-dark shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2"
            aria-label="Notificações"
            aria-describedby="notification-count"
          >
            <BellRing className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.6} aria-hidden="true" />
            <span 
              id="notification-count"
              className="absolute -right-0.5 -top-0.5 inline-flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-error-600 text-[9px] sm:text-[10px] font-bold text-white shadow-sm"
              aria-label="4 notificações não lidas"
            >
              4
            </span>
          </button>

          <div className="hidden sm:block h-10 w-px bg-gradient-to-b from-transparent via-neutral-200 to-transparent" />

          <div className="flex items-center gap-2 sm:gap-3 rounded-full border border-neutral-200 bg-white px-2 sm:px-4 py-1.5 sm:py-2.5 shadow-sm">
            <div 
              className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-japhub-gray-dark font-semibold uppercase text-white text-xs sm:text-sm flex-shrink-0"
              aria-hidden="true"
            >
              {user?.name?.slice(0, 2) ?? 'JF'}
            </div>
            <div className="hidden md:block mr-2 min-w-0">
              <p className="text-sm font-medium text-japhub-black truncate">{user?.name ?? 'Usuário JAP'}</p>
              <p className="text-xs text-japhub-gray-medium truncate">
                {user?.department ?? 'Contas a Pagar'} · {user?.email ?? 'email@japura.com.br'}
              </p>
            </div>
            <Button 
              variant="primary" 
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
};

