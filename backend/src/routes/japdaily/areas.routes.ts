import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { calculateAreaScore } from '../../services/japdaily/scoreService';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/', async (_req: AuthRequest, res: Response) => {
  try {
    const areas = await prisma.dailyArea.findMany({
      where: { isActive: true },
      include: { manager: { select: { id: true, name: true, email: true } } },
      orderBy: { label: 'asc' },
    });
    res.json({ success: true, data: areas });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { label } = req.body;
    if (!label) { res.status(400).json({ success: false, message: 'label é obrigatório.' }); return; }
    const area = await prisma.dailyArea.create({ data: { label, gestorTipo: 'GESTOR' } });
    res.status(201).json({ success: true, data: area });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id/metrics', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['id']!;
    const area = await prisma.dailyArea.findUnique({ where: { id: areaId } });
    if (!area) {
      res.status(404).json({ success: false, message: 'Área não encontrada.' });
      return;
    }

    const now = new Date();
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);

    const [tasks, alertCount, topAlert, score, lastScore] = await Promise.all([
      prisma.dailyTask.findMany({ where: { areaId }, select: { status: true, dueDate: true } }),
      prisma.dailyAlert.count({ where: { areaId, status: 'ATIVO' } }),
      prisma.dailyAlert.findFirst({ where: { areaId, status: 'ATIVO' }, orderBy: { createdAt: 'desc' }, select: { title: true } }),
      calculateAreaScore(areaId),
      prisma.dailyScore.findFirst({ where: { areaId, date: { gte: lastWeek } }, orderBy: { date: 'desc' } }),
    ]);

    const totalTasks = tasks.length;
    const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
    const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
    const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;
    const inProgress = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;
    const weekTrend = lastScore ? score - Number(lastScore.score) : 0;

    res.json({
      success: true,
      data: {
        area: area.label,
        areaId: area.id,
        score,
        weekTrend,
        totalTasks,
        completed,
        overdue,
        blocked,
        inProgress,
        alertCount,
        topAlert: topAlert?.title ?? '—',
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['id']!;
    const members = await prisma.dailyTask.findMany({
      where: { areaId, assignedToId: { not: null } },
      select: { assignedTo: { select: { id: true, name: true, email: true } } },
      distinct: ['assignedToId'],
    });
    const unique = members
      .map(m => m.assignedTo)
      .filter((u): u is { id: string; name: string; email: string } => !!u);
    res.json({ success: true, data: unique });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/members', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['id']!;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    if (!isAdmin) {
      const area = await prisma.dailyArea.findUnique({ where: { id: areaId }, select: { managerId: true } });
      if (!area || area.managerId !== userId) {
        res.status(403).json({ success: false, message: 'Apenas gestores e administradores podem adicionar membros.' });
        return;
      }
    }

    const { userIds, managerIds } = req.body as { userIds: string[]; managerIds?: string[] };
    if (!userIds || userIds.length === 0) {
      res.status(400).json({ success: false, message: 'userIds é obrigatório.' });
      return;
    }

    const area = await prisma.dailyArea.findUnique({ where: { id: areaId }, select: { id: true, label: true, managerId: true } });
    if (!area) { res.status(404).json({ success: false, message: 'Área não encontrada.' }); return; }

    if (managerIds && managerIds.length > 0 && !isAdmin) {
      res.status(403).json({ success: false, message: 'Apenas administradores podem definir gerentes.' });
      return;
    }

    if (managerIds && managerIds.length > 0 && isAdmin) {
      const newManagerId = managerIds[0];
      if (newManagerId) {
        await prisma.dailyArea.update({ where: { id: areaId }, data: { managerId: newManagerId } });
      }
    }

    const existing = await prisma.dailyTask.findMany({
      where: { areaId, assignedToId: { in: userIds } },
      select: { assignedToId: true },
    });
    const existingSet = new Set(existing.map(t => t.assignedToId));
    const newUserIds = userIds.filter(id => !existingSet.has(id));

    if (newUserIds.length > 0) {
      await prisma.dailyTask.createMany({
        data: newUserIds.map(userId => ({
          areaId,
          title: `Integrado ao time — ${area.label}`,
          status: 'ABERTA',
          priority: 'NORMAL',
          complexity: 'SIMPLES',
          assignedToId: userId,
          createdById: req.user!.id,
        })),
      });
    }

    res.status(201).json({ success: true, data: { added: newUserIds.length, alreadyExisted: existingSet.size } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id/members/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['id']!;
    const targetUserId = req.params['userId']!;
    const isAdmin = req.user!.role === 'admin';

    if (!isAdmin) {
      const area = await prisma.dailyArea.findUnique({ where: { id: areaId }, select: { managerId: true } });
      if (!area || area.managerId !== req.user!.id) {
        res.status(403).json({ success: false, message: 'Apenas gestores e administradores podem remover membros.' });
        return;
      }
    }

    const area = await prisma.dailyArea.findUnique({ where: { id: areaId }, select: { managerId: true } });
    if (area?.managerId === targetUserId) {
      await prisma.dailyArea.update({ where: { id: areaId }, data: { managerId: null } });
    }

    const deleted = await prisma.dailyTask.deleteMany({
      where: { areaId, assignedToId: targetUserId },
    });

    res.json({ success: true, data: { removed: deleted.count } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/members/:userId/role', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['id']!;
    const targetUserId = req.params['userId']!;
    const isAdmin = req.user!.role === 'admin';

    if (!isAdmin) {
      res.status(403).json({ success: false, message: 'Apenas administradores podem alterar funções.' });
      return;
    }

    const { role } = req.body as { role: 'manager' | 'member' };
    if (!role || !['manager', 'member'].includes(role)) {
      res.status(400).json({ success: false, message: 'Role deve ser "manager" ou "member".' });
      return;
    }

    const area = await prisma.dailyArea.findUnique({ where: { id: areaId }, select: { id: true, managerId: true } });
    if (!area) { res.status(404).json({ success: false, message: 'Área não encontrada.' }); return; }

    if (role === 'manager') {
      await prisma.dailyArea.update({ where: { id: areaId }, data: { managerId: targetUserId } });
    } else if (area.managerId === targetUserId) {
      await prisma.dailyArea.update({ where: { id: areaId }, data: { managerId: null } });
    }

    res.json({ success: true, data: { userId: targetUserId, role } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
