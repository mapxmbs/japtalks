import React from 'react';
import { LucideIcon, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'outline' | 'error' | 'info';
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<string, { bg: string; hoverBg: string; text: string; shadow: string; border?: string }> = {
  primary: {
    bg: 'linear-gradient(135deg, #3E3F40 0%, #2A2B2C 100%)',
    hoverBg: 'linear-gradient(135deg, #1F2937 0%, #111827 100%)',
    text: '#FFFFFF',
    shadow: '0 10px 25px -5px rgba(62, 63, 64, 0.3)',
  },
  success: {
    bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    hoverBg: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
    text: '#FFFFFF',
    shadow: '0 10px 25px -5px rgba(16, 185, 129, 0.4)',
  },
  danger: {
    bg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    hoverBg: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
    text: '#FFFFFF',
    shadow: '0 10px 25px -5px rgba(239, 68, 68, 0.4)',
  },
  error: {
    bg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    hoverBg: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
    text: '#FFFFFF',
    shadow: '0 10px 25px -5px rgba(239, 68, 68, 0.4)',
  },
  info: {
    bg: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
    hoverBg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
    text: '#FFFFFF',
    shadow: '0 10px 25px -5px rgba(59, 130, 246, 0.4)',
  },
  secondary: {
    bg: 'transparent',
    hoverBg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
    text: '#1F2937',
    shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    border: '#D1D5DB',
  },
  outline: {
    bg: 'transparent',
    hoverBg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
    text: '#1F2937',
    shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    border: '#D1D5DB',
  },
  ghost: {
    bg: 'transparent',
    hoverBg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
    text: '#374151',
    shadow: 'none',
  },
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2',
};

const iconSizes = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

const isFilled = (v: string) => !['secondary', 'outline', 'ghost'].includes(v);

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
  const colors = variantStyles[variant] ?? variantStyles.primary;
  const hasBorder = !!colors.border;

  const buttonStyle: React.CSSProperties = {
    background: colors.bg,
    color: colors.text,
    boxShadow: colors.shadow,
    ...(hasBorder ? { borderColor: colors.border, borderWidth: '1px', borderStyle: 'solid' } : {}),
  };

  return (
    <motion.button
      className={clsx(
        'inline-flex items-center justify-center font-semibold rounded-xl',
        'transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'relative overflow-hidden',
        sizes[size],
        className
      )}
      style={buttonStyle}
      disabled={isDisabled}
      whileHover={!isDisabled ? { scale: 1.02 } : undefined}
      whileTap={!isDisabled ? { scale: 0.98 } : undefined}
      transition={{ duration: 0.15 }}
      {...(props as any)}
    >
      {isFilled(variant) && (
        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}
      <span className="relative z-10 flex items-center gap-2">
        {isLoadingState ? (
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="inline-flex"
          >
            <Loader2 className={iconSizes[size]} />
          </motion.span>
        ) : (
          Icon && iconPosition === 'left' && <Icon className={iconSizes[size]} />
        )}
        {children}
        {!isLoadingState && Icon && iconPosition === 'right' && <Icon className={iconSizes[size]} />}
      </span>
    </motion.button>
  );
};
