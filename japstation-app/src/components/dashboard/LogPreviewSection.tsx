import React from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatDateBR } from '@/utils/formatDate';
import type { DashboardActivityItem } from '@/services/inicio.service';

const REF_LABELS: Record<string, string> = {
  task: 'tarefa', milestone: 'marco', project: 'projeto',
  member: 'membro', comment: 'comentário',
};

const STATUS_LABELS: Record<string, string> = {
  NAO_INICIADA: 'Não iniciada', EM_ANDAMENTO: 'Em andamento', EM_REVISAO: 'Em revisão',
  BLOQUEADA: 'Bloqueada', CONCLUIDA: 'Concluída',
  BACKLOG_IDEIAS: 'Backlog', ANALISE_MAPEAMENTO_DOR: 'Análise', ARQUITETURA_SOLUCAO: 'Arquitetura',
  DESIGN_UX_PROTOTIPACAO: 'Design/UX', PLANEJAMENTO_TECNICO: 'Planejamento',
  DESENVOLVIMENTO: 'Desenvolvimento', AUTOMACOES_INTEGRACOES: 'Automações', CODE_REVIEW: 'Code Review',
  TESTES: 'Testes', DEPLOY: 'Deploy', MONITORAMENTO_MELHORIAS: 'Monitoramento',
  CONCLUIDO: 'Concluído', PAUSADO: 'Pausado', CANCELADO: 'Cancelado',
  NO_TRILHO: 'No trilho', ATENCAO: 'Atenção', EM_RISCO: 'Em risco',
};

function friendlyValue(key: string, val: unknown): string {
  if (typeof val === 'string' && STATUS_LABELS[val]) return STATUS_LABELS[val];
  if (val instanceof Date || (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val))) {
    return formatDateBR(val as string);
  }
  return String(val ?? '');
}

const FIELD_LABELS: Record<string, string> = {
  status: 'status', saude: 'saúde', prioridade: 'prioridade', nome: 'nome',
  titulo: 'título', responsavelId: 'responsável', prazo: 'prazo',
  dataFim: 'data de entrega', dataInicio: 'data de início',
  dataTerminoPlanejada: 'prazo planejado', milestoneId: 'marco',
};

function entityName(item: DashboardActivityItem): string | null {
  const novo = item.valorNovo as Record<string, unknown> | null | undefined;
  const anterior = item.valorAnterior as Record<string, unknown> | null | undefined;
  return (novo?.titulo ?? novo?.nome ?? novo?.userName
    ?? anterior?.titulo ?? anterior?.nome ?? anterior?.userName ?? null) as string | null;
}

function describeChanges(item: DashboardActivityItem): string | null {
  const novo = item.valorNovo as Record<string, unknown> | null | undefined;
  const anterior = item.valorAnterior as Record<string, unknown> | null | undefined;
  if (!novo || !anterior) return null;

  const changes: string[] = [];
  for (const key of Object.keys(novo)) {
    if (key === 'titulo' || key === 'nome' || key === 'userName') continue;
    const label = FIELD_LABELS[key] ?? key;
    const oldVal = anterior[key];
    const newVal = novo[key];
    if (oldVal != null && newVal != null && oldVal !== newVal) {
      changes.push(`${label}: ${friendlyValue(key, oldVal)} → ${friendlyValue(key, newVal)}`);
    } else if (newVal != null && oldVal == null) {
      changes.push(`${label}: ${friendlyValue(key, newVal)}`);
    }
  }
  return changes.length > 0 ? changes.slice(0, 2).join(', ') : null;
}

function logDescription(item: DashboardActivityItem): { text: string; detail: string | null } {
  const acao = item.tipoAcao ?? 'Alteração';
  const ref = REF_LABELS[item.refTipo] ?? 'item';
  const nome = entityName(item);

  if (acao === 'mudou status') {
    const anterior = item.valorAnterior as Record<string, unknown> | null | undefined;
    const novo = item.valorNovo as Record<string, unknown> | null | undefined;
    const from = anterior?.status ? friendlyValue('status', anterior.status) : null;
    const to = novo?.status ? friendlyValue('status', novo.status) : null;
    const base = nome ? `mudou status da ${ref} "${nome}"` : `mudou status de ${ref}`;
    return { text: base, detail: from && to ? `${from} → ${to}` : null };
  }

  if (acao === 'comentou') {
    return { text: nome ? `comentou na ${ref} "${nome}"` : `comentou em ${ref}`, detail: null };
  }

  if (acao === 'adicionou membro' || acao === 'removeu membro') {
    const data = (item.valorNovo ?? item.valorAnterior) as Record<string, unknown> | null | undefined;
    const taskName = (data?.titulo as string) ?? null;
    const memberName = (data?.userName as string) ?? null;
    const verb = acao === 'adicionou membro' ? 'adicionou' : 'removeu';
    const person = memberName ? `"${memberName}"` : 'colaborador';
    const base = taskName ? `${verb} ${person} na ${ref} "${taskName}"` : `${verb} ${person} em ${ref}`;
    return { text: base, detail: null };
  }

  if (acao === 'atualizou') {
    const base = nome ? `atualizou ${ref} "${nome}"` : `atualizou ${ref}`;
    return { text: base, detail: describeChanges(item) };
  }

  return { text: nome ? `${acao} ${ref} "${nome}"` : `${acao} em ${ref}`, detail: null };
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
          {entries.map((entry) => {
            const desc = logDescription(entry);
            return (
              <li key={entry.id} className="rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 p-3 shadow-dashboard-card">
                <p className="text-sm font-medium text-zinc-900">{entry.autor?.name ?? 'Usuário'}</p>
                <p className="text-sm text-zinc-600 mt-0.5">{desc.text}</p>
                {desc.detail && (
                  <p className="text-xs text-zinc-500 mt-0.5 truncate">{desc.detail}</p>
                )}
                <time className="text-xs text-zinc-400 mt-1 block" title={new Date(entry.criadoEm).toLocaleString('pt-BR')}>
                  {formatDistanceToNow(new Date(entry.criadoEm), { addSuffix: true, locale: ptBR })}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
