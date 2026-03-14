import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { useSidebarVariant } from '../layout/Sidebar';

export interface SidebarGroupProps {
  label?: string;
  children: ReactNode;
  className?: string;
}

export function SidebarGroup({ label, children, className }: SidebarGroupProps) {
  const variant = useSidebarVariant();
  const labelClass =
    variant === 'dark'
      ? 'text-[10px] font-semibold uppercase tracking-widest text-white/50'
      : 'text-[10px] font-semibold uppercase tracking-widest text-neutral-500';

  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <div className="px-3 py-1.5">
          <span className={labelClass}>
            {label}
          </span>
        </div>
      )}
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}
