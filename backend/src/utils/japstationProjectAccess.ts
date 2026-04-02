import { prisma } from '../lib/prisma';
import { isJapStationElevatedRole } from '../routes/japstation/japstationAuth';

type ProjectPmPaiRow = { id: string; pmId: string | null; projetoPaiId: string | null };

/**
 * PM ou membro explícito deste projeto ou de qualquer ancestral (projetoPaiId).
 * Usado para colaboradores de tarefa e alinhado à visão de “time do projeto” em módulos.
 */
export async function userIsPmOrMemberOfProjectOrAncestor(projectId: string, userId: string): Promise<boolean> {
  let currentId: string | null = projectId;
  const visited = new Set<string>();
  for (let depth = 0; depth < 24 && currentId && !visited.has(currentId); depth++) {
    visited.add(currentId);
    const p: ProjectPmPaiRow | null = await prisma.japProject.findUnique({
      where: { id: currentId },
      select: { id: true, pmId: true, projetoPaiId: true },
    });
    if (!p) return false;
    if (p.pmId === userId) return true;
    const mem = await prisma.japProjectMember.findUnique({
      where: { projetoId_userId: { projetoId: p.id, userId } },
    });
    if (mem) return true;
    currentId = p.projetoPaiId;
  }
  return false;
}

/**
 * Acesso a um projeto/módulo: PM ou membro deste nó, ou de qualquer ancestral na cadeia projetoPaiId.
 * Admin/head de plataforma vê tudo.
 */
export async function userCanAccessJapProject(
  userId: string,
  platformRole: string | null | undefined,
  projectId: string
): Promise<boolean> {
  if (isJapStationElevatedRole(platformRole)) return true;
  return userIsPmOrMemberOfProjectOrAncestor(projectId, userId);
}

/** PM ou membro deste projeto (sem herdar do pai). */
export async function userHasDirectProjectAccess(userId: string, projectId: string): Promise<boolean> {
  const p = await prisma.japProject.findUnique({
    where: { id: projectId },
    select: { pmId: true },
  });
  if (!p) return false;
  if (p.pmId === userId) return true;
  const mem = await prisma.japProjectMember.findUnique({
    where: { projetoId_userId: { projetoId: projectId, userId } },
  });
  return Boolean(mem);
}

/**
 * IDs de projetos/módulos visíveis na listagem de tarefas: membros + PM + filhos (módulos) dos acessíveis.
 */
export async function collectAccessibleProjectIdsForUser(
  userId: string,
  platformRole: string | null | undefined
): Promise<string[]> {
  if (isJapStationElevatedRole(platformRole)) {
    const all = await prisma.japProject.findMany({ select: { id: true } });
    return all.map((x) => x.id);
  }
  const set = new Set<string>();
  const membros = await prisma.japProjectMember.findMany({
    where: { userId },
    select: { projetoId: true },
  });
  membros.forEach((m) => set.add(m.projetoId));
  const pmProjs = await prisma.japProject.findMany({
    where: { pmId: userId },
    select: { id: true },
  });
  pmProjs.forEach((p) => set.add(p.id));
  let added = true;
  let guard = 0;
  while (added && guard < 24) {
    guard++;
    added = false;
    const parents = [...set];
    if (parents.length === 0) break;
    const children = await prisma.japProject.findMany({
      where: { projetoPaiId: { in: parents } },
      select: { id: true },
    });
    for (const c of children) {
      if (!set.has(c.id)) {
        set.add(c.id);
        added = true;
      }
    }
  }
  return [...set];
}
