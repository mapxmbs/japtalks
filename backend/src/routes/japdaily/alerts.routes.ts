import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { ModulePermissionService } from '../../services/modulePermissionService';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, severity, search, scope } = req.query as Record<string, string | undefined>;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    if (!isAdmin) {
      const perm = await ModulePermissionService.getUserModulePermissions(userId, 'japdaily');
      if (!perm?.canAccessJapDailyTeam) {
        res.status(403).json({ success: false, message: 'Acesso restrito a gestores e administradores.' });
        return;
      }
    }

    const where: any = {};

    if (status && status !== 'all') where.status = status;
    if (severity && severity !== 'all') where.severity = severity;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    switch (scope) {
      case 'created-by-me':
        where.createdById = userId;
        break;
      case 'assigned-to-me':
        where.personId = userId;
        break;
      case 'my-area': {
        const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: userId }, select: { id: true } });
        const areaIds = managedAreas.map(a => a.id);
        if (areaIds.length > 0) {
          where.areaId = { in: areaIds };
        } else {
          where.personId = userId;
        }
        break;
      }
      case 'my-team': {
        const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: userId }, select: { id: true } });
        const areaIds = managedAreas.map(a => a.id);
        if (areaIds.length > 0) {
          where.areaId = { in: areaIds };
        }
        break;
      }
      default:
        if (!isAdmin) {
          const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: userId }, select: { id: true } });
          const areaIds = managedAreas.map(a => a.id);
          where.OR = [
            { personId: userId },
            { createdById: userId },
            ...(areaIds.length > 0 ? [{ areaId: { in: areaIds } }] : []),
            ...(where.OR || []),
          ];
        }
        break;
    }

    const alerts = await prisma.dailyAlert.findMany({
      where,
      include: {
        person: { select: { id: true, name: true } },
        area: { select: { id: true, label: true } },
        createdBy: { select: { id: true, name: true } },
        silencedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ status: 'asc' }, { severity: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ success: true, data: alerts });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/my-alerts', async (req: AuthRequest, res: Response) => {
  try {
    const alerts = await prisma.dailyAlert.findMany({
      where: { personId: req.user!.id, status: 'ATIVO' },
      include: {
        area: { select: { id: true, label: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
    });
    res.json({ success: true, data: alerts });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, severity, targetType, personId, areaId, targetUserIds } = req.body;
    if (!title || !areaId) { res.status(400).json({ success: false, message: 'title and areaId are required.' }); return; }

    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    if (!isAdmin) {
      const area = await prisma.dailyArea.findUnique({ where: { id: areaId } });
      if (!area || area.managerId !== userId) {
        res.status(403).json({ success: false, message: 'Gestores só podem criar alertas para seu próprio setor.' }); return;
      }
    }

    const validSeverity = ['CRITICAL', 'WARNING', 'INFO'].includes(severity) ? severity : 'INFO';
    const created: any[] = [];

    if (targetType === 'AREA') {
      const tasks = await prisma.dailyTask.findMany({
        where: { areaId, assignedToId: { not: null } },
        select: { assignedToId: true },
        distinct: ['assignedToId'],
      });
      const memberIds = tasks.map(t => t.assignedToId!).filter(Boolean);
      const uniqueIds = [...new Set(memberIds)];

      for (const pid of uniqueIds) {
        const alert = await prisma.dailyAlert.create({
          data: {
            type: 'MANUAL',
            severity: validSeverity,
            title,
            description: description || null,
            personId: pid,
            areaId,
            targetType: 'AREA',
            createdById: userId,
          },
        });
        created.push(alert);
      }
    } else if (targetUserIds?.length) {
      for (const pid of targetUserIds) {
        const alert = await prisma.dailyAlert.create({
          data: {
            type: 'MANUAL',
            severity: validSeverity,
            title,
            description: description || null,
            personId: pid,
            areaId,
            targetType: 'PERSON',
            createdById: userId,
          },
        });
        created.push(alert);
      }
    } else if (personId) {
      const alert = await prisma.dailyAlert.create({
        data: {
          type: 'MANUAL',
          severity: validSeverity,
          title,
          description: description || null,
          personId,
          areaId,
          targetType: 'PERSON',
          createdById: userId,
        },
      });
      created.push(alert);
    } else {
      res.status(400).json({ success: false, message: 'personId, targetUserIds or targetType=AREA required.' }); return;
    }

    res.status(201).json({ success: true, data: created, count: created.length });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/silence', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const isAdm = req.user!.role === 'admin';
    if (!isAdm) {
      const alert = await prisma.dailyAlert.findUnique({ where: { id }, select: { personId: true, areaId: true } });
      if (!alert) { res.status(404).json({ success: false, message: 'Alerta não encontrado.' }); return; }
      const isOwner = alert.personId === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === alert.areaId);
      if (!isOwner && !isManager) { res.status(403).json({ success: false, message: 'Sem permissão para silenciar este alerta.' }); return; }
    }
    const updated = await prisma.dailyAlert.update({
      where: { id },
      data: { status: 'SILENCIADO', silencedById: req.user!.id, silencedAt: new Date() },
    });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/resolve', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const isAdm = req.user!.role === 'admin';
    if (!isAdm) {
      const alert = await prisma.dailyAlert.findUnique({ where: { id }, select: { personId: true, areaId: true } });
      if (!alert) { res.status(404).json({ success: false, message: 'Alerta não encontrado.' }); return; }
      const isOwner = alert.personId === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === alert.areaId);
      if (!isOwner && !isManager) { res.status(403).json({ success: false, message: 'Sem permissão para resolver este alerta.' }); return; }
    }
    const updated = await prisma.dailyAlert.update({
      where: { id },
      data: { status: 'RESOLVIDO', resolvedAt: new Date() },
    });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const isAdm = req.user!.role === 'admin';
    if (!isAdm) {
      const alert = await prisma.dailyAlert.findUnique({ where: { id }, select: { createdById: true, areaId: true } });
      if (!alert) { res.status(404).json({ success: false, message: 'Alerta não encontrado.' }); return; }
      const isCreator = alert.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === alert.areaId);
      if (!isCreator && !isManager) { res.status(403).json({ success: false, message: 'Sem permissão para excluir este alerta.' }); return; }
    }
    await prisma.dailyAlert.delete({ where: { id } });
    res.json({ success: true, message: 'Alerta excluído.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
