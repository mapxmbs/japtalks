import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

export type TagVariant = 'neutral' | 'success' | 'error' | 'warning' | 'info';

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant;
  onRemove?: () => void;
  removable?: boolean;
}

const variantClasses: Record<TagVariant, string> = {
  neutral: 'bg-neutral-100 text-neutral-700 border-neutral-200 hover:bg-neutral-200',
  success: 'bg-success-50 text-success-700 border-success-200',
  error: 'bg-error-50 text-error-700 border-error-200',
  warning: 'bg-warning-50 text-warning-700 border-warning-200',
  info: 'bg-info-50 text-info-700 border-info-200',
};

export function Tag({
  variant = 'neutral',
  onRemove,
  removable,
  className,
  children,
  ...props
}: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-japhub-md border px-2.5 py-1 text-xs font-medium transition-colors',
        variantClasses[variant],
        (removable || onRemove) && 'pr-1',
        className
      )}
      {...props}
    >
      {children}
      {(removable || onRemove) && (
        <button
          type="button"
          onClick={onRemove}
          className="rounded p-0.5 hover:bg-black/10 focus:outline-none focus:ring-2 focus:ring-offset-1"
          aria-label="Remover"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
