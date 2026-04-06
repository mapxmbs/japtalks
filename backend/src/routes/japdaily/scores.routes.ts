import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { calculateAreaScore } from '../../services/japdaily/scoreService';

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
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);

    const [tasks, reworkEvents, lastWeekScore] = await Promise.all([
      prisma.dailyTask.findMany({
        where: { assignedToId: userId },
        include: { area: { select: { id: true, label: true } } },
      }),
      prisma.dailyTaskHistory.findMany({
        where: {
          task: { assignedToId: userId },
          toStatus: { in: ['DEVOLVIDA', 'EM_ANDAMENTO'] },
          fromStatus: { in: ['AGUARDANDO_APROVACAO', 'APROVADA', 'DEVOLVIDA'] },
        },
        select: { taskId: true },
      }),
      prisma.dailyScore.findFirst({
        where: { userId, date: { gte: lastWeek, lt: today } },
        orderBy: { date: 'desc' },
      }),
    ]);

    const reworkByTask = new Map<string, number>();
    for (const r of reworkEvents) {
      reworkByTask.set(r.taskId, (reworkByTask.get(r.taskId) ?? 0) + 1);
    }

    const tasksByArea = new Map<string, typeof tasks>();
    for (const t of tasks) {
      const arr = tasksByArea.get(t.areaId) ?? [];
      arr.push(t);
      tasksByArea.set(t.areaId, arr);
    }

    const areaScores: { areaId: string; areaLabel: string; score: number }[] = [];
    let totalScore = 0;
    const now = new Date();

    for (const [areaId, areaTasks] of tasksByArea) {
      const active = areaTasks.filter(t => t.status !== 'CANCELADA');
      const withDeadline = areaTasks.filter(t => t.dueDate && t.status !== 'CANCELADA');
      const onTime = withDeadline.filter(t => t.status === 'CONCLUIDA' && t.completedAt && t.dueDate && t.completedAt <= t.dueDate).length;
      const overdl = withDeadline.filter(t => {
        if (t.status === 'CONCLUIDA' && t.completedAt && t.dueDate) return t.completedAt > t.dueDate;
        if (t.dueDate && t.dueDate < now && t.status !== 'CONCLUIDA') return true;
        return false;
      }).length;
      const execRate = withDeadline.length > 0 ? onTime / withDeadline.length : 0;
      const execPen = withDeadline.length > 0 ? (overdl / withDeadline.length) * 0.3 : 0;
      const compA = Math.max(0, Math.round((execRate - execPen) * 50));

      let compB = 30;
      if (active.length > 0) {
        const moving = active.filter(t => ['EM_ANDAMENTO', 'CONCLUIDA', 'AGUARDANDO_APROVACAO', 'APROVADA'].includes(t.status)).length;
        const stuck = active.filter(t => ['BLOQUEADA', 'DEVOLVIDA'].includes(t.status)).length;
        const pending = active.filter(t => t.status === 'ABERTA').length;
        compB = Math.max(0, Math.round((moving / active.length - (stuck / active.length) * 0.5 - (pending / active.length) * 0.2) * 30));
      }

      const areaTaskIds = areaTasks.filter(t => t.status !== 'CANCELADA').map(t => t.id);
      const reworkCount = areaTaskIds.reduce((s, id) => s + (reworkByTask.get(id) ?? 0), 0);
      const reworkRate = areaTaskIds.length > 0 ? Math.min(reworkCount / areaTaskIds.length, 1) : 0;
      const compC = Math.max(0, Math.round((1 - reworkRate) * 20));

      const score = Math.min(100, Math.max(0, compA + compB + compC));
      const label = areaTasks[0]?.area?.label ?? '';
      areaScores.push({ areaId, areaLabel: label, score });
      totalScore += score;
    }

    const avgScore = tasksByArea.size > 0 ? Math.round(totalScore / tasksByArea.size) : 100;
    const weekTrend = lastWeekScore ? avgScore - Number(lastWeekScore.score) : 0;

    const todayTasks = tasks.filter(t => {
      if (t.status === 'CONCLUIDA' && t.completedAt && t.completedAt >= today && t.completedAt <= todayEnd) return true;
      if (t.dueDate && t.dueDate >= today && t.dueDate <= todayEnd) return true;
      if (!['CONCLUIDA', 'CANCELADA'].includes(t.status)) return true;
      return false;
    });

    res.json({
      success: true,
      data: {
        score: avgScore,
        weekTrend,
        completedToday: todayTasks.filter(t => t.status === 'CONCLUIDA').length,
        dueToday: todayTasks.filter(t => t.dueDate && t.dueDate >= today && t.dueDate <= todayEnd).length,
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
