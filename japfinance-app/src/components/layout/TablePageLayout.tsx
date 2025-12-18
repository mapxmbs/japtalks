import { ReactNode } from 'react';
import { LogOut, BellRing } from 'lucide-react';
import { clearAuth, redirectTo } from '@japhub/shared';
import toast from 'react-hot-toast';
import { Button } from '../ui/Button';

interface TablePageLayoutProps {
  children: ReactNode;
  user?: {
    name?: string;
    email?: string;
    department?: string;
  } | null;
  title?: string;
}

export const TablePageLayout = ({ children, user, title = 'Tabela de Solicitações' }: TablePageLayoutProps) => {
  const handleLogout = async () => {
    await clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.login();
  };

  return (
    <div className="flex h-screen flex-col bg-japhub-gray-light">
      {/* Header minimalista */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white shadow-sm">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-lg font-semibold text-japhub-gray-dark">{title}</h1>
          
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="relative rounded-full border border-neutral-200 bg-white p-2 text-japhub-gray-dark transition hover:border-info-300 hover:text-info-700"
              aria-label="Notificações"
            >
              <BellRing className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <div className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-japhub-gray-dark text-xs font-semibold uppercase text-white">
                {user?.name?.slice(0, 2) ?? 'JF'}
              </div>
              <div className="mr-1">
                <p className="text-xs font-medium text-japhub-black">{user?.name ?? 'Usuário'}</p>
                <p className="text-[10px] text-japhub-gray-medium">{user?.department ?? 'Financeiro'}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="h-7 px-2">
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo principal - sem padding lateral para maximizar espaço */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};













