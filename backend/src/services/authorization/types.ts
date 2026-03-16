/**
 * Tipos do módulo central de autorização (RBAC + ACL).
 * Permissões por key (ex: vehicle.maintenance.view), com precedência mista.
 */

export type GrantEffect = 'ALLOW' | 'DENY';
export type GrantPrincipalType = 'USER' | 'GROUP';
export type GrantScope = 'GLOBAL' | 'DEPARTMENT' | 'RESOURCE';

export interface AuthorizationContext {
  userId: string;
  role: string;
  /** IDs dos grupos do usuário (carregados pelo resolver) */
  groupIds?: string[];
  /** Departamento do usuário, se existir (para escopo DEPARTMENT) */
  departmentId?: string | null;
  /** Recurso opcional para escopo RESOURCE */
  resourceId?: string | null;
}

export interface AuthorizeResult {
  allowed: boolean;
  reason?: 'role_override' | 'allow_user' | 'allow_group' | 'deny_explicit' | 'default_deny' | 'legacy_fallback';
  /** Chave da permissão que foi avaliada */
  permissionKey: string;
}

export interface ScopeMatchInput {
  scope: string;
  scopeId: string | null;
  context: AuthorizationContext;
}
