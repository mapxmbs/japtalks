import { cn } from '../../utils/cn';

export type BadgeVariant = 'neutral' | 'success' | 'error' | 'warning' | 'info' | 'primary';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-japhub-gray-light text-japhub-gray-dark border-neutral-200',
  primary: 'bg-japhub-gray-dark text-japhub-white border-japhub-gray-dark',
  success: 'bg-success-50 text-success-700 border-success-200',
  error: 'bg-error-50 text-error-700 border-error-200',
  warning: 'bg-warning-50 text-warning-700 border-warning-200',
  info: 'bg-info-50 text-info-700 border-info-200',
};

export function Badge({ variant = 'neutral', size = 'md', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-japhub-full border font-semibold uppercase tracking-wide',
        size === 'sm' && 'px-2 py-0.5 text-[10px]',
        size === 'md' && 'px-3 py-1 text-xs',
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
