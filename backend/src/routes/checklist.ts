import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { ChecklistService, type StepsData } from '../services/vehicle/checklistService';
import { logger } from '../utils/logger';

const router = express.Router();

router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/checklist/sections
router.get('/sections', async (_req, res: Response) => {
  try {
    const data = await ChecklistService.listSections();
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist listSections:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar seções' });
  }
});

// POST /api/checklist/sections
router.post('/sections', async (req: AuthRequest, res: Response) => {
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
router.post('/sections/:sectionId/items', async (req: AuthRequest, res: Response) => {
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
router.delete('/items/:itemId', async (req, res: Response) => {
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
router.delete('/sections/:sectionId', async (req, res: Response) => {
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
router.get('/executions', async (req, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const templateId = typeof req.query['templateId'] === 'string' ? req.query['templateId'] : undefined;
    const reviewStatus = typeof req.query['reviewStatus'] === 'string' ? req.query['reviewStatus'] : undefined;
    const from = typeof req.query['from'] === 'string' ? req.query['from'] : undefined;
    const to = typeof req.query['to'] === 'string' ? req.query['to'] : undefined;
    const limit = req.query['limit'] != null ? Number(req.query['limit']) : 50;
    const params: { vehicleId?: string; templateId?: string; reviewStatus?: string; from?: string; to?: string; limit?: number } = { limit };
    if (vehicleId) params.vehicleId = vehicleId;
    if (templateId) params.templateId = templateId;
    if (reviewStatus) params.reviewStatus = reviewStatus;
    if (from) params.from = from;
    if (to) params.to = to;
    const data = await ChecklistService.listExecutions(params);
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist listExecutions:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar inspeções' });
  }
});

// GET /api/checklist/executions/:id
router.get('/executions/:id', async (req, res: Response) => {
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
router.post('/executions', async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const vehicleId = req.body?.vehicleId;
    const items = req.body?.items;
    if (!vehicleId || !Array.isArray(items))
      return res.status(400).json({ success: false, message: 'vehicleId e items são obrigatórios' });
    const notes = typeof req.body?.notes === 'string' ? req.body.notes : undefined;
    const driverName = typeof req.body?.driverName === 'string' ? req.body.driverName : undefined;
    const durationSeconds = req.body?.durationSeconds != null ? Number(req.body.durationSeconds) : undefined;
    const startLatitude = req.body?.startLatitude != null ? Number(req.body.startLatitude) : undefined;
    const startLongitude = req.body?.startLongitude != null ? Number(req.body.startLongitude) : undefined;
    const endLatitude = req.body?.endLatitude != null ? Number(req.body.endLatitude) : undefined;
    const endLongitude = req.body?.endLongitude != null ? Number(req.body.endLongitude) : undefined;
    const payload: Parameters<typeof ChecklistService.createExecution>[2] = { items };
    if (notes !== undefined) payload.notes = notes;
    if (driverName !== undefined) payload.driverName = driverName;
    if (durationSeconds !== undefined) payload.durationSeconds = durationSeconds;
    if (startLatitude !== undefined) payload.startLatitude = startLatitude;
    if (startLongitude !== undefined) payload.startLongitude = startLongitude;
    if (endLatitude !== undefined) payload.endLatitude = endLatitude;
    if (endLongitude !== undefined) payload.endLongitude = endLongitude;
    const data = await ChecklistService.createExecution(vehicleId, userId, payload);
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Checklist createExecution:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao salvar checklist' });
  }
});

// POST /api/checklist/executions/draft (create draft)
router.post('/executions/draft', async (req: AuthRequest, res: Response) => {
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
router.patch('/executions/:id/steps-data', async (req: AuthRequest, res: Response) => {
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
router.put('/executions/:id', async (req: AuthRequest, res: Response) => {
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
router.post('/executions/:id/complete', async (req: AuthRequest, res: Response) => {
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
router.patch('/executions/:id/review', async (req: AuthRequest, res: Response) => {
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
router.post('/executions/:id/create-maintenance', async (req: AuthRequest, res: Response) => {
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

export const checklistRoutes = router;
