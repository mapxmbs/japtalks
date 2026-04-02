import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import type { DailyTaskStatus } from '@prisma/client';

const VALID_TRANSITIONS: Record<DailyTaskStatus, DailyTaskStatus[]> = {
  ABERTA: ['EM_ANDAMENTO', 'CANCELADA'],
  EM_ANDAMENTO: ['BLOQUEADA', 'AGUARDANDO_APROVACAO', 'CONCLUIDA', 'CANCELADA'],
  BLOQUEADA: ['EM_ANDAMENTO', 'CANCELADA'],
  AGUARDANDO_APROVACAO: ['APROVADA', 'DEVOLVIDA', 'CANCELADA'],
  APROVADA: ['EM_ANDAMENTO', 'CONCLUIDA'],
  DEVOLVIDA: ['EM_ANDAMENTO', 'CANCELADA'],
  CONCLUIDA: [],
  CANCELADA: [],
};

export class DailyTaskServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 400,
  ) {
    super(message);
    this.name = 'DailyTaskServiceError';
  }
}

export function validateStatusTransition(from: DailyTaskStatus, to: DailyTaskStatus): void {
  const allowed = VALID_TRANSITIONS[from];
  if (!allowed || !allowed.includes(to)) {
    throw new DailyTaskServiceError(
      `Transição de ${from} para ${to} não é permitida.`,
      'INVALID_TRANSITION',
    );
  }
}

export async function transitionTaskStatus(
  taskId: string,
  toStatus: DailyTaskStatus,
  changedById: string,
) {
  const task = await prisma.dailyTask.findUnique({ where: { id: taskId } });
  if (!task) throw new DailyTaskServiceError('Tarefa não encontrada.', 'NOT_FOUND', 404);

  validateStatusTransition(task.status, toStatus);

  const completedAt = toStatus === 'CONCLUIDA' ? new Date() : task.completedAt;

  const [updated] = await prisma.$transaction([
    prisma.dailyTask.update({
      where: { id: taskId },
      data: { status: toStatus, completedAt, updatedAt: new Date() },
    }),
    prisma.dailyTaskHistory.create({
      data: {
        taskId,
        fromStatus: task.status,
        toStatus,
        changedById,
      },
    }),
  ]);

  logger.info(`DailyTask ${taskId}: ${task.status} → ${toStatus} by ${changedById}`);
  return updated;
}
