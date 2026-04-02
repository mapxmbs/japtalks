import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export async function generateAlerts(): Promise<number> {
  let created = 0;
  const now = new Date();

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
  }

  const blockedTasks = await prisma.dailyTask.findMany({
    where: {
      status: 'BLOQUEADA',
      updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
    },
    include: { area: true },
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
  }

  const noDeadlineTasks = await prisma.dailyTask.findMany({
    where: {
      dueDate: null,
      status: { notIn: ['CONCLUIDA', 'CANCELADA'] },
      createdAt: { lt: new Date(now.getTime() - 48 * 60 * 60 * 1000) },
    },
  });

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
  }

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

  // Auto-resolve alerts for tasks that are now completed/cancelled
  await prisma.dailyAlert.updateMany({
    where: {
      status: 'ATIVO',
      taskId: { not: null },
    },
    data: {},
  });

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

  logger.info(`DailyAlerts: generated ${created} new alerts`);
  return created;
}
