import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: React.ReactNode;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(({ label, className, id, ...props }, ref) => {
  const generatedId = id ?? `switch-${Math.random().toString(36).slice(2)}`;
  return (
    <label
      htmlFor={generatedId}
      className={cn(
        'inline-flex cursor-pointer items-center gap-3',
        props.disabled && 'cursor-not-allowed opacity-60',
        className
      )}
    >
      <div className="relative">
        <input ref={ref} type="checkbox" id={generatedId} role="switch" className="peer sr-only" {...props} />
        <div
          className={cn(
            'h-6 w-11 rounded-japhub-full border-2 transition-colors duration-motion-base',
            'bg-neutral-200 border-neutral-300 peer-checked:bg-japhub-gray-dark peer-checked:border-japhub-gray-dark',
            'peer-focus:ring-2 peer-focus:ring-japhub-gray-medium peer-focus:ring-offset-2'
          )}
        />
        <div
          className={cn(
            'absolute left-0.5 top-0.5 h-5 w-5 rounded-japhub-full bg-japhub-white shadow-sm transition-transform duration-motion-base',
            'peer-checked:translate-x-5'
          )}
        />
      </div>
      {label && <span className="text-sm font-medium text-japhub-black">{label}</span>}
    </label>
  );
});

Switch.displayName = 'Switch';
