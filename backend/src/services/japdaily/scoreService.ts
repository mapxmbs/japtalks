import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

const COMPLEXITY_MULTIPLIER: Record<string, number> = {
  SIMPLES: 0.9,
  MEDIA: 1.0,
  ESTRATEGICA: 1.15,
};

/**
 * Componente A — Execução no Prazo (50 pontos)
 * Mede % de tarefas concluídas dentro do prazo vs. total de tarefas com prazo.
 */
function componentExecution(tasks: Array<{ status: string; dueDate: Date | null; completedAt: Date | null }>): number {
  const withDeadline = tasks.filter(t => t.dueDate && !['CANCELADA'].includes(t.status));
  if (withDeadline.length === 0) return 0;

  const onTime = withDeadline.filter(t => {
    if (t.status !== 'CONCLUIDA') return false;
    if (!t.completedAt || !t.dueDate) return false;
    return t.completedAt <= t.dueDate;
  }).length;

  const overdue = withDeadline.filter(t => {
    if (t.status === 'CONCLUIDA' && t.completedAt && t.dueDate) return t.completedAt > t.dueDate;
    if (t.dueDate && t.dueDate < new Date() && t.status !== 'CONCLUIDA') return true;
    return false;
  }).length;

  const rate = withDeadline.length > 0 ? (onTime / withDeadline.length) : 0;
  const penalty = withDeadline.length > 0 ? (overdue / withDeadline.length) * 0.3 : 0;

  return Math.max(0, Math.round((rate - penalty) * 50));
}

/**
 * Componente B — Velocidade de Entrega (30 pontos)
 * Relação entre tarefas em andamento/concluídas vs. paradas/bloqueadas.
 */
function componentVelocity(tasks: Array<{ status: string }>): number {
  const active = tasks.filter(t => !['CANCELADA'].includes(t.status));
  if (active.length === 0) return 0;

  const moving = active.filter(t => ['EM_ANDAMENTO', 'CONCLUIDA', 'AGUARDANDO_APROVACAO', 'APROVADA'].includes(t.status)).length;
  const stuck = active.filter(t => ['BLOQUEADA', 'DEVOLVIDA'].includes(t.status)).length;
  const pending = active.filter(t => t.status === 'ABERTA').length;

  const movingRate = moving / active.length;
  const stuckPenalty = (stuck / active.length) * 0.5;
  const pendingPenalty = (pending / active.length) * 0.2;

  return Math.max(0, Math.round((movingRate - stuckPenalty - pendingPenalty) * 30));
}

/**
 * Componente C — Qualidade / Ausência de Retrabalho (20 pontos)
 * Tarefas devolvidas ou reabertas reduzem a pontuação.
 */
async function componentQuality(userId: string, areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({
    where: { assignedToId: userId, areaId, status: { not: 'CANCELADA' } },
    select: { id: true },
  });
  if (tasks.length === 0) return 0;

  const taskIds = tasks.map(t => t.id);
  const reworkEvents = await prisma.dailyTaskHistory.count({
    where: {
      taskId: { in: taskIds },
      toStatus: { in: ['DEVOLVIDA', 'EM_ANDAMENTO'] },
      fromStatus: { in: ['AGUARDANDO_APROVACAO', 'APROVADA', 'DEVOLVIDA'] },
    },
  });

  const reworkRate = Math.min(reworkEvents / tasks.length, 1);
  return Math.max(0, Math.round((1 - reworkRate) * 20));
}

export async function calculateUserScore(userId: string, areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({
    where: { assignedToId: userId, areaId },
  });

  if (tasks.length === 0) return 0;

  const a = componentExecution(tasks);
  const b = componentVelocity(tasks);
  const c = await componentQuality(userId, areaId);

  const rawScore = a + b + c;

  const complexities = tasks.filter(t => !['CANCELADA'].includes(t.status)).map(t => t.complexity);
  const avgMultiplier = complexities.length > 0
    ? complexities.reduce((sum, cx) => sum + (COMPLEXITY_MULTIPLIER[cx ?? ''] ?? 1), 0) / complexities.length
    : 1;

  return Math.min(100, Math.max(0, Math.round(rawScore * avgMultiplier)));
}

export async function calculateAreaScore(areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({ where: { areaId } });
  if (tasks.length === 0) return 0;

  const a = componentExecution(tasks);
  const b = componentVelocity(tasks);

  const reworkCount = await prisma.dailyTaskHistory.count({
    where: {
      task: { areaId },
      toStatus: 'DEVOLVIDA',
    },
  });
  const reworkRate = Math.min(reworkCount / tasks.length, 1);
  const c = Math.max(0, Math.round((1 - reworkRate) * 20));

  return Math.min(100, Math.max(0, a + b + c));
}

export async function recalculateAllScores(): Promise<void> {
  const areas = await prisma.dailyArea.findMany({ where: { isActive: true } });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isFriday = today.getDay() === 5;

  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 7);

  for (const area of areas) {
    const assignees = await prisma.dailyTask.findMany({
      where: { areaId: area.id, assignedToId: { not: null } },
      select: { assignedToId: true },
      distinct: ['assignedToId'],
    });

    for (const row of assignees) {
      if (!row.assignedToId) continue;
      const score = await calculateUserScore(row.assignedToId, area.id);

      // Score semanal: média ponderada, sexta-feira peso 1.5x
      const weekScores = await prisma.dailyScore.findMany({
        where: { userId: row.assignedToId, areaId: area.id, date: { gte: lastWeek, lte: today } },
        orderBy: { date: 'asc' },
      });

      let weightedSum = 0;
      let weightTotal = 0;
      for (const ws of weekScores) {
        const d = new Date(ws.date);
        const weight = d.getDay() === 5 ? 1.5 : 1;
        weightedSum += Number(ws.score) * weight;
        weightTotal += weight;
      }
      const currentWeight = isFriday ? 1.5 : 1;
      weightedSum += score * currentWeight;
      weightTotal += currentWeight;

      const weekTrend = weekScores.length > 0 ? score - Number(weekScores[0]!.score) : 0;

      await prisma.dailyScore.upsert({
        where: { userId_areaId_date: { userId: row.assignedToId, areaId: area.id, date: today } },
        update: { score, weekTrend },
        create: { userId: row.assignedToId, areaId: area.id, date: today, score, weekTrend },
      });
    }
  }

  logger.info('DailyScore: recalculateAllScores completed (3-component formula)');
}
