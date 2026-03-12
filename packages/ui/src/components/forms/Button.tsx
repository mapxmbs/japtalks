import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'success' | 'error' | 'info';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-japhub-gray-dark text-japhub-white shadow-md hover:bg-japhub-black hover:shadow-lg active:scale-[0.98] disabled:bg-japhub-gray-medium disabled:shadow-none',
  secondary:
    'bg-japhub-white border border-neutral-300 text-japhub-black shadow-sm hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-md active:scale-[0.98] disabled:text-neutral-400 disabled:border-neutral-200',
  ghost:
    'bg-transparent text-japhub-gray-dark hover:bg-japhub-gray-light active:scale-[0.98] disabled:text-neutral-400',
  outline:
    'border border-neutral-300 bg-japhub-white text-japhub-gray-dark shadow-sm hover:border-japhub-gray-dark hover:bg-japhub-gray-light hover:shadow-md active:scale-[0.98] disabled:text-neutral-400 disabled:border-neutral-200',
  success:
    'bg-success-600 text-white shadow-md hover:bg-success-700 hover:shadow-lg active:scale-[0.98] disabled:bg-success-300 disabled:shadow-none',
  error:
    'bg-error-600 text-white shadow-md hover:bg-error-700 hover:shadow-lg active:scale-[0.98] disabled:bg-error-300 disabled:shadow-none',
  info:
    'bg-info-600 text-white shadow-md hover:bg-info-700 hover:shadow-lg active:scale-[0.98] disabled:bg-info-300 disabled:shadow-none',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-xs gap-1.5 h-9',
  md: 'px-4 py-2.5 text-sm gap-2 h-11',
  lg: 'px-6 py-3 text-base gap-2 h-12',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      className,
      children,
      type,
      ...rest
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type ?? 'button'}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center rounded-japhub-md font-semibold transition-all duration-motion-base focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 whitespace-nowrap min-h-[44px] h-11 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-[0.98]',
          variant === 'primary' || variant === 'secondary' || variant === 'ghost' || variant === 'outline'
            ? 'focus-visible:ring-japhub-gray-medium'
            : variant === 'success'
              ? 'focus-visible:ring-success-400'
              : variant === 'error'
                ? 'focus-visible:ring-error-400'
                : 'focus-visible:ring-info-400',
          variantClasses[variant],
          sizeClasses[size],
          (disabled || isLoading) && 'pointer-events-none cursor-not-allowed',
          className
        )}
        aria-busy={isLoading}
        {...rest}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-[japhub-spin] flex-shrink-0" aria-hidden />
        ) : (
          leftIcon
        )}
        {isLoading ? <span className="opacity-70">{children}</span> : children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
