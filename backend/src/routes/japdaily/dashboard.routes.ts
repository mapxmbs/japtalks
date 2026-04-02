import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { calculateAreaScore } from '../../services/japdaily/scoreService';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/executive', async (_req: AuthRequest, res: Response) => {
  try {
    const areas = await prisma.dailyArea.findMany({ where: { isActive: true }, orderBy: { label: 'asc' } });
    const now = new Date();
    const lastWeek = new Date(now);
    lastWeek.setDate(lastWeek.getDate() - 7);

    const metrics = await Promise.all(areas.map(async (area) => {
      const tasks = await prisma.dailyTask.findMany({ where: { areaId: area.id } });
      const totalTasks = tasks.length;
      const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
      const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
      const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;
      const inProgress = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;
      const alertCount = await prisma.dailyAlert.count({ where: { areaId: area.id, status: 'ATIVO' } });
      const topAlert = await prisma.dailyAlert.findFirst({
        where: { areaId: area.id, status: 'ATIVO' },
        orderBy: { createdAt: 'desc' },
      });

      const score = await calculateAreaScore(area.id);
      const lastScore = await prisma.dailyScore.findFirst({
        where: { areaId: area.id, date: { gte: lastWeek } },
        orderBy: { date: 'desc' },
      });

      return {
        area: area.label,
        areaId: area.id,
        score,
        weekTrend: lastScore ? score - lastScore.score : 0,
        totalTasks,
        completed,
        overdue,
        blocked,
        inProgress,
        alertCount,
        topAlert: topAlert?.title ?? '—',
      };
    }));

    res.json({ success: true, data: metrics });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/team', async (req: AuthRequest, res: Response) => {
  try {
    const { areaId } = req.query as Record<string, string | undefined>;

    const taskWhere: any = { assignedToId: { not: null } };
    if (areaId) taskWhere.areaId = areaId;

    const tasks = await prisma.dailyTask.findMany({
      where: taskWhere,
      include: { assignedTo: { select: { id: true, name: true, email: true, role: true } } },
    });

    const now = new Date();
    const memberMap = new Map<string, {
      id: string; name: string; role: string; avatar: string;
      totalTasks: number; completed: number; inProgress: number; overdue: number; blocked: number;
    }>();

    for (const t of tasks) {
      if (!t.assignedTo) continue;
      const uid = t.assignedTo.id;
      if (!memberMap.has(uid)) {
        const nameParts = t.assignedTo.name.split(' ');
        const avatar = (nameParts[0]?.[0] ?? '') + (nameParts[nameParts.length - 1]?.[0] ?? '');
        memberMap.set(uid, {
          id: uid,
          name: t.assignedTo.name,
          role: t.assignedTo.role ?? 'user',
          avatar: avatar.toUpperCase(),
          totalTasks: 0, completed: 0, inProgress: 0, overdue: 0, blocked: 0,
        });
      }
      const m = memberMap.get(uid)!;
      m.totalTasks++;
      if (t.status === 'CONCLUIDA') m.completed++;
      if (t.status === 'EM_ANDAMENTO') m.inProgress++;
      if (t.status === 'BLOQUEADA') m.blocked++;
      if (t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)) m.overdue++;
    }

    const members = [...memberMap.values()].map(m => {
      const total = m.totalTasks || 1;
      const completionRate = m.completed / total;
      const overdueRate = m.overdue / total;
      const score = Math.min(100, Math.max(0, Math.round(completionRate * 70 + (1 - overdueRate) * 30)));
      return { ...m, score, weekTrend: 0 };
    });

    members.sort((a, b) => a.score - b.score);

    res.json({ success: true, data: members });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
