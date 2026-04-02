import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

const PRIORITY_WEIGHT: Record<string, number> = {
  BAIXA: 0.5,
  NORMAL: 1,
  ALTA: 1.5,
  URGENTE: 2,
};

const COMPLEXITY_WEIGHT: Record<string, number> = {
  SIMPLES: 0.8,
  MEDIA: 1,
  ESTRATEGICA: 1.5,
};

export async function calculateUserScore(userId: string, areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({
    where: { assignedToId: userId, areaId },
  });

  if (tasks.length === 0) return 100;

  const now = new Date();
  let totalWeight = 0;
  let earnedWeight = 0;

  for (const t of tasks) {
    const pw = PRIORITY_WEIGHT[t.priority] ?? 1;
    const cw = COMPLEXITY_WEIGHT[t.complexity] ?? 1;
    const w = pw * cw;
    totalWeight += w;

    if (t.status === 'CONCLUIDA') {
      const onTime = !t.dueDate || (t.completedAt && t.completedAt <= t.dueDate);
      earnedWeight += onTime ? w : w * 0.7;
    } else if (t.status === 'CANCELADA') {
      totalWeight -= w;
    } else if (t.status === 'BLOQUEADA') {
      earnedWeight += w * 0.1;
    } else if (t.dueDate && t.dueDate < now) {
      earnedWeight += 0;
    } else if (t.status === 'EM_ANDAMENTO') {
      earnedWeight += w * 0.4;
    } else {
      earnedWeight += w * 0.2;
    }
  }

  if (totalWeight === 0) return 100;
  return Math.min(100, Math.max(0, Math.round((earnedWeight / totalWeight) * 100)));
}

export async function calculateAreaScore(areaId: string): Promise<number> {
  const tasks = await prisma.dailyTask.findMany({ where: { areaId } });
  if (tasks.length === 0) return 100;

  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
  const overdue = tasks.filter(t => t.dueDate && t.dueDate < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
  const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;

  const completionRate = completed / total;
  const overdueRate = overdue / total;
  const blockedRate = blocked / total;

  return Math.min(100, Math.max(0, Math.round(
    completionRate * 70 + (1 - overdueRate) * 20 + (1 - blockedRate) * 10,
  )));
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

      const lastWeekScore = await prisma.dailyScore.findFirst({
        where: { userId: row.assignedToId, areaId: area.id, date: { gte: lastWeek, lt: today } },
        orderBy: { date: 'desc' },
      });
      const weekTrend = lastWeekScore ? score - lastWeekScore.score : 0;

      await prisma.dailyScore.upsert({
        where: { userId_areaId_date: { userId: row.assignedToId, areaId: area.id, date: today } },
        update: { score, weekTrend },
        create: { userId: row.assignedToId, areaId: area.id, date: today, score, weekTrend },
      });
    }
  }

  logger.info('DailyScore: recalculateAllScores completed');
}
