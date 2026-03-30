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

/** Altura mínima alinhada — sm 36px, md 44px, lg 48px */
const sizeModifier: Record<ButtonSize, string> = {
  sm: '!min-h-9 !px-3 !py-2 !text-sm !rounded-lg',
  md: '!min-h-[2.75rem]',
  lg: '!min-h-12 !px-5 !py-3 !rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading = false, disabled, className, children, ...props }, ref) => {
    const styles: Record<ButtonVariant, string> = {
      primary: DesignTokens.japhub.button.primary,
      secondary: DesignTokens.japhub.button.secondary,
      ghost: DesignTokens.button.ghost,
      outline: clsx(
        'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-japhub-gray-dark text-base font-medium hover:bg-japhub-gray-light transition-colors shadow-sm',
      ),
      success:
        'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-success-600 text-white text-base font-medium hover:bg-success-700 transition-colors shadow-sm disabled:bg-success-300 disabled:cursor-not-allowed',
      error:
        'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-error-600 text-white text-base font-medium hover:bg-error-700 transition-colors shadow-sm disabled:bg-error-300 disabled:cursor-not-allowed',
      info:
        'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-info-600 text-white text-base font-medium hover:bg-info-700 transition-colors shadow-sm disabled:bg-info-300 disabled:cursor-not-allowed',
    };

    return (
      <button
        ref={ref}
        className={clsx(
          'inline-flex items-center justify-center',
          'transition-colors duration-200',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/25 focus-visible:ring-offset-1',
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
            className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80"
            aria-hidden="true"
          />
        )}
        {isLoading ? <span className="opacity-80">{children}</span> : children}
      </button>
    );
  },
);

Button.displayName = 'Button';
