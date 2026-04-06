import { prisma } from '../../lib/prisma';

/**
 * Visão completa: admin, diretoria (COO / executivo) ou gestor de pelo menos uma DailyArea.
 */
export async function isJapDailyFullScope(
  userId: string,
  role: string,
  perm: { canAccessJapDailyExecutive?: boolean } | null,
): Promise<boolean> {
  if (role === 'admin') return true;
  if (perm?.canAccessJapDailyExecutive === true) return true;
  const managed = await prisma.dailyArea.count({ where: { managerId: userId } });
  return managed > 0;
}

/** Áreas do setor do usuário: tarefas atribuídas/co-responsável + quadros onde é membro. */
export async function getPersonalDailyAreaIds(userId: string): Promise<string[]> {
  const [fromTasks, fromBoards] = await Promise.all([
    prisma.dailyTask.findMany({
      where: {
        OR: [{ assignedToId: userId }, { coResponsibleId: userId }],
      },
      select: { areaId: true },
      distinct: ['areaId'],
    }),
    prisma.organizerBoardMember.findMany({
      where: { userId },
      select: { board: { select: { areaId: true } } },
    }),
  ]);
  const ids = new Set<string>();
  for (const t of fromTasks) ids.add(t.areaId);
  for (const m of fromBoards) ids.add(m.board.areaId);
  return [...ids];
}

/** Tarefas atribuídas ao usuário ou em que é co-responsável (visão colaborador). */
export function personalTaskOrFilter(userId: string) {
  return {
    OR: [{ assignedToId: userId }, { coResponsibleId: userId }],
  };
}

/**
 * Destinatários de aviso ao setor (targetType AREA): responsáveis e co-responsáveis em tarefas,
 * membros de quadros do organizer na área e o gestor da DailyArea.
 * Cada pessoa recebe um registro com personId = si (compatível com listagens por personId).
 */
export async function getAreaBroadcastRecipientIds(areaId: string): Promise<string[]> {
  const [tasks, boardMembers, area] = await Promise.all([
    prisma.dailyTask.findMany({
      where: { areaId },
      select: { assignedToId: true, coResponsibleId: true },
    }),
    prisma.organizerBoardMember.findMany({
      where: { board: { areaId } },
      select: { userId: true },
    }),
    prisma.dailyArea.findUnique({ where: { id: areaId }, select: { managerId: true } }),
  ]);
  const ids = new Set<string>();
  for (const t of tasks) {
    if (t.assignedToId) ids.add(t.assignedToId);
    if (t.coResponsibleId) ids.add(t.coResponsibleId);
  }
  for (const m of boardMembers) ids.add(m.userId);
  if (area?.managerId) ids.add(area.managerId);
  return [...ids];
}
