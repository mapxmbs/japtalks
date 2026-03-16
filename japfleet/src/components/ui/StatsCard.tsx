import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { clsx } from 'clsx';

interface StatsCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  change?: string;
  trend?: 'up' | 'down';
  trendValue?: string;
  index?: number;
}

/** Card de métrica no padrão Japurá: neutro, compacto, bordas arredondadas e sombra padrão. */
export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon: Icon,
  change,
  trend,
  trendValue,
}) => {
  const displayChange = trendValue ?? change;

  return (
    <div
      className="relative overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-md p-4 transition-shadow hover:shadow-lg"
      role="presentation"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-japhub-gray-medium">{label}</p>
          <p className="text-xl font-bold text-japhub-text mt-0.5 tabular-nums">{value}</p>
          {displayChange && (
            <div className="flex items-center gap-1 mt-1">
              {trend === 'up' && <TrendingUp className="w-3 h-3 text-japhub-gray-medium shrink-0" />}
              {trend === 'down' && <TrendingDown className="w-3 h-3 text-japhub-gray-medium shrink-0" />}
              <p
                className={clsx(
                  'text-xs font-medium truncate',
                  trend === 'up'
                    ? 'text-japhub-gray-dark'
                    : trend === 'down'
                      ? 'text-japhub-gray-dark'
                      : 'text-japhub-gray-medium'
                )}
              >
                {displayChange}
              </p>
            </div>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-japhub-gray-light border border-gray-200 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-japhub-gray-dark" strokeWidth={2} />
        </div>
      </div>
    </div>
  );
};
