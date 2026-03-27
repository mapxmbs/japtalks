import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { DashboardCard } from './DashboardCard';
import { DesignTokens } from '@/constants/designTokens';

interface ProjetoAtrasadoCardProps {
  nome: string;
  diasAtraso: number;
  count?: number;
  to?: string;
}

export function ProjetoAtrasadoCard({ nome, diasAtraso, count, to }: ProjetoAtrasadoCardProps) {
  const total = count ?? (diasAtraso > 0 || nome !== '—' ? 1 : 0);

  const content = (
    <div className="w-full min-w-0">
      <p className={clsx('text-[11px] font-semibold', DesignTokens.text.tertiary, 'uppercase tracking-wider truncate')}>Projetos atrasados</p>
      <p className={clsx('text-2xl font-bold', DesignTokens.text.primary, 'mt-0.5 tabular-nums break-words')}>{total}</p>
      {total > 0 ? (
        <>
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mt-0.5 truncate')}>{nome}</p>
          <span className={clsx('inline-flex items-center', DesignTokens.spacing.gapSmall, 'mt-1.5', DesignTokens.spacing.px, DesignTokens.spacing.pySmall, DesignTokens.border.radiusSmall, DesignTokens.typography.bodySmall, 'font-semibold bg-amber-100 !text-amber-800 border border-amber-200 whitespace-nowrap')}>
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">Atraso: {diasAtraso} dias</span>
          </span>
        </>
      ) : (
        <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>Nenhum projeto atrasado</p>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full">
        <DashboardCard borderLeft="amber" className="h-full flex flex-col bg-amber-200/95 backdrop-blur-sm">
          {content}
        </DashboardCard>
      </Link>
    );
  }

  return (
    <DashboardCard borderLeft="amber" className="h-full flex flex-col bg-amber-200/95 backdrop-blur-sm">
      {content}
    </DashboardCard>
  );
}
