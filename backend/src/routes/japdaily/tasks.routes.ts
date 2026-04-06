import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { ModulePermissionService } from '../../services/modulePermissionService';
import { isJapDailyFullScope, personalTaskOrFilter } from '../../services/japdaily/japdailyScope';
import { JapDailyTaskCalendarSync } from '../../services/japdaily/japdailyTaskCalendarSync';
import { transitionTaskStatus, DailyTaskServiceError } from '../../services/japdaily/taskService';
type DailyTaskStatus = string;
type DailyTaskPriority = string;
type DailyTaskComplexity = string;
import { notifyTaskAssigned, notifyTaskStatusChanged } from '../../services/japdaily/slackService';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, areaId, assignedToId, priority, search, limit, offset } = req.query as Record<string, string | undefined>;
    const take = Math.min(parseInt(limit || '100', 10), 500);
    const skip = parseInt(offset || '0', 10);

    const where: any = {};
    if (status && status !== 'ALL') where.status = status as DailyTaskStatus;
    if (areaId) where.areaId = areaId;
    if (assignedToId === 'me') where.assignedToId = req.user!.id;
    else if (assignedToId) where.assignedToId = assignedToId;
    if (priority) where.priority = priority as DailyTaskPriority;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const perm = await ModulePermissionService.getUserModulePermissions(req.user!.id, 'japdaily');
    const fullScope = await isJapDailyFullScope(req.user!.id, req.user!.role, perm);
    if (!fullScope) {
      const personal = personalTaskOrFilter(req.user!.id);
      const copy = { ...where };
      Object.keys(where).forEach(k => delete (where as Record<string, unknown>)[k]);
      if (Object.keys(copy).length === 0) {
        Object.assign(where, personal);
      } else {
        where.AND = [copy, personal];
      }
    }

    const [tasks, total] = await Promise.all([
      prisma.dailyTask.findMany({
        where,
        include: {
          area: { select: { id: true, label: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
        take,
        skip,
      }),
      prisma.dailyTask.count({ where }),
    ]);

    res.json({ success: true, data: tasks, total });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const task = await prisma.dailyTask.findUnique({
      where: { id },
      include: {
        area: { select: { id: true, label: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true } },
        history: {
          include: { changedBy: { select: { id: true, name: true } } },
          orderBy: { changedAt: 'desc' },
        },
      },
    });
    if (!task) {
      res.status(404).json({ success: false, message: 'Tarefa não encontrada.' });
      return;
    }
    const perm = await ModulePermissionService.getUserModulePermissions(req.user!.id, 'japdaily');
    const fullScope = await isJapDailyFullScope(req.user!.id, req.user!.role, perm);
    if (!fullScope) {
      const uid = req.user!.id;
      const ok = task.assignedToId === uid || task.coResponsibleId === uid;
      if (!ok) {
        res.status(403).json({ success: false, message: 'Você só pode ver tarefas atribuídas a você ou em que é co-responsável.' });
        return;
      }
    }
    res.json({ success: true, data: task });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, areaId, priority, complexity, dueDate, assignedToId, tags, origin } = req.body;
    if (!title || title.trim().length < 10) {
      res.status(400).json({ success: false, message: 'Título deve ter pelo menos 10 caracteres.' });
      return;
    }
    if (!areaId) {
      res.status(400).json({ success: false, message: 'Área é obrigatória.' });
      return;
    }

    const task = await prisma.dailyTask.create({
      data: {
        title: title.trim(),
        description: description || null,
        areaId,
        priority: (priority as DailyTaskPriority) || 'NORMAL',
        complexity: (complexity as DailyTaskComplexity) || 'SIMPLES',
        dueDate: dueDate ? new Date(dueDate) : null,
        assignedToId: assignedToId || req.user!.id,
        createdById: req.user!.id,
        tags: tags || [],
        origin: origin || 'Auto-registro',
      },
      include: {
        area: { select: { id: true, label: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (JapDailyTaskCalendarSync.enabled() && task.dueDate) {
      void JapDailyTaskCalendarSync.syncAfterCreate({
        id: task.id,
        title: task.title,
        dueDate: task.dueDate,
        area: { label: task.area.label },
        createdBy: task.createdBy,
        assignedTo: task.assignedTo,
      }).catch((err: unknown) => {
        logger.warn('JapDaily Calendar sync (create)', { error: err instanceof Error ? err.message : String(err) });
      });
    }

    notifyTaskAssigned({
      id: task.id,
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate,
      assignedToId: task.assignedToId,
      createdById: req.user!.id,
    }).catch(() => {});

    res.status(201).json({ success: true, data: task });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const { title, description, areaId, priority, complexity, dueDate, assignedToId, tags } = req.body;
    const data: any = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (areaId !== undefined) data.areaId = areaId;
    if (priority !== undefined) data.priority = priority;
    if (complexity !== undefined) data.complexity = complexity;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
    if (assignedToId !== undefined) data.assignedToId = assignedToId;
    if (tags !== undefined) data.tags = tags;

    const touchCalendar = dueDate !== undefined || assignedToId !== undefined;
    const existing = touchCalendar && JapDailyTaskCalendarSync.enabled()
      ? await prisma.dailyTask.findUnique({
          where: { id },
          include: {
            area: { select: { label: true } },
            assignedTo: { select: { email: true, name: true } },
            createdBy: { select: { email: true, name: true } },
          },
        })
      : null;

    const task = await prisma.dailyTask.update({
      where: { id },
      data,
      include: {
        area: { select: { id: true, label: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (existing && touchCalendar) {
      void JapDailyTaskCalendarSync.resyncAfterUpdate(
        {
          id: existing.id,
          title: existing.title,
          dueDate: existing.dueDate,
          calendarEventIdCreator: existing.calendarEventIdCreator,
          calendarEventIdAssignee: existing.calendarEventIdAssignee,
          createdBy: existing.createdBy,
          assignedTo: existing.assignedTo,
          area: existing.area,
        },
        {
          id: task.id,
          title: task.title,
          dueDate: task.dueDate,
          area: { label: task.area.label },
          createdBy: task.createdBy,
          assignedTo: task.assignedTo,
        },
      ).catch(() => {});
    }

    res.json({ success: true, data: task });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/status', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const { status, conclusionText, blockReason } = req.body;
    if (!status) {
      res.status(400).json({ success: false, message: 'Status é obrigatório.' });
      return;
    }
    const task = await transitionTaskStatus(id, status as DailyTaskStatus, req.user!.id, { conclusionText, blockReason });

    const changer = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { name: true } });
    notifyTaskStatusChanged(
      { id: task.id, title: task.title, status: task.status, assignedToId: task.assignedToId, createdById: task.createdById ?? '' },
      changer?.name ?? 'Sistema',
    ).catch(() => {});

    res.json({ success: true, data: task });
  } catch (err: any) {
    if (err instanceof DailyTaskServiceError) {
      res.status(err.statusCode).json({ success: false, message: err.message, code: err.code });
      return;
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/assign', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const { assignedToId } = req.body;
    if (!assignedToId) {
      res.status(400).json({ success: false, message: 'assignedToId é obrigatório.' });
      return;
    }
    const existing =
      JapDailyTaskCalendarSync.enabled()
        ? await prisma.dailyTask.findUnique({
            where: { id },
            include: {
              area: { select: { label: true } },
              assignedTo: { select: { email: true, name: true } },
              createdBy: { select: { email: true, name: true } },
            },
          })
        : null;

    const task = await prisma.dailyTask.update({
      where: { id },
      data: { assignedToId },
      include: {
        area: { select: { id: true, label: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (existing && JapDailyTaskCalendarSync.enabled() && (existing.dueDate || task.dueDate)) {
      void JapDailyTaskCalendarSync.resyncAfterUpdate(
        {
          id: existing.id,
          title: existing.title,
          dueDate: existing.dueDate,
          calendarEventIdCreator: existing.calendarEventIdCreator,
          calendarEventIdAssignee: existing.calendarEventIdAssignee,
          createdBy: existing.createdBy,
          assignedTo: existing.assignedTo,
          area: existing.area,
        },
        {
          id: task.id,
          title: task.title,
          dueDate: task.dueDate,
          area: { label: task.area.label },
          createdBy: task.createdBy,
          assignedTo: task.assignedTo,
        },
      ).catch(() => {});
    }

    res.json({ success: true, data: task });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/area/:areaId', async (req: AuthRequest, res: Response) => {
  try {
    const areaId = req.params['areaId']!;
    const tasks = await prisma.dailyTask.findMany({
      where: { areaId },
      include: {
        area: { select: { id: true, label: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    });
    res.json({ success: true, data: tasks, total: tasks.length });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/user/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.params['userId']!;
    const tasks = await prisma.dailyTask.findMany({
      where: { assignedToId: userId },
      include: {
        area: { select: { id: true, label: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    });
    res.json({ success: true, data: tasks, total: tasks.length });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    if (JapDailyTaskCalendarSync.enabled()) {
      const row = await prisma.dailyTask.findUnique({
        where: { id },
        include: {
          createdBy: { select: { email: true } },
          assignedTo: { select: { email: true } },
        },
      });
      if (row) {
        await JapDailyTaskCalendarSync.removeCalendarEvents({
          calendarEventIdCreator: row.calendarEventIdCreator,
          calendarEventIdAssignee: row.calendarEventIdAssignee,
          createdBy: row.createdBy,
          assignedTo: row.assignedTo,
        });
      }
    }
    await prisma.dailyTask.delete({ where: { id } });
    res.json({ success: true, message: 'Tarefa removida.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
