import React from 'react';
import { clsx } from 'clsx';

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={clsx('w-full h-full animate-fade-in', className)}
    >
      {children}
    </div>
  );
};
