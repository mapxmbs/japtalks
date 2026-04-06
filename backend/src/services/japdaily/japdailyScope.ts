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
