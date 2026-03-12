import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface CardProps {
  title?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
  headerAction?: React.ReactNode;
  /** Faz o card e a área de conteúdo preencherem a altura (útil em grids com mesma altura). */
  fillHeight?: boolean;
}

export const Card: React.FC<CardProps> = ({
  title,
  icon: Icon,
  children,
  className,
  headerAction,
  fillHeight,
}) => {
  return (
    <div
      className={clsx(
        'bg-white rounded-xl shadow-card overflow-hidden',
        fillHeight && 'h-full flex flex-col',
        className
      )}
    >
      {(title || headerAction) && (
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                <Icon className="w-4 h-4 text-gray-600" />
              </div>
            )}
            {title && <h3 className="font-semibold text-gray-900">{title}</h3>}
          </div>
          {headerAction}
        </div>
      )}
      <div className={clsx('p-5', fillHeight && 'flex-1 min-h-0 flex flex-col')}>{children}</div>
    </div>
  );
};
