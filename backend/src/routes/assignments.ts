import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import type { ChecklistAssignmentStatus } from '@prisma/client';
import { ChecklistAssignmentService, type ListAssignmentsFilters } from '../services/vehicle/checklistAssignmentService';
import { ChecklistNotificationService } from '../services/vehicle/checklistNotificationService';
import { logger } from '../utils/logger';

const router = express.Router();
router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/checklist-assignments (query: assignedToId, templateId, groupId, status, limit, offset)
router.get('/', async (req, res: Response) => {
  try {
    const assignedToId = typeof req.query['assignedToId'] === 'string' ? req.query['assignedToId'] : undefined;
    const templateId = typeof req.query['templateId'] === 'string' ? req.query['templateId'] : undefined;
    const groupId = typeof req.query['groupId'] === 'string' ? req.query['groupId'] : undefined;
    const statusParam = req.query['status'];
    const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'] as const;
    const status = typeof statusParam === 'string' && validStatuses.includes(statusParam as typeof validStatuses[number])
      ? (statusParam as typeof validStatuses[number])
      : undefined;
    const limit = req.query['limit'] != null ? Number(req.query['limit']) : 50;
    const offset = req.query['offset'] != null ? Number(req.query['offset']) : 0;
    const filters: ListAssignmentsFilters = { limit, offset };
    if (assignedToId) filters.assignedToId = assignedToId;
    if (templateId) filters.templateId = templateId;
    if (groupId) filters.groupId = groupId;
    if (status) filters.status = status as ChecklistAssignmentStatus;
    const result = await ChecklistAssignmentService.listAssignments(filters);
    return res.json({ success: true, data: result.items, total: result.total });
  } catch (error: unknown) {
    logger.error('Assignments list:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar designações' });
  }
});

// GET /api/checklist-assignments/my (designações do usuário logado)
router.get('/my', async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const result = await ChecklistAssignmentService.listAssignments({
      assignedToId: userId,
      limit: 100,
      offset: 0,
    });
    return res.json({ success: true, data: result.items, total: result.total });
  } catch (error: unknown) {
    logger.error('Assignments my:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar minhas designações' });
  }
});

// GET /api/checklist-assignments/my-pending (designações PENDING do usuário — diretas, por grupo, ou gerais)
router.get('/my-pending', async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });

    const { prisma } = await import('../lib/prisma');

    // Buscar grupos do usuário (via DriverGroup)
    const userGroups = await prisma.driverGroup.findMany({
      where: { driverId: userId },
      select: { groupId: true },
    });
    const groupIds = userGroups.map((g: { groupId: string }) => g.groupId);

    // Buscar designações pendentes: diretas ao user OU ao grupo do user OU gerais
    const assignments = await prisma.checklistAssignment.findMany({
      where: {
        status: 'PENDING',
        isActive: true,
        OR: [
          { assignedToId: userId },
          ...(groupIds.length > 0 ? [{ groupId: { in: groupIds } }] : []),
          { assignedToId: null, groupId: null }, // gerais
        ],
      },
      include: {
        template: { select: { id: true, name: true, isActive: true } },
        group: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    // Filtrar apenas templates ativos
    const active = assignments.filter((a) => a.template?.isActive !== false);

    return res.json({ success: true, data: active });
  } catch (error: unknown) {
    logger.error('Assignments my-pending:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar designações pendentes' });
  }
});

// GET /api/checklist-assignments/:id
router.get('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const data = await ChecklistAssignmentService.getAssignment(id);
    if (!data) return res.status(404).json({ success: false, message: 'Designação não encontrada' });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Assignments get:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao buscar designação' });
  }
});

// POST /api/checklist-assignments
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const templateId = req.body?.templateId;
    if (!templateId) return res.status(400).json({ success: false, message: 'templateId é obrigatório' });
    const assignedToId = typeof req.body?.assignedToId === 'string' ? req.body.assignedToId : null;
    const groupId = typeof req.body?.groupId === 'string' ? req.body.groupId : null;
    const dueDate = req.body?.dueDate != null ? new Date(req.body.dueDate) : null;
    const recurrenceType = req.body?.recurrenceType === 'recurring' ? 'recurring' : 'once';
    const recurrenceDays = recurrenceType === 'recurring' && typeof req.body?.recurrenceDays === 'number' && req.body.recurrenceDays > 0
      ? req.body.recurrenceDays
      : null;
    const createdById = getUserId(req);

    // Calcular nextDueDate para recorrentes
    let nextDueDate: Date | null = null;
    if (recurrenceType === 'recurring' && recurrenceDays) {
      const base = dueDate ?? new Date();
      nextDueDate = new Date(base.getTime() + recurrenceDays * 24 * 60 * 60 * 1000);
    }

    const assignment = await ChecklistAssignmentService.createAssignment({
      templateId,
      assignedToId,
      groupId,
      dueDate,
      createdById: createdById || null,
      recurrenceType,
      recurrenceDays,
      nextDueDate,
    });
    if (assignedToId && assignment) {
      try {
        const templateName = assignment.template?.name ?? 'Checklist';
        const createdByName = (req.user as { name?: string } | undefined)?.name;
        await ChecklistNotificationService.notifyAssignmentCreated({
          assignmentId: assignment.id,
          assignedToUserId: assignedToId,
          templateName,
          ...(createdByName ? { createdByName } : {}),
        });
      } catch (_err) {
        // ignore notification errors
      }
    }
    return res.json({ success: true, data: assignment });
  } catch (error: unknown) {
    logger.error('Assignments create:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar designação' });
  }
});

// PUT /api/checklist-assignments/:id
router.put('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const input = {
      ...(req.body?.assignedToId !== undefined && { assignedToId: req.body.assignedToId }),
      ...(req.body?.groupId !== undefined && { groupId: req.body.groupId }),
      ...(req.body?.dueDate !== undefined && { dueDate: req.body.dueDate == null ? null : new Date(req.body.dueDate) }),
      ...(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'].includes(req.body?.status) && { status: req.body.status }),
    };
    const data = await ChecklistAssignmentService.updateAssignment(id, input);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Assignments update:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao atualizar designação' });
  }
});

// DELETE /api/checklist-assignments/:id
router.delete('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    await ChecklistAssignmentService.deleteAssignment(id);
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('Assignments delete:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir designação' });
  }
});

export const assignmentRoutes = router;
