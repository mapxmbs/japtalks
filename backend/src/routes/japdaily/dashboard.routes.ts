import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { ModulePermissionService } from '../../services/modulePermissionService';
import { calculateAreaScore } from '../../services/japdaily/scoreService';
import { getPersonalDailyAreaIds, isJapDailyFullScope, personalTaskOrFilter } from '../../services/japdaily/japdailyScope';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

type TaskLite = { id: string; areaId: string; status: string; dueDate: Date | null; completedAt: Date | null };

function buildExecutiveMetricsForAreas(
  areas: { id: string; label: string }[],
  tasksByArea: Map<string, TaskLite[]>,
  alertCountMap: Map<string, number>,
  topAlertMap: Map<string, string>,
  lastScoreMap: Map<string, number>,
  now: Date,
) {
  return areas.map(area => {
    const tasks = tasksByArea.get(area.id) ?? [];
    const totalTasks = tasks.length;
    const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
    const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
    const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;
    const inProgress = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;

    const withDeadline = tasks.filter(t => t.dueDate && t.status !== 'CANCELADA');
    let score = 100;
    if (withDeadline.length > 0) {
      const overdueCount = withDeadline.filter(t => {
        if (t.status === 'CONCLUIDA' && t.completedAt && t.dueDate) return t.completedAt > t.dueDate;
        if (t.dueDate && t.dueDate < now && t.status !== 'CONCLUIDA') return true;
        return false;
      }).length;
      if (overdueCount > 0) {
        score = Math.max(0, Math.round((1 - overdueCount / withDeadline.length) * 100));
      }
    }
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
}

router.get('/executive', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  try {
    const perm = await ModulePermissionService.getUserModulePermissions(userId, 'japdaily');
    const fullScope = await isJapDailyFullScope(userId, req.user!.role, perm);

    const now = new Date();
    const lastWeek = new Date(now);
    lastWeek.setDate(lastWeek.getDate() - 7);

    if (fullScope) {
      const [areas, allTasks, alertCounts, topAlerts, lastScores] = await Promise.all([
        prisma.dailyArea.findMany({ where: { isActive: true }, orderBy: { label: 'asc' } }),
        prisma.dailyTask.findMany({ select: { id: true, areaId: true, status: true, dueDate: true, completedAt: true } }),
        prisma.dailyAlert.groupBy({ by: ['areaId'], where: { status: 'ATIVO' }, _count: true }),
        prisma.dailyAlert.findMany({
          where: { status: 'ATIVO' },
          orderBy: { createdAt: 'desc' },
          distinct: ['areaId' as any],
          select: { areaId: true, title: true },
        }),
        prisma.dailyScore.findMany({
          where: { date: { gte: lastWeek } },
          orderBy: { date: 'desc' },
          distinct: ['areaId' as any],
          select: { areaId: true, score: true },
        }),
      ]);

      const tasksByArea = new Map<string, TaskLite[]>();
      for (const t of allTasks) {
        const arr = tasksByArea.get(t.areaId) ?? [];
        arr.push(t);
        tasksByArea.set(t.areaId, arr);
      }

      const alertCountMap = new Map(alertCounts.map(r => [r.areaId, r._count]));
      const topAlertMap = new Map(topAlerts.map(r => [r.areaId, r.title]));
      const lastScoreMap = new Map(lastScores.map(r => [r.areaId, Number(r.score)]));

      const metrics = buildExecutiveMetricsForAreas(areas, tasksByArea, alertCountMap, topAlertMap, lastScoreMap, now);
      res.json({ success: true, data: metrics, scope: 'full' });
      return;
    }

    const personalAreaIds = await getPersonalDailyAreaIds(userId);
    if (personalAreaIds.length === 0) {
      res.json({ success: true, data: [], scope: 'personal' });
      return;
    }

    const [areas, allTasks, alertCounts, topAlerts, lastScores] = await Promise.all([
      prisma.dailyArea.findMany({ where: { isActive: true, id: { in: personalAreaIds } }, orderBy: { label: 'asc' } }),
      prisma.dailyTask.findMany({
        where: {
          AND: [{ areaId: { in: personalAreaIds } }, personalTaskOrFilter(userId)],
        },
        select: { id: true, areaId: true, status: true, dueDate: true, completedAt: true },
      }),
      // Alertas pessoais e avisos gerais do setor (targetType AREA): um registro por destinatário com personId = usuário.
      prisma.dailyAlert.groupBy({
        by: ['areaId'],
        where: { status: 'ATIVO', personId: userId },
        _count: true,
      }),
      prisma.dailyAlert.findMany({
        where: { status: 'ATIVO', personId: userId },
        orderBy: { createdAt: 'desc' },
        distinct: ['areaId' as any],
        select: { areaId: true, title: true },
      }),
      prisma.dailyScore.findMany({
        where: { userId, date: { gte: lastWeek } },
        orderBy: { date: 'desc' },
        distinct: ['areaId' as any],
        select: { areaId: true, score: true },
      }),
    ]);

    const tasksByArea = new Map<string, TaskLite[]>();
    for (const t of allTasks) {
      const arr = tasksByArea.get(t.areaId) ?? [];
      arr.push(t);
      tasksByArea.set(t.areaId, arr);
    }

    const alertCountMap = new Map(alertCounts.map(r => [r.areaId, r._count]));
    const topAlertMap = new Map(topAlerts.map(r => [r.areaId, r.title]));
    const lastScoreMap = new Map(lastScores.map(r => [r.areaId, Number(r.score)]));

    const metrics = buildExecutiveMetricsForAreas(areas, tasksByArea, alertCountMap, topAlertMap, lastScoreMap, now);
    res.json({ success: true, data: metrics, scope: 'personal' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/area/:areaId', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const perm = await ModulePermissionService.getUserModulePermissions(userId, 'japdaily');
    const fullScope = await isJapDailyFullScope(userId, req.user!.role, perm);

    const areaId = req.params['areaId']!;
    if (!fullScope) {
      const allowed = await getPersonalDailyAreaIds(userId);
      if (!allowed.includes(areaId)) {
        res.status(403).json({ success: false, message: 'Você só pode ver detalhes das áreas onde possui tarefas ou quadros.' });
        return;
      }
    }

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

    const taskWhere = fullScope
      ? { areaId }
      : { AND: [{ areaId }, personalTaskOrFilter(userId)] };

    const [tasks, scoreFull, lastScore, alerts, recentHistory, meetings] = await Promise.all([
      prisma.dailyTask.findMany({
        where: taskWhere,
        include: {
          area: { select: { id: true, label: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
      }),
      fullScope ? calculateAreaScore(areaId) : Promise.resolve(0),
      fullScope
        ? prisma.dailyScore.findFirst({
            where: { areaId, date: { gte: lastWeek } },
            orderBy: { date: 'desc' },
          })
        : prisma.dailyScore.findFirst({
            where: { userId, areaId, date: { gte: lastWeek } },
            orderBy: { date: 'desc' },
          }),
      prisma.dailyAlert.findMany({
        where: fullScope ? { areaId, status: 'ATIVO' } : { areaId, status: 'ATIVO', personId: userId },
        include: {
          person: { select: { id: true, name: true } },
          area: { select: { id: true, label: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.dailyTaskHistory.findMany({
        where: fullScope
          ? { task: { areaId } }
          : { task: { AND: [{ areaId }, personalTaskOrFilter(userId)] } },
        include: {
          task: { select: { id: true, title: true } },
          changedBy: { select: { id: true, name: true } },
        },
        orderBy: { changedAt: 'desc' },
        take: 20,
      }),
      prisma.dailyMeeting.findMany({
        where: fullScope
          ? { areaId }
          : {
              areaId,
              OR: [
                { createdById: userId },
                { participants: { some: { userId } } },
              ],
            },
        include: {
          area: { select: { id: true, label: true } },
          participants: { include: { user: { select: { id: true, name: true } } } },
        },
        orderBy: { date: 'desc' },
        take: 5,
      }),
    ]);

    const taskLites: TaskLite[] = tasks.map(t => ({
      id: t.id,
      areaId: t.areaId,
      status: t.status,
      dueDate: t.dueDate,
      completedAt: t.completedAt,
    }));
    const metricsSlice = buildExecutiveMetricsForAreas(
      [{ id: area.id, label: area.label }],
      new Map([[area.id, taskLites]]),
      new Map([[area.id, alerts.length]]),
      new Map(),
      new Map(lastScore ? [[area.id, Number(lastScore.score)]] : []),
      now,
    );
    const score = fullScope ? scoreFull : metricsSlice[0]?.score ?? 100;

    const totalTasks = tasks.length;
    const completed = tasks.filter(t => t.status === 'CONCLUIDA').length;
    const overdue = tasks.filter(t => t.dueDate && t.dueDate < now && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
    const blocked = tasks.filter(t => t.status === 'BLOQUEADA').length;
    const inProgress = tasks.filter(t => t.status === 'EM_ANDAMENTO').length;
    const open = tasks.filter(t => t.status === 'ABERTA').length;
    const awaiting = tasks.filter(t => t.status === 'AGUARDANDO_APROVACAO').length;
    const weekTrend = lastScore ? score - Number(lastScore.score) : 0;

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
      const total = m.totalTasks || 1;
      const memberScore = m.overdue > 0 ? Math.max(0, Math.round((1 - m.overdue / total) * 100)) : 100;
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
          assignedTo: { select: { id: true, name: true, email: true, role: true, apelido: true, phone: true, picture: true, statusMessage: true, coverImage: true, linkedinUrl: true } },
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
      apelido: string | null; phone: string | null; picture: string | null; statusMessage: string | null;
      coverImage: string | null; linkedinUrl: string | null;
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
          phone: u.phone ?? null,
          picture: u.picture ?? null,
          statusMessage: u.statusMessage ?? null,
          coverImage: u.coverImage ?? null,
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
      const total = m.totalTasks || 1;
      const score = m.overdue > 0 ? Math.max(0, Math.round((1 - m.overdue / total) * 100)) : 100;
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
