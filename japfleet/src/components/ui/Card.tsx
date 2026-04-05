import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';
import { DesignTokens } from '@japhub/shared';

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

export const Card: React.FC<CardProps> = ({
  title,
  icon: Icon,
  children,
  className,
  headerAction,
  fillHeight,
  variant: _variant = 'neutral',
  clickable = false,
  onClick,
}) => {
  const shouldBeClickable = clickable || !!onClick;

  return (
    <motion.div
      onClick={onClick}
      className={clsx(
        DesignTokens.card.base,
        'relative overflow-hidden',
        fillHeight && 'h-full flex flex-col',
        shouldBeClickable && 'cursor-pointer hover:shadow-card-hover',
        className
      )}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {(title || headerAction) && (
        <div className="relative px-5 py-4 border-b border-zinc-200/50 flex items-center justify-between flex-shrink-0 bg-zinc-50/80">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center">
                <Icon className="w-4 h-4 text-zinc-600" strokeWidth={2} />
              </div>
            )}
            {title && <h3 className={DesignTokens.typography.cardTitle}>{title}</h3>}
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
