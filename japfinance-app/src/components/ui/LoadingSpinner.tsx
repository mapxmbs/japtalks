import React from 'react';
import clsx from 'clsx';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  text?: string;
  variant?: 'primary' | 'secondary';
}

const sizeClasses = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-[3px]',
  xl: 'h-12 w-12 border-[3px]',
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  className,
  text,
  variant = 'primary',
}) => {
  const sizeClass = sizeClasses[size] || sizeClasses.md;
  const variantClasses = {
    primary: 'border-japhub-gray-light border-t-japhub-gray-dark',
    secondary: 'border-info-100 border-t-info-600',
  };

  return (
    <div 
      className={clsx('flex flex-col items-center justify-center', className)}
      role="status"
      aria-live="polite"
      aria-label={text || 'Carregando'}
    >
      <div
        className={clsx(
          'animate-spin rounded-full',
          sizeClass,
          variantClasses[variant],
        )}
        aria-hidden="true"
      />
      {text && (
        <p className="mt-2 text-sm text-japhub-gray-medium animate-pulse">{text}</p>
      )}
    </div>
  );
};


