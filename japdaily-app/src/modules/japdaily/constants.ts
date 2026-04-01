/** 11 áreas operacionais do MVP (documento JapDaily v1.0) */
export const JAPDAILY_AREAS = [
  { id: 'financeiro', label: 'Financeiro', gestorTipo: 'Diretoria' as const },
  { id: 'administrativo', label: 'Administrativo', gestorTipo: 'Gestão' as const },
  { id: 'contabil', label: 'Contábil', gestorTipo: 'Gestão' as const },
  { id: 'fiscal', label: 'Fiscal', gestorTipo: 'Gestão' as const },
  { id: 'marketing', label: 'Marketing', gestorTipo: 'Gestão' as const },
  { id: 'depto-pessoal', label: 'Departamento Pessoal', gestorTipo: 'Gestão' as const },
  { id: 'rh', label: 'Recursos Humanos', gestorTipo: 'Diretoria' as const },
  { id: 'comercial', label: 'Comercial', gestorTipo: 'Diretoria' as const },
  { id: 'logistica', label: 'Logística', gestorTipo: 'Gestão' as const },
  { id: 'importacao', label: 'Importação', gestorTipo: 'Gestão' as const },
  { id: 'licitacao', label: 'Licitação', gestorTipo: 'Gestão' as const },
] as const;

/** Fluxo de status (referência UX — backend validará na Fase 2) */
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

// ---------------------------------------------------------------------------
// Mock data — Visão Executiva (COO)
// ---------------------------------------------------------------------------
export interface AreaMetrics {
  area: string;
  areaId: string;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  overdue: number;
  blocked: number;
  inProgress: number;
  alertCount: number;
  topAlert: string;
}

export const MOCK_AREA_METRICS: AreaMetrics[] = [
  { area: 'Financeiro',      areaId: 'financeiro',    score: 78, weekTrend: 3,   totalTasks: 24, completed: 16, overdue: 2, blocked: 1, inProgress: 5, alertCount: 1, topAlert: '1 tarefa vencida' },
  { area: 'Administrativo',  areaId: 'administrativo', score: 85, weekTrend: 5,  totalTasks: 18, completed: 14, overdue: 0, blocked: 0, inProgress: 4, alertCount: 0, topAlert: '—' },
  { area: 'Contábil',        areaId: 'contabil',      score: 91, weekTrend: 2,   totalTasks: 15, completed: 13, overdue: 0, blocked: 0, inProgress: 2, alertCount: 0, topAlert: '—' },
  { area: 'Fiscal',          areaId: 'fiscal',        score: 62, weekTrend: -4,  totalTasks: 22, completed: 11, overdue: 3, blocked: 2, inProgress: 6, alertCount: 2, topAlert: '2 tarefas bloqueadas' },
  { area: 'Marketing',       areaId: 'marketing',     score: 48, weekTrend: -8,  totalTasks: 20, completed: 7,  overdue: 5, blocked: 3, inProgress: 5, alertCount: 3, topAlert: 'Score baixo 3 dias' },
  { area: 'Depto. Pessoal',  areaId: 'depto-pessoal', score: 73, weekTrend: 1,   totalTasks: 16, completed: 10, overdue: 1, blocked: 0, inProgress: 5, alertCount: 0, topAlert: '—' },
  { area: 'Recursos Humanos', areaId: 'rh',           score: 88, weekTrend: 4,   totalTasks: 19, completed: 15, overdue: 0, blocked: 0, inProgress: 4, alertCount: 0, topAlert: '—' },
  { area: 'Comercial',       areaId: 'comercial',     score: 55, weekTrend: -6,  totalTasks: 28, completed: 12, overdue: 4, blocked: 2, inProgress: 10, alertCount: 2, topAlert: 'Score baixo 3 dias' },
  { area: 'Logística',       areaId: 'logistica',     score: 79, weekTrend: 2,   totalTasks: 32, completed: 22, overdue: 1, blocked: 1, inProgress: 8, alertCount: 1, topAlert: '1 urgente parada' },
  { area: 'Importação',      areaId: 'importacao',    score: 83, weekTrend: 3,   totalTasks: 14, completed: 10, overdue: 0, blocked: 0, inProgress: 4, alertCount: 0, topAlert: '—' },
  { area: 'Licitação',       areaId: 'licitacao',     score: 67, weekTrend: -2,  totalTasks: 11, completed: 6,  overdue: 1, blocked: 1, inProgress: 3, alertCount: 1, topAlert: '1 tarefa sem prazo' },
];

