import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  success?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ error, success, className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'min-h-[88px] w-full rounded-japhub-md border-2 bg-japhub-white px-3 py-2 text-sm text-japhub-black placeholder:text-japhub-gray-medium transition-colors duration-motion-base focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 resize-y',
          error && 'border-error-500 focus:border-error-500 focus:ring-error-400',
          success && 'border-success-500 focus:border-success-500 focus:ring-success-400',
          !error && !success && 'border-neutral-200 hover:border-neutral-300 focus:border-japhub-gray-dark',
          className
        )}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
