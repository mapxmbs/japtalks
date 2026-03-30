import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '../../designTokens';

export interface HubSidebarNavItemTooltipProps {
  children: ReactNode;
  label: string;
  /** Linha secundária (ex.: submódulo ativo com sidebar recolhida). */
  detail?: string;
  /** Quando true, não mostra tooltip (ex.: sidebar expandida). */
  disabled?: boolean;
}

/** Tooltip à direita do item — padrão JapStation (sidebar recolhida). */
export function HubSidebarNavItemTooltip({
  children,
  label,
  detail,
  disabled = false,
}: HubSidebarNavItemTooltipProps) {
  const [show, setShow] = useState(false);
  if (disabled) {
    return <>{children}</>;
  }
  return (
    <div
      className="relative flex w-full items-center justify-center"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show ? (
        <div
          className={clsx(
            'absolute left-full z-[100] ml-2 max-w-[min(90vw,280px)] rounded-md px-2.5 py-1.5 shadow-lg',
            DesignTokens.bg.dark,
            DesignTokens.typography.onDarkSurface,
            !detail && 'whitespace-nowrap',
          )}
          role="tooltip"
        >
          <span className="font-medium">{label}</span>
          {detail ? (
            <div className="mt-1 border-t border-white/15 pt-1 text-xs font-normal text-white/80">
              {detail}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
