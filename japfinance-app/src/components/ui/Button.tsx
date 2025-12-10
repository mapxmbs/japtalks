import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'success' | 'error' | 'info';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading = false, disabled, className, children, ...props }, ref) => {
    const styles: Record<ButtonVariant, string> = {
      // Primary: Base cinza escuro (95% - Base Cinza)
      primary: 'bg-japhub-gray-dark text-white shadow-md hover:bg-black hover:shadow-lg active:scale-[0.98] disabled:bg-japhub-gray-medium disabled:shadow-none disabled:cursor-not-allowed',
      
      // Secondary: Neutro com borda
      secondary: 'bg-white border border-neutral-300 text-japhub-black shadow-sm hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-md active:scale-[0.98] disabled:text-neutral-400 disabled:border-neutral-200 disabled:shadow-none disabled:cursor-not-allowed',
      
      // Ghost: Transparente com hover sutil
      ghost: 'bg-transparent text-japhub-gray-dark hover:bg-japhub-gray-light active:scale-[0.98] disabled:text-neutral-400 disabled:cursor-not-allowed',
      
      // Outline: Borda apenas
      outline: 'border border-neutral-300 bg-white text-japhub-gray-dark shadow-sm hover:border-japhub-gray-dark hover:bg-japhub-gray-light hover:shadow-md active:scale-[0.98] disabled:text-neutral-400 disabled:border-neutral-200 disabled:shadow-none disabled:cursor-not-allowed',
      
      // Success: Acento contextual (5% - Verde)
      success: 'bg-success-600 text-white shadow-md hover:bg-success-700 hover:shadow-lg active:scale-[0.98] disabled:bg-success-300 disabled:shadow-none disabled:cursor-not-allowed',
      
      // Error: Acento contextual (5% - Vermelho)
      error: 'bg-error-600 text-white shadow-md hover:bg-error-700 hover:shadow-lg active:scale-[0.98] disabled:bg-error-300 disabled:shadow-none disabled:cursor-not-allowed',
      
      // Info: Acento contextual (5% - Azul)
      info: 'bg-info-600 text-white shadow-md hover:bg-info-700 hover:shadow-lg active:scale-[0.98] disabled:bg-info-300 disabled:shadow-none disabled:cursor-not-allowed',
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
          'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 whitespace-nowrap',
          // Focus ring color baseado na variante
          variant === 'primary' || variant === 'secondary' || variant === 'ghost' || variant === 'outline'
            ? 'focus-visible:ring-japhub-gray-medium'
            : variant === 'success'
            ? 'focus-visible:ring-success-400'
            : variant === 'error'
            ? 'focus-visible:ring-error-400'
            : 'focus-visible:ring-info-400',
          styles[variant],
          sizes[size],
          isLoading && 'pointer-events-none',
          className,
        )}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading && (
          <span 
            className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" 
            aria-hidden="true"
          />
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

