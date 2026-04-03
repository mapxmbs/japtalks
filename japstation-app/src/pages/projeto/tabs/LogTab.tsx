import React, { useState, useEffect } from 'react';
import { formatDistanceToNow, isToday, isYesterday, isThisWeek, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Activity, RefreshCw, CheckCircle, Edit, Trash2, Plus, Users, FileText, Target, History, Layers, Calendar } from 'lucide-react';
import clsx from 'clsx';
import { projetosService, type JapActivityLogItem } from '@/services/projetos.service';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';
import {
  ProjectTabCard,
  ProjectTabToolbar,
  projectTabPillClass,
} from '@/components/layout/ProjectTabToolbar';
import { LoadingView } from '@/components/ui/LoadingView';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.secondary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary),
};

interface LogTabProps {
  projectId: string;
  onShowHistory?: () => void;
}

const ACTION_ICONS: Record<string, React.ElementType> = {
  criou: Plus,
  atualizou: Edit,
  removeu: Trash2,
  arquivou: Trash2,
  reabriu: RefreshCw,
  'mudou status': CheckCircle,
  'adicionou membro': Users,
  'removeu membro': Users,
  'atualizou membro': Users,
  comentou: FileText,
};

const ACTION_COLORS: Record<string, string> = {
  criou: 'bg-emerald-100 text-emerald-600',
  atualizou: 'bg-amber-100 text-amber-600',
  removeu: 'bg-red-100 text-red-600',
  arquivou: 'bg-red-100 text-red-600',
  reabriu: 'bg-blue-100 text-blue-600',
  'mudou status': 'bg-blue-100 text-blue-600',
  'adicionou membro': 'bg-violet-100 text-violet-600',
  'removeu membro': 'bg-violet-100 text-violet-600',
  'atualizou membro': 'bg-violet-100 text-violet-600',
  comentou: 'bg-zinc-100 text-zinc-600',
};

const REF_ICONS: Record<string, React.ElementType> = {
  task: CheckCircle,
  milestone: Target,
  note: FileText,
  project: Activity,
};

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

const FIELD_LABELS: Record<string, string> = {
  status: 'status', saude: 'saúde', prioridade: 'prioridade', nome: 'nome',
  titulo: 'título', responsavelId: 'responsável', prazo: 'prazo',
  dataFim: 'data de entrega', dataInicio: 'data de início',
  dataTerminoPlanejada: 'prazo planejado', milestoneId: 'marco',
  estimativaHoras: 'estimativa', horasRealizadas: 'horas realizadas',
};

function friendlyValue(key: string, val: unknown): string {
  if (typeof val === 'string' && STATUS_LABELS[val]) return STATUS_LABELS[val];
  if (val instanceof Date || (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val))) {
    return new Date(val as string).toLocaleDateString('pt-BR');
  }
  return String(val ?? '');
}

function entityName(item: JapActivityLogItem): string | null {
  const novo = item.valorNovo as Record<string, unknown> | null | undefined;
  const anterior = item.valorAnterior as Record<string, unknown> | null | undefined;
  return (novo?.titulo ?? novo?.nome ?? novo?.userName
    ?? anterior?.titulo ?? anterior?.nome ?? anterior?.userName ?? null) as string | null;
}

function describeChanges(item: JapActivityLogItem): string | null {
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
  return changes.length > 0 ? changes.slice(0, 3).join(', ') : null;
}

