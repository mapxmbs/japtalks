import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { clsx } from 'clsx';
import { DesignTokens } from '@japhub/shared';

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
      className={clsx(
        DesignTokens.card.base,
        DesignTokens.card.paddingSmall,
        'relative overflow-hidden hover:shadow-card-hover'
      )}
      role="presentation"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={DesignTokens.typography.sectionSubtitle}>{label}</p>
          <p className={clsx(DesignTokens.typography.valueSmall, 'mt-0.5 tabular-nums')}>{value}</p>
          {displayChange && (
            <div className="flex items-center gap-1 mt-1">
              {trend === 'up' && <TrendingUp className="w-3 h-3 text-zinc-500 shrink-0" />}
              {trend === 'down' && <TrendingDown className="w-3 h-3 text-zinc-500 shrink-0" />}
              <p
                className={clsx(
                  'text-xs font-medium truncate',
                  trend === 'up' || trend === 'down' ? 'text-zinc-700' : 'text-zinc-500'
                )}
              >
                {displayChange}
              </p>
            </div>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-zinc-600" strokeWidth={2} />
        </div>
      </div>
    </div>
  );
};
