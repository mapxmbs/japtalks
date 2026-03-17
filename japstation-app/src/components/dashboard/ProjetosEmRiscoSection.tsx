import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertCircle, ArrowRight, ChevronRight, ChevronDown } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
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
      className="flex items-center gap-2 w-full text-left focus:outline-none rounded-lg py-1 -my-1"
      aria-expanded={expanded}
    >
      <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Projetos em risco</h2>
      {!loading && items.length > 0 && (
        <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold">
          {items.length}
        </span>
      )}
      <ChevronDown className={clsx('w-4 h-4 text-zinc-400 ml-auto transition-transform', expanded && 'rotate-180')} />
    </button>
  );

  if (loading) {
    return (
      <section>
        {header}
        {expanded && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-3">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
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
              className="rounded-2xl border border-emerald-200 bg-emerald-100/80 backdrop-blur-sm shadow-dashboard-card py-6"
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-3">
          {items.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-zinc-200/80 bg-red-50/90 backdrop-blur-sm p-3 shadow-dashboard-card hover:shadow-dashboard-card-hover transition-all duration-300 hover:-translate-y-0.5 flex flex-col sm:flex-row sm:items-center gap-3 border-l-4 border-l-red-500"
            >
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Projetos em risco</p>
                <p className="text-sm font-semibold text-zinc-900 truncate mt-0.5">{p.nome}</p>
                <p className="text-xs text-zinc-500 mt-0.5">PM: {p.pm?.name ?? '—'}</p>
                <div className="mt-2 w-full max-w-[12rem]">
                  <ProgressBar value={p.progress} max={100} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5 sm:items-end">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-100">
                  {p.motivoRisco}
                </span>
                <Link
                  to={`/projetos/${p.id}`}
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                >
                  Ver projeto <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
          {items.length >= 1 && (
            <div className="rounded-2xl border border-zinc-200/80 bg-white/95 backdrop-blur-sm p-3 shadow-dashboard-card flex flex-col justify-center border-l-4 border-l-zinc-400">
              <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Detalhes do risco</p>
              <ul className="mt-1.5 space-y-1 text-xs">
                <li className="flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <span><strong className="text-zinc-900">Motivo:</strong> <span className="text-zinc-600">{items[0].motivoRisco ?? 'Dependência de terceiros'}</span></span>
                </li>
                <li className="flex items-start gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0 mt-0.5" />
                  <span><strong className="text-zinc-900">Ação:</strong> <span className="text-zinc-600">Reunião com parceiro (hoje, 15h)</span></span>
                </li>
              </ul>
              <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-medium bg-amber-100 text-amber-800 border border-amber-200">
                  ATRASADO
                </span>
                <Link
                  to={`/projetos/${items[0].id}`}
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-zinc-700 hover:text-zinc-900"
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