function groupByDate(items: JapActivityLogItem[]): { label: string; date: string; items: JapActivityLogItem[] }[] {
  const groups: { label: string; date: string; items: JapActivityLogItem[] }[] = [];
  let currentLabel = '';
  let currentItems: JapActivityLogItem[] = [];

  for (const item of items) {
    const d = new Date(item.criadoEm);
    let label: string;
    let dateStr: string;
    if (isToday(d)) {
      label = 'Hoje';
      dateStr = format(d, "dd 'de' MMMM", { locale: ptBR });
    } else if (isYesterday(d)) {
      label = 'Ontem';
      dateStr = format(d, "dd 'de' MMMM", { locale: ptBR });
    } else if (isThisWeek(d, { weekStartsOn: 0 })) {
      label = 'Esta semana';
      dateStr = format(d, "EEEE, dd 'de' MMMM", { locale: ptBR });
    } else {
      label = 'Mais antigos';
      dateStr = format(d, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    }

    if (label !== currentLabel) {
      if (currentItems.length) groups.push({ label: currentLabel, date: dateStr, items: currentItems });
      currentLabel = label;
      currentItems = [];
    }
    currentItems.push(item);
  }
  if (currentItems.length) groups.push({ label: currentLabel, date: '', items: currentItems });
  return groups;
}

function getActionDescription(item: JapActivityLogItem): { text: string; detail: string | null } {
  const acao = item.tipoAcao ?? 'alteração';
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

  const base = nome ? `${acao} ${ref} "${nome}"` : `${acao} em ${ref}`;
  return { text: base, detail: null };
}

export function LogTab({ projectId, onShowHistory }: LogTabProps) {
  const [logs, setLogs] = useState<JapActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [logPeriod, setLogPeriod] = useState<'todas' | 'hoje' | 'semana'>('todas');

  const fetchLogs = () => {
    setLoading(true);
    projetosService.getLogs(projectId).then((res) => {
      const data = (res.data as { data?: JapActivityLogItem[] })?.data ?? [];
      setLogs(Array.isArray(data) ? data : []);
    }).catch(() => setLogs([])).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLogs();
  }, [projectId]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLogs();
    setTimeout(() => setRefreshing(false), 500);
  };

  const periodFiltered = logs.filter((l) => {
    const d = new Date(l.criadoEm);
    if (logPeriod === 'hoje') return isToday(d);
    if (logPeriod === 'semana') return isThisWeek(d, { weekStartsOn: 0 });
    return true;
  });

  const filteredLogs = periodFiltered.filter(
    (l) =>
      (l.autor?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (l.tipoAcao ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const countHoje = logs.filter((l) => isToday(new Date(l.criadoEm))).length;
  const countSemana = logs.filter((l) => isThisWeek(new Date(l.criadoEm), { weekStartsOn: 0 })).length;

  const grouped = groupByDate(filteredLogs);

  if (loading) {
    return (
      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
        <LoadingView variant="embedded" message="Carregando registro de atividades…" className="min-h-[280px]" />
      </div>
    );
  }

  const pt = DesignTokens.projectTab;

  return (
    <div className={DesignTokens.spacing.section}>
      <ProjectTabCard>
        <ProjectTabToolbar
          topRow={
            <>
              <button
                type="button"
                onClick={() => setLogPeriod('todas')}
                className={projectTabPillClass(logPeriod === 'todas')}
              >
                <Layers
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    logPeriod === 'todas' ? 'text-white' : DesignTokens.text.secondary
                  )}
                />
                <span className="truncate">Todas</span>
              </button>
              <button
                type="button"
                onClick={() => setLogPeriod('hoje')}
                className={projectTabPillClass(logPeriod === 'hoje')}
              >
                <Calendar
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    logPeriod === 'hoje' ? 'text-white' : 'text-blue-600'
                  )}
                />
                <span className="truncate">Hoje</span>
                {countHoje > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      logPeriod === 'hoje' ? 'bg-white/20 text-white' : 'bg-blue-500 text-white'
                    )}
                  >
                    {countHoje}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLogPeriod('semana')}
                className={projectTabPillClass(logPeriod === 'semana')}
              >
                <Activity
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    logPeriod === 'semana' ? 'text-white' : 'text-emerald-600'
                  )}
                />
                <span className="truncate">Esta semana</span>
                {countSemana > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      logPeriod === 'semana' ? 'bg-white/20 text-white' : 'bg-emerald-500 text-white'
                    )}
                  >
                    {countSemana}
                  </span>
                )}
              </button>
            </>
          }
          searchPlaceholder="Buscar atividade..."
          searchValue={search}
          onSearchChange={setSearch}
          searchAriaLabel="Buscar atividade"
          trailing={
            <>
              <button
                type="button"
                onClick={handleRefresh}
                className={clsx(pt.iconBtn, refreshing && 'animate-spin')}
                title="Atualizar"
                aria-label="Atualizar log"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              {onShowHistory && (
                <button
                  type="button"
                  onClick={onShowHistory}
                  className={pt.iconBtn}
                  title="Ver histórico de alterações"
                  aria-label="Ver histórico de alterações"
                >
                  <History className="h-4 w-4" />
                </button>
              )}
            </>
          }
        />

        {/* Stats inline - padronizado */}
        <div className={clsx(DesignTokens.tabStats.container, DesignTokens.typography.bodySmall, 'pb-4 mb-4')}>
        <div className={DesignTokens.tabStats.item}>
          <span className={DesignTokens.tabStats.value}>{logs.length}</span>
          <span className={DesignTokens.tabStats.label}>atividades</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-blue-100 text-blue-700')}>
            {logs.filter((l) => isToday(new Date(l.criadoEm))).length}
          </span>
          <span className="text-blue-700 font-medium">hoje</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-emerald-100 text-emerald-700')}>
            {logs.filter((l) => isThisWeek(new Date(l.criadoEm), { weekStartsOn: 0 })).length}
          </span>
          <span className="text-emerald-700 font-medium">esta semana</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-violet-100 text-violet-700')}>
            {new Set(logs.map((l) => l.autor?.id)).size}
          </span>
          <span className="text-violet-700 font-medium">participantes</span>
        </div>
        </div>

        {/* Empty state / timeline */}
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
            <p className={STYLES.muted}>Nenhuma atividade encontrada.</p>
            <p className={clsx(STYLES.small, 'mt-1')}>As ações no projeto aparecerão aqui.</p>
          </div>
        ) : (
          <div className={DesignTokens.spacing.section}>
            {grouped.map((g) => (
              <div key={g.label}>
                <div className={clsx('flex items-center mb-4', DesignTokens.spacing.gapSmall)}>
                  <h3 className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.secondary)}>{g.label}</h3>
                  <div className={clsx('flex-1 h-px', DesignTokens.bg.tertiary)}></div>
                </div>
                <div className={DesignTokens.spacing.gapSmall}>
                  {g.items.map((item) => {
                    const desc = getActionDescription(item);
                    const tipo = item.tipoAcao ?? 'atualizou';
                    const ActionIcon = ACTION_ICONS[tipo] ?? Activity;
                    const colorClass = ACTION_COLORS[tipo] ?? 'bg-zinc-100 text-zinc-600';

                    return (
                      <div
                        key={item.id}
                        className={clsx('flex items-start p-4', DesignTokens.border.radius, DesignTokens.bg.secondary, 'hover:bg-zinc-100', DesignTokens.animation.transition, DesignTokens.spacing.gap)}
                      >
                        <div className={clsx('p-2 rounded-xl flex-shrink-0', colorClass)}>
                          <ActionIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className={clsx('flex items-center flex-wrap', DesignTokens.spacing.gapSmall)}>
                            <Avatar
                              src={item.autor?.picture}
                              initials={item.autor?.name?.slice(0, 2).toUpperCase() ?? '?'}
                              size="sm"
                            />
                            <span className={clsx('font-semibold', DesignTokens.text.primary)}>{item.autor?.name ?? 'Usuário'}</span>
                            <span className={STYLES.body}>{desc.text}</span>
                          </div>
                          {desc.detail && (
                            <p className={clsx(STYLES.small, 'mt-1 truncate text-zinc-500')}>{desc.detail}</p>
                          )}
                          <p className={clsx(STYLES.small, 'mt-1')}>
                            {formatDistanceToNow(new Date(item.criadoEm), { addSuffix: true, locale: ptBR })}
                            {' · '}
                            {format(new Date(item.criadoEm), 'HH:mm', { locale: ptBR })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </ProjectTabCard>
    </div>
  );
}