// ---------------------------------------------------------------------------
// Mock data — Meu Time
// ---------------------------------------------------------------------------
export interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  inProgress: number;
  overdue: number;
  blocked: number;
}

export const MOCK_TEAM_MEMBERS: TeamMember[] = [
  { id: '1', name: 'Ana Lima',       role: 'Analista Financeiro',  avatar: 'AL', score: 79, weekTrend: 4,  totalTasks: 12, completed: 8,  inProgress: 3, overdue: 1, blocked: 0 },
  { id: '2', name: 'Carlos Mota',    role: 'Assistente Fiscal',    avatar: 'CM', score: 54, weekTrend: -7, totalTasks: 15, completed: 6,  inProgress: 4, overdue: 3, blocked: 2 },
  { id: '3', name: 'Priya Santos',   role: 'Coordenadora RH',     avatar: 'PS', score: 88, weekTrend: 3,  totalTasks: 10, completed: 8,  inProgress: 2, overdue: 0, blocked: 0 },
  { id: '4', name: 'Diego Ferreira', role: 'Analista Contábil',    avatar: 'DF', score: 72, weekTrend: 1,  totalTasks: 9,  completed: 5,  inProgress: 3, overdue: 1, blocked: 0 },
  { id: '5', name: 'Juliana Costa',  role: 'Assistente Administrativo', avatar: 'JC', score: 91, weekTrend: 6, totalTasks: 8, completed: 7, inProgress: 1, overdue: 0, blocked: 0 },
];

