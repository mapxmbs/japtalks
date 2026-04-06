import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import {
  notifyOverdueTask,
  notifyUrgentTaskStalled,
  notifyBlockedTask,
  notifyNoDeadline,
  notifyLowScoreManager,
  notifyLowScoreCOO,
} from './slackService';

export async function generateAlerts(): Promise<number> {
  let created = 0;
  const now = new Date();

  // ── Tarefas vencidas ──────────────────────────────────────────────────────

  const overdueTasks = await prisma.dailyTask.findMany({
    where: {
      dueDate: { lt: now },
      status: { notIn: ['CONCLUIDA', 'CANCELADA'] },
    },
    include: { area: true },
  });

  for (const t of overdueTasks) {
    if (!t.assignedToId) continue;
    const exists = await prisma.dailyAlert.findFirst({
      where: { taskId: t.id, type: 'OVERDUE', status: 'ATIVO' },
    });
    if (exists) continue;

    const severity = t.priority === 'URGENTE' ? 'CRITICAL' : 'WARNING';
    await prisma.dailyAlert.create({
      data: {
        type: 'OVERDUE',
        severity,
        title: `Tarefa vencida — ${t.title}`,
        description: `Venceu em ${t.dueDate!.toLocaleDateString('pt-BR')}. Status: ${t.status}.`,
        personId: t.assignedToId,
        areaId: t.areaId,
        taskId: t.id,
      },
    });
    created++;

    notifyOverdueTask({
      id: t.id,
      title: t.title,
      dueDate: t.dueDate!,
      assignedToId: t.assignedToId,
    }).catch(() => {});
  }

  // ── Tarefas URGENTES sem movimentação há 4h ───────────────────────────────

  const urgentStalled = await prisma.dailyTask.findMany({
    where: {
      priority: 'URGENTE',
      status: { in: ['ABERTA', 'EM_ANDAMENTO'] },
      updatedAt: { lt: new Date(now.getTime() - 4 * 60 * 60 * 1000) },
    },
  });

  for (const t of urgentStalled) {
    if (!t.assignedToId) continue;
    const exists = await prisma.dailyAlert.findFirst({
      where: { taskId: t.id, type: 'URGENT_STALLED', status: 'ATIVO' },
    });
    if (exists) continue;

    await prisma.dailyAlert.create({
      data: {
        type: 'URGENT_STALLED',
        severity: 'CRITICAL',
        title: `URGENTE sem movimentação há 4h+`,
        description: `${t.title} sem atualização desde ${t.updatedAt.toLocaleString('pt-BR')}.`,
        personId: t.assignedToId,
        areaId: t.areaId,
        taskId: t.id,
      },
    });
    created++;

    notifyUrgentTaskStalled({ id: t.id, title: t.title, assignedToId: t.assignedToId }).catch(() => {});
  }

  // ── Tarefas bloqueadas há 24h+ ────────────────────────────────────────────

  const blockedTasks = await prisma.dailyTask.findMany({
    where: {
      status: 'BLOQUEADA',
      updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
    },
    include: { area: true, assignedTo: { select: { name: true } } },
  });

  for (const t of blockedTasks) {
    if (!t.assignedToId) continue;
    const exists = await prisma.dailyAlert.findFirst({
      where: { taskId: t.id, type: 'BLOCKED', status: 'ATIVO' },
    });
    if (exists) continue;

    await prisma.dailyAlert.create({
      data: {
        type: 'BLOCKED',
        severity: 'WARNING',
        title: `Tarefa bloqueada há 24h+`,
        description: `${t.title} sem movimentação desde bloqueio.`,
        personId: t.assignedToId,
        areaId: t.areaId,
        taskId: t.id,
      },
    });
    created++;

    if (t.area?.managerId) {
      notifyBlockedTask(t.area.managerId, { title: t.title, assignedTo: t.assignedTo?.name ?? undefined }).catch(() => {});
    }
  }

  // ── Tarefas sem prazo ─────────────────────────────────────────────────────

  const noDeadlineTasks = await prisma.dailyTask.findMany({
    where: {
      dueDate: null,
      status: { notIn: ['CONCLUIDA', 'CANCELADA'] },
      createdAt: { lt: new Date(now.getTime() - 48 * 60 * 60 * 1000) },
    },
  });

  const noDeadlineByUser = new Map<string, number>();
  for (const t of noDeadlineTasks) {
    if (!t.assignedToId) continue;
    const exists = await prisma.dailyAlert.findFirst({
      where: { taskId: t.id, type: 'NO_DEADLINE', status: 'ATIVO' },
    });
    if (exists) continue;

    await prisma.dailyAlert.create({
      data: {
        type: 'NO_DEADLINE',
        severity: 'WARNING',
        title: `Tarefa sem prazo definido`,
        description: `${t.title} — criada há mais de 48h sem prazo.`,
        personId: t.assignedToId,
        areaId: t.areaId,
        taskId: t.id,
      },
    });
    created++;
    noDeadlineByUser.set(t.assignedToId, (noDeadlineByUser.get(t.assignedToId) ?? 0) + 1);
  }

  for (const [userId, count] of noDeadlineByUser) {
    if (count >= 5) {
      notifyNoDeadline(userId, count).catch(() => {});
    }
  }

  // ── Aprovação pendente há 48h ─────────────────────────────────────────────

  const pendingApproval = await prisma.dailyTask.findMany({
    where: {
      status: 'AGUARDANDO_APROVACAO',
      updatedAt: { lt: new Date(now.getTime() - 48 * 60 * 60 * 1000) },
    },
  });

  for (const t of pendingApproval) {
    if (!t.assignedToId) continue;
    const exists = await prisma.dailyAlert.findFirst({
      where: { taskId: t.id, type: 'APPROVAL_PENDING', status: 'ATIVO' },
    });
    if (exists) continue;

    await prisma.dailyAlert.create({
      data: {
        type: 'APPROVAL_PENDING',
        severity: 'INFO',
        title: `Aprovação pendente há 48h`,
        description: `${t.title} aguardando aprovação.`,
        personId: t.assignedToId,
        areaId: t.areaId,
        taskId: t.id,
      },
    });
    created++;
  }

  // ── Score baixo — alertas para gestor e COO ───────────────────────────────

  try {
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

    const recentScores = await prisma.dailyScore.findMany({
      where: { date: { gte: threeDaysAgo } },
      orderBy: { date: 'desc' },
      include: {
        user: { select: { id: true, name: true } },
        area: { select: { id: true, label: true, managerId: true } },
      },
    });

    const scoresByUser = new Map<string, typeof recentScores>();
    for (const s of recentScores) {
      const arr = scoresByUser.get(s.userId) ?? [];
      arr.push(s);
      scoresByUser.set(s.userId, arr);
    }

    const cooUsers = await prisma.user.findMany({
      where: { role: 'admin' },
      select: { id: true },
    });
    const cooId = cooUsers[0]?.id;

    for (const [_userId, scores] of scoresByUser) {
      const sorted = scores.sort((a, b) => b.date.getTime() - a.date.getTime());
      const lowDays = sorted.filter(s => Number(s.score) < 60);

      if (lowDays.length >= 3 && sorted[0]?.area?.managerId) {
        notifyLowScoreManager(
          sorted[0].area.managerId,
          sorted[0].user?.name ?? '—',
          Number(sorted[0].score),
          lowDays.length,
        ).catch(() => {});
      }

      const criticalDays = sorted.filter(s => Number(s.score) < 40);
      if (criticalDays.length >= 2 && cooId) {
        notifyLowScoreCOO(
          cooId,
          sorted[0]?.user?.name ?? '—',
          sorted[0]?.area?.label ?? '—',
          Number(sorted[0]?.score ?? 0),
        ).catch(() => {});
      }
    }
  } catch (err) {
    logger.warn('DailyAlerts: erro ao verificar scores baixos', err);
  }

  // ── Auto-resolve de alertas com tarefas concluídas/canceladas ─────────────

  const activeAlerts = await prisma.dailyAlert.findMany({
    where: { status: 'ATIVO', taskId: { not: null } },
  });
  for (const alert of activeAlerts) {
    const task = await prisma.dailyTask.findUnique({ where: { id: alert.taskId! } });
    if (task && ['CONCLUIDA', 'CANCELADA'].includes(task.status)) {
      await prisma.dailyAlert.update({
        where: { id: alert.id },
        data: { status: 'RESOLVIDO', resolvedAt: now },
      });
    }
  }

  logger.info(`DailyAlerts: generated ${created} new alerts (with Slack notifications)`);
  return created;
}
