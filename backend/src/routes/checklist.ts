import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { ChecklistService, type StepsData } from '../services/vehicle/checklistService';
import { logger } from '../utils/logger';
import { prisma } from '../lib/prisma';

const router = express.Router();

router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/checklist/my-resources — veículos e motoristas acessíveis ao usuário logado
// Admin/manager: tudo. Demais: filtrado pelos grupos do driver vinculado ao userId.
router.get('/my-resources', requirePermission('vehicle.checklist.view'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const user = req.user as { id: string; role?: string } | undefined;
    const isAdmin = user?.role === 'admin' || user?.role === 'manager';

    // Buscar driver vinculado ao user
    const driver = await prisma.driver.findUnique({ where: { userId } });

    let vehicles: any[];
    let drivers: any[];

    if (isAdmin || !driver) {
      // Admin ou user sem driver vinculado: mostra tudo
      vehicles = await prisma.vehicle.findMany({
        where: { isActive: true },
        select: { id: true, plate: true, brand: true, model: true },
        orderBy: { plate: 'asc' },
      });
      drivers = await prisma.driver.findMany({
        select: { id: true, name: true, document: true, phone: true },
        orderBy: { name: 'asc' },
      });
    } else {
      // Buscar grupos do driver
      const driverGroups = await prisma.driverGroup.findMany({
        where: { driverId: driver.id },
        select: { groupId: true },
      });
      const groupIds = driverGroups.map(dg => dg.groupId);

      if (groupIds.length === 0) {
        // Driver sem grupo: só vê veículos atribuídos diretamente a ele
        const vehicleDrivers = await prisma.vehicleDriver.findMany({
          where: { driverId: driver.id },
          select: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
        });
        vehicles = vehicleDrivers.map(vd => vd.vehicle);
        drivers = [{ id: driver.id, name: driver.name, document: driver.document, phone: driver.phone }];
      } else {
        // Veículos dos mesmos grupos
        const vehicleGroups = await prisma.vehicleGroup.findMany({
          where: { groupId: { in: groupIds } },
          select: { vehicle: { select: { id: true, plate: true, brand: true, model: true, isActive: true } } },
        });
        const vehicleMap = new Map<string, any>();
        for (const vg of vehicleGroups) {
          if (vg.vehicle.isActive) {
            vehicleMap.set(vg.vehicle.id, { id: vg.vehicle.id, plate: vg.vehicle.plate, brand: vg.vehicle.brand, model: vg.vehicle.model });
          }
        }
        vehicles = Array.from(vehicleMap.values()).sort((a, b) => a.plate.localeCompare(b.plate));

        // Motoristas dos mesmos grupos
        const driverGroupsAll = await prisma.driverGroup.findMany({
          where: { groupId: { in: groupIds } },
          select: { driver: { select: { id: true, name: true, document: true, phone: true } } },
        });
        const driverMap = new Map<string, any>();
        for (const dg of driverGroupsAll) {
          driverMap.set(dg.driver.id, dg.driver);
        }
        drivers = Array.from(driverMap.values()).sort((a, b) => a.name.localeCompare(b.name));
      }
    }

    return res.json({ success: true, data: { vehicles, drivers } });
  } catch (error: any) {
    logger.error('Checklist my-resources:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar recursos' });
  }
});

// GET /api/checklist/sections
router.get('/sections', requirePermission('vehicle.checklist.view'), async (_req, res: Response) => {
  try {
    const data = await ChecklistService.listSections();
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist listSections:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar seções' });
  }
});

// POST /api/checklist/sections
router.post('/sections', requirePermission('vehicle.checklist.create'), async (req: AuthRequest, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ success: false, message: 'Nome da seção é obrigatório' });
    const data = await ChecklistService.createSection(name);
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist createSection:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar seção' });
  }
});

