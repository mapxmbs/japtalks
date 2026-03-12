import { type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { motion as motionTokens } from '../../tokens/motion';

export interface StatsCardProps {
  label: string;
  value: string | number;
  /** Optional change indicator */
  change?: { value: string; positive: boolean };
  icon?: LucideIcon;
  className?: string;
}

export function StatsCard({ label, value, change, icon: Icon, className }: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionTokens.base }}
      className={cn(
        'rounded-japhub-xl border border-neutral-200 bg-japhub-white p-6 shadow-sm transition-shadow duration-motion-base hover:shadow-md',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-japhub-black sm:text-3xl">{value}</p>
          {change && (
            <p
              className={cn(
                'mt-1 text-xs font-semibold',
                change.positive ? 'text-success-600' : 'text-error-600'
              )}
            >
              {change.positive ? '↑' : '↓'} {change.value}
            </p>
          )}
        </div>
        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-white">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
