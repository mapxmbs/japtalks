import React, { useState } from 'react';
import { Menu, Circle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { icons } from '../../config/icons';

interface HeaderProps {
  onMenuClick: () => void;
  /** Título da funcionalidade (se omitido, usa "Olá, {nome}"). */
  title?: string;
  /** Subtítulo (se omitido, usa "Administração do Sistema"). */
  subtitle?: string;
}

/** Header: logo Japurabilidade + nome da funcionalidade (ou saudação) + subtítulo. */
export const Header: React.FC<HeaderProps> = ({ onMenuClick, title, subtitle }) => {
  const { user } = useAuth();
  const [headerIconError, setHeaderIconError] = useState(false);
  const firstName = user?.name?.split(' ')[0] || 'Administrador';
  const displayTitle = title ?? `Olá, ${firstName}`;
  const displaySubtitle = subtitle ?? 'Administração do Sistema';

  return (
    <header className="flex-shrink-0 flex items-center bg-japhub-gray-light border-b w-full px-6 lg:px-8 xl:px-10 shadow-[0_2px_8px_rgba(0,0,0,0.04)]" style={{ height: 'var(--header-height, 120px)', borderBottomColor: 'rgba(32, 33, 33, 0.2)' }}>
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="p-2 -ml-2 rounded-xl text-japhub-gray-medium hover:text-japhub-text hover:bg-white/60 lg:hidden transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" strokeWidth={2} />
          </button>
          {headerIconError ? (
            <div className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-full bg-japhub-gray-dark/10 flex items-center justify-center" aria-hidden>
              <Circle className="w-8 h-8 text-japhub-text/50" strokeWidth={2} />
            </div>
          ) : (
            <img
              src={icons.circuloJapurabilidade}
              alt=""
              className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
              aria-hidden
              onError={() => setHeaderIconError(true)}
            />
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-japhub-text">
              {displayTitle}
            </h1>
            <p className="text-base text-japhub-gray-medium mt-0.5">
              {displaySubtitle}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
