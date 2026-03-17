import React from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { DashboardCard } from './DashboardCard';
import { Sparkline } from './Sparkline';

interface MetricCardProps {
  label: string;
  value: number | string;
  subLabel?: string;
  icon?: React.ReactNode;
  to?: string;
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
  sparklineData,
  sparklineLabel,
  bgClass = 'bg-white',
}: MetricCardProps) {
  const content = (
    <>
      {icon && <span className="absolute right-3 top-3 flex-shrink-0 opacity-80" aria-hidden>{icon}</span>}
      <p className="text-[11px] font-semibold text-zinc-600 uppercase tracking-wider pr-8">{label}</p>
      <p className="text-2xl lg:text-3xl font-bold text-zinc-900 mt-1 tabular-nums tracking-tight">{value}</p>
      {subLabel && <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">{subLabel}</p>}
      {sparklineData && sparklineData.length > 0 && (
        <div className="mt-2 flex items-end gap-2">
          <Sparkline data={sparklineData} />
          {sparklineLabel && <span className="text-[10px] text-zinc-400">{sparklineLabel}</span>}
        </div>
      )}
    </>
  );

  const layoutClass = 'relative block h-full flex flex-col';
  const cardClass = clsx(layoutClass, bgClass);

  if (to) {
    return (
      <Link to={to} className={layoutClass}>
        <DashboardCard className={cardClass}>{content}</DashboardCard>
      </Link>
    );
  }

  return <DashboardCard className={cardClass}>{content}</DashboardCard>;
}
