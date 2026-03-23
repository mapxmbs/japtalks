import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertCircle, ArrowRight, ChevronRight, ChevronDown } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { DesignTokens } from '@/constants/designTokens';
import type { DashboardProjectRisco } from '@/services/inicio.service';

interface ProjetosEmRiscoSectionProps {
  items: DashboardProjectRisco[];
  loading: boolean;
}

export function ProjetosEmRiscoSection({ items, loading }: ProjetosEmRiscoSectionProps) {
  const [expanded, setExpanded] = useState(false);

  const header = (
    <button
      type="button"
      onClick={() => setExpanded((e) => !e)}
      className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'w-full text-left focus:outline-none', DesignTokens.border.radiusSmall, DesignTokens.spacing.pySmall, '-my-1')}
      aria-expanded={expanded}
    >
      <h2 className={clsx(DesignTokens.typography.bodySmall, 'font-bold', DesignTokens.text.tertiary, 'uppercase tracking-widest')}>Projetos em risco</h2>
      {!loading && items.length > 0 && (
        <span className={clsx('inline-flex items-center justify-center min-w-[1.25rem] h-5', DesignTokens.spacing.px, 'rounded-full bg-red-500', DesignTokens.text.white, DesignTokens.typography.bodySmall, 'font-bold')}>
          {items.length}
        </span>
      )}
      <ChevronDown className={clsx('w-5 h-5', DesignTokens.text.muted, 'ml-auto', DesignTokens.animation.transition, expanded && 'rotate-180')} />
    </button>
  );

  if (loading) {
    return (
      <section>
        {header}
        {expanded && (
          <div className={clsx('grid grid-cols-1 lg:grid-cols-2', DesignTokens.spacing.gapSmall, 'mt-3')}>
            <Skeleton className={clsx('h-28', DesignTokens.border.radiusLarge)} />
            <Skeleton className={clsx('h-28', DesignTokens.border.radiusLarge)} />
          </div>
        )}
      </section>
    );
  }

  if (!items.length) {
    return (
      <section>
        {header}
        {expanded && (
          <div className="mt-3">
            <EmptyState
              title="Nenhum projeto em risco"
              description="Todos os projetos estão no trilho."
              className={clsx(DesignTokens.border.radiusLarge, 'border border-emerald-200 bg-emerald-100/80 backdrop-blur-sm shadow-dashboard-card py-6')}
            />
          </div>
        )}
      </section>
    );
  }

  return (
    <section>
      {header}
      {expanded && (
        <div className={clsx('grid grid-cols-1 lg:grid-cols-2', DesignTokens.spacing.gapSmall, 'mt-3')}>
          {items.map((p) => (
            <div
              key={p.id}
              className={clsx(
                DesignTokens.border.radiusLarge,
                DesignTokens.border.default,
                'bg-red-50/90 backdrop-blur-sm',
                DesignTokens.spacing.p,
                'shadow-dashboard-card hover:shadow-dashboard-card-hover',
                DesignTokens.animation.transitionSlow,
                'hover:-translate-y-0.5 flex flex-col sm:flex-row sm:items-center',
                DesignTokens.spacing.gapSmall,
                'border-l-4 border-l-red-500'
              )}
            >
              <div className="flex-1 min-w-0">
                <p className={clsx('text-[10px] font-semibold', DesignTokens.text.tertiary, 'uppercase tracking-wider')}>Projetos em risco</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.primary, 'truncate mt-0.5')}>{p.nome}</p>
                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>PM: {p.pm?.name ?? '—'}</p>
                <div className={clsx('mt-2 w-full max-w-[12rem]')}>
                  <ProgressBar value={p.progress} max={100} />
                </div>
              </div>
              <div className={clsx('flex flex-col', DesignTokens.spacing.gapSmall, 'sm:items-end')}>
                <span className={clsx('inline-flex items-center', DesignTokens.spacing.px, DesignTokens.spacing.pySmall, 'rounded-full text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-100')}>
                  {p.motivoRisco}
                </span>
                <Link
                  to={`/projetos/${p.id}`}
                  className={clsx('inline-flex items-center gap-0.5', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary, 'hover:text-zinc-900')}
                >
                  Ver projeto <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
          {items.length >= 1 && (
            <div className={clsx(
              DesignTokens.border.radiusLarge,
              DesignTokens.border.default,
              'bg-white/95 backdrop-blur-sm',
              DesignTokens.spacing.p,
              'shadow-dashboard-card flex flex-col justify-center border-l-4 border-l-zinc-400'
            )}>
              <p className={clsx('text-[10px] font-semibold', DesignTokens.text.tertiary, 'uppercase tracking-wider')}>Detalhes do risco</p>
              <ul className={clsx('mt-1.5 space-y-1', DesignTokens.typography.bodySmall)}>
                <li className={clsx('flex items-start', DesignTokens.spacing.gapSmall)}>
                  <AlertCircle className={clsx('w-3.5 h-3.5', DesignTokens.text.warning, 'flex-shrink-0 mt-0.5')} />
                  <span><strong className={DesignTokens.text.primary}>Motivo:</strong> <span className={DesignTokens.text.secondary}>{items[0].motivoRisco ?? 'Dependência de terceiros'}</span></span>
                </li>
                <li className={clsx('flex items-start', DesignTokens.spacing.gapSmall)}>
                  <ArrowRight className={clsx('w-3.5 h-3.5', DesignTokens.text.muted, 'flex-shrink-0 mt-0.5')} />
                  <span><strong className={DesignTokens.text.primary}>Ação:</strong> <span className={DesignTokens.text.secondary}>Reunião com parceiro (hoje, 15h)</span></span>
                </li>
              </ul>
              <div className={clsx('mt-2 flex flex-wrap', DesignTokens.spacing.gapSmall, 'items-center')}>
                <span className={clsx('inline-flex items-center', DesignTokens.spacing.px, DesignTokens.spacing.pySmall, DesignTokens.border.radiusSmall, 'text-[11px] font-medium bg-amber-100 text-amber-800 border border-amber-200')}>
                  ATRASADO
                </span>
                <Link
                  to={`/projetos/${items[0].id}`}
                  className={clsx('inline-flex items-center gap-0.5', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary, 'hover:text-zinc-900')}
                >
                  Ver projeto <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
