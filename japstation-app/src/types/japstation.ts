/**
 * Tipos TypeScript das entidades JapStation — alinhados ao schema Prisma e API.
 */

// --- Enums como union types ---
export type JapProjectStatus =
  | 'BACKLOG_IDEIAS'
  | 'ANALISE_MAPEAMENTO_DOR'
  | 'ARQUITETURA_SOLUCAO'
  | 'DESIGN_UX_PROTOTIPACAO'
  | 'PLANEJAMENTO_TECNICO'
  | 'DESENVOLVIMENTO'
  | 'AUTOMACOES_INTEGRACOES'
  | 'CODE_REVIEW'
  | 'TESTES'
  | 'DEPLOY'
  | 'MONITORAMENTO_MELHORIAS'
  | 'CONCLUIDO'
  | 'PAUSADO'
  | 'CANCELADO';

export type JapProjectSaude = 'NO_TRILHO' | 'ATENCAO' | 'EM_RISCO';

export type JapMilestoneStatus = 'BLOQUEADO' | 'NAO_INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO';

export type JapTaskStatus =
  | 'NAO_INICIADA'
  | 'EM_ANDAMENTO'
  | 'EM_REVISAO'
  | 'BLOQUEADA'
  | 'CONCLUIDA'
  | 'CANCELADA';

export type JapPrioridade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export type JapVisibilidade = 'TIME' | 'RESTRITO' | 'ADMINS';

export type JapMemberRole = 'ADMIN' | 'GERENTE' | 'MEMBRO' | 'VISUALIZADOR';

export type JapNoteVisibilidade = 'TODOS' | 'TIME_INTERNO' | 'PRIVADO';

// --- User (resumo usado em relações) ---
export interface JapUserRef {
  id: string;
  name: string | null;
  email: string | null;
  picture?: string | null;
}

// --- Projeto (módulo = subprojeto com projetoPaiId) ---
export interface JapProjectModuleRef {
  id: string;
  codigoInterno: string;
  nome: string;
  status: JapProjectStatus;
  saude: JapProjectSaude;
  corCard?: string | null;
  tarefas?: { id: string; status: string }[];
  _count?: { tarefas: number };
  pm?: JapUserRef;
}

export interface JapProject {
  id: string;
  codigoInterno: string;
  nome: string;
  descricaoCurta: string | null;
  descricaoCompleta: string | null;
  status: JapProjectStatus;
  saude: JapProjectSaude;
  prioridade: JapPrioridade;
  visibilidade: JapVisibilidade;
  dataInicio: string | null;
  dataTerminoPlanejada: string | null;
  prazoHard: string | null;
  categoria: string | null;
  tags: string[];
  setores: string[];
  complexidade: string | null;
  ferramentas: string[];
  stakeholders: string[];
  orcamentoLancamento: number | null;
  custoManutencao: number | null;
  objetivo: string | null;
  criteriosSucesso: string[];
  riscos: Record<string, unknown> | null;
  orcamentoEstimado: number | null;
  orcamentoRealizado: number | null;
  clienteInterno: string | null;
  camposCustomizados: Record<string, unknown> | null;
  templateOrigemId: string | null;
  corCard: string | null;
  pmId: string;
  /** true = agrupa linhas de produto (ex.: JapHub); não usa projetoMacroId */
  ehProjetoMacro?: boolean;
  /** Projeto de linha vinculado a um macro (opcional — projetos simples ficam null) */
  projetoMacroId?: string | null;
  projetoMacro?: { id: string; nome: string; codigoInterno: string } | null;
  projetoPaiId?: string | null;
  repositoriosGithub?: { url: string; descricao?: string }[] | null;
  criadoEm: string;
  atualizadoEm: string;
  pm?: JapUserRef;
  projetoPai?: { id: string; nome: string; codigoInterno: string } | null;
  /** API: acesso ao módulo herdado do time/PM do projeto pai (não listado em `membros` deste nó). */
  accessViaParentTeam?: boolean;
  modulos?: JapProjectModuleRef[] | null;
  milestones?: JapMilestone[];
  membros?: JapProjectMember[];
  tarefas?: JapTask[];
}

