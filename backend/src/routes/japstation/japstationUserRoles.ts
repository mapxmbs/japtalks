/**
 * Perfis (`User.role`) permitidos ao conceder acesso ao JapStation via POST /team/access.
 * Deve coincidir com os slugs em `MEMBER_KEY_TO_USER_ROLE_SLUG` no front
 * (`japstation-app/src/data/mockConfiguracoes.ts` — papéis da matriz Permissões).
 */
export const JAPSTATION_GRANTABLE_USER_ROLES = [
  'head',
  'diretora',
  'desenvolvedor',
  'estagiario',
  'suporte',
  'visualizador',
] as const;

export type JapStationGrantableUserRole = (typeof JAPSTATION_GRANTABLE_USER_ROLES)[number];

export const JAPSTATION_GRANTABLE_ROLE_SET = new Set<string>(JAPSTATION_GRANTABLE_USER_ROLES);
