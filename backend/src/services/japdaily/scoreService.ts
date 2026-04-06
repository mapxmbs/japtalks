import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

/**
 * Score baseado em cumprimento de prazos.
 * Parte de 100 e só reduz quando há tarefas atrasadas.
 * Sem tarefas ou sem atrasos = 100.
 */

function calculateDeadlineScore(tasks: Array<{ status: string; dueDate: Date | null; completedAt: Date | null }>): number {
  const withDeadline = tasks.filter(t => t.dueDate && !['CANCELADA'].includes(t.status));
  if (withDeadline.length === 0) return 100;

  const now = new Date();

  const overdue = withDeadline.filter(t => {
    if (t.status === 'CONCLUIDA' && t.completedAt && t.dueDate) return t.completedAt > t.dueDate;
    if (t.dueDate && t.dueDate < now && t.status !== 'CONCLUIDA') return true;
    return false;
  }).length;

  if (overdue === 0) return 100;

  const overdueRate = overdue / withDeadline.length;
  return Math.max(0, Math.round((1 - overdueRate) * 100));
}

export async function calculateUserScore(userId: string, areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({
    where: { assignedToId: userId, areaId },
  });

  if (tasks.length === 0) return 100;

  return calculateDeadlineScore(tasks);
}

export async function calculateAreaScore(areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({ where: { areaId } });
  if (tasks.length === 0) return 100;

  return calculateDeadlineScore(tasks);
}

export async function recalculateAllScores(): Promise<void> {
  const areas = await prisma.dailyArea.findMany({ where: { isActive: true } });
  const today = new Date();
  today.setHours(0, 0, 0, 0);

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

      const weekScores = await prisma.dailyScore.findMany({
        where: { userId: row.assignedToId, areaId: area.id, date: { gte: lastWeek, lte: today } },
        orderBy: { date: 'asc' },
      });

      const weekTrend = weekScores.length > 0 ? score - Number(weekScores[0]!.score) : 0;

      await prisma.dailyScore.upsert({
        where: { userId_areaId_date: { userId: row.assignedToId, areaId: area.id, date: today } },
        update: { score, weekTrend },
        create: { userId: row.assignedToId, areaId: area.id, date: today, score, weekTrend },
      });
    }
  }

  logger.info('DailyScore: recalculateAllScores completed (deadline-based formula)');
}
