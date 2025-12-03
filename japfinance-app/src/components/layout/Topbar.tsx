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
      <div className="flex items-center justify-between px-10 py-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium">
              <CalendarDays className="h-3 w-3 text-info-600" />
              {today}
            </span>
          </div>
          <h2 className="font-sans text-4xl font-semibold text-japhub-black">{title}</h2>
          {subtitle && <p className="text-sm text-japhub-gray-medium">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-4">
          {actions}
          <button
            type="button"
            className="relative rounded-full border border-neutral-200 bg-white p-3 text-japhub-gray-dark shadow-sm transition hover:-translate-y-0.5 hover:border-info-300 hover:text-info-700"
            aria-label="Notificações"
          >
            <BellRing className="h-5 w-5" strokeWidth={1.6} />
            <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-error-600 text-[10px] font-bold text-white shadow-sm">
              4
            </span>
          </button>

          <div className="h-10 w-px bg-gradient-to-b from-transparent via-neutral-200 to-transparent" />

          <div className="flex items-center gap-3 rounded-full border border-neutral-200 bg-white px-4 py-2.5 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-japhub-gray-dark font-semibold uppercase text-white">
              {user?.name?.slice(0, 2) ?? 'JF'}
            </div>
            <div className="mr-2">
              <p className="text-sm font-medium text-japhub-black">{user?.name ?? 'Usuário JAP'} </p>
              <p className="text-xs text-japhub-gray-medium">
                {user?.department ?? 'Contas a Pagar'} · {user?.email ?? 'email@japura.com.br'}
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={handleLogout}>
              <span className="inline-flex items-center gap-2">
                <LogOut className="h-4 w-4" strokeWidth={1.6} />
                Sair
              </span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

