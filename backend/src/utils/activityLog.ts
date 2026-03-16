import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface LogCreationOptions {
  resourceType: string;
  resourceId: string;
  details?: Record<string, unknown>;
}

export interface RequestWithUser {
  user?: { id: string } | undefined;
  ip?: string | undefined;
  get?(name: string): string | undefined;
}

/**
 * Registra no ActivityLog a criação de um recurso (JapFleet: abastecimento, veículo, manutenção, checklist).
 * Não falha a operação principal se o log falhar.
 */
export async function logCreation(
  req: RequestWithUser,
  options: LogCreationOptions,
): Promise<void> {
  const userId = req.user?.id ?? null;
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        action: 'create',
        resourceType: options.resourceType,
        resourceId: options.resourceId,
        ...(options.details != null ? { details: options.details as Prisma.InputJsonValue } : {}),
        ipAddress: req.ip ?? null,
        userAgent: req.get?.('User-Agent') ?? null,
      },
    });
  } catch (err) {
    // Log mas não propaga para não quebrar a criação do recurso
    console.error('ActivityLog create failed:', err);
  }
}
