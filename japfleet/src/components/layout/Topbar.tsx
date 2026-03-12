import { LogOut } from 'lucide-react';
import { redirectTo } from '@japhub/shared';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import { NotificationPanel } from './NotificationPanel';

interface TopbarProps {
  user?: {
    id?: string;
    name?: string;
    email?: string;
    picture?: string;
  } | null;
  title: string;
  subtitle?: string;
}

export const Topbar = ({ user, title, subtitle }: TopbarProps) => {
  const navigate = useNavigate();
  const handleLogout = async () => {
    await (async () => {
      localStorage.removeItem('japhub_token');
      localStorage.removeItem('japhub_user');
      localStorage.removeItem('japhub_refresh_token');
    })();
    toast.success('Sessão encerrada');
    redirectTo.login();
  };

  const getInitials = (name?: string) => {
    if (!name) return 'JL';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-[1100] border-b border-neutral-200 bg-white/95 backdrop-blur-md shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 px-4 sm:px-6 md:px-8 lg:px-10 py-3 sm:py-4">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="font-sans text-xl sm:text-2xl md:text-3xl font-semibold text-japhub-black truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-japhub-gray-medium line-clamp-2 max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <NotificationPanel onNavigate={(path) => navigate(path)} />
          <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 shadow-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-japhub-gray-dark font-semibold uppercase text-white text-xs flex-shrink-0">
              {user?.picture ? (
                <img
                  src={user.picture}
                  alt={user?.name || 'Usuário'}
                  className="h-full w-full rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            <div className="hidden md:block min-w-0">
              <p className="text-sm font-medium text-japhub-black truncate">{user?.name ?? 'Usuário'}</p>
              <p className="text-xs text-japhub-gray-medium truncate">{user?.email ?? ''}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Sair">
              <span className="inline-flex items-center gap-2">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sair</span>
              </span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};
