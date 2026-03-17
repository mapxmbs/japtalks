import React from 'react';
import { icons } from '@/config/icons';

interface LoadingViewProps {
  message?: string;
}

/** Tela de carregamento padronizada JAPHub: cubinho/logo girando (igual aos outros módulos). */
export const LoadingView: React.FC<LoadingViewProps> = ({ message = 'Carregando...' }) => {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-6 bg-japhub-gray-light px-4 font-sans"
      role="status"
      aria-live="polite"
      aria-label="Carregando aplicação"
    >
      <div className="text-center">
        <img
          src={icons.logoJaphub}
          alt=""
          className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin object-contain"
          aria-hidden
        />
        <p className="text-japhub-text text-sm font-medium">Carregando</p>
        {message && (
          <p className="mt-2 max-w-md text-xs text-japhub-section-label mx-auto">{message}</p>
        )}
      </div>
    </div>
  );
};
