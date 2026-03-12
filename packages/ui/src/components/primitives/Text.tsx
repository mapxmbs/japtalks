import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

type TextVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'bodySmall' | 'caption' | 'label';

export interface TextProps extends HTMLAttributes<HTMLParagraphElement | HTMLSpanElement> {
  as?: 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'label';
  variant?: TextVariant;
}

const variantClasses: Record<TextVariant, string> = {
  h1: 'font-sans text-2xl font-bold tracking-tight text-japhub-black sm:text-3xl',
  h2: 'font-sans text-xl font-semibold text-japhub-black sm:text-2xl',
  h3: 'font-sans text-lg font-semibold text-japhub-black',
  h4: 'font-sans text-base font-semibold text-japhub-black',
  body: 'font-sans text-sm text-japhub-black sm:text-base',
  bodySmall: 'font-sans text-sm text-japhub-gray-medium',
  caption: 'font-sans text-xs text-japhub-gray-medium',
  label: 'font-sans text-sm font-medium text-japhub-gray-dark',
};

export const Text = forwardRef<HTMLParagraphElement | HTMLSpanElement, TextProps>(
  ({ as: Comp = 'p', variant = 'body', className, children, ...props }, ref) => {
    return (
      <Comp
        ref={ref as any}
        className={cn(variantClasses[variant], className)}
        {...(props as any)}
      >
        {children}
      </Comp>
    );
  }
);

Text.displayName = 'Text';