// --- Milestone ---
export interface JapMilestone {
  id: string;
  nome: string;
  projetoId: string;
  ordem: number;
  paraleloComId: string | null;
  dataInicio: string | null;
  dataFim: string | null;
  status: JapMilestoneStatus;
  criadoEm: string;
  atualizadoEm: string;
  tarefas?: JapTask[];
}

// --- Tarefa ---
export interface JapTaskChecklistItem {
  id?: string;
  label: string;
  done: boolean;
}

export interface JapTask {
  id: string;
  titulo: string;
  descricao: string | null;
  projetoId: string;
  milestoneId: string | null;
  responsavelId: string | null;
  revisadoPorId: string | null;
  especialidadeRequerida: string | null;
  status: JapTaskStatus;
  prioridade: JapPrioridade;
  dataInicio: string | null;
  prazo: string | null;
  estimativaHoras: number | null;
  horasRealizadas: number | null;
  checklist: JapTaskChecklistItem[] | Record<string, unknown> | null;
  camposCustomizados: Record<string, unknown> | null;
  tags: string[];
  taskPaiId: string | null;
  criadoEm: string;
  atualizadoEm: string;
  responsavel?: JapUserRef | null;
  revisadoPor?: JapUserRef | null;
  milestone?: JapMilestone | null;
  subtarefas?: JapTask[];
  colaboradores?: JapTaskCollaborator[];
}

// --- Dependência entre tarefas ---
export interface JapTaskDependency {
  taskId: string;
  dependeDeId: string;
}

// --- Colaborador de tarefa ---
export interface JapTaskCollaborator {
  taskId: string;
  userId: string;
  user?: JapUserRef;
}

// --- Membro do projeto ---
export interface JapProjectMember {
  projetoId: string;
  userId: string;
  role: JapMemberRole;
  /** Funções no projeto (ex.: UX, Frontend), separadas por vírgula quando múltiplas */
  atribuicao?: string | null;
  user?: JapUserRef;
  activeTasks?: number;
}

// --- Comentário ---
export interface JapComment {
  id: string;
  conteudo: string;
  autorId: string;
  projetoId: string | null;
  taskId: string | null;
  parentId: string | null;
  criadoEm: string;
  autor?: JapUserRef;
  replies?: JapComment[];
}

// --- Nota ---
export interface JapNote {
  id: string;
  conteudo: string;
  autorId: string;
  projetoId: string;
  visibilidade: JapNoteVisibilidade;
  criadoEm: string;
  atualizadoEm: string;
  autor?: JapUserRef;
}

// --- Time entry ---
export interface JapTimeEntry {
  id: string;
  taskId: string;
  userId: string;
  inicio: string;
  fim: string | null;
  duracaoMinutos: number | null;
  lancadoManualmente: boolean;
  user?: JapUserRef;
}

// --- Activity log ---
export interface JapActivityLog {
  id: string;
  autorId: string;
  tipoAcao: string;
  refTipo: string;
  refId: string;
  valorAnterior: Record<string, unknown> | null;
  valorNovo: Record<string, unknown> | null;
  projetoId: string | null;
  criadoEm: string;
  autor?: JapUserRef;
}

// --- Notificação ---
export interface JapNotification {
  id: string;
  userId: string;
  tipo: string;
  conteudo: string;
  referenciaId: string | null;
  referenciaTipo: string | null;
  lida: boolean;
  projetoId: string | null;
  criadoEm: string;
}

// --- Share link ---
export interface JapShareLink {
  id: string;
  token: string;
  tipo: string;
  refId: string;
  expiresAt: string;
  criadoEm: string;
}
