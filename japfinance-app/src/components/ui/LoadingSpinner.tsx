import React from 'react';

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
  const sizeClass = sizeClasses[size] || sizeClasses.md;
  return (
    <div className={`flex flex-col items-center justify-center ${className || ''}`}>
      <div
        className={`animate-spin rounded-full border-2 border-japhub-gray-light border-t-japhub-primary ${sizeClass}`}
      />
      {text && (
        <p className="mt-2 text-sm text-japhub-gray-medium animate-pulse">{text}</p>
      )}
    </div>
  );
};


