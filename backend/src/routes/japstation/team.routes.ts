import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

// GET /api/japstation/team — todos os membros com ocupação calculada (de todos os projetos que o user acessa)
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

// GET /api/japstation/team/workload — dados de carga (query: period=week|2weeks|month)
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
    const openStatuses = ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] as const;
    const tasks = await prisma.japTask.findMany({
      where: {
        projetoId: { in: projectIds },
        responsavelId: { in: Array.from(uniqueUsers.keys()) },
        status: { in: [...openStatuses] },
      },
      select: { responsavelId: true, prioridade: true, projetoId: true },
    });
    
    // Calcular por usuário: tarefas, projetos e complexidade
    const tasksByUser = new Map<string, typeof tasks>();
    const projectsByUser = new Map<string, Set<string>>();
    const complexityByUser = new Map<string, number[]>();
    
    for (const t of tasks) {
      const uid = t.responsavelId ?? '';
      if (!tasksByUser.has(uid)) tasksByUser.set(uid, []);
      tasksByUser.get(uid)!.push(t);
      
      if (!projectsByUser.has(uid)) projectsByUser.set(uid, new Set());
      projectsByUser.get(uid)!.add(t.projetoId);
      
      // Converter prioridade para valor numérico (BAIXA=1, MEDIA=3, ALTA=5)
      let complexity = 3; // padrão MEDIA
      if (t.prioridade === 'BAIXA') complexity = 1;
      else if (t.prioridade === 'MEDIA') complexity = 3;
      else if (t.prioridade === 'ALTA') complexity = 5;
      
      if (!complexityByUser.has(uid)) complexityByUser.set(uid, []);
      complexityByUser.get(uid)!.push(complexity);
    }
    
    const data = Array.from(uniqueUsers.values()).map((u) => {
      const totalTarefas = tasksByUser.get(u.userId)?.length ?? 0;
      const totalProjetos = projectsByUser.get(u.userId)?.size ?? 0;
      const complexities = complexityByUser.get(u.userId) ?? [];
      const complexidadeMedia = complexities.length > 0
        ? complexities.reduce((a, b) => a + b, 0) / complexities.length
        : 0;
      
      // Calcular percentual baseado em: tarefas (peso 40%), projetos (peso 30%), complexidade (peso 30%)
      // Normalização: tarefas máx 10, projetos máx 5, complexidade máx 5
      const tarefasScore = Math.min(100, (totalTarefas / 10) * 100);
      const projetosScore = Math.min(100, (totalProjetos / 5) * 100);
      const complexidadeScore = (complexidadeMedia / 5) * 100;
      
      const pct = Math.round((tarefasScore * 0.4) + (projetosScore * 0.3) + (complexidadeScore * 0.3));
      
      let status = 'DISPONIVEL';
      if (pct > 100) status = 'SOBRECARREGADO';
      else if (pct >= 70) status = 'PARCIALMENTE_OCUPADO';
      
      return {
        ...u,
        totalTarefas,
        totalProjetos,
        complexidadeMedia: Math.round(complexidadeMedia * 10) / 10,
        percentual: pct,
        status,
      };
    });
    res.json({ success: true, data, period });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao obter carga' });
  }
});

// GET /api/japstation/team/:userId/tasks — tarefas abertas do membro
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
