import clsx from 'clsx';
import type { ReactNode } from 'react';
import { DesignTokens } from '../../designTokens';

export interface HubMainHeaderRowProps {
  title: string;
  subtitle?: string;
  sealImageSrc: string;
  actions?: ReactNode;
}

/** Linha do header: selo + título + subtítulo + ações (conteúdo dentro de HubMainHeaderShell). */
export function HubMainHeaderRow({ title, subtitle, sealImageSrc, actions }: HubMainHeaderRowProps) {
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <div className={clsx('flex min-w-0 flex-1 items-center', DesignTokens.spacing.gap)}>
        <img src={sealImageSrc} alt="" className="h-12 w-12 flex-shrink-0 object-contain" aria-hidden />
        <div className="min-w-0">
          <h1
            className={clsx(
              'truncate font-sans text-2xl font-bold tracking-tight leading-none',
              DesignTokens.text.primary,
            )}
          >
            {title}
          </h1>
          {subtitle ? (
            <p
              className={clsx(
                DesignTokens.typography.mainHeaderSubtitle,
                DesignTokens.text.secondary,
                'mt-0.5 line-clamp-2 max-w-2xl',
              )}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className={clsx('flex flex-shrink-0 items-center', DesignTokens.spacing.gapSmall, 'sm:gap-4')}>
          {actions}
        </div>
      ) : null}
    </div>
  );
}
