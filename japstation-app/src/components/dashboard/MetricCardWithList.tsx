import React from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { DashboardCard } from './DashboardCard';
import { Avatar } from '@/components/ui/Avatar';

interface MetricCardWithListProps {
  label: string;
  value?: number | string;
  subLabel?: string;
  icon?: React.ReactNode;
  to?: string;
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
  listTitle,
  items,
  variant = 'default',
  bgClass = 'bg-white',
}: MetricCardWithListProps) {
  const renderItem = (item: (typeof items)[0], i: number) => {
    if (variant === 'tarefas') {
      return (
        <li key={i} className="flex justify-between items-center gap-2 text-xs text-zinc-600 min-w-0">
          <span className="truncate flex items-center gap-1.5">
            <span className="text-zinc-400">{i + 1}.</span>
            {item.nome}
          </span>
          <span className="flex-shrink-0 text-zinc-500">{item.dono} · {item.horas}h</span>
        </li>
      );
    }
    if (variant === 'milestones') {
      return (
        <li key={i} className="flex justify-between items-center gap-2 text-xs text-zinc-600 min-w-0">
          <span className="truncate flex items-center gap-1.5">
            <span className="text-zinc-400">{i + 1}.</span>
            {item.nome}
          </span>
          <span className="flex-shrink-0 text-zinc-500">({item.data})</span>
        </li>
      );
    }
    if (variant === 'vencidas') {
      return (
        <li key={i} className="flex justify-between items-center gap-2 text-xs text-zinc-600 min-w-0">
          <span className="truncate">{i + 1}. {item.nome}</span>
          <span className="flex-shrink-0 px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-medium">{item.diasAtraso} dia(s)</span>
        </li>
      );
    }
    if (variant === 'sobrecarregados') {
      return (
        <li key={i} className="flex items-center gap-2 w-full min-w-0">
          <Avatar size="sm" className="h-6 w-6 text-[10px] bg-orange-200 text-orange-800 flex-shrink-0" initials={item.nome.slice(0, 2)} />
          <span className="text-xs text-zinc-700 truncate flex-1 min-w-0">{item.nome}</span>
          <div className="flex-shrink-0 w-12 h-1.5 bg-zinc-200 rounded-full overflow-hidden">
            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(item.capacidade ?? 0, 100)}%` }} />
          </div>
          <span className="text-[10px] font-medium text-orange-700 flex-shrink-0">{item.capacidade}%</span>
        </li>
      );
    }
    if (variant === 'bloqueios') {
      return (
        <li key={i} className="flex justify-between items-center gap-2 text-xs text-zinc-600 min-w-0">
          <span className="truncate flex items-center gap-1.5">
            <span className="text-zinc-400">{i + 1}.</span>
            {item.nome}
          </span>
          {item.projeto && <span className="flex-shrink-0 text-zinc-500 truncate max-w-[100px]">{item.projeto}</span>}
        </li>
      );
    }
    return (
      <li key={i} className="flex justify-between items-center gap-2 text-xs text-zinc-600 min-w-0">
        <span className="truncate">{item.nome}</span>
        {item.sub && <span className="flex-shrink-0 text-zinc-500">{item.sub}</span>}
      </li>
    );
  };

  const content = (
    <>
      {icon && <span className="absolute right-3 top-3 flex-shrink-0 opacity-80" aria-hidden>{icon}</span>}
      <p className="text-[11px] font-semibold text-zinc-600 uppercase tracking-wider pr-8">{label}</p>
      {value !== undefined && <p className="text-2xl font-bold text-zinc-900 mt-1 tabular-nums">{value}</p>}
      {subLabel && <p className="text-xs text-zinc-500 mt-0.5">{subLabel}</p>}
      {(listTitle || items.length > 0) && (
        <div className="mt-2 space-y-1 w-full">
          {listTitle && <p className="text-[10px] font-semibold text-zinc-500 uppercase">{listTitle}</p>}
          <ul className={clsx('space-y-1 w-full', variant === 'sobrecarregados' && 'space-y-1.5')}>
            {items.map((item, i) => renderItem(item, i))}
          </ul>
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
