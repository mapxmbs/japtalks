import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface SpinnerProps {
  /** Optional: pass JAPHub logo or any element to rotate (e.g. <img src={logo} alt="" />) */
  children?: ReactNode;
  /** Size */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'h-6 w-6',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
};

/**
 * Loading spinner. Use children to pass the JAPHub logo for the official rotating logo pattern;
 * otherwise a circular spinner is shown.
 */
export function Spinner({ children, size = 'md', className }: SpinnerProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center text-japhub-gray-dark',
        sizeClasses[size],
        className
      )}
      role="status"
      aria-label="Carregando"
    >
      {children ? (
        <span className="animate-[japhub-spin]">{children}</span>
      ) : (
        <svg
          className="animate-[japhub-spin]"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
    </div>
  );
}
