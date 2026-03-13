import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface TopbarProps {
  children?: ReactNode;
  className?: string;
}

export function Topbar({ children, className }: TopbarProps) {
  return (
    <header
      className={cn(
        'flex h-14 shrink-0 items-center gap-4 border-b border-neutral-200 bg-white px-4 shadow-sm',
        className
      )}
    >
      {children}
    </header>
  );
}
