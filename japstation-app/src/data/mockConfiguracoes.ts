/**
 * Dados fictícios para a página de Configurações (protótipo sem backend).
 */

/** Perfis disponíveis para membros (matriz em Configurações → Permissões) */
export type MemberRoleKey = 'HEAD' | 'DIRETORA' | 'DESENVOLVEDOR' | 'ESTAGIARIO' | 'SUPORTE' | 'VISUALIZADOR';

/**
 * Valor salvo em `users.role` ao conceder acesso pelo JapStation (minúsculas).
 * Mantém correspondência 1:1 com {@link MemberRoleKey}.
 */
export const MEMBER_KEY_TO_USER_ROLE_SLUG: Record<MemberRoleKey, string> = {
  HEAD: 'head',
  DIRETORA: 'diretora',
  DESENVOLVEDOR: 'desenvolvedor',
  ESTAGIARIO: 'estagiario',
  SUPORTE: 'suporte',
  VISUALIZADOR: 'visualizador',
};

export interface MockMember {
  id: string;
  name: string;
  email: string;
  role: MemberRoleKey;
  addedAt: string;
  active?: boolean; // true = ativo, false = desativado
}

/** Chaves das permissões que podem ser marcadas por perfil */
export type PermissionKey =
  | 'gerencia_plataforma'
  | 'configuracoes'
  | 'criar_projetos'
  | 'visualizar_tudo'
  | 'editar_projeto_designado'
  | 'excluir_itens'
  | 'somente_leitura';

export interface PermissionOption {
  id: PermissionKey;
  label: string;
}

export const PERMISSION_OPTIONS: PermissionOption[] = [
  { id: 'gerencia_plataforma', label: 'Gerenciar totalmente a plataforma (configurações, acessos full)' },
  { id: 'configuracoes', label: 'Acessar configurações' },
  { id: 'criar_projetos', label: 'Criar projetos' },
  { id: 'visualizar_tudo', label: 'Visualizar tudo' },
  { id: 'editar_projeto_designado', label: 'Editar itens em projetos designados' },
  { id: 'excluir_itens', label: 'Excluir itens (tarefas, notas, arquivos, etc.)' },
  { id: 'somente_leitura', label: 'Somente leitura' },
];

export interface MockRole {
  id: string;
  key: MemberRoleKey;
  name: string;
  /** Permissões habilitadas (marcadas) para este perfil */
  permissions: PermissionKey[];
}

/** Escopo de aplicação do campo: um projeto, vários ou todos */
export type CustomFieldScope = 'um_projeto' | 'varios' | 'todos';

export interface MockCustomField {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'select' | 'checkbox';
  required: boolean;
  /** Aplicar a um projeto, vários ou todos */
  scope: CustomFieldScope;
  /** IDs dos projetos quando scope é um_projeto ou varios */
  projectIds: string[];
  /** Quem pode ver o campo (perfis) */
  canView: MemberRoleKey[];
  /** Quem pode editar o valor do campo (perfis) */
  canEdit: MemberRoleKey[];
}

