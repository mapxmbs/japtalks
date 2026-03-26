import React from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  text?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className,
  text,
}) => {
  return (
    <div className={clsx('flex flex-col items-center justify-center', className)}>
      <div
        className={clsx(
          'animate-spin rounded-full border-2 border-zinc-300 border-t-japhub-gray-dark',
          sizeClasses[size]
        )}
      />
      {text && (
        <p className={clsx('mt-2 animate-pulse', DesignTokens.typography.bodySmall)}>{text}</p>
      )}
    </div>
  );
};
