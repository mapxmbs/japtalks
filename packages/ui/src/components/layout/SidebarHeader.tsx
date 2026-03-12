import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { useSidebarVariant } from './Sidebar';

export interface SidebarHeaderProps {
  children: ReactNode;
  className?: string;
}

export function SidebarHeader({ children, className }: SidebarHeaderProps) {
  const variant = useSidebarVariant();
  const borderClass = variant === 'dark' ? 'border-white/10' : 'border-neutral-200';

  return (
    <div
      className={cn(
        'flex shrink-0 items-center gap-3 border-b px-3 py-4',
        borderClass,
        className
      )}
    >
      {children}
    </div>
  );
}
