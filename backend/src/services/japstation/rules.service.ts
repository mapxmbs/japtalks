import { prisma } from '../../lib/prisma';
import type { JapTaskStatus } from '@prisma/client';

export class JapStationRulesError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 422,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'JapStationRulesError';
  }
}

/**
 * Valida transição de status da tarefa.
 * Regras flexíveis: qualquer transição é permitida, apenas verifica existência da tarefa.
 * Validações de checklist/subtarefas/revisor são informativas (não bloqueiam).
 */
export async function validateStatusTransition(
  taskId: string,
  novoStatus: JapTaskStatus,
  _userId: string
): Promise<{ allowed: true }> {
  const task = await prisma.japTask.findUnique({
    where: { id: taskId },
    select: { id: true, status: true },
  });
  if (!task) {
    throw new JapStationRulesError('Tarefa não encontrada', 'TASK_NOT_FOUND', 404);
  }
  return { allowed: true };
}

/**
 * Valida progressão de milestone: o anterior (ordem - 1) deve estar CONCLUIDO.
 * Exceção: se paraleloComId estiver definido, valida apenas o par.
 */
export async function validateMilestoneProgression(milestoneId: string): Promise<void> {
  const milestone = await prisma.japMilestone.findUnique({
    where: { id: milestoneId },
    include: {
      projeto: {
        include: {
          milestones: { orderBy: { ordem: 'asc' } },
        },
      },
    },
  });
  if (!milestone) {
    throw new JapStationRulesError('Marco não encontrado', 'MILESTONE_NOT_FOUND', 404);
  }

  if (milestone.paraleloComId) {
    const par = await prisma.japMilestone.findUnique({
      where: { id: milestone.paraleloComId },
    });
    if (!par) return;
    if (par.status !== 'CONCLUIDO') {
      throw new JapStationRulesError(
        `O marco paralelo "${par.nome}" ainda não foi concluído.`,
        'PARALLEL_MILESTONE_BLOCKING',
        422,
        { milestoneName: par.nome, milestoneId: par.id }
      );
    }
    return;
  }

  const previous = milestone.projeto.milestones.find((m) => m.ordem === milestone.ordem - 1);
  if (!previous) return;
  if (previous.status !== 'CONCLUIDO') {
    throw new JapStationRulesError(
      `O marco anterior "${previous.nome}" deve estar concluído antes de alterar este marco.`,
      'PREVIOUS_MILESTONE_BLOCKING',
      422,
      { milestoneName: previous.nome, milestoneId: previous.id }
    );
  }
}

/**
 * Verifica se todos os milestones do projeto estão CONCLUIDOS.
 * Retorna { complete: true } ou { complete: false, pendingMilestones: [...] }.
 */
export async function validateProjectCompletion(projetoId: string): Promise<
  | { complete: true }
  | { complete: false; pendingMilestones: Array<{ id: string; nome: string; ordem: number }> }
> {
  const milestones = await prisma.japMilestone.findMany({
    where: { projetoId },
    orderBy: { ordem: 'asc' },
  });
  const pending = milestones.filter((m) => m.status !== 'CONCLUIDO').map((m) => ({ id: m.id, nome: m.nome, ordem: m.ordem }));
  if (pending.length === 0) {
    return { complete: true };
  }
  return { complete: false, pendingMilestones: pending };
}
