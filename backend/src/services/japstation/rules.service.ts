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
 * Valida transição de status da tarefa e aplica regras de negócio.
 * - NAO_INICIADA → EM_ANDAMENTO: exige responsavelId definido
 * - EM_ANDAMENTO → EM_REVISAO: exige revisadoPorId + checklist todo marcado + subtarefas concluídas
 * - EM_REVISAO → CONCLUIDA: userId deve ser igual a revisadoPorId
 * - Qualquer → CONCLUIDA direto: proibido (422)
 * Retorna { allowed: true } ou lança JapStationRulesError.
 */
export async function validateStatusTransition(
  taskId: string,
  novoStatus: JapTaskStatus,
  userId: string
): Promise<{ allowed: true }> {
  const task = await prisma.japTask.findUnique({
    where: { id: taskId },
    include: {
      subtarefas: true,
      dependencias: true,
    },
  });
  if (!task) {
    throw new JapStationRulesError('Tarefa não encontrada', 'TASK_NOT_FOUND', 404);
  }

  const current = task.status;

  if (novoStatus === current) {
    return { allowed: true };
  }

  // Proibido ir para CONCLUIDA sem passar por EM_REVISAO (exceto se já estiver em EM_REVISAO)
  if (novoStatus === 'CONCLUIDA' && current !== 'EM_REVISAO') {
    throw new JapStationRulesError(
      'Não é permitido concluir a tarefa diretamente. Avance para Em Revisão antes.',
      'INVALID_DIRECT_COMPLETION',
      422
    );
  }

  if (current === 'NAO_INICIADA' && novoStatus === 'EM_ANDAMENTO') {
    if (!task.responsavelId) {
      throw new JapStationRulesError(
        'É necessário definir um responsável antes de iniciar a tarefa.',
        'RESPONSAVEL_REQUIRED',
        422
      );
    }
    return { allowed: true };
  }

  if (current === 'EM_ANDAMENTO' && novoStatus === 'EM_REVISAO') {
    if (!task.revisadoPorId) {
      throw new JapStationRulesError(
        'É necessário definir quem fará a revisão antes de enviar para Em Revisão.',
        'REVISADO_POR_REQUIRED',
        422
      );
    }
    const checklist = (task.checklist as Array<{ done?: boolean }>) ?? [];
    const allChecklistDone = checklist.length === 0 || checklist.every((item) => item.done === true);
    if (!allChecklistDone) {
      throw new JapStationRulesError(
        'Todos os itens do checklist devem estar marcados antes de enviar para Em Revisão.',
        'CHECKLIST_INCOMPLETE',
        422
      );
    }
    const pendingSubtasks = task.subtarefas.filter((s) => s.status !== 'CONCLUIDA');
    if (pendingSubtasks.length > 0) {
      throw new JapStationRulesError(
        'Todas as subtarefas devem estar concluídas antes de enviar para Em Revisão.',
        'SUBTASKS_PENDING',
        422,
        { pendingCount: pendingSubtasks.length }
      );
    }
    return { allowed: true };
  }

  if (current === 'EM_REVISAO' && novoStatus === 'CONCLUIDA') {
    if (task.revisadoPorId !== userId) {
      throw new JapStationRulesError(
        'Apenas o revisor designado pode marcar a tarefa como concluída.',
        'ONLY_REVIEWER_CAN_COMPLETE',
        403
      );
    }
    return { allowed: true };
  }

  // Outras transições (ex.: EM_ANDAMENTO → BLOQUEADA, etc.) permitidas por enquanto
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
