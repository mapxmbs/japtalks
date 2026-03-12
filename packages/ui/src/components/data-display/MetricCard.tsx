import { type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { motion as motionTokens } from '../../tokens/motion';

export type MetricCardVariant = 'neutral' | 'success' | 'error' | 'warning' | 'info';

export interface MetricCardProps {
  title: string;
  value: string | number;
  caption?: string;
  icon: LucideIcon | React.ReactNode;
  variant?: MetricCardVariant;
  trend?: { value: string; direction: 'up' | 'down' | 'neutral' };
  className?: string;
}

const variantCardClasses: Record<MetricCardVariant, string> = {
  neutral: 'border-neutral-200 bg-gradient-to-br from-japhub-white to-neutral-50',
  success: 'border-success-200 bg-gradient-to-br from-japhub-white to-success-50',
  error: 'border-error-200 bg-gradient-to-br from-japhub-white to-error-50',
  warning: 'border-warning-200 bg-gradient-to-br from-japhub-white to-warning-50',
  info: 'border-info-200 bg-gradient-to-br from-japhub-white to-info-50',
};

const iconBgClasses: Record<MetricCardVariant, string> = {
  neutral: 'bg-japhub-gray-dark text-white',
  success: 'bg-success-600 text-white',
  error: 'bg-error-600 text-white',
  warning: 'bg-warning-600 text-white',
  info: 'bg-info-600 text-white',
};

export function MetricCard({
  title,
  value,
  caption,
  icon: Icon,
  variant = 'neutral',
  trend,
  className,
}: MetricCardProps) {
  const iconBg = iconBgClasses[variant];
  const cardClasses = variantCardClasses[variant];
  const trendClasses =
    trend?.direction === 'up'
      ? 'text-success-700 bg-success-50 border-success-200'
      : trend?.direction === 'down'
        ? 'text-error-700 bg-error-50 border-error-200'
        : 'text-japhub-gray-medium bg-japhub-gray-light border-neutral-200';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionTokens.base }}
      className={cn(
        'flex flex-col overflow-hidden rounded-japhub-xl border p-6 shadow-sm transition-shadow duration-motion-base hover:shadow-md',
        cardClasses,
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{title}</p>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm',
            iconBg
          )}
        >
          {typeof Icon === 'function' ? <Icon className="h-5 w-5" /> : Icon}
        </div>
      </div>
      <p className="text-xl font-bold tracking-tight text-japhub-black sm:text-2xl md:text-3xl">{value}</p>
      {(caption || trend) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {caption && <p className="text-xs text-neutral-600">{caption}</p>}
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
                trendClasses
              )}
            >
              {trend.direction === 'up' && '↑'}
              {trend.direction === 'down' && '↓'}
              {trend.direction === 'neutral' && '→'}
              {trend.value}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
