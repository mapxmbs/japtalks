import { japApi } from './api';

export type PermissionKey =
  | 'gerencia_plataforma'
  | 'configuracoes'
  | 'criar_projetos'
  | 'visualizar_tudo'
  | 'editar_projeto_designado'
  | 'excluir_itens'
  | 'somente_leitura';

export const JAP_ROLES = ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'ESTAGIARIO', 'SUPORTE', 'VISUALIZADOR'] as const;
export type JapRole = typeof JAP_ROLES[number];

export const PERMISSION_OPTIONS: { id: PermissionKey; label: string }[] = [
  { id: 'gerencia_plataforma', label: 'Gerenciar totalmente a plataforma (configurações, acessos full)' },
  { id: 'configuracoes', label: 'Acessar configurações' },
  { id: 'criar_projetos', label: 'Criar projetos' },
  { id: 'visualizar_tudo', label: 'Visualizar tudo' },
  { id: 'editar_projeto_designado', label: 'Editar itens em projetos designados' },
  { id: 'excluir_itens', label: 'Excluir itens (tarefas, notas, arquivos, etc.)' },
  { id: 'somente_leitura', label: 'Somente leitura' },
];

export const JAP_ROLE_LABELS: Record<JapRole, string> = {
  HEAD: 'Head',
  DIRETORA: 'Diretora',
  DESENVOLVEDOR: 'Desenvolvedor',
  ESTAGIARIO: 'Estagiário',
  SUPORTE: 'Suporte',
  VISUALIZADOR: 'Visualizador',
};

/** Matriz: { role: { permKey: boolean } } */
export type PermissionMatrix = Record<string, Record<PermissionKey, boolean>>;

export interface MyPermissions {
  role: string;
  permissions: Record<PermissionKey, boolean>;
}

export const permissionsService = {
  /** Carrega a matriz completa de permissões por papel */
  getMatrix: () =>
    japApi.get<{ success: boolean; data: PermissionMatrix }>('/permissions'),

  /** Salva as permissões de um papel específico */
  saveRole: (role: string, permissions: Record<PermissionKey, boolean>) =>
    japApi.put<{ success: boolean; message: string }>(`/permissions/${role}`, { permissions }),

  /** Permissões do usuário autenticado */
  getMyPermissions: () =>
    japApi.get<{ success: boolean; data: MyPermissions }>('/permissions/me'),
};