// ---------------------------------------------------------------------------
// Mock data — Tarefas
// ---------------------------------------------------------------------------
export interface MockTask {
  id: string;
  title: string;
  area: string;
  responsible: string;
  dueDate: string;
  complexity: TaskComplexity;
  priority: TaskPriority;
  status: TaskStatus;
  origin: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export const MOCK_TASKS: MockTask[] = [
  { id: 't1', title: 'Relatório mensal de fluxo de caixa', area: 'Financeiro', responsible: 'Ana Lima', dueDate: '2026-04-01', complexity: 'MEDIA', priority: 'ALTA', status: 'EM_ANDAMENTO', origin: 'Gestor atribuiu', tags: ['relatório', 'mensal'], createdAt: '2026-03-28T09:00:00', updatedAt: '2026-04-01T10:30:00' },
  { id: 't2', title: 'Revisão política de férias 2026', area: 'Recursos Humanos', responsible: 'Priya Santos', dueDate: '2026-04-05', complexity: 'ESTRATEGICA', priority: 'NORMAL', status: 'AGUARDANDO_APROVACAO', origin: 'Auto-registro', tags: ['política', 'rh'], createdAt: '2026-03-25T14:00:00', updatedAt: '2026-04-01T08:15:00' },
  { id: 't3', title: 'Conciliação bancária março', area: 'Contábil', responsible: 'Diego Ferreira', dueDate: '2026-04-03', complexity: 'SIMPLES', priority: 'NORMAL', status: 'EM_ANDAMENTO', origin: 'Gestor atribuiu', tags: ['conciliação'], createdAt: '2026-03-31T11:00:00', updatedAt: '2026-04-01T09:45:00' },
  { id: 't4', title: 'Apuração ICMS/ISS competência 03/2026', area: 'Fiscal', responsible: 'Carlos Mota', dueDate: '2026-03-30', complexity: 'MEDIA', priority: 'URGENTE', status: 'BLOQUEADA', origin: 'Gestor atribuiu', tags: ['fiscal', 'imposto'], createdAt: '2026-03-20T08:00:00', updatedAt: '2026-04-01T07:30:00' },
  { id: 't5', title: 'Campanha institucional Q2', area: 'Marketing', responsible: 'Lucas Mendes', dueDate: '2026-04-15', complexity: 'ESTRATEGICA', priority: 'ALTA', status: 'ABERTA', origin: 'Auto-registro', tags: ['campanha', 'q2'], createdAt: '2026-03-29T16:00:00', updatedAt: '2026-03-29T16:00:00' },
  { id: 't6', title: 'Onboarding novo analista comercial', area: 'Departamento Pessoal', responsible: 'Juliana Costa', dueDate: '2026-04-02', complexity: 'SIMPLES', priority: 'NORMAL', status: 'CONCLUIDA', origin: 'Gestor atribuiu', tags: ['onboarding'], createdAt: '2026-03-27T10:00:00', updatedAt: '2026-04-01T11:00:00' },
  { id: 't7', title: 'Renegociação contrato fornecedor X', area: 'Comercial', responsible: 'Roberto Alves', dueDate: '2026-04-08', complexity: 'ESTRATEGICA', priority: 'ALTA', status: 'EM_ANDAMENTO', origin: 'Gestor atribuiu', tags: ['contrato', 'fornecedor'], createdAt: '2026-03-26T09:30:00', updatedAt: '2026-04-01T14:20:00' },
  { id: 't8', title: 'Controle de frota — manutenção preventiva', area: 'Logística', responsible: 'Marcos Silva', dueDate: '2026-04-04', complexity: 'MEDIA', priority: 'URGENTE', status: 'EM_ANDAMENTO', origin: 'Auto-registro', tags: ['frota', 'manutenção'], createdAt: '2026-03-30T07:00:00', updatedAt: '2026-04-01T06:45:00' },
  { id: 't9', title: 'Benchmark salarial área de TI', area: 'Recursos Humanos', responsible: 'Priya Santos', dueDate: '', complexity: 'ESTRATEGICA', priority: 'NORMAL', status: 'ABERTA', origin: 'Auto-registro', tags: ['benchmark', 'salário'], createdAt: '2026-03-29T15:00:00', updatedAt: '2026-03-29T15:00:00' },
  { id: 't10', title: 'Processo licitatório Prefeitura Manaus', area: 'Licitação', responsible: 'Fernanda Reis', dueDate: '2026-04-10', complexity: 'ESTRATEGICA', priority: 'ALTA', status: 'EM_ANDAMENTO', origin: 'Gestor atribuiu', tags: ['licitação', 'prefeitura'], createdAt: '2026-03-22T08:00:00', updatedAt: '2026-04-01T13:00:00' },
];

// ---------------------------------------------------------------------------
// Mock data — Reuniões (JapMeeting)
// ---------------------------------------------------------------------------
export interface MockMeeting {
  id: string;
  title: string;
  area: string;
  date: string;
  time: string;
  duration: string;
  participants: string[];
  hasRecording: boolean;
  hasTranscription: boolean;
  hasAta: boolean;
  tasksCreated: number;
  status: 'agendada' | 'em_andamento' | 'concluida' | 'cancelada';
}

export const MOCK_MEETINGS: MockMeeting[] = [
  { id: 'm1', title: 'Kickoff mensal — Financeiro',       area: 'Financeiro',   date: '2026-04-01', time: '09:00', duration: '45min', participants: ['Ana Lima', 'Carlos Mota', 'Helena Martins'], hasRecording: true,  hasTranscription: true,  hasAta: true,  tasksCreated: 4, status: 'concluida' },
  { id: 'm2', title: 'Alinhamento semanal — Comercial',   area: 'Comercial',    date: '2026-04-01', time: '14:00', duration: '30min', participants: ['Roberto Alves', 'Marcos Silva'],             hasRecording: true,  hasTranscription: true,  hasAta: false, tasksCreated: 0, status: 'em_andamento' },
  { id: 'm3', title: 'Revisão de processos — RH',         area: 'Recursos Humanos', date: '2026-04-02', time: '10:00', duration: '1h',  participants: ['Priya Santos', 'Juliana Costa', 'Helena Martins'], hasRecording: false, hasTranscription: false, hasAta: false, tasksCreated: 0, status: 'agendada' },
  { id: 'm4', title: 'Reunião de diretoria — Março',      area: 'Diretoria',    date: '2026-03-28', time: '15:00', duration: '1h30', participants: ['Marcus Martins', 'Helena Martins', 'Dir. Financeiro', 'Dir. Comercial', 'Dir. RH'], hasRecording: true, hasTranscription: true, hasAta: true, tasksCreated: 6, status: 'concluida' },
  { id: 'm5', title: 'Sprint planning — Marketing',       area: 'Marketing',    date: '2026-04-03', time: '11:00', duration: '45min', participants: ['Lucas Mendes', 'Equipe Marketing'],          hasRecording: false, hasTranscription: false, hasAta: false, tasksCreated: 0, status: 'agendada' },
];

// ---------------------------------------------------------------------------
// Mock data — Área de Diretoria
// ---------------------------------------------------------------------------
export type DeliberationStatus = 'pendente' | 'em_votacao' | 'aprovada' | 'rejeitada' | 'em_execucao' | 'concluida';

export const DELIBERATION_STATUS_CONFIG: Record<DeliberationStatus, { label: string; color: string; bg: string; dot: string }> = {
  pendente:    { label: 'Pendente',     color: 'text-neutral-600', bg: 'bg-neutral-50',  dot: 'bg-neutral-400' },
  em_votacao:  { label: 'Em votação',   color: 'text-info-700',    bg: 'bg-info-50',     dot: 'bg-info-500' },
  aprovada:    { label: 'Aprovada',     color: 'text-success-700', bg: 'bg-success-50',  dot: 'bg-success-500' },
  rejeitada:   { label: 'Rejeitada',    color: 'text-error-700',   bg: 'bg-error-50',    dot: 'bg-error-500' },
  em_execucao: { label: 'Em execução',  color: 'text-info-700',    bg: 'bg-info-50',     dot: 'bg-info-500' },
  concluida:   { label: 'Concluída',    color: 'text-success-700', bg: 'bg-success-50',  dot: 'bg-success-500' },
};

export interface MockDeliberation {
  id: string;
  title: string;
  date: string;
  status: DeliberationStatus;
  responsible: string;
  deadline: string;
  votes: { favor: number; contra: number; abstencao: number; total: number };
  description: string;
}

export const MOCK_DELIBERATIONS: MockDeliberation[] = [
  { id: 'd1', title: 'Expansão para Rondônia — nova filial Porto Velho',        date: '2026-03-28', status: 'aprovada',    responsible: 'Dir. Comercial',  deadline: '2026-06-30', votes: { favor: 4, contra: 0, abstencao: 1, total: 5 }, description: 'Abertura de filial em Porto Velho com investimento inicial de R$ 1.2M para atender demanda regional crescente.' },
  { id: 'd2', title: 'Revisão do plano de cargos e salários 2026',              date: '2026-03-28', status: 'em_execucao', responsible: 'Dir. RH',         deadline: '2026-05-15', votes: { favor: 5, contra: 0, abstencao: 0, total: 5 }, description: 'Atualização de faixas salariais e criação de trilha de carreira para áreas operacionais.' },
  { id: 'd3', title: 'Contratação de assessoria jurídica especializada em ICMS', date: '2026-03-28', status: 'em_votacao',  responsible: 'Dir. Financeiro', deadline: '2026-04-15', votes: { favor: 2, contra: 1, abstencao: 0, total: 5 }, description: 'Contratação de escritório para otimização tributária e defesa de autos de infração pendentes.' },
  { id: 'd4', title: 'Implementação de BI unificado (Power BI + JapHub)',        date: '2026-03-14', status: 'concluida',   responsible: 'COO Helena',      deadline: '2026-03-30', votes: { favor: 5, contra: 0, abstencao: 0, total: 5 }, description: 'Dashboard unificado com dados de vendas, financeiro e logística integrados ao JapHub.' },
  { id: 'd5', title: 'Política de home office para áreas administrativas',       date: '2026-03-14', status: 'pendente',    responsible: 'Dir. RH',         deadline: '',           votes: { favor: 0, contra: 0, abstencao: 0, total: 5 }, description: 'Definição de modelo híbrido para áreas que não exigem presença física constante.' },
];

// ---------------------------------------------------------------------------
// Mock data — Alertas
// ---------------------------------------------------------------------------
export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertType = 'overdue' | 'score_low' | 'blocked' | 'no_deadline' | 'approval_pending' | 'score_critical';

export const ALERT_SEVERITY_CONFIG: Record<AlertSeverity, { label: string; color: string; bg: string; border: string; icon: string }> = {
  critical: { label: 'Crítico',     color: 'text-error-700',   bg: 'bg-error-50',   border: 'border-l-error-500',   icon: 'text-error-600' },
  warning:  { label: 'Atenção',     color: 'text-warning-700', bg: 'bg-warning-50', border: 'border-l-warning-500', icon: 'text-warning-600' },
  info:     { label: 'Informativo', color: 'text-info-700',    bg: 'bg-info-50',    border: 'border-l-info-500',    icon: 'text-info-600' },
};

export interface MockAlert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
  person: string;
  area: string;
  timestamp: string;
  status: 'ativo' | 'silenciado' | 'resolvido';
}

