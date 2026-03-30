/**
 * Tela de carregamento padronizada JAPHub — logo/cubo a girar (ou SVG de fallback).
 * Use `logoSrc` quando o app tiver o asset em `public/icons` (mesmo ficheiro em todos os hubs).
 */

import React from 'react';
import clsx from 'clsx';

export type JapHubLoadingVariant = 'fullscreen' | 'embedded';

export interface JapHubLoadingViewProps {
  variant?: JapHubLoadingVariant;
  /** Cobre o viewport com `position: fixed` (ex.: troca de rota, espera de auth). */
  overlay?: boolean;
  message?: string;
  className?: string;
  /** URL do logo JAPHub (ex.: `${BASE}icons/LOGO%20JAPHUB%20SVG.svg`). Se omitido, usa cubo SVG embutido. */
  logoSrc?: string;
  textClassName?: string;
  logoClassName?: string;
}

/** Cubo isométrico simples — fallback quando não há `logoSrc`. */
export function JapHubDefaultCube({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 56"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M28 6L48 18V38L28 50L8 38V18L28 6Z"
        className="fill-zinc-800/90"
      />
      <path d="M28 6L48 18L28 30L8 18L28 6Z" className="fill-zinc-700" />
      <path d="M48 18V38L28 50V30L48 18Z" className="fill-zinc-600" />
      <path d="M8 18V38L28 50V30L8 18Z" className="fill-zinc-500" />
    </svg>
  );
}

const LOGO_SIZE: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'h-6 w-6',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-16 w-16',
};

export type JapHubSpinSize = keyof typeof LOGO_SIZE;

export interface JapHubSpinningMarkProps {
  size?: JapHubSpinSize;
  logoSrc?: string;
  className?: string;
  /** Para fundos escuros */
  color?: 'default' | 'white';
}

/** Só o ícone a girar — para toolbars, células e o `LoadingSpinner` legado. */
export function JapHubSpinningMark({
  size = 'md',
  logoSrc,
  className,
  color = 'default',
}: JapHubSpinningMarkProps) {
  const dim = LOGO_SIZE[size];
  if (logoSrc) {
    return (
      <img
        src={logoSrc}
        alt=""
        className={clsx('animate-spin object-contain opacity-90', dim, className)}
        aria-hidden
      />
    );
  }
  return (
    <JapHubDefaultCube
      className={clsx(
        'animate-spin object-contain opacity-95',
        dim,
        color === 'white' && 'brightness-0 invert',
        className
      )}
    />
  );
}

export const JapHubLoadingView: React.FC<JapHubLoadingViewProps> = ({
  variant = 'fullscreen',
  overlay = false,
  message = 'Carregando...',
  className,
  logoSrc,
  textClassName,
  logoClassName,
}) => {
  const embedded = variant === 'embedded';

  const shell = clsx(
    'flex flex-col items-center justify-center px-4 font-sans',
    overlay && 'fixed inset-0 z-[100] min-h-0',
    !overlay && embedded && 'min-h-[min(55vh,380px)] w-full bg-transparent py-12',
    !overlay && !embedded && 'min-h-screen w-full bg-neutral-100',
    overlay && 'bg-neutral-100',
    className
  );

  return (
    <div className={shell} role="status" aria-live="polite" aria-label={message}>
      <div className="text-center">
        <div className={clsx('mx-auto mb-4 flex justify-center', logoClassName)}>
          <JapHubSpinningMark size="lg" logoSrc={logoSrc} />
        </div>
        <p
          className={clsx(
            'text-sm font-medium text-neutral-700',
            textClassName
          )}
        >
          {message}
        </p>
      </div>
    </div>
  );
};
