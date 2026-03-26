import React from 'react';
import { Menu } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { HubTopbar, DesignTokens } from '@japhub/shared';
import { useAuth } from '../../contexts/AuthContext';
import { icons } from '../../config/icons';

interface HeaderProps {
  onMenuClick: () => void;
  /** Título da funcionalidade (se omitido, usa "Olá, {nome}"). */
  title?: string;
  /** Subtítulo (se omitido, usa "Administração do Sistema"). */
  subtitle?: string;
}

/** Header padrão design system: selo, título, lupa e perfil (menu mobile para sidebar). */
export const Header: React.FC<HeaderProps> = ({ onMenuClick, title, subtitle }) => {
  const { user, logout } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Administrador';
  const displayTitle = title ?? `Olá, ${firstName}`;
  const displaySubtitle = subtitle ?? 'Administração do Sistema';

  const menuButton = (
    <button
      type="button"
      onClick={onMenuClick}
      className={clsx("p-2 -ml-2 text-japhub-gray-medium hover:text-japhub-text hover:bg-white/60 lg:hidden transition-colors", DesignTokens.border.radius)}
      aria-label="Abrir menu"
    >
      <Menu className="h-5 w-5" strokeWidth={2} />
    </button>
  );

  return (
    <div
      className="z-30 flex w-full min-w-0 flex-shrink-0 items-start border-b border-zinc-200 bg-japhub-gray-light shadow-sm"
      style={{ height: 'var(--hub-topbar-strip-height, 96px)', paddingTop: '1.75rem' }}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2 px-6 lg:px-8 xl:px-10">
        {menuButton}
        <div className="min-w-0 flex-1">
          <HubTopbar
            sealImageSrc={icons.circuloJapurabilidade}
            title={displayTitle}
            subtitle={displaySubtitle}
            user={user ? { id: user.id, name: user.name, email: user.email } : null}
            onLogout={() => {
              toast.success('Sessão encerrada');
              logout();
            }}
          />
        </div>
      </div>
    </div>
  );
};
