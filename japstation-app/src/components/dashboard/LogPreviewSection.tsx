import React from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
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

function refLabel(item: DashboardActivityItem): string {
  const acao = item.tipoAcao ?? 'Alteração';
  const ref = refTypeLabel(item.refTipo);
  const nome = (item.valorNovo as Record<string, unknown>)?.titulo
    ?? (item.valorNovo as Record<string, unknown>)?.nome
    ?? (item.valorNovo as Record<string, unknown>)?.userName;
  if (nome) return `${acao} ${ref} "${nome}"`;
  return `${acao} em ${ref}`;
}

interface LogPreviewSectionProps {
  entries: DashboardActivityItem[];
}

export function LogPreviewSection({ entries }: LogPreviewSectionProps) {
  return (
    <section>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Log de atividades</h2>
        <Link
          to="/inicio/logs"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
        >
          <Activity className="w-3.5 h-3.5" />
          Ver todos
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-zinc-500 rounded-3xl bg-zinc-50/50 border border-zinc-200 p-4">Nenhuma atividade registrada.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 p-3 shadow-dashboard-card">
              <p className="text-sm font-medium text-zinc-900">{entry.autor?.name ?? 'Usuário'}</p>
              <p className="text-sm text-zinc-600 mt-0.5">{refLabel(entry)}</p>
              <time className="text-xs text-zinc-400 mt-1 block" title={new Date(entry.criadoEm).toLocaleString('pt-BR')}>
                {formatDistanceToNow(new Date(entry.criadoEm), { addSuffix: true, locale: ptBR })}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
