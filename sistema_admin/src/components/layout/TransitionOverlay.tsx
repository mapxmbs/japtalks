import React from 'react';
import { icons } from '../../config/icons';

/** Overlay full-screen: cubinho + "Carregando" em fundo cinza claro. Usado durante troca de rota. */
export const TransitionOverlay: React.FC = () => (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center font-sans bg-japhub-gray-light"
    aria-live="polite"
    aria-label="Carregando"
  >
    <div className="text-center">
      <img
        src={icons.logoJaphub}
        alt=""
        className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
        aria-hidden
      />
      <p className="text-japhub-gray-dark text-sm font-medium">Carregando</p>
    </div>
  </div>
);
