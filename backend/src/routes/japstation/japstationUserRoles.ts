/**
 * Perfis de plataforma (`User.role`) que admin/head podem atribuir ao conceder acesso ao JapStation.
 * Valores em inglês/minúsculo para consistência com o banco; UI traduz.
 */
export const JAPSTATION_GRANTABLE_USER_ROLES = [
  'user',
  'manager',
  'pm',
  'tech_lead',
  'scrum_master',
  'developer',
  'designer',
  'qa',
  'analyst',
  'head',
] as const;

export type JapStationGrantableUserRole = (typeof JAPSTATION_GRANTABLE_USER_ROLES)[number];

export const JAPSTATION_GRANTABLE_ROLE_SET = new Set<string>(JAPSTATION_GRANTABLE_USER_ROLES);
