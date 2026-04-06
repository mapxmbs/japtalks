import React from 'react';
import { LucideIcon, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DesignTokens } from '@japhub/shared';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'outline' | 'error' | 'info';
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

function cn(...inputs: Parameters<typeof clsx>) {
  return twMerge(clsx(inputs));
}

function variantClasses(variant: NonNullable<ButtonProps['variant']>): string {
  switch (variant) {
    case 'primary':
      return DesignTokens.button.primary;
    case 'secondary':
      return DesignTokens.button.secondary;
    case 'ghost':
      return DesignTokens.button.ghost;
    case 'danger':
    case 'error':
      return DesignTokens.button.danger;
    case 'outline':
      return 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white text-zinc-800 text-sm font-medium hover:bg-zinc-50 transition-colors';
    case 'success':
      return 'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm';
    case 'info':
      return 'inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-800 text-white text-sm font-medium hover:bg-zinc-900 transition-colors shadow-sm';
    default:
      return DesignTokens.button.primary;
  }
}

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[2rem] px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-[2.5rem] px-4 py-2 text-sm gap-2',
  lg: 'min-h-[2.75rem] px-5 py-2.5 text-sm gap-2',
};

const iconSizes = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-4.5 h-4.5',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  isLoading: isLoadingProp = false,
  loading: loadingProp,
  children,
  className,
  disabled,
  ...props
}) => {
  const isLoadingState = loadingProp ?? isLoadingProp;
  const isDisabled = disabled || isLoadingState;

  return (
    <button
      className={cn(
        variantClasses(variant),
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150',
        sizeClasses[size],
        className
      )}
      disabled={isDisabled}
      {...props}
    >
      {isLoadingState ? (
        <Loader2 className={cn(iconSizes[size], 'animate-spin')} />
      ) : (
        Icon && iconPosition === 'left' && <Icon className={iconSizes[size]} />
      )}
      {children}
      {!isLoadingState && Icon && iconPosition === 'right' && <Icon className={iconSizes[size]} />}
    </button>
  );
};
