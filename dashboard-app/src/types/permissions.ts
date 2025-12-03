export enum Permission {
  // Formulários
  VIEW_FORMS = 'view_forms',
  CREATE_FORMS = 'create_forms',
  EDIT_FORMS = 'edit_forms',
  DELETE_FORMS = 'delete_forms',
  PUBLISH_FORMS = 'publish_forms',
  
  // Submissões
  VIEW_SUBMISSIONS = 'view_submissions',
  VIEW_RESPONSES = 'view_responses',
  EDIT_SUBMISSIONS = 'edit_submissions',
  DELETE_SUBMISSIONS = 'delete_submissions',
  APPROVE_SUBMISSIONS = 'approve_submissions',
  REJECT_SUBMISSIONS = 'reject_submissions',
  
  // Relatórios
  VIEW_REPORTS = 'view_reports',
  EXPORT_REPORTS = 'export_reports',
  CREATE_REPORTS = 'create_reports',
  
  // Usuários
  VIEW_USERS = 'view_users',
  CREATE_USERS = 'create_users',
  EDIT_USERS = 'edit_users',
  DELETE_USERS = 'delete_users',
  MANAGE_PERMISSIONS = 'manage_permissions',
  
  // Sistema
  VIEW_SYSTEM_LOGS = 'view_system_logs',
  MANAGE_SETTINGS = 'manage_settings',
  BACKUP_DATA = 'backup_data',
  MANAGE_APPROVALS = 'manage_approvals',
}

// Alias para compatibilidade com strings literais
export type PermissionString = 
  | 'view_forms' | 'create_forms' | 'edit_forms' | 'delete_forms' | 'publish_forms'
  | 'view_submissions' | 'view_responses' | 'edit_submissions' | 'delete_submissions' | 'approve_submissions' | 'reject_submissions'
  | 'view_reports' | 'export_reports' | 'create_reports'
  | 'view_users' | 'create_users' | 'edit_users' | 'delete_users' | 'manage_permissions'
  | 'view_system_logs' | 'manage_settings' | 'backup_data' | 'manage_approvals'

export enum UserRole {
  ADMIN = 'admin',
  USER = 'user'
}

export interface RolePermissions {
  role: UserRole
  permissions: Permission[]
  name: string
  description: string
  color: string
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  [UserRole.ADMIN]: {
    role: UserRole.ADMIN,
    permissions: Object.values(Permission),
    name: 'Administrador',
    description: 'Acesso total ao sistema',
    color: '#dc2626'
  },
  [UserRole.USER]: {
    role: UserRole.USER,
    permissions: [],
    name: 'Usuário',
    description: 'Acesso limitado - permissões configuradas manualmente',
    color: '#6b7280'
  }
}

export interface PermissionContextType {
  userRole: UserRole
  permissions: Permission[]
  hasPermission: (permission: Permission | PermissionString) => boolean
  hasAnyPermission: (permissions: (Permission | PermissionString)[]) => boolean
  hasAllPermissions: (permissions: (Permission | PermissionString)[]) => boolean
}
