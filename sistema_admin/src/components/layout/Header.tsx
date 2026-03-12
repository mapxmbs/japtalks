import React, { useState } from 'react';
import { Menu, Search, Circle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { icons } from '../../config/icons';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user } = useAuth();
  const [headerIconError, setHeaderIconError] = useState(false);

  return (
    <header className="flex-shrink-0 bg-japhub-gray-light border-b border-gray-200/60 w-full px-6 lg:px-8 xl:px-10 pt-6 pb-6 lg:pt-8 lg:pb-6">
      <div className="flex flex-wrap items-center gap-5 mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="p-2 -ml-2 rounded-xl text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-white/60 lg:hidden transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" strokeWidth={2} />
          </button>
          {headerIconError ? (
            <div className="w-12 h-12 flex-shrink-0 rounded-full bg-japhub-gray-dark/10 flex items-center justify-center" aria-hidden>
              <Circle className="w-8 h-8 text-japhub-gray-dark/50" strokeWidth={2} />
            </div>
          ) : (
            <img
              src={icons.circuloJapurabilidade}
              alt=""
              className="w-12 h-12 flex-shrink-0 object-contain"
              aria-hidden
              onError={() => setHeaderIconError(true)}
            />
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-japhub-black tracking-tight font-display">
              Olá, {user?.name?.split(' ')[0] || 'Administrador'}
            </h1>
            <p className="text-base text-japhub-gray-medium mt-0.5 font-sans">
              Administração do Sistema
            </p>
          </div>
        </div>
      </div>

      <div className="relative max-w-xl">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
        </div>
        <input
          type="text"
          placeholder="Buscar..."
          className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm text-japhub-black placeholder-japhub-gray-medium bg-white focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/15 focus:border-japhub-gray-dark/40 transition-all shadow-sm"
        />
      </div>
    </header>
  );
};