export interface MockIntegration {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export const MOCK_MEMBERS: MockMember[] = [
  { id: 'm1', name: 'Você (Admin)', email: 'admin@japura.com.br', role: 'HEAD', addedAt: '2025-01-15T10:00:00Z', active: true },
  { id: 'm2', name: 'Maria Silva', email: 'maria.silva@empresa.com', role: 'DIRETORA', addedAt: '2025-02-01T09:00:00Z', active: true },
  { id: 'm3', name: 'João Santos', email: 'joao.santos@empresa.com', role: 'DESENVOLVEDOR', addedAt: '2025-02-10T14:00:00Z', active: true },
  { id: 'm4', name: 'Ana Costa', email: 'ana.costa@empresa.com', role: 'DESENVOLVEDOR', addedAt: '2025-03-01T11:00:00Z', active: true },
  { id: 'm5', name: 'Pedro Lima', email: 'pedro.lima@empresa.com', role: 'VISUALIZADOR', addedAt: '2025-03-05T08:00:00Z', active: false },
];

/** Valores iniciais das permissões por perfil (marcar, não escrever) */
export { MOCK_ROLES as JAPSTATION_ROLES };
export const MOCK_ROLES: MockRole[] = [
  { id: 'r1', key: 'HEAD', name: 'Head', permissions: ['gerencia_plataforma', 'configuracoes', 'criar_projetos', 'visualizar_tudo', 'editar_projeto_designado', 'excluir_itens', 'somente_leitura'] },
  { id: 'r2', key: 'DIRETORA', name: 'Diretora', permissions: ['criar_projetos', 'visualizar_tudo', 'somente_leitura'] },
  { id: 'r3', key: 'DESENVOLVEDOR', name: 'Desenvolvedor', permissions: ['editar_projeto_designado', 'somente_leitura'] },
  { id: 'r4', key: 'VISUALIZADOR', name: 'Visualizador', permissions: ['somente_leitura'] },
  { id: 'r5', key: 'ESTAGIARIO', name: 'Estagiário', permissions: [] },
  { id: 'r6', key: 'SUPORTE', name: 'Suporte', permissions: [] },
];

/** Ordem do select ao conceder acesso (Configurações → Membros) — mesmos papéis da matriz de permissões. */
const GRANT_ROLE_OPTION_ORDER: MemberRoleKey[] = [
  'HEAD',
  'DIRETORA',
  'DESENVOLVEDOR',
  'ESTAGIARIO',
  'SUPORTE',
  'VISUALIZADOR',
];

export const JAPSTATION_GRANT_ROLE_OPTIONS: { value: string; label: string }[] = GRANT_ROLE_OPTION_ORDER.map(
  (key) => {
    const row = MOCK_ROLES.find((r) => r.key === key);
    if (!row) throw new Error(`MOCK_ROLES deve incluir o papel ${key}`);
    return { value: MEMBER_KEY_TO_USER_ROLE_SLUG[key], label: row.name };
  }
);

/** Rótulos para exibir `User.role` na lista de membros (papéis atuais + legado). */
export const JAPSTATION_PLATFORM_ROLE_LABELS: Record<string, string> = {
  ...Object.fromEntries(JAPSTATION_GRANT_ROLE_OPTIONS.map(({ value, label }) => [value, label])),
  admin: 'Administrador',
  user: 'Membro',
  manager: 'Gerente',
  pm: 'PM / Gestão de projeto',
  tech_lead: 'Tech lead',
  scrum_master: 'Scrum master',
  developer: 'Desenvolvedor',
  designer: 'Designer (UX/UI)',
  qa: 'QA / Qualidade',
  analyst: 'Analista',
};

/** Rótulos para exibir `AppAccess.japRole` (valor uppercase do banco) na lista de membros. */
export const JAPSTATION_JAP_ROLE_LABELS: Record<string, string> = {
  HEAD: 'Head',
  DIRETORA: 'Diretora',
  DESENVOLVEDOR: 'Desenvolvedor',
  ESTAGIARIO: 'Estagiário',
  SUPORTE: 'Suporte',
  VISUALIZADOR: 'Visualizador',
  MEMBRO: 'Membro',
};

export const MOCK_CUSTOM_FIELDS: MockCustomField[] = [
  { id: 'f1', name: 'Prioridade negócio', type: 'select', required: false, scope: 'todos', projectIds: [], canView: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'VISUALIZADOR'], canEdit: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR'] },
  { id: 'f2', name: 'Custo estimado', type: 'number', required: false, scope: 'varios', projectIds: ['mock-p1', 'mock-p2'], canView: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR'], canEdit: ['HEAD', 'DIRETORA'] },
  { id: 'f3', name: 'Data de entrega cliente', type: 'date', required: true, scope: 'um_projeto', projectIds: ['mock-p1'], canView: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'VISUALIZADOR'], canEdit: ['HEAD', 'DIRETORA'] },
  { id: 'f4', name: 'Aprovado por diretoria', type: 'checkbox', required: false, scope: 'todos', projectIds: [], canView: ['HEAD', 'DIRETORA'], canEdit: ['HEAD'] },
];

/** Entrada do log de atividades (quem fez o quê) */
export interface MockActivityLogEntry {
  id: string;
  userId: string;
  userName: string;
  /** Descrição explícita da ação */
  action: string;
  /** Tipo da entidade afetada */
  entityType: 'campo' | 'membro' | 'projeto' | 'tarefa' | 'permissao' | 'integracao';
  entityName: string;
  timestamp: string;
}

export const MOCK_ACTIVITY_LOG: MockActivityLogEntry[] = [
  { id: 'log1', userId: 'm1', userName: 'Você (Admin)', action: 'Criou o campo customizado "Prioridade negócio" e aplicou a todos os projetos.', entityType: 'campo', entityName: 'Prioridade negócio', timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
  { id: 'log2', userId: 'm2', userName: 'Maria Silva', action: 'Marcou a tarefa "Revisar documentação" como concluída no projeto Portal do Cliente.', entityType: 'tarefa', entityName: 'Revisar documentação', timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString() },
  { id: 'log3', userId: 'm1', userName: 'Você (Admin)', action: 'Excluiu o campo customizado "Custo estimado" da configuração global.', entityType: 'campo', entityName: 'Custo estimado', timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
  { id: 'log4', userId: 'm1', userName: 'Você (Admin)', action: 'Adicionou o membro Pedro Lima ao módulo com perfil Visualizador.', entityType: 'membro', entityName: 'Pedro Lima', timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString() },
  { id: 'log5', userId: 'm3', userName: 'João Santos', action: 'Alterou o status do projeto App Mobile V2 para Em andamento.', entityType: 'projeto', entityName: 'App Mobile V2', timestamp: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString() },
];

export const MOCK_INTEGRATIONS: MockIntegration[] = [
  { id: 'i1', name: 'Slack', description: 'Notificações e comandos no Slack', enabled: true },
  { id: 'i2', name: 'Google Calendar', description: 'Sincronizar prazos e reuniões', enabled: false },
  { id: 'i3', name: 'Google Drive', description: 'Anexar e sincronizar arquivos do Drive', enabled: false },
];
