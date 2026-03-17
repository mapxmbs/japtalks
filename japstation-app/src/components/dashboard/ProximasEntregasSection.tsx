import React from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import type { DashboardMarco } from '@/services/inicio.service';

function getUrgenciaBadge(dataFim: string | null): string {
  if (!dataFim) return '';
  const d = new Date(dataFim);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(0, 0, 0, 0);
  const diffDays = Math.round((end.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Amanhã';
  if (diffDays > 1 && diffDays <= 14) return `Em ${diffDays} dias`;
  return '';
}

interface ProximasEntregasSectionProps {
  marcos: DashboardMarco[];
  loading: boolean;
}

export function ProximasEntregasSection({ marcos, loading }: ProximasEntregasSectionProps) {
  if (loading) {
    return (
      <section>
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Próximas entregas</h2>
        <p className="text-sm text-zinc-500 mb-4">Próximos 14 dias</p>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-3xl" />
          ))}
        </div>
      </section>
    );
  }

  if (!marcos.length) {
    return (
      <section>
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Próximas entregas</h2>
        <p className="text-sm text-zinc-500 mb-4">Próximos 14 dias</p>
        <p className="text-sm text-zinc-500 rounded-3xl bg-zinc-50/50 border border-zinc-200 p-4">Nenhuma entrega prevista nos próximos 14 dias.</p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Próximas entregas</h2>
      <p className="text-sm text-zinc-500 mb-4">Próximos 14 dias</p>
      <ul className="space-y-2">
        {marcos.map((m) => {
          const urgencia = getUrgenciaBadge(m.dataFim);
          const isHoje = m.dataFim && new Date(m.dataFim).toDateString() === new Date().toDateString();
          return (
            <li key={m.id} className="rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 p-3.5 shadow-dashboard-card hover:shadow-dashboard-card-hover transition-all duration-300 hover:-translate-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-zinc-900 text-sm">{m.nome}</p>
                  <Link to={`/projetos/${m.projetoId}`} className="text-xs text-zinc-500 hover:underline">
                    {m.projeto?.nome ?? m.projetoId}
                  </Link>
                </div>
                <div className="w-20 flex-shrink-0">
                  <ProgressBar value={m.progress} max={100} />
                </div>
                <span className="text-xs text-zinc-500 flex-shrink-0">
                  {m.dataFim ? new Date(m.dataFim).toLocaleDateString('pt-BR') : '—'}
                </span>
                {urgencia && (
                  <span className={clsx('text-xs font-medium flex-shrink-0', isHoje ? 'text-red-600' : 'text-amber-600')}>
                    {urgencia}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
