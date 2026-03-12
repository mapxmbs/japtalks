import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  success?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ error, success, leftIcon, rightIcon, className, id, ...props }, ref) => {
    return (
      <div className="relative w-full">
        {leftIcon && (
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-japhub-gray-medium">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            'h-11 w-full rounded-japhub-md border-2 bg-japhub-white px-3 py-2 text-sm text-japhub-black placeholder:text-japhub-gray-medium transition-colors duration-motion-base focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            error && 'border-error-500 focus:border-error-500 focus:ring-error-400',
            success && 'border-success-500 focus:border-success-500 focus:ring-success-400',
            !error && !success && 'border-neutral-200 hover:border-neutral-300 focus:border-japhub-gray-dark',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-japhub-gray-medium">{rightIcon}</div>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
