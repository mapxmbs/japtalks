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
    const weekTrend = lastScore ? score - lastScore.score : 0;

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

export default router;