// POST /api/checklist/sections/:sectionId/items
router.post('/sections/:sectionId/items', requirePermission('vehicle.checklist.create'), async (req: AuthRequest, res: Response) => {
  try {
    const sectionId = req.params['sectionId'];
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!sectionId || !name)
      return res.status(400).json({ success: false, message: 'sectionId e name são obrigatórios' });
    const data = await ChecklistService.createSectionItem(sectionId, name);
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist createSectionItem:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar item' });
  }
});

// DELETE /api/checklist/items/:itemId
router.delete('/items/:itemId', requirePermission('vehicle.checklist.delete'), async (req, res: Response) => {
  try {
    const itemId = req.params['itemId'];
    if (!itemId) return res.status(400).json({ success: false, message: 'itemId é obrigatório' });
    await ChecklistService.deleteSectionItem(itemId);
    return res.json({ success: true });
  } catch (error: any) {
    logger.error('Checklist deleteSectionItem:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao excluir item' });
  }
});

// DELETE /api/checklist/sections/:sectionId
router.delete('/sections/:sectionId', requirePermission('vehicle.checklist.delete'), async (req, res: Response) => {
  try {
    const sectionId = req.params['sectionId'];
    if (!sectionId) return res.status(400).json({ success: false, message: 'sectionId é obrigatório' });
    await ChecklistService.deleteSection(sectionId);
    return res.json({ success: true });
  } catch (error: any) {
    logger.error('Checklist deleteSection:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao excluir seção' });
  }
});

// GET /api/checklist/executions
router.get('/executions', requirePermission('vehicle.checklist.view'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const templateId = typeof req.query['templateId'] === 'string' ? req.query['templateId'] : undefined;
    const reviewStatus = typeof req.query['reviewStatus'] === 'string' ? req.query['reviewStatus'] : undefined;
    const from = typeof req.query['from'] === 'string' ? req.query['from'] : undefined;
    const to = typeof req.query['to'] === 'string' ? req.query['to'] : undefined;
    const limit = req.query['limit'] != null ? Number(req.query['limit']) : 50;
    const params: { vehicleId?: string; templateId?: string; reviewStatus?: string; from?: string; to?: string; limit?: number; performedByUserId?: string } = { limit };
    if (vehicleId) params.vehicleId = vehicleId;
    if (templateId) params.templateId = templateId;
    if (reviewStatus) params.reviewStatus = reviewStatus;
    if (from) params.from = from;
    if (to) params.to = to;

    // Se o usuário NÃO tem canViewAllChecklists, filtrar apenas pelos seus próprios
    const user = req.user as { id: string; role?: string } | undefined;
    const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
    if (!isAdmin) {
      const perms = await prisma.vehicleModulePermission.findUnique({ where: { userId } });
      if (!perms?.canViewAllChecklists) {
        params.performedByUserId = userId;
      }
    }

    const data = await ChecklistService.listExecutions(params);
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist listExecutions:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar inspeções' });
  }
});

// GET /api/checklist/executions/:id
router.get('/executions/:id', requirePermission('vehicle.checklist.view'), async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const data = await ChecklistService.getExecution(id);
    if (!data) return res.status(404).json({ success: false, message: 'Inspeção não encontrada' });
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist getExecution:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar inspeção' });
  }
});

