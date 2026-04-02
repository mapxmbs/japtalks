import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { calculateUserScore, calculateAreaScore } from '../../services/japdaily/scoreService';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

/**
 * Score visível apenas para: a própria pessoa, gestor direto da área, ou admin/COO.
 */
async function canViewScore(requesterId: string, requesterRole: string, targetUserId: string): Promise<boolean> {
  if (requesterId === targetUserId) return true;
  if (requesterRole === 'admin') return true;

  const managedAreas = await prisma.dailyArea.findMany({
    where: { managerId: requesterId },
    select: { id: true },
  });
  if (managedAreas.length === 0) return false;

  const areaIds = managedAreas.map(a => a.id);
  const targetInArea = await prisma.dailyTask.findFirst({
    where: { assignedToId: targetUserId, areaId: { in: areaIds } },
  });
  return !!targetInArea;
}

router.get('/my-day', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const tasks = await prisma.dailyTask.findMany({
      where: { assignedToId: userId },
      include: { area: { select: { id: true, label: true } } },
    });

    const areas = [...new Set(tasks.map(t => t.areaId))];
    let totalScore = 0;
    const areaScores: { areaId: string; areaLabel: string; score: number }[] = [];

    for (const areaId of areas) {
      const score = await calculateUserScore(userId, areaId);
      const area = tasks.find(t => t.areaId === areaId)?.area;
      areaScores.push({ areaId, areaLabel: area?.label ?? '', score });
      totalScore += score;
    }

    const avgScore = areas.length > 0 ? Math.round(totalScore / areas.length) : 100;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const todayTasks = tasks.filter(t => {
      if (t.status === 'CONCLUIDA' && t.completedAt && t.completedAt >= today && t.completedAt <= todayEnd) return true;
      if (t.dueDate && t.dueDate >= today && t.dueDate <= todayEnd) return true;
      if (!['CONCLUIDA', 'CANCELADA'].includes(t.status)) return true;
      return false;
    });

    const completedToday = todayTasks.filter(t => t.status === 'CONCLUIDA').length;
    const dueTodayCount = todayTasks.filter(t => t.dueDate && t.dueDate >= today && t.dueDate <= todayEnd).length;

    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    const lastWeekScore = await prisma.dailyScore.findFirst({
      where: { userId, date: { gte: lastWeek, lt: today } },
      orderBy: { date: 'desc' },
    });
    const weekTrend = lastWeekScore ? avgScore - lastWeekScore.score : 0;

    res.json({
      success: true,
      data: {
        score: avgScore,
        weekTrend,
        completedToday,
        dueToday: dueTodayCount,
        tasks: todayTasks,
        areaScores,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/user/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params['userId']!;
    const allowed = await canViewScore(req.user!.id, req.user!.role, userId);
    if (!allowed) {
      res.status(403).json({ success: false, message: 'Sem permissão para ver score deste colaborador.' });
      return;
    }
    const scores = await prisma.dailyScore.findMany({
      where: { userId },
      include: { area: { select: { id: true, label: true } } },
      orderBy: { date: 'desc' },
      take: 30,
    });
    res.json({ success: true, data: scores });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/history/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params['userId']!;
    const allowed = await canViewScore(req.user!.id, req.user!.role, userId);
    if (!allowed) {
      res.status(403).json({ success: false, message: 'Sem permissão para ver score deste colaborador.' });
      return;
    }
    const scores = await prisma.dailyScore.findMany({
      where: { userId },
      include: { area: { select: { id: true, label: true } } },
      orderBy: { date: 'desc' },
      take: 30,
    });
    res.json({ success: true, data: scores });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/area/:areaId', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['areaId']!;
    const score = await calculateAreaScore(areaId);
    const scores = await prisma.dailyScore.findMany({
      where: { areaId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { date: 'desc' },
      take: 30,
    });
    res.json({ success: true, data: { currentScore: score, history: scores } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
