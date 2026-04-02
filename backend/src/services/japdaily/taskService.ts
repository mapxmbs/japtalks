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
  payload?: { conclusionText?: string; blockReason?: string },
) {
  const task = await prisma.dailyTask.findUnique({ where: { id: taskId } });
  if (!task) throw new DailyTaskServiceError('Tarefa não encontrada.', 'NOT_FOUND', 404);

  validateStatusTransition(task.status, toStatus);

  if (toStatus === 'CONCLUIDA') {
    const text = payload?.conclusionText?.trim();
    if (!text || text.length < 20) {
      throw new DailyTaskServiceError(
        'Conclusão obrigatória (mínimo 20 caracteres).',
        'CONCLUSION_REQUIRED',
      );
    }
  }

  if (toStatus === 'BLOQUEADA') {
    const text = payload?.blockReason?.trim();
    if (!text || text.length < 30) {
      throw new DailyTaskServiceError(
        'Motivo do bloqueio obrigatório (mínimo 30 caracteres).',
        'BLOCK_REASON_REQUIRED',
      );
    }
  }

  const completedAt = toStatus === 'CONCLUIDA' ? new Date() : task.completedAt;
  const data: Record<string, unknown> = { status: toStatus, completedAt, updatedAt: new Date() };
  if (toStatus === 'CONCLUIDA') data['conclusionText'] = payload!.conclusionText!.trim();
  if (toStatus === 'BLOQUEADA') data['blockReason'] = payload!.blockReason!.trim();

  const [updated] = await prisma.$transaction([
    prisma.dailyTask.update({ where: { id: taskId }, data }),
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
