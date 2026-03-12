import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: SelectOption[];
  placeholder?: string;
  error?: boolean;
  success?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ options, placeholder, error, success, className, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          className={cn(
            'h-11 w-full appearance-none rounded-japhub-md border-2 bg-japhub-white pl-3 pr-10 py-2 text-sm text-japhub-black transition-colors duration-motion-base focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
            error && 'border-error-500 focus:border-error-500 focus:ring-error-400',
            success && 'border-success-500 focus:border-success-500 focus:ring-success-400',
            !error && !success && 'border-neutral-200 hover:border-neutral-300 focus:border-japhub-gray-dark',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-japhub-gray-medium"
          aria-hidden
        />
      </div>
    );
  }
);

Select.displayName = 'Select';
