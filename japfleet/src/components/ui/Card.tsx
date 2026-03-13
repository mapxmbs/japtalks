import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface CardProps {
  title?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
  headerAction?: React.ReactNode;
  fillHeight?: boolean;
  variant?: 'neutral' | 'success' | 'error' | 'info';
  clickable?: boolean;
  onClick?: () => void;
}

const hoverBorderColors = {
  neutral: '#3E3F40',
  success: '#059669',
  error: '#DC2626',
  info: '#2563EB',
};

export const Card: React.FC<CardProps> = ({
  title,
  icon: Icon,
  children,
  className,
  headerAction,
  fillHeight,
  variant = 'neutral',
  clickable = false,
  onClick,
}) => {
  const shouldBeClickable = clickable || !!onClick;

  return (
    <motion.div
      onClick={onClick}
      className={clsx(
        'relative overflow-hidden bg-gradient-to-br from-white via-white to-gray-50/50',
        'rounded-2xl shadow-lg border border-gray-200',
        'transition-colors duration-300',
        fillHeight && 'h-full flex flex-col',
        shouldBeClickable && 'cursor-pointer',
        className
      )}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={
        shouldBeClickable
          ? {
              y: -4,
              scale: 1.01,
              boxShadow: `0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 0 0 1px ${hoverBorderColors[variant]}40`,
            }
          : undefined
      }
    >
      <div
        className="absolute top-0 right-0 w-40 h-40 opacity-5 blur-3xl pointer-events-none"
        style={{
          background: `linear-gradient(135deg, ${hoverBorderColors[variant]} 0%, transparent 100%)`,
        }}
      />

      {(title || headerAction) && (
        <div className="relative px-5 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0 bg-gradient-to-r from-transparent to-gray-50/30">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-8 h-8 bg-gradient-to-br from-gray-100 to-gray-50 rounded-lg flex items-center justify-center">
                <Icon className="w-4 h-4 text-gray-600" />
              </div>
            )}
            {title && (
              <h3 className="font-semibold text-gray-900">{title}</h3>
            )}
          </div>
          {headerAction}
        </div>
      )}
      <div className={clsx('p-5 relative', fillHeight && 'flex-1 min-h-0 flex flex-col')}>
        {children}
      </div>
    </motion.div>
  );
};