export const MOCK_ALERTS: MockAlert[] = [
  { id: 'a1', type: 'score_critical',   severity: 'critical', title: 'Score crítico — Carlos Mota',                 description: 'Score 54 por 3 dias consecutivos. Intervenção do gestor recomendada.', person: 'Carlos Mota',    area: 'Fiscal',     timestamp: '2026-04-01T08:00:00', status: 'ativo' },
  { id: 'a2', type: 'overdue',          severity: 'critical', title: 'Tarefa urgente vencida — Apuração ICMS',       description: 'Venceu em 30/03. Bloqueada há 2 dias sem movimentação.',                person: 'Carlos Mota',    area: 'Fiscal',     timestamp: '2026-03-31T07:00:00', status: 'ativo' },
  { id: 'a3', type: 'score_low',        severity: 'warning',  title: 'Score baixo 3 dias — Marketing',              description: 'Área com score médio 48 nos últimos 3 dias úteis.',                     person: 'Lucas Mendes',   area: 'Marketing',  timestamp: '2026-04-01T06:00:00', status: 'ativo' },
  { id: 'a4', type: 'blocked',          severity: 'warning',  title: 'Tarefa bloqueada há 24h+',                    description: 'Campanha institucional Q2 sem movimentação desde bloqueio.',            person: 'Lucas Mendes',   area: 'Marketing',  timestamp: '2026-03-31T14:00:00', status: 'ativo' },
  { id: 'a5', type: 'no_deadline',      severity: 'warning',  title: 'Tarefa sem prazo definido',                   description: 'Benchmark salarial TI — criada há 3 dias sem prazo.',                   person: 'Priya Santos',   area: 'RH',         timestamp: '2026-03-29T15:00:00', status: 'ativo' },
  { id: 'a6', type: 'approval_pending', severity: 'info',     title: 'Aprovação pendente há 48h',                   description: 'Revisão política de férias aguardando aprovação desde 30/03.',          person: 'Priya Santos',   area: 'RH',         timestamp: '2026-03-30T08:00:00', status: 'ativo' },
  { id: 'a7', type: 'overdue',          severity: 'warning',  title: 'Tarefa vencida — Relatório mensal fluxo caixa', description: 'Vence hoje às 18h. Em andamento, sem conclusão registrada.',          person: 'Ana Lima',       area: 'Financeiro', timestamp: '2026-04-01T12:00:00', status: 'ativo' },
  { id: 'a8', type: 'score_low',        severity: 'warning',  title: 'Score baixo 3 dias — Comercial',              description: 'Área com score médio 55 nos últimos 3 dias úteis.',                     person: 'Roberto Alves',  area: 'Comercial',  timestamp: '2026-04-01T06:00:00', status: 'silenciado' },
];

