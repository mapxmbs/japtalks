import React from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { DashboardCard } from './DashboardCard';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';

interface MetricCardWithListProps {
  label: string;
  value?: number | string;
  subLabel?: string;
  icon?: React.ReactNode;
  to?: string;
  onClick?: () => void;
  listTitle?: string;
  /** Lista de itens: { nome, sub? } ou { nome, dono, horas } ou { nome, projeto } ou { nome, capacidade } ou { nome, diasAtraso } */
  items: Array<{ nome: string; sub?: string; dono?: string; horas?: number; data?: string; capacidade?: number; diasAtraso?: number; projeto?: string }>;
  variant?: 'default' | 'tarefas' | 'milestones' | 'vencidas' | 'sobrecarregados' | 'bloqueios';
  bgClass?: string;
}

export function MetricCardWithList({
  label,
  value,
  subLabel,
  icon,
  to,
  onClick,
  listTitle,
  items,
  variant = 'default',
  bgClass = DesignTokens.bg.primary,
}: MetricCardWithListProps) {
  const renderItem = (item: (typeof items)[0], i: number) => {
    if (variant === 'tarefas') {
      return (
        <li key={i} className={clsx('flex justify-between items-center', DesignTokens.spacing.gapSmall, DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'min-w-0 w-full')}>
          <span className={clsx('truncate flex items-center', DesignTokens.spacing.gapSmall, 'min-w-0 flex-1')}>
            <span className={clsx(DesignTokens.text.muted, 'flex-shrink-0')}>{i + 1}.</span>
            <span className="truncate">{item.nome}</span>
          </span>
          <span className={clsx('flex-shrink-0', DesignTokens.text.tertiary, 'whitespace-nowrap ml-2')}>{item.dono} · {item.horas}h</span>
        </li>
      );
    }
    if (variant === 'milestones') {
      return (
        <li key={i} className={clsx('flex justify-between items-center', DesignTokens.spacing.gapSmall, DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'min-w-0 w-full')}>
          <span className={clsx('truncate flex items-center', DesignTokens.spacing.gapSmall, 'min-w-0 flex-1')}>
            <span className={clsx(DesignTokens.text.muted, 'flex-shrink-0')}>{i + 1}.</span>
            <span className="truncate">{item.nome}</span>
          </span>
          <span className={clsx('flex-shrink-0', DesignTokens.text.tertiary, 'whitespace-nowrap ml-2 truncate max-w-[120px]')}>
            {item.projeto && `${item.projeto} · `}
            {item.data || ''}
          </span>
        </li>
      );
    }
    if (variant === 'vencidas') {
      return (
        <li key={i} className={clsx('flex justify-between items-center', DesignTokens.spacing.gapSmall, DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'min-w-0 w-full')}>
          <span className={clsx('truncate flex-1 min-w-0')}>{i + 1}. {item.nome}</span>
          <span className={clsx('flex-shrink-0 px-1.5 py-0.5 rounded bg-red-100 text-red-800', DesignTokens.typography.bodySmall, 'font-medium whitespace-nowrap ml-2')}>{item.diasAtraso} dia(s)</span>
        </li>
      );
    }
    if (variant === 'sobrecarregados') {
      return (
        <li key={i} className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'w-full min-w-0')}>
          <Avatar size="sm" className="h-6 w-6 text-xs bg-orange-200 text-orange-800 flex-shrink-0" initials={item.nome.slice(0, 2)} />
          <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'truncate flex-1 min-w-0')}>{item.nome}</span>
          <div className={clsx('flex-shrink-0 w-12 h-1.5', DesignTokens.bg.tertiary, 'rounded-full overflow-hidden')}>
            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(item.capacidade ?? 0, 100)}%` }} />
          </div>
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium !text-orange-700 flex-shrink-0 whitespace-nowrap ml-1')}>{item.capacidade}%</span>
        </li>
      );
    }
    if (variant === 'bloqueios') {
      return (
        <li key={i} className={clsx('flex justify-between items-center', DesignTokens.spacing.gapSmall, DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'min-w-0 w-full')}>
          <span className={clsx('truncate flex items-center', DesignTokens.spacing.gapSmall, 'min-w-0 flex-1')}>
            <span className={clsx(DesignTokens.text.muted, 'flex-shrink-0')}>{i + 1}.</span>
            <span className="truncate">{item.nome}</span>
          </span>
          {item.projeto && <span className={clsx('flex-shrink-0', DesignTokens.text.tertiary, 'truncate max-w-[100px] ml-2')}>{item.projeto}</span>}
        </li>
      );
    }
    return (
      <li key={i} className={clsx('flex justify-between items-center', DesignTokens.spacing.gapSmall, DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'min-w-0 w-full')}>
        <span className={clsx('truncate flex-1 min-w-0')}>{item.nome}</span>
        {item.sub && <span className={clsx('flex-shrink-0', DesignTokens.text.tertiary, 'whitespace-nowrap ml-2')}>{item.sub}</span>}
      </li>
    );
  };

  const content = (
    <div className="w-full min-w-0">
      {icon && <span className={clsx('absolute right-2.5 top-2.5 flex-shrink-0 opacity-80')} aria-hidden>{icon}</span>}
      <p className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.secondary, 'uppercase tracking-wider pr-7 text-left truncate')}>{label}</p>
      {value !== undefined && <p className={clsx('text-2xl font-bold text-zinc-900', 'mt-0.5 tabular-nums text-left break-words')}>{value}</p>}
      {subLabel && <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5 text-left truncate')}>{subLabel}</p>}
      {(listTitle || items.length > 0) && (
        <div className={clsx('mt-1.5 space-y-0.5 w-full text-left min-w-0')}>
          {listTitle && <p className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.tertiary, 'uppercase text-left truncate')}>{listTitle}</p>}
          <ul className={clsx('space-y-0.5 w-full text-left min-w-0', variant === 'sobrecarregados' && 'space-y-1')}>
            {items.map((item, i) => renderItem(item, i))}
          </ul>
        </div>
      )}
    </div>
  );

  const layoutClass = 'relative block h-full flex flex-col text-left';
  const cardClass = clsx(layoutClass, bgClass);

  if (onClick) {
    return (
      <button onClick={onClick} className={layoutClass + ' cursor-pointer'} type="button">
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
