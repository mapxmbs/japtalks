/**
 * Constantes de papéis, permissões e tipos do JapStation.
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

/** Valores iniciais das permissões por perfil */
export const JAPSTATION_ROLES: MockRole[] = [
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
    const row = JAPSTATION_ROLES.find((r) => r.key === key);
    if (!row) throw new Error(`JAPSTATION_ROLES deve incluir o papel ${key}`);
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

/** Entrada do log de atividades (quem fez o quê) */
export interface MockActivityLogEntry {
  id: string;
  userId: string;
  userName: string;
  action: string;
  entityType: 'campo' | 'membro' | 'projeto' | 'tarefa' | 'permissao' | 'integracao';
  entityName: string;
  timestamp: string;
}
