import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface BadgeProps {
  variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  className?: string;
  icon?: LucideIcon;
}

const variantColors = {
  neutral: {
    bg: 'linear-gradient(135deg, #3E3F40 0%, #2A2B2C 100%)',
    text: '#FFFFFF',
    shadow: '0 4px 6px -1px rgba(62, 63, 64, 0.3)',
  },
  success: {
    bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    text: '#FFFFFF',
    shadow: '0 4px 6px -1px rgba(16, 185, 129, 0.4)',
  },
  error: {
    bg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    text: '#FFFFFF',
    shadow: '0 4px 6px -1px rgba(239, 68, 68, 0.4)',
  },
  warning: {
    bg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    text: '#FFFFFF',
    shadow: '0 4px 6px -1px rgba(245, 158, 11, 0.4)',
  },
  info: {
    bg: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
    text: '#FFFFFF',
    shadow: '0 4px 6px -1px rgba(59, 130, 246, 0.4)',
  },
};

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
  const colors = variantColors[variant];
  const sizeClass = sizeStyles[size];

  return (
    <motion.span
      className={clsx(
        'inline-flex items-center gap-1.5 font-bold rounded-full relative overflow-hidden',
        sizeClass.container,
        className
      )}
      style={{
        background: colors.bg,
        color: colors.text,
        boxShadow: colors.shadow,
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, type: 'spring' }}
    >
      <span className="relative z-10 flex items-center gap-1.5">
        {Icon && <Icon className={sizeClass.icon} />}
        {children}
      </span>
    </motion.span>
  );
};
