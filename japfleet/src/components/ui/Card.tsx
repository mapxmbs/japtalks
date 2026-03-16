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
        'relative overflow-hidden bg-white rounded-2xl shadow-md border border-gray-200',
        'transition-colors duration-200',
        fillHeight && 'h-full flex flex-col',
        shouldBeClickable && 'cursor-pointer hover:shadow-lg hover:border-japhub-gray-dark/20',
        className
      )}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      whileHover={
        shouldBeClickable
          ? {
              boxShadow: '0 12px 24px -8px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(32, 33, 33, 0.08)',
            }
          : undefined
      }
    >
      {(title || headerAction) && (
        <div className="relative px-5 py-4 border-b border-gray-200/80 flex items-center justify-between flex-shrink-0 bg-japhub-gray-light/50">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-japhub-gray-light border border-gray-200 flex items-center justify-center">
                <Icon className="w-4 h-4 text-japhub-gray-dark" strokeWidth={2} />
              </div>
            )}
            {title && (
              <h3 className="font-semibold text-japhub-text">{title}</h3>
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
