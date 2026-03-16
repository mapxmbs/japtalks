import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { useSidebarVariant } from './Sidebar';

export interface SidebarFooterProps {
  children: ReactNode;
  className?: string;
}

export function SidebarFooter({ children, className }: SidebarFooterProps) {
  const variant = useSidebarVariant();
  const borderClass = variant === 'dark' ? 'border-white/10' : 'border-neutral-200';

  return (
    <div
      className={cn(
        'shrink-0 border-t px-3 py-4',
        borderClass,
        className
      )}
    >
      {children}
    </div>
  );
}
