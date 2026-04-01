import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow, isToday, isYesterday, isThisWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import type { DashboardActivityItem } from '@/services/inicio.service';

function refTypeLabel(refTipo: string): string {
  switch (refTipo) {
    case 'task': return 'tarefa';
    case 'milestone': return 'marco';
    case 'project': return 'projeto';
    case 'member': return 'membro';
    case 'comment': return 'comentário';
    default: return 'item';
  }
}

function actionDescription(item: DashboardActivityItem): string {
  const acao = item.tipoAcao ?? 'alteração';
  const ref = refTypeLabel(item.refTipo);
  const nome = (item.valorNovo as Record<string, unknown>)?.titulo
    ?? (item.valorNovo as Record<string, unknown>)?.nome
    ?? (item.valorNovo as Record<string, unknown>)?.userName;
  if (nome) return `${acao} ${ref} "${nome}"`;
  return `${acao} em ${ref}`;
}

function getGroupLabel(dateStr: string): string {
  const d = new Date(dateStr);
  if (isToday(d)) return 'Hoje';
  if (isYesterday(d)) return 'Ontem';
  if (isThisWeek(d, { weekStartsOn: 0 })) return 'Esta semana';
  return 'Mais antigos';
}

interface AtividadeRecenteSectionProps {
  items: DashboardActivityItem[];
  loading: boolean;
  maxItems?: number;
}

export function AtividadeRecenteSection({ items, loading, maxItems = 6 }: AtividadeRecenteSectionProps) {
  const withGroup = items.map((item) => ({ ...item, groupLabel: getGroupLabel(item.criadoEm) }));
  const grouped = withGroup.reduce<Record<string, typeof withGroup>>((acc, item) => {
    if (!acc[item.groupLabel]) acc[item.groupLabel] = [];
    acc[item.groupLabel].push(item);
    return acc;
  }, {});
  const entries = Object.entries(grouped);
  const limited = maxItems > 0 ? entries.slice(0, 3) : entries; // limit groups for preview

  if (loading) {
    return (
      <section>
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Atividade recente</h2>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-start gap-3 rounded-3xl bg-white border border-zinc-200 p-3">
              <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!items.length) {
    return (
      <section>
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Atividade recente</h2>
        <div className="rounded-3xl border border-zinc-200 bg-zinc-50/50 p-6 text-center">
          <p className="text-sm text-zinc-500">Nenhuma atividade recente.</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Atividade recente</h2>
      <div className="space-y-3">
        {limited.map(([groupLabel, groupItems]) => (
          <div key={groupLabel}>
            <p className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">{groupLabel}</p>
            <ul className="space-y-2">
              {groupItems.slice(0, maxItems).map((item) => (
                <li key={item.id}>
                  <div className="flex items-start gap-3 rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 p-3.5 shadow-dashboard-card">
                    <Avatar size="sm" className="bg-zinc-200 text-zinc-700 flex-shrink-0" initials={item.autor?.name?.slice(0, 2).toUpperCase() ?? '?'} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-semibold text-zinc-900">{item.autor?.name ?? 'Usuário'}</span>
                        {' '}
                        <span className="text-zinc-600">{actionDescription(item)}</span>
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {formatDistanceToNow(new Date(item.criadoEm), { addSuffix: true, locale: ptBR })}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Link to="/inicio/atividade" className="mt-3 inline-block text-sm font-medium text-zinc-600 hover:text-zinc-900">
        Ver todas as atividades
      </Link>
    </section>
  );
}
