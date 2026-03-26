import { type ReactNode } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: `${DesignTokens.bg.tertiary} ${DesignTokens.text.primary}`,
  success: `${DesignTokens.bg.secondary} ${DesignTokens.text.success}`,
  warning: `${DesignTokens.bg.secondary} ${DesignTokens.text.warning}`,
  danger: `${DesignTokens.bg.secondary} ${DesignTokens.text.error}`,
  neutral: `${DesignTokens.bg.tertiary} ${DesignTokens.text.primary}`,
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5',
        DesignTokens.typography.bodySmall,
        'font-medium',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