// POST /api/checklist/executions (create completed in one shot, as frontend does today)
router.post('/executions', requirePermission('vehicle.checklist.perform'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const vehicleId = req.body?.vehicleId;
    const items = req.body?.items;
    if (!vehicleId || !Array.isArray(items))
      return res.status(400).json({ success: false, message: 'vehicleId e items são obrigatórios' });
    const notes = typeof req.body?.notes === 'string' ? req.body.notes : undefined;
    const driverName = typeof req.body?.driverName === 'string' ? req.body.driverName : undefined;
    const driverId = typeof req.body?.driverId === 'string' ? req.body.driverId : undefined;
    const durationSeconds = req.body?.durationSeconds != null ? Number(req.body.durationSeconds) : undefined;
    const startLatitude = req.body?.startLatitude != null ? Number(req.body.startLatitude) : undefined;
    const startLongitude = req.body?.startLongitude != null ? Number(req.body.startLongitude) : undefined;
    const endLatitude = req.body?.endLatitude != null ? Number(req.body.endLatitude) : undefined;
    const endLongitude = req.body?.endLongitude != null ? Number(req.body.endLongitude) : undefined;
    const payload: Parameters<typeof ChecklistService.createExecution>[2] = { items };
    if (notes !== undefined) payload.notes = notes;
    if (driverName !== undefined) payload.driverName = driverName;
    if (driverId !== undefined) (payload as any).driverId = driverId;
    if (durationSeconds !== undefined) payload.durationSeconds = durationSeconds;
    if (startLatitude !== undefined) payload.startLatitude = startLatitude;
    if (startLongitude !== undefined) payload.startLongitude = startLongitude;
    if (endLatitude !== undefined) payload.endLatitude = endLatitude;
    if (endLongitude !== undefined) payload.endLongitude = endLongitude;
    const data = await ChecklistService.createExecution(vehicleId, userId, payload);

    // Se veio com assignmentId, marcar como COMPLETED e auto-regenerar se recorrente
    const assignmentId = typeof req.body?.assignmentId === 'string' ? req.body.assignmentId : null;
    if (assignmentId && data?.id) {
      try {
        // Vincular inspeção ao assignment
        await prisma.vehicleInspection.update({
          where: { id: data.id },
          data: { assignmentId },
        });

        // Buscar assignment para verificar recorrência
        const assignment = await prisma.checklistAssignment.findUnique({
          where: { id: assignmentId },
        });

        if (assignment) {
          // Marcar assignment como COMPLETED
          await prisma.checklistAssignment.update({
            where: { id: assignmentId },
            data: { status: 'COMPLETED' },
          });

          // Auto-regenerar se recorrente
          if (assignment.recurrenceType === 'recurring' && assignment.recurrenceDays && assignment.recurrenceDays > 0) {
            const nextDue = new Date(Date.now() + assignment.recurrenceDays * 24 * 60 * 60 * 1000);
            await prisma.checklistAssignment.create({
              data: {
                templateId: assignment.templateId,
                assignedToId: assignment.assignedToId,
                groupId: assignment.groupId,
                dueDate: nextDue,
                status: 'PENDING',
                recurrenceType: 'recurring',
                recurrenceDays: assignment.recurrenceDays,
                isActive: true,
                createdById: assignment.createdById,
              },
            });
            logger.info('Checklist recurrence: nova designação criada', {
              originalId: assignmentId,
              nextDue: nextDue.toISOString(),
              intervalDays: assignment.recurrenceDays,
            });
          }
        }
      } catch (assignErr: any) {
        logger.warn('Checklist assignment update failed (non-critical):', assignErr.message);
      }
    }

    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist createExecution:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao salvar checklist' });
  }
});

// POST /api/checklist/executions/draft (create draft)
router.post('/executions/draft', requirePermission('vehicle.checklist.perform'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const vehicleId = req.body?.vehicleId;
    if (!vehicleId) return res.status(400).json({ success: false, message: 'vehicleId é obrigatório' });
    const stepsData = req.body?.stepsData;
    const data = await ChecklistService.createDraft(
      vehicleId,
      userId,
      stepsData ? (stepsData as StepsData) : undefined
    );
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist createDraft:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar rascunho' });
  }
});

// PATCH /api/checklist/executions/:id/steps-data — atualiza steps_data (ex.: evidenceFileId após upload de fotos de defeito)
router.patch('/executions/:id/steps-data', requirePermission('vehicle.checklist.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const stepsData = req.body?.stepsData as StepsData | undefined;
    if (!stepsData || !Array.isArray(stepsData.items))
      return res.status(400).json({ success: false, message: 'stepsData.items é obrigatório' });
    const data = await ChecklistService.updateExecutionStepsData(id, stepsData);
    if (!data) return res.status(404).json({ success: false, message: 'Inspeção não encontrada' });
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist updateExecutionStepsData:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar stepsData' });
  }
});

