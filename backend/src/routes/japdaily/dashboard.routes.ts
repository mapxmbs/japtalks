import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { ModulePermissionService } from '../../services/modulePermissionService';
import { calculateAreaScore } from '../../services/japdaily/scoreService';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/executive', async (req: AuthRequest, res: Response) => {
  const isAdmin = req.user!.role === 'admin';
  if (!isAdmin) {
    const perm = await ModulePermissionService.getUserModulePermissions(req.user!.id, 'japdaily');
    if (!perm?.canAccessJapDailyExecutive) {
      res.status(403).json({ success: false, message: 'Acesso restrito à diretoria.' });
      return;
    }
  }
  try {
    const now = new Date();
    const lastWeek = new Date(now);
    lastWeek.setDate(lastWeek.getDate() - 7);

    const [areas, allTasks, alertCounts, topAlerts, reworkCounts, lastScores] = await Promise.all([
      prisma.dailyArea.findMany({ where: { isActive: true }, orderBy: { label: 'asc' } }),
      prisma.dailyTask.findMany({ select: { id: true, areaId: true, status: true, dueDate: true, completedAt: true } }),
      prisma.dailyAlert.groupBy({ by: ['areaId'], where: { status: 'ATIVO' }, _count: true }),
      prisma.dailyAlert.findMany({
        where: { status: 'ATIVO' },
        orderBy: { createdAt: 'desc' },
        distinct: ['areaId' as any],
        select: { areaId: true, title: true },
      }),
      prisma.dailyTaskHistory.groupBy({
        by: ['taskId'],
        where: { toStatus: 'DEVOLVIDA' },
        _count: true,
      }),
      prisma.dailyScore.findMany({
        where: { date: { gte: lastWeek } },
        orderBy: { date: 'desc' },
        distinct: ['areaId' as any],
        select: { areaId: true, score: true },
      }),
    ]);

    const tasksByArea = new Map<string, typeof allTasks>();
    for (const t of allTasks) {
      const arr = tasksByArea.get(t.areaId) ?? [];
      arr.push(t);
      tasksByArea.set(t.areaId, arr);
    }

    const alertCountMap = new Map(alertCounts.map(r => [r.areaId, r._count]));
    const topAlertMap = new Map(topAlerts.map(r => [r.areaId, r.title]));
    const lastScoreMap = new Map(lastScores.map(r => [r.areaId, r.score]));

    const reworkTaskIds = new Set(reworkCounts.map(r => r.taskId));

    const metrics = areas.map(area => {
      const tasks = tasksByArea.get(area.id) ?? [];
      const totalTasks = tasks.length;
      const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
      const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
      const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;
      const inProgress = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;

      const withDeadline = tasks.filter(t => t.dueDate && t.status !== 'CANCELADA');
      const onTime = withDeadline.filter(t => t.status === 'CONCLUIDA' && t.completedAt && t.dueDate && t.completedAt <= t.dueDate).length;
      const overdueDeadline = withDeadline.filter(t => {
        if (t.status === 'CONCLUIDA' && t.completedAt && t.dueDate) return t.completedAt > t.dueDate;
        if (t.dueDate && t.dueDate < now && t.status !== 'CONCLUIDA') return true;
        return false;
      }).length;
      const execRate = withDeadline.length > 0 ? onTime / withDeadline.length : 0;
      const execPenalty = withDeadline.length > 0 ? (overdueDeadline / withDeadline.length) * 0.3 : 0;
      const compA = Math.max(0, Math.round((execRate - execPenalty) * 50));

      const active = tasks.filter(t => t.status !== 'CANCELADA');
      let compB = 0;
      if (active.length > 0) {
        const moving = active.filter(t => ['EM_ANDAMENTO', 'CONCLUIDA', 'AGUARDANDO_APROVACAO', 'APROVADA'].includes(t.status)).length;
        const stuck = active.filter(t => ['BLOQUEADA', 'DEVOLVIDA'].includes(t.status)).length;
        const pending = active.filter(t => t.status === 'ABERTA').length;
        compB = Math.max(0, Math.round((moving / active.length - (stuck / active.length) * 0.5 - (pending / active.length) * 0.2) * 30));
      }

      let compC = 0;
      if (totalTasks > 0) {
        const areaReworkCount = tasks.filter(t => reworkTaskIds.has(t.id)).length;
        const reworkRate = Math.min(areaReworkCount / totalTasks, 1);
        compC = Math.max(0, Math.round((1 - reworkRate) * 20));
      }

      const score = Math.min(100, Math.max(0, compA + compB + compC));
      const lastScoreVal = lastScoreMap.get(area.id);
      const weekTrend = lastScoreVal != null ? score - lastScoreVal : 0;

      return {
        area: area.label,
        areaId: area.id,
        score,
        weekTrend,
        totalTasks,
        completed,
        overdue,
        blocked,
        inProgress,
        alertCount: alertCountMap.get(area.id) ?? 0,
        topAlert: topAlertMap.get(area.id) ?? '—',
      };
    });

    res.json({ success: true, data: metrics });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/area/:areaId', async (req: AuthRequest, res: Response) => {
  try {
    const isAdminArea = req.user!.role === 'admin';
    if (!isAdminArea) {
      const perm = await ModulePermissionService.getUserModulePermissions(req.user!.id, 'japdaily');
      if (!perm?.canAccessJapDailyExecutive && !perm?.canAccessJapDailyTeam) {
        res.status(403).json({ success: false, message: 'Acesso restrito a gestores e diretoria.' });
        return;
      }
    }

    const areaId = req.params['areaId']!;
    const area = await prisma.dailyArea.findUnique({
      where: { id: areaId },
      include: { manager: { select: { id: true, name: true, email: true } } },
    });
    if (!area) {
      res.status(404).json({ success: false, message: 'Área não encontrada.' });
      return;
    }

    const now = new Date();
    const lastWeek = new Date(now);
    lastWeek.setDate(lastWeek.getDate() - 7);

    const [tasks, score, lastScore, alerts, recentHistory, meetings] = await Promise.all([
      prisma.dailyTask.findMany({
        where: { areaId },
        include: {
          area: { select: { id: true, label: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
      }),
      calculateAreaScore(areaId),
      prisma.dailyScore.findFirst({
        where: { areaId, date: { gte: lastWeek } },
        orderBy: { date: 'desc' },
      }),
      prisma.dailyAlert.findMany({
        where: { areaId, status: 'ATIVO' },
        include: {
          person: { select: { id: true, name: true } },
          area: { select: { id: true, label: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.dailyTaskHistory.findMany({
        where: { task: { areaId } },
        include: {
          task: { select: { id: true, title: true } },
          changedBy: { select: { id: true, name: true } },
        },
        orderBy: { changedAt: 'desc' },
        take: 20,
      }),
      prisma.dailyMeeting.findMany({
        where: { areaId },
        include: {
          area: { select: { id: true, label: true } },
          participants: { include: { user: { select: { id: true, name: true } } } },
        },
        orderBy: { date: 'desc' },
        take: 5,
      }),
    ]);

    const totalTasks = tasks.length;
    const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
    const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
    const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;
    const inProgress = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;
    const open = tasks.filter(t => t.status === 'ABERTA').length;
    const awaiting = tasks.filter(t => t.status === 'AGUARDANDO_APROVACAO').length;
    const weekTrend = lastScore ? score - lastScore.score : 0;

    const memberMap = new Map<string, {
      id: string; name: string; email: string; avatar: string;
      totalTasks: number; completed: number; inProgress: number; overdue: number; blocked: number;
    }>();
    for (const t of tasks) {
      if (!t.assignedTo) continue;
      const uid = t.assignedTo.id;
      if (!memberMap.has(uid)) {
        const np = t.assignedTo.name.split(' ');
        const av = (np[0]?.[0] ?? '') + (np[np.length - 1]?.[0] ?? '');
        memberMap.set(uid, { id: uid, name: t.assignedTo.name, email: t.assignedTo.email, avatar: av.toUpperCase(), totalTasks: 0, completed: 0, inProgress: 0, overdue: 0, blocked: 0 });
      }
      const m = memberMap.get(uid)!;
      m.totalTasks++;
      if (t.status === 'CONCLUIDA') m.completed++;
      if (t.status === 'EM_ANDAMENTO') m.inProgress++;
      if (t.status === 'BLOQUEADA') m.blocked++;
      if (t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)) m.overdue++;
    }
    const members = [...memberMap.values()].map(m => {
      if (m.completed === 0) return { ...m, score: 0 };
      const total = m.totalTasks || 1;
      const memberScore = Math.min(100, Math.max(0, Math.round((m.completed / total) * 70 + (1 - m.overdue / total) * 30)));
      return { ...m, score: memberScore };
    });
    members.sort((a, b) => a.score - b.score);

    res.json({
      success: true,
      data: {
        area: { id: area.id, label: area.label, gestorTipo: area.gestorTipo, manager: area.manager },
        metrics: { score, weekTrend, totalTasks, completed, overdue, blocked, inProgress, open, awaiting, alertCount: alerts.length },
        members,
        tasks,
        alerts,
        recentHistory,
        meetings,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/team', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    const { areaId } = req.query as Record<string, string | undefined>;

    const taskWhere: any = { assignedToId: { not: null } };
    if (areaId) taskWhere.areaId = areaId;

    const [tasks, allAreas] = await Promise.all([
      prisma.dailyTask.findMany({
        where: taskWhere,
        select: {
          status: true,
          dueDate: true,
          areaId: true,
          assignedTo: { select: { id: true, name: true, email: true, role: true, apelido: true, bio: true, phone: true, picture: true, statusMessage: true, coverImage: true, profileColor: true, linkedinUrl: true } },
        },
      }),
      prisma.dailyArea.findMany({
        where: { isActive: true },
        select: { id: true, managerId: true },
      }),
    ]);

    const managerIds = new Set(allAreas.filter(a => a.managerId).map(a => a.managerId!));
    const areasIMange = new Set(allAreas.filter(a => a.managerId === userId).map(a => a.id));
    const canViewPerformance = isAdmin || areasIMange.size > 0;

    const now = new Date();
    const memberMap = new Map<string, {
      id: string; name: string; email: string; role: string; avatar: string; areaId: string; isManager: boolean;
      apelido: string | null; bio: string | null; phone: string | null; picture: string | null; statusMessage: string | null;
      coverImage: string | null; profileColor: string | null; linkedinUrl: string | null;
      totalTasks: number; completed: number; inProgress: number; overdue: number; blocked: number;
    }>();

    for (const t of tasks) {
      if (!t.assignedTo) continue;
      const uid = t.assignedTo.id;
      if (!memberMap.has(uid)) {
        const nameParts = t.assignedTo.name.split(' ');
        const avatar = (nameParts[0]?.[0] ?? '') + (nameParts[nameParts.length - 1]?.[0] ?? '');
        const u = t.assignedTo as any;
        memberMap.set(uid, {
          id: uid,
          name: t.assignedTo.name,
          email: t.assignedTo.email,
          role: t.assignedTo.role ?? 'user',
          avatar: avatar.toUpperCase(),
          areaId: t.areaId ?? '',
          isManager: managerIds.has(uid),
          apelido: u.apelido ?? null,
          bio: u.bio ?? null,
          phone: u.phone ?? null,
          picture: u.picture ?? null,
          statusMessage: u.statusMessage ?? null,
          coverImage: u.coverImage ?? null,
          profileColor: u.profileColor ?? null,
          linkedinUrl: u.linkedinUrl ?? null,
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
      if (m.completed === 0) return { ...m, score: 0, weekTrend: 0 };
      const total = m.totalTasks || 1;
      const completionRate = m.completed / total;
      const overdueRate = m.overdue / total;
      const score = Math.min(100, Math.max(0, Math.round(completionRate * 70 + (1 - overdueRate) * 30)));
      return { ...m, score, weekTrend: 0 };
    });

    members.sort((a, b) => a.score - b.score);

    res.json({
      success: true,
      data: members,
      canViewPerformance,
      managedAreaIds: [...areasIMange],
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
