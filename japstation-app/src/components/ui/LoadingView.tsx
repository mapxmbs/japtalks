import React from 'react';
import clsx from 'clsx';
import { icons } from '@/config/icons';

export type LoadingViewVariant = 'fullscreen' | 'embedded';

export interface LoadingViewProps {
  /** fullscreen: entrada / Suspense; embedded: área de conteúdo dentro do layout */
  variant?: LoadingViewVariant;
  message?: string;
  className?: string;
}

/** Tela de carregamento padronizada JAPHub: cubinho (logo) girando — mesmo padrão em todo o app. */
export const LoadingView: React.FC<LoadingViewProps> = ({
  variant = 'fullscreen',
  message = 'Carregando...',
  className,
}) => {
  const embedded = variant === 'embedded';
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center px-4 font-sans',
        embedded
          ? 'min-h-[min(55vh,380px)] w-full bg-transparent py-12'
          : 'min-h-screen bg-japhub-gray-light',
        className
      )}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="text-center">
        <img
          src={icons.logoJaphub}
          alt=""
          className="mx-auto mb-4 h-14 w-14 animate-spin object-contain opacity-90"
          aria-hidden
        />
        <p className="text-sm font-medium text-japhub-text">{message}</p>
      </div>
    </div>
  );
};