// PUT /api/checklist/executions/:id (update draft)
router.put('/executions/:id', requirePermission('vehicle.checklist.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const stepsData = req.body?.stepsData as StepsData | undefined;
    const durationSeconds = req.body?.durationSeconds != null ? Number(req.body.durationSeconds) : undefined;
    const notes = typeof req.body?.notes === 'string' ? req.body.notes : undefined;
    const updatePayload: { stepsData?: StepsData; durationSeconds?: number; notes?: string } = {};
    if (stepsData !== undefined) updatePayload.stepsData = stepsData;
    if (durationSeconds !== undefined) updatePayload.durationSeconds = durationSeconds;
    if (notes !== undefined) updatePayload.notes = notes;
    const data = await ChecklistService.updateDraft(id, updatePayload);
    if (!data) return res.status(404).json({ success: false, message: 'Rascunho não encontrado ou já finalizado' });
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist updateDraft:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar rascunho' });
  }
});

// POST /api/checklist/executions/:id/complete
router.post('/executions/:id/complete', requirePermission('vehicle.checklist.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const signatureFileId = typeof req.body?.signatureFileId === 'string' ? req.body.signatureFileId : undefined;
    const finalNotes = typeof req.body?.finalNotes === 'string' ? req.body.finalNotes : undefined;
    const data = await ChecklistService.completeExecution(id, { signatureFileId, finalNotes });
    if (!data) return res.status(404).json({ success: false, message: 'Rascunho não encontrado ou já finalizado' });
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist completeExecution:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao finalizar checklist' });
  }
});

// PATCH /api/checklist/executions/:id/review (aprovar ou reprovar inspeção)
router.patch('/executions/:id/review', requirePermission('vehicle.checklist.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const performedBy = getUserId(req);
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const action = req.body?.action === 'reject' ? 'reject' : 'approve';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes : undefined;
    const items = Array.isArray(req.body?.items)
      ? (req.body.items as Array<{ sectionId: string; name: string; passed: boolean | null; description?: string }>)
      : undefined;
    const data = await ChecklistService.reviewExecution(id, {
      action,
      notes: notes ?? null,
      performedByUserId: performedBy,
      ...(items !== undefined ? { items } : {}),
    });
    if (!data) return res.status(404).json({ success: false, message: 'Inspeção não encontrada ou não finalizada' });
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist reviewExecution:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao revisar inspeção' });
  }
});

// POST /api/checklist/executions/:id/create-maintenance
router.post('/executions/:id/create-maintenance', requirePermission('vehicle.checklist.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    const performedBy = getUserId(req);
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const maintenance = await ChecklistService.createMaintenanceFromFailures(id, performedBy);
    if (!maintenance)
      return res
        .status(400)
        .json({ success: false, message: 'Inspeção não encontrada, já finalizada sem falhas ou sem falhas para OS' });
    const serialized = {
      ...maintenance,
      totalCost: Number(maintenance.totalCost),
      laborCost: maintenance.laborCost != null ? Number(maintenance.laborCost) : null,
      partsCost: maintenance.partsCost != null ? Number(maintenance.partsCost) : null,
      mileageAtService: maintenance.mileageAtService != null ? Number(maintenance.mileageAtService) : null,
    };
    return res.json({ success: true, data: serialized });
  } catch (error: any) {
    logger.error('Checklist createMaintenanceFromFailures:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar ordem de serviço' });
  }
});

