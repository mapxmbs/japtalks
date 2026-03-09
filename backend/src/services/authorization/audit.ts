import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface AuditEntry {
  userId: string | null;
  action: string;
  permissionKey?: string | null;
  principalType?: string | null;
  principalId?: string | null;
  effect?: string | null;
  resourceType?: string | null;
  resourceId?: string | null;
  details?: Record<string, unknown> | null;
}

/** Prisma client com modelos do sistema de permissões (gerados por migrate/generate) */
const db = prisma as typeof prisma & {
  permissionAuditLog: { create: (args: { data: Record<string, unknown> }) => Promise<unknown> };
};

export async function logPermissionAudit(entry: AuditEntry): Promise<void> {
  try {
    await db.permissionAuditLog.create({
      data: {
        userId: entry.userId ?? undefined,
        action: entry.action,
        permissionKey: entry.permissionKey ?? undefined,
        principalType: entry.principalType ?? undefined,
        principalId: entry.principalId ?? undefined,
        effect: entry.effect ?? undefined,
        resourceType: entry.resourceType ?? undefined,
        resourceId: entry.resourceId ?? undefined,
        details: entry.details ?? undefined,
      },
    });
  } catch (err) {
    logger.warn('[Authorization] Falha ao gravar audit log:', err);
  }
}

export function logPermissionDecision(
  userId: string,
  permissionKey: string,
  allowed: boolean,
  reason?: string
): void {
  logPermissionAudit({
    userId,
    action: 'decision',
    permissionKey,
    details: { allowed, reason } as Record<string, unknown>,
  }).catch(() => {});
}