// ---------------------------------------------------------------------------
// Mock data — Meu Dia
// ---------------------------------------------------------------------------
export interface MyDayTask {
  id: string;
  title: string;
  area: string;
  dueTime: string;
  priority: TaskPriority;
  status: 'em_andamento' | 'aguardando' | 'para_iniciar' | 'concluida';
  hasFlag: boolean;
}

export const MOCK_MY_DAY_TASKS: MyDayTask[] = [
  { id: 'md1', title: 'Relatório mensal fluxo de caixa',          area: 'Financeiro',     dueTime: 'Vence hoje 18h', priority: 'ALTA',    status: 'em_andamento', hasFlag: true },
  { id: 'md2', title: 'Revisão política de férias',                area: 'RH',             dueTime: 'Vence 05/04',    priority: 'NORMAL',  status: 'em_andamento', hasFlag: false },
  { id: 'md3', title: 'Onboarding novo analista — Comercial',      area: 'Depto. Pessoal', dueTime: 'Enviado há 2h',  priority: 'NORMAL',  status: 'aguardando',   hasFlag: false },
  { id: 'md4', title: 'Resposta parecer jurídico contrato Y',      area: 'Financeiro',     dueTime: 'Enviado há 4h',  priority: 'ALTA',    status: 'aguardando',   hasFlag: true },
  { id: 'md5', title: 'Benchmark salarial área de TI',             area: 'RH',             dueTime: '15/04',          priority: 'NORMAL',  status: 'para_iniciar', hasFlag: false },
  { id: 'md6', title: 'Plano GPTW — pesquisa clima organizacional', area: 'RH',            dueTime: 'Sem prazo',      priority: 'NORMAL',  status: 'para_iniciar', hasFlag: true },
  { id: 'md7', title: 'Atualização cadastro fornecedores',         area: 'Administrativo', dueTime: 'Hoje 14h',       priority: 'BAIXA',   status: 'concluida',    hasFlag: false },
];

// ---------------------------------------------------------------------------
// Meeting status config
// ---------------------------------------------------------------------------
export const MEETING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  agendada:     { label: 'Agendada',      color: 'text-info-700',    bg: 'bg-info-50',    dot: 'bg-info-500' },
  em_andamento: { label: 'Em andamento',  color: 'text-warning-700', bg: 'bg-warning-50', dot: 'bg-warning-500' },
  concluida:    { label: 'Concluída',     color: 'text-success-700', bg: 'bg-success-50', dot: 'bg-success-500' },
  cancelada:    { label: 'Cancelada',     color: 'text-neutral-500', bg: 'bg-neutral-50', dot: 'bg-neutral-400' },
};
