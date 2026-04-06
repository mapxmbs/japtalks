/** Fluxo de status — alinhado ao backend (`DailyTask.status`) */
export const JAPDAILY_TASK_STATUSES = [
  'ABERTA',
  'EM_ANDAMENTO',
  'BLOQUEADA',
  'AGUARDANDO_APROVACAO',
  'APROVADA',
  'DEVOLVIDA',
  'CONCLUIDA',
  'CANCELADA',
] as const;

export type TaskStatus = (typeof JAPDAILY_TASK_STATUSES)[number];

export const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bg: string; dot: string }> = {
  ABERTA:                { label: 'Aberta',      color: 'text-info-700',    bg: 'bg-info-50',    dot: 'bg-info-500' },
  EM_ANDAMENTO:          { label: 'Em andamento', color: 'text-info-700',   bg: 'bg-info-50',    dot: 'bg-info-500' },
  BLOQUEADA:             { label: 'Bloqueada',   color: 'text-error-700',   bg: 'bg-error-50',   dot: 'bg-error-500' },
  AGUARDANDO_APROVACAO:  { label: 'Aguard. aprovação', color: 'text-warning-700', bg: 'bg-warning-50', dot: 'bg-warning-500' },
  APROVADA:              { label: 'Aprovada',    color: 'text-success-700', bg: 'bg-success-50', dot: 'bg-success-500' },
  DEVOLVIDA:             { label: 'Devolvida',   color: 'text-warning-700', bg: 'bg-warning-50', dot: 'bg-warning-500' },
  CONCLUIDA:             { label: 'Concluída',   color: 'text-success-700', bg: 'bg-success-50', dot: 'bg-success-500' },
  CANCELADA:             { label: 'Cancelada',   color: 'text-neutral-500', bg: 'bg-neutral-50', dot: 'bg-neutral-400' },
};

export type TaskPriority = 'BAIXA' | 'NORMAL' | 'ALTA' | 'URGENTE';

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string }> = {
  BAIXA:   { label: 'Baixa',   color: 'text-neutral-600', bg: 'bg-neutral-100' },
  NORMAL:  { label: 'Normal',  color: 'text-info-700',    bg: 'bg-info-50' },
  ALTA:    { label: 'Alta',    color: 'text-warning-700', bg: 'bg-warning-50' },
  URGENTE: { label: 'Urgente', color: 'text-error-700',   bg: 'bg-error-50' },
};

export type TaskComplexity = 'SIMPLES' | 'MEDIA' | 'ESTRATEGICA';

export const COMPLEXITY_CONFIG: Record<TaskComplexity, { label: string; color: string }> = {
  SIMPLES:     { label: 'Simples',     color: 'text-neutral-600' },
  MEDIA:       { label: 'Média',       color: 'text-info-600' },
  ESTRATEGICA: { label: 'Estratégica', color: 'text-warning-600' },
};

export function getScoreClassification(score: number) {
  if (score >= 80) return { text: 'Acima do ritmo', tone: 'text-success-700' as const, bg: 'bg-success-50' as const, dot: 'bg-success-500' as const, bar: 'bg-success-500' as const };
  if (score >= 60) return { text: 'No ritmo',       tone: 'text-info-700' as const,    bg: 'bg-info-50' as const,    dot: 'bg-info-500' as const,    bar: 'bg-info-500' as const };
  if (score >= 40) return { text: 'Abaixo do ritmo', tone: 'text-warning-700' as const, bg: 'bg-warning-50' as const, dot: 'bg-warning-500' as const, bar: 'bg-warning-500' as const };
  return               { text: 'Crítico',          tone: 'text-error-700' as const,   bg: 'bg-error-50' as const,   dot: 'bg-error-500' as const,   bar: 'bg-error-500' as const };
}

export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertType = 'overdue' | 'score_low' | 'blocked' | 'no_deadline' | 'approval_pending' | 'score_critical';

export const ALERT_SEVERITY_CONFIG: Record<AlertSeverity, { label: string; color: string; bg: string; border: string; icon: string }> = {
  critical: { label: 'Crítico',     color: 'text-error-700',   bg: 'bg-error-50',   border: 'border-l-error-500',   icon: 'text-error-600' },
  warning:  { label: 'Atenção',     color: 'text-warning-700', bg: 'bg-warning-50', border: 'border-l-warning-500', icon: 'text-warning-600' },
  info:     { label: 'Informativo', color: 'text-info-700',    bg: 'bg-info-50',    border: 'border-l-info-500',    icon: 'text-info-600' },
};

export const MEETING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  agendada:     { label: 'Agendada',      color: 'text-info-700',    bg: 'bg-info-50',    dot: 'bg-info-500' },
  em_andamento: { label: 'Em andamento',  color: 'text-warning-700', bg: 'bg-warning-50', dot: 'bg-warning-500' },
  concluida:    { label: 'Concluída',     color: 'text-success-700', bg: 'bg-success-50', dot: 'bg-success-500' },
  cancelada:    { label: 'Cancelada',     color: 'text-neutral-500', bg: 'bg-neutral-50', dot: 'bg-neutral-400' },
};
