import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SidebarNavigationProps {
  children: ReactNode;
  className?: string;
}

export function SidebarNavigation({ children, className }: SidebarNavigationProps) {
  return (
    <nav
      className={cn('flex-1 space-y-1 overflow-y-auto px-3 py-4', className)}
      aria-label="Navegação principal"
    >
      {children}
    </nav>
  );
}
