import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';
import { DesignTokens } from '@japhub/shared';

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
      return clsx(DesignTokens.bg.dark, DesignTokens.text.white);
    case 'success':
      return clsx('bg-emerald-600', DesignTokens.text.white);
    case 'error':
      return clsx('bg-red-600', DesignTokens.text.white);
    case 'warning':
      return clsx('bg-amber-500', DesignTokens.text.white);
    case 'info':
      return clsx('bg-blue-600', DesignTokens.text.white);
    default:
      return clsx(DesignTokens.bg.dark, DesignTokens.text.white);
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
  const sizeClass = sizeStyles[size];

  return (
    <motion.span
      className={clsx(
        'inline-flex items-center gap-1.5 font-bold rounded-full',
        variantClasses(variant),
        sizeClass.container,
        className
      )}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, type: 'spring' }}
    >
      {Icon && <Icon className={sizeClass.icon} />}
      {children}
    </motion.span>
  );
};
