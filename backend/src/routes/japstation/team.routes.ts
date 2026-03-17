import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

// GET /api/jap/team — todos os membros com ocupação calculada (de todos os projetos que o user acessa)
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const members = await prisma.japProjectMember.findMany({
      where: { projetoId: { in: projectIds } },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
    const uniqueUsers = new Map<string, { id: string; name: string; email: string | null; activeTasks: number; projectCount: number; role: string }>();
    for (const m of members) {
      const u = m.user;
      if (!uniqueUsers.has(u.id)) {
        uniqueUsers.set(u.id, { id: u.id, name: u.name, email: u.email, activeTasks: 0, projectCount: 0, role: m.role });
      }
      const rec = uniqueUsers.get(u.id)!;
      rec.projectCount++;
    }
    const taskCounts = await prisma.japTask.groupBy({
      by: ['responsavelId'],
      where: {
        projetoId: { in: projectIds },
        status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
      },
      _count: true,
    });
    for (const t of taskCounts) {
      const key = t.responsavelId ?? '';
      const rec = uniqueUsers.get(key);
      if (rec) rec.activeTasks = t._count;
    }
    const data = Array.from(uniqueUsers.values()).map((u) => ({
      ...u,
      especialidadePrincipal: u.role,
      especialidadesSecundarias: [] as string[],
    }));
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar time' });
  }
});

const CAPACIDADE_HORAS_SEMANA = 40;

// GET /api/jap/team/workload — dados de carga (query: period=week|2weeks|month)
router.get('/workload', async (req: AuthRequest, res: Response) => {
  try {
    const period = (req.query['period'] as string) || 'week';
    const currentUserId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId: currentUserId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const members = await prisma.japProjectMember.findMany({
      where: { projetoId: { in: projectIds } },
      include: { user: { select: { id: true, name: true } } },
    });
    const uniqueUsers = new Map<string, { userId: string; name: string }>();
    for (const m of members) {
      if (!uniqueUsers.has(m.userId)) {
        uniqueUsers.set(m.userId, { userId: m.userId, name: m.user.name ?? 'Membro' });
      }
    }
    const openStatuses = ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'];
    const tasks = await prisma.japTask.findMany({
      where: {
        projetoId: { in: projectIds },
        responsavelId: { in: Array.from(uniqueUsers.keys()) },
        status: { in: openStatuses },
      },
      select: { responsavelId: true, estimativaHoras: true },
    });
    const alocadoByUser = new Map<string, number>();
    for (const t of tasks) {
      const uid = t.responsavelId ?? '';
      const h = t.estimativaHoras ?? 0;
      alocadoByUser.set(uid, (alocadoByUser.get(uid) ?? 0) + h);
    }
    const data = Array.from(uniqueUsers.values()).map((u) => {
      const alocado = Math.round((alocadoByUser.get(u.userId) ?? 0) * 10) / 10;
      const capacidade = CAPACIDADE_HORAS_SEMANA;
      const disponivel = Math.max(0, capacidade - alocado);
      const pct = capacidade > 0 ? Math.round((alocado / capacidade) * 100) : 0;
      let status = 'Disponível';
      if (pct > 100) status = 'Sobrecarregado';
      else if (pct >= 70) status = 'Parcialmente ocupado';
      return { ...u, capacidadeHorasSemana: capacidade, alocadoHoras: alocado, disponivelHoras: disponivel, percentual: pct, status };
    });
    res.json({ success: true, data, period });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao obter carga' });
  }
});

// GET /api/jap/team/:userId/tasks — tarefas abertas do membro
router.get('/:userId/tasks', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params['userId'];
    if (!userId) return res.status(400).json({ success: false, message: 'userId obrigatório' });
    const currentUserId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId: currentUserId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const tasks = await prisma.japTask.findMany({
      where: {
        projetoId: { in: projectIds },
        responsavelId: userId,
        status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
      },
      include: {
        projeto: { select: { id: true, nome: true } },
        milestone: { select: { id: true, nome: true } },
      },
      orderBy: { prazo: 'asc' },
    });
    return res.json({ success: true, data: tasks });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar tarefas' });
  }
});

export const japStationTeamRoutes = router;
