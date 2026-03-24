import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '../../designTokens';

export interface HubSidebarNavItemTooltipProps {
  children: ReactNode;
  label: string;
  /** Quando true, não mostra tooltip (ex.: sidebar expandida). */
  disabled?: boolean;
}

/** Tooltip à direita do item — padrão JapStation (sidebar recolhida). */
export function HubSidebarNavItemTooltip({ children, label, disabled = false }: HubSidebarNavItemTooltipProps) {
  const [show, setShow] = useState(false);
  if (disabled) {
    return <>{children}</>;
  }
  return (
    <div
      className="relative flex items-center justify-center"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show ? (
        <div
          className={clsx(
            'absolute left-full z-[100] ml-2 whitespace-nowrap rounded-md px-2.5 py-1.5 shadow-lg',
            DesignTokens.bg.dark,
            DesignTokens.typography.bodySmall,
            'font-medium',
            DesignTokens.text.white,
          )}
          role="tooltip"
        >
          {label}
        </div>
      ) : null}
    </div>
  );
}
