/**
 * Loading padronizado JAPHub — cubo/logo a girar (via `JapHubSpinningMark`).
 */

import React from 'react';
import clsx from 'clsx';
import { JapHubLoadingView, JapHubSpinningMark } from './JapHubLoadingView';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'blue' | 'gray' | 'white';
  text?: string;
  fullScreen?: boolean;
  className?: string;
}

const colorClasses = {
  blue: 'text-blue-600',
  gray: 'text-gray-600',
  white: 'text-white',
};

const sizeToMark: Record<NonNullable<LoadingSpinnerProps['size']>, 'sm' | 'md' | 'lg' | 'xl'> = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color = 'blue',
  text,
  fullScreen = false,
  className = '',
}) => {
  if (fullScreen) {
    return (
      <JapHubLoadingView
        variant="fullscreen"
        message={text ?? 'Carregando...'}
        className={clsx('bg-neutral-100', className)}
        textClassName={colorClasses[color]}
      />
    );
  }

  return (
    <div className={clsx('flex flex-col items-center justify-center', className)}>
      <JapHubSpinningMark
        size={sizeToMark[size]}
        color={color === 'white' ? 'white' : 'default'}
      />
      {text && (
        <p className={clsx('mt-3 text-sm font-medium', colorClasses[color])}>{text}</p>
      )}
    </div>
  );
};

/**
 * Loading com skeleton para cards
 */
export const LoadingCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-pulse ${className}`}>
    <div className="flex items-center space-x-4 mb-4">
      <div className="w-12 h-12 bg-gray-300 rounded-lg"></div>
      <div className="flex-1">
        <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-gray-300 rounded w-1/2"></div>
      </div>
    </div>
    <div className="space-y-2">
      <div className="h-3 bg-gray-300 rounded"></div>
      <div className="h-3 bg-gray-300 rounded w-5/6"></div>
      <div className="h-3 bg-gray-300 rounded w-4/6"></div>
    </div>
  </div>
);

/**
 * Loading com skeleton para tabelas
 */
export const LoadingTable: React.FC<{ rows?: number; columns?: number; className?: string }> = ({ 
  rows = 5, 
  columns = 4, 
  className = '' 
}) => (
  <div className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${className}`}>
    <div className="px-6 py-4 border-b border-gray-200">
      <div className="h-4 bg-gray-300 rounded w-1/4 animate-pulse"></div>
    </div>
    <div className="divide-y divide-gray-200">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="px-6 py-4">
          <div className="flex space-x-4">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <div key={colIndex} className="flex-1">
                <div className="h-3 bg-gray-300 rounded animate-pulse"></div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Loading com skeleton para listas
 */
export const LoadingList: React.FC<{ items?: number; className?: string }> = ({ 
  items = 3, 
  className = '' 
}) => (
  <div className={`space-y-4 ${className}`}>
    {Array.from({ length: items }).map((_, index) => (
      <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 animate-pulse">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
          <div className="flex-1">
            <div className="h-4 bg-gray-300 rounded w-1/3 mb-2"></div>
            <div className="h-3 bg-gray-300 rounded w-2/3"></div>
          </div>
          <div className="w-20 h-6 bg-gray-300 rounded"></div>
        </div>
      </div>
    ))}
  </div>
);
