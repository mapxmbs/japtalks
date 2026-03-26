import clsx from 'clsx';
import { LucideIcon } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant?: 'neutral' | 'success' | 'warning' | 'error';
  bgClass?: string;
  iconBg?: string;
  iconColor?: string;
}

export const KPICard = ({ label, value, icon: Icon, bgClass = 'bg-white', iconBg, iconColor }: KPICardProps) => {
  const hasColoredIcon = iconBg && iconColor;

  return (
    <div
      className={clsx(
        DesignTokens.border.radiusLarge,
        DesignTokens.border.default,
        'p-3 relative min-w-0 overflow-hidden',
        'shadow-dashboard-card hover:shadow-dashboard-card-hover',
        DesignTokens.animation.transitionSlow,
        'hover:-translate-y-1',
        bgClass
      )}
      role="region"
      aria-label={`${label}: ${value}`}
    >
      {hasColoredIcon ? (
        <div className={clsx('absolute right-2.5 top-2.5 w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0', iconBg)} aria-hidden="true">
          <Icon className={clsx('w-4 h-4', iconColor)} strokeWidth={2} />
        </div>
      ) : (
        <span className="absolute right-2.5 top-2.5 flex-shrink-0 opacity-80" aria-hidden="true">
          <Icon className="w-5 h-5 text-zinc-600" strokeWidth={2} />
        </span>
      )}
      <p className={clsx(DesignTokens.typography.sectionSubtitle, 'pr-10 truncate')}>
        {label}
      </p>
      <p className={clsx(DesignTokens.typography.value, 'mt-0.5 tabular-nums tracking-tight break-words')}>
        {value}
      </p>
    </div>
  );
};
