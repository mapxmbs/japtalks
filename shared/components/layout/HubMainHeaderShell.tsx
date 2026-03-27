import clsx from 'clsx';
import type { ReactNode } from 'react';

export interface HubMainHeaderShellProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * Faixa superior 96px — alinhada ao `LayoutWithHeader` do JapStation
 * (fundo claro + sombra e borda inferiores discretas para separar do conteúdo).
 */
export function HubMainHeaderShell({ children, className, innerClassName }: HubMainHeaderShellProps) {
  return (
    <div
      className={clsx(
        'flex w-full min-w-0 flex-shrink-0 items-start border-b border-black/[0.07] bg-japhub-gray-light shadow-[0_2px_12px_rgba(0,0,0,0.08)]',
        className,
      )}
      style={{ height: 'var(--hub-topbar-strip-height, 96px)', paddingTop: '1.75rem' }}
    >
      <div className={clsx('flex w-full items-start', innerClassName)}>{children}</div>
    </div>
  );
}
