import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'elevated' | 'outline' | 'flat';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'outline', className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded-japhub-xl border border-neutral-200 bg-japhub-white p-6 text-japhub-black shadow-sm',
          variant === 'elevated' && 'shadow-md',
          variant === 'flat' && 'border-neutral-100 shadow-none',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
