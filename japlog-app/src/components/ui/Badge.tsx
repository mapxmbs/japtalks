import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface BadgeProps {
  variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  className?: string;
  icon?: LucideIcon;
}

function variantClasses(variant: NonNullable<BadgeProps['variant']>): string {
  switch (variant) {
    case 'neutral':
      return 'bg-zinc-100 text-zinc-700';
    case 'success':
      return 'bg-emerald-50 text-emerald-700';
    case 'error':
      return 'bg-red-50 text-red-700';
    case 'warning':
      return 'bg-amber-50 text-amber-700';
    case 'info':
      return 'bg-blue-50 text-blue-700';
    default:
      return 'bg-zinc-100 text-zinc-700';
  }
}

const sizeStyles = {
  sm: { container: 'px-2 py-0.5 text-xs', icon: 'w-3 h-3' },
  md: { container: 'px-2.5 py-1 text-xs', icon: 'w-3.5 h-3.5' },
  lg: { container: 'px-3 py-1.5 text-sm', icon: 'w-4 h-4' },
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'sm',
  children,
  className,
  icon: Icon,
}) => {
  const s = sizeStyles[size];
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 font-semibold rounded-full',
        variantClasses(variant),
        s.container,
        className
      )}
    >
      {Icon && <Icon className={s.icon} />}
      {children}
    </span>
  );
};
