import clsx from 'clsx';

interface ProgressBarProps {
  value: number;
  max?: number;
  showLabel?: boolean;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
}

const trackClasses: Record<string, string> = {
  default: 'bg-zinc-300',
  success: 'bg-zinc-200',
  warning: 'bg-zinc-200',
  danger: 'bg-zinc-200',
};

const fillClasses: Record<string, string> = {
  default: 'bg-zinc-600',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
};

export function ProgressBar({
  value,
  max = 100,
  showLabel = false,
  variant = 'default',
  className,
}: ProgressBarProps) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={clsx('w-full', className)}>
      <div
        className={clsx('h-2 w-full overflow-hidden rounded-full', trackClasses[variant])}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className={clsx('h-full rounded-full transition-[width]', fillClasses[variant])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <p className="mt-1 text-xs text-zinc-700">
          {Math.round(pct)}%
        </p>
      )}
    </div>
  );
}
