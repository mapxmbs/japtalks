import { forwardRef, type InputHTMLAttributes } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  error?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const generatedId = id ?? `checkbox-${Math.random().toString(36).slice(2)}`;
    return (
      <label
        htmlFor={generatedId}
        className={cn(
          'inline-flex cursor-pointer items-center gap-3 rounded-japhub-md focus-within:ring-2 focus-within:ring-japhub-gray-medium focus-within:ring-offset-2',
          props.disabled && 'cursor-not-allowed opacity-60',
          className
        )}
      >
        <div className="relative inline-flex shrink-0">
          <input
            ref={ref}
            type="checkbox"
            id={generatedId}
            className="peer sr-only"
            {...props}
          />
          <div
            className={cn(
              'h-5 w-5 rounded border-2 transition-colors duration-motion-base peer-focus:ring-2 peer-focus:ring-japhub-gray-medium peer-focus:ring-offset-2 peer-disabled:cursor-not-allowed',
              error && 'border-error-500',
              !error && 'border-neutral-300 peer-checked:border-japhub-gray-dark peer-checked:bg-japhub-gray-dark'
            )}
          />
          <span className="absolute inset-0 flex items-center justify-center opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity duration-motion-base">
            <Check className="h-3 w-3 text-white" aria-hidden />
          </span>
        </div>
        {label && <span className="text-sm font-medium text-japhub-black">{label}</span>}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
