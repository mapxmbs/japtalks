import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'success' | 'error' | 'info';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const sizeModifier: Record<ButtonSize, string> = {
  sm: '!min-h-8 !px-2.5 !py-1.5 !text-sm !rounded-md',
  md: '!min-h-[2.5rem]',
  lg: '!min-h-11 !px-5 !py-2.5 !rounded-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading = false, disabled, className, children, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors';

    const styles: Record<ButtonVariant, string> = {
      primary: clsx(base, 'bg-japhub-gray-dark text-white hover:bg-japhub-gray-dark/90'),
      secondary: clsx(base, 'border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark hover:bg-japhub-gray-light/50'),
      ghost: clsx(base, 'text-japhub-gray-dark hover:bg-japhub-gray-light/50'),
      outline: clsx(base, 'border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark hover:bg-japhub-gray-light/40'),
      success: clsx(base, 'bg-success-600 text-white hover:bg-success-700 disabled:bg-success-300 disabled:cursor-not-allowed'),
      error: clsx(base, 'bg-error-600 text-white hover:bg-error-700 disabled:bg-error-300 disabled:cursor-not-allowed'),
      info: clsx(base, 'bg-japhub-gray-dark text-white hover:bg-japhub-gray-dark/90 disabled:bg-japhub-gray-medium disabled:cursor-not-allowed'),
    };

    return (
      <button
        ref={ref}
        className={clsx(
          'focus:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20',
          'disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap',
          styles[variant],
          sizeModifier[size],
          isLoading && 'pointer-events-none',
          className,
        )}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading && (
          <span
            className="inline-flex h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent opacity-80"
            aria-hidden="true"
          />
        )}
        {isLoading ? <span className="opacity-80">{children}</span> : children}
      </button>
    );
  },
);

Button.displayName = 'Button';
