import { prisma } from '../../lib/prisma';
import type { AuthorizationContext, AuthorizeResult } from './types';
import { logPermissionDecision } from './audit';
import { hasLegacyFallback, resolveLegacyVehiclePermission } from './legacyVehicleAdapter';

/** Prisma client com modelos do sistema de permissões */
const db = prisma as typeof prisma & {
  permissionGroupMembership: { findMany: (args: { where: { userId: string }; select: { groupId: true } }) => Promise<{ groupId: string }[]> };
  permissionGrant: { findMany: (args: { where: Record<string, unknown> }) => Promise<Array<{ effect: string; principalType: string; scope: string; scopeId: string | null }>> };
};

const ADMIN_ROLE = 'admin';
const SUPERADMIN_ROLE = 'superadmin';

/** Verifica se o escopo do grant aplica-se ao contexto */
function scopeMatches(scope: string, scopeId: string | null, context: AuthorizationContext): boolean {
  if (scope === 'GLOBAL') return true;
  if (scope === 'DEPARTMENT' && scopeId && context.departmentId) return context.departmentId === scopeId;
  if (scope === 'RESOURCE' && scopeId && context.resourceId) return context.resourceId === scopeId;
  return false;
}

/**
 * Carrega IDs dos grupos do usuário (com cache por request opcional).
 * Retorna [] se a tabela ainda não existir no banco (migrations pendentes).
 */
async function loadUserGroupIds(userId: string): Promise<string[]> {
  try {
    const memberships = await db.permissionGroupMembership.findMany({
      where: { userId },
      select: { groupId: true },
    });
    return memberships.map((m) => m.groupId);
  } catch {
    return [];
  }
}

/**
 * Resolve se o usuário tem permissão para a chave dada.
 * Precedência (misto): 1) Superadmin allow, 2) DENY vence, 3) ALLOW usuário, 4) ALLOW grupo, 5) default deny.
 */
export async function authorize(
  permissionKey: string,
  context: AuthorizationContext,
  options?: { audit?: boolean }
): Promise<AuthorizeResult> {
  const audit = options?.audit !== false;

  // 1) Papéis privilegiados podem forçar allow (override explícito)
  if (context.role === ADMIN_ROLE || context.role === SUPERADMIN_ROLE) {
    if (audit) logPermissionDecision(context.userId, permissionKey, true, 'role_override');
    return { allowed: true, reason: 'role_override', permissionKey };
  }

  const groupIds = context.groupIds ?? (await loadUserGroupIds(context.userId));

  // Carregar todos os grants aplicáveis (usuário + grupos), filtrando por escopo
  // Envolto em try/catch pois a tabela permissionGrant pode não existir ainda (migrations pendentes)
  let userGrants: Array<{ effect: string; principalType: string; scope: string; scopeId: string | null }> = [];
  let groupGrants: Array<{ effect: string; principalType: string; scope: string; scopeId: string | null }> = [];
  try {
    [userGrants, groupGrants] = await Promise.all([
      db.permissionGrant.findMany({
        where: {
          principalType: 'USER',
          userId: context.userId,
          permissionKey,
        },
      }),
      groupIds.length > 0
        ? db.permissionGrant.findMany({
            where: {
              principalType: 'GROUP',
              groupId: { in: groupIds },
              permissionKey,
            },
          })
        : Promise.resolve([]),
    ]);
  } catch {
    // Tabela não existe ainda — sem grants explícitos, continua para fallback legado
  }

  const allGrants = [...userGrants, ...groupGrants].filter((g) =>
    scopeMatches(g.scope, g.scopeId, context)
  );

  const denies = allGrants.filter((g) => g.effect === 'DENY');
  const allowsUser = allGrants.filter((g) => g.principalType === 'USER' && g.effect === 'ALLOW');
  const allowsGroup = allGrants.filter((g) => g.principalType === 'GROUP' && g.effect === 'ALLOW');

  // 2) DENY explícito vence (segurança)
  if (denies.length > 0) {
    if (audit) logPermissionDecision(context.userId, permissionKey, false, 'deny_explicit');
    return { allowed: false, reason: 'deny_explicit', permissionKey };
  }

  // 3) ALLOW explícito por usuário
  if (allowsUser.length > 0) {
    if (audit) logPermissionDecision(context.userId, permissionKey, true, 'allow_user');
    return { allowed: true, reason: 'allow_user', permissionKey };
  }

  // 4) ALLOW por grupo
  if (allowsGroup.length > 0) {
    if (audit) logPermissionDecision(context.userId, permissionKey, true, 'allow_group');
    return { allowed: true, reason: 'allow_group', permissionKey };
  }

  // 5) Fallback legado (VehicleModulePermission) para keys vehicle.*
  if (hasLegacyFallback(permissionKey)) {
    const legacyAllowed = await resolveLegacyVehiclePermission(context.userId, permissionKey);
    if (audit) logPermissionDecision(context.userId, permissionKey, legacyAllowed, 'legacy_fallback');
    return { allowed: legacyAllowed, reason: 'legacy_fallback', permissionKey };
  }

  // 6) Default deny
  if (audit) logPermissionDecision(context.userId, permissionKey, false, 'default_deny');
  return { allowed: false, reason: 'default_deny', permissionKey };
}

/**
 * Autoriza ou lança erro (para uso em serviços).
 * Retorna void em sucesso.
 */
export async function authorizeOrThrow(
  permissionKey: string,
  context: AuthorizationContext
): Promise<void> {
  const result = await authorize(permissionKey, context);
  if (!result.allowed) {
    const err = new Error(`Acesso negado: falta permissão ${permissionKey}`);
    (err as any).code = 'FORBIDDEN';
    (err as any).permissionKey = permissionKey;
    throw err;
  }
}

/**
 * Carrega contexto enriquecido do usuário (grupos) para uso em authorize.
 * Para papéis privilegiados (admin/superadmin) evita consulta desnecessária
 * ao banco, pois authorize() retorna allow imediatamente para esses papéis.
 */
export async function loadAuthorizationContext(
  userId: string,
  role: string,
  departmentId?: string | null
): Promise<AuthorizationContext> {
  const isPrivileged = role === ADMIN_ROLE || role === SUPERADMIN_ROLE;
  const groupIds = isPrivileged ? [] : await loadUserGroupIds(userId);
  return {
    userId,
    role,
    groupIds,
    departmentId: departmentId ?? null,
  };
}
