import React, { useState } from 'react';
import { Menu, Circle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { icons } from '../../config/icons';

interface HeaderProps {
  onMenuClick: () => void;
}

/** Header padrão JAPForm: logo Japurabilidade + saudação + subtítulo (sem barra de busca). */
export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user } = useAuth();
  const [headerIconError, setHeaderIconError] = useState(false);
  const firstName = user?.name?.split(' ')[0] || 'Administrador';

  return (
    <header className="flex-shrink-0 bg-japhub-gray-light border-b border-gray-200/60 w-full px-6 lg:px-8 xl:px-10 pt-6 pb-4 lg:pt-8 lg:pb-5">
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="p-2 -ml-2 rounded-xl text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-white/60 lg:hidden transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" strokeWidth={2} />
          </button>
          {headerIconError ? (
            <div className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-full bg-japhub-gray-dark/10 flex items-center justify-center" aria-hidden>
              <Circle className="w-8 h-8 text-japhub-gray-dark/50" strokeWidth={2} />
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
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-japhub-black">
              Olá, {firstName}
            </h1>
            <p className="text-base text-japhub-gray-medium mt-0.5">
              Administração do Sistema
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