// GET /api/checklist/analytics — dashboard de aderência e compliance
router.get('/analytics', requirePermission('vehicle.checklist.view_all'), async (req, res: Response) => {
  try {
    const days = req.query['days'] != null ? Math.min(Number(req.query['days']), 90) : 30;
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;

    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    const baseWhere: Record<string, unknown> = {
      status: 'COMPLETED',
      completedAt: { gte: since },
    };
    if (vehicleId) baseWhere['vehicleId'] = vehicleId;

    // 1. Execuções por dia (últimos N dias)
    const executions = await prisma.vehicleInspection.findMany({
      where: baseWhere,
      select: {
        completedAt: true,
        reviewStatus: true,
        score: true,
        templateId: true,
        template: { select: { id: true, name: true } },
        stepsData: true,
      },
      orderBy: { completedAt: 'asc' },
    });

    // Daily count
    const dailyMap: Record<string, number> = {};
    for (let i = 0; i < days; i++) {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      dailyMap[d.toISOString().slice(0, 10)] = 0;
    }
    for (const e of executions) {
      if (!e.completedAt) continue;
      const key = e.completedAt.toISOString().slice(0, 10);
      if (key in dailyMap) dailyMap[key] = (dailyMap[key] ?? 0) + 1;
    }
    const dailyTrend = Object.entries(dailyMap).map(([date, count]) => ({ date, count }));

    // 2. By template
    const templateMap: Record<string, { name: string; total: number; approved: number }> = {};
    for (const e of executions) {
      const tid = e.templateId ?? '__sem_template__';
      const tname = e.template?.name ?? 'Sem template';
      if (!templateMap[tid]) templateMap[tid] = { name: tname, total: 0, approved: 0 };
      templateMap[tid]!.total++;
      if (e.reviewStatus === 'APPROVED') templateMap[tid]!.approved++;
    }
    const byTemplate = Object.entries(templateMap)
      .map(([id, v]) => ({
        templateId: id === '__sem_template__' ? null : id,
        templateName: v.name,
        total: v.total,
        approved: v.approved,
        complianceRate: v.total > 0 ? Math.round((v.approved / v.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    // 3. Top failed items (from stepsData)
    const failedItemMap: Record<string, { name: string; count: number }> = {};
    for (const e of executions) {
      const steps = e.stepsData as { items?: Array<{ name?: string; passed?: boolean | null }> } | null;
      if (!steps?.items) continue;
      for (const item of steps.items) {
        if (item.passed === false && item.name) {
          if (!failedItemMap[item.name]) failedItemMap[item.name] = { name: item.name, count: 0 };
          failedItemMap[item.name]!.count++;
        }
      }
    }
    const topFailedItems = Object.values(failedItemMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // 4. Overall compliance
    const total = executions.length;
    const approved = executions.filter((e) => e.reviewStatus === 'APPROVED').length;
    const rejected = executions.filter((e) => e.reviewStatus === 'REJECTED').length;
    const pendingReview = executions.filter((e) => e.reviewStatus === 'PENDING_REVIEW').length;
    const avgScore = total > 0
      ? Math.round(executions.reduce((sum, e) => sum + (e.score ? Number(e.score) : 0), 0) / total)
      : 0;

    // 5. Assignments compliance (atribuídas vs executadas)
    const totalAssignments = await prisma.checklistAssignment.count({
      where: {
        ...(vehicleId ? { vehicleId } : {}),
        dueDate: { gte: since },
      },
    });
    const completedAssignments = await prisma.checklistAssignment.count({
      where: {
        ...(vehicleId ? { vehicleId } : {}),
        dueDate: { gte: since },
        status: 'COMPLETED',
      },
    });
    const assignmentComplianceRate = totalAssignments > 0
      ? Math.round((completedAssignments / totalAssignments) * 100)
      : null;

    return res.json({
      success: true,
      data: {
        period: { days, from: since.toISOString().slice(0, 10) },
        overview: { total, approved, rejected, pendingReview, avgScore, assignmentComplianceRate },
        dailyTrend,
        byTemplate,
        topFailedItems,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao calcular analytics de checklist';
    logger.error('Checklist analytics:', error);
    return res.status(500).json({ success: false, message: msg });
  }
});

export const checklistRoutes = router;
