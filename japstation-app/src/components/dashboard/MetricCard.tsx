import React from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { DashboardCard } from './DashboardCard';
import { Sparkline } from './Sparkline';
import { DesignTokens } from '@/constants/designTokens';

interface MetricCardProps {
  label: string;
  value: number | string;
  subLabel?: string;
  icon?: React.ReactNode;
  to?: string;
  onClick?: () => void;
  /** Dados para mini gráfico (ex: últimos 30 dias) */
  sparklineData?: number[];
  sparklineLabel?: string;
  /** Fundo sutil do card */
  bgClass?: string;
}

export function MetricCard({
  label,
  value,
  subLabel,
  icon,
  to,
  onClick,
  sparklineData,
  sparklineLabel,
  bgClass = 'bg-white',
}: MetricCardProps) {
  const content = (
    <div className="w-full min-w-0">
      {icon && <span className="absolute right-2.5 top-2.5 flex-shrink-0 opacity-80" aria-hidden>{icon}</span>}
      <p className={clsx(DesignTokens.typography.sectionSubtitle, 'pr-7 truncate')}>{label}</p>
      <p className={clsx('text-2xl font-bold text-zinc-900', 'mt-0.5 tabular-nums tracking-tight break-words')}>{value}</p>
      {subLabel && (
        <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-0.5 flex items-center gap-1 truncate')}>
          {subLabel}
        </p>
      )}
      {sparklineData && sparklineData.length > 0 && (
        <div className={clsx('mt-1.5 flex items-end min-w-0', DesignTokens.spacing.gapSmall)}>
          <Sparkline data={sparklineData} />
          {sparklineLabel && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-400 truncate')}>
              {sparklineLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );

  const layoutClass = 'relative block h-full flex flex-col cursor-pointer';
  const cardClass = clsx(layoutClass, bgClass);

  if (onClick) {
    return (
      <button onClick={onClick} className={layoutClass} type="button">
        <DashboardCard className={cardClass}>{content}</DashboardCard>
      </button>
    );
  }

  if (to) {
    return (
      <Link to={to} className={layoutClass}>
        <DashboardCard className={cardClass}>{content}</DashboardCard>
      </Link>
    );
  }

  return <DashboardCard className={cardClass}>{content}</DashboardCard>;
}
