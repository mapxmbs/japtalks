import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow, isToday, isYesterday, isThisWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatDateBR } from '@/utils/formatDate';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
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

function actionDescription(item: DashboardActivityItem): { text: string; detail: string | null } {
  const acao = item.tipoAcao ?? 'alteração';
  const ref = REF_LABELS[item.refTipo] ?? 'item';
  const nome = entityName(item);

  if (acao === 'mudou status') {
    const anterior = item.valorAnterior as Record<string, unknown> | null | undefined;
    const novo = item.valorNovo as Record<string, unknown> | null | undefined;
    const from = anterior?.status ? friendlyValue('status', anterior.status) : null;
    const to = novo?.status ? friendlyValue('status', novo.status) : null;
    const base = nome ? `mudou status da ${ref} "${nome}"` : `mudou status de ${ref}`;
    const detail = from && to ? `${from} → ${to}` : null;
    return { text: base, detail };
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

  const base = nome ? `${acao} ${ref} "${nome}"` : `${acao} em ${ref}`;
  return { text: base, detail: null };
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
                    <Avatar
                      size="sm"
                      className="bg-zinc-200 text-zinc-700 flex-shrink-0"
                      src={(item.autor as { picture?: string | null } | undefined)?.picture}
                      initials={item.autor?.name?.slice(0, 2).toUpperCase() ?? '?'}
                      alt={item.autor?.name ?? ''}
                    />
                    <div className="min-w-0 flex-1">
                      {(() => {
                        const desc = actionDescription(item);
                        return (
                          <>
                            <p className="text-sm">
                              <span className="font-semibold text-zinc-900">{item.autor?.name ?? 'Usuário'}</span>
                              {' '}
                              <span className="text-zinc-600">{desc.text}</span>
                            </p>
                            {desc.detail && (
                              <p className="text-xs text-zinc-500 mt-0.5 truncate">{desc.detail}</p>
                            )}
                          </>
                        );
                      })()}
                      <p className="text-xs text-zinc-400 mt-0.5">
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
