import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'error' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading = false, disabled, className, children, ...props }, ref) => {
    const styles: Record<ButtonVariant, string> = {
      primary: 'bg-japhub-gray-dark text-white shadow-md hover:bg-black hover:shadow-lg active:scale-[0.98] disabled:bg-japhub-gray-medium disabled:shadow-none',
      secondary: 'bg-white border border-neutral-300 text-japhub-black shadow-sm hover:border-info-300 hover:text-info-700 hover:shadow-md active:scale-[0.98] disabled:text-neutral-400 disabled:shadow-none',
      ghost: 'bg-japhub-gray-light text-japhub-gray-dark hover:bg-neutral-100 active:scale-[0.98] disabled:text-neutral-400',
      error: 'bg-error-600 text-white shadow-md hover:bg-error-500 hover:shadow-lg active:scale-[0.98] disabled:bg-error-300 disabled:shadow-none',
      outline: 'border border-neutral-300 text-japhub-gray-dark shadow-sm hover:border-info-300 hover:text-info-700 hover:shadow-md active:scale-[0.98] disabled:text-neutral-400 disabled:shadow-none',
    };

    const sizes: Record<ButtonSize, string> = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2.5 text-sm',
      lg: 'px-6 py-3 text-base',
    };

    return (
      <button
        ref={ref}
        className={clsx(
          'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-info-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap',
          styles[variant],
          sizes[size],
          isLoading && 'pointer-events-none',
          className,
        )}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <span className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" />
        )}
        {isLoading ? (
          <span className={clsx('opacity-70')}>{children}</span>
        ) : (
          children
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';

