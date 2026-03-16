import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { ChecklistTemplateService } from '../services/vehicle/checklistTemplateService';
import { logger } from '../utils/logger';

const router = express.Router();
router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/checklist-templates
router.get('/', requirePermission('vehicle.checklist.view'), async (req, res: Response) => {
  try {
    const includeInactive = req.query['includeInactive'] === 'true';
    const data = await ChecklistTemplateService.listTemplates(includeInactive);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates list:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar templates' });
  }
});

// GET /api/checklist-templates/:id
router.get('/:id', requirePermission('vehicle.checklist.view'), async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const data = await ChecklistTemplateService.getTemplate(id);
    if (!data) return res.status(404).json({ success: false, message: 'Template não encontrado' });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates get:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao buscar template' });
  }
});

// POST /api/checklist-templates
router.post('/', requirePermission('vehicle.checklist.create'), async (req: AuthRequest, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ success: false, message: 'Nome do template é obrigatório' });
    const userId = getUserId(req);
    const input = {
      name,
      ...(typeof req.body?.description === 'string' && { description: req.body.description }),
      ...(typeof req.body?.isActive === 'boolean' && { isActive: req.body.isActive }),
      ...(userId ? { createdBy: userId } : {}),
    };
    const data = await ChecklistTemplateService.createTemplate(input);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates create:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar template' });
  }
});

// PUT /api/checklist-templates/:id
router.put('/:id', requirePermission('vehicle.checklist.edit'), async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const input = {
      ...(typeof req.body?.name === 'string' && { name: req.body.name.trim() }),
      ...(req.body?.description !== undefined && { description: typeof req.body.description === 'string' ? req.body.description : undefined }),
      ...(typeof req.body?.isActive === 'boolean' && { isActive: req.body.isActive }),
    };
    const data = await ChecklistTemplateService.updateTemplate(id, input);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates update:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao atualizar template' });
  }
});

// DELETE /api/checklist-templates/:id
router.delete('/:id', requirePermission('vehicle.checklist.delete'), async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    await ChecklistTemplateService.deleteTemplate(id);
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates delete:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir template' });
  }
});

// GET /api/checklist-templates/:templateId/sections
router.get('/:templateId/sections', requirePermission('vehicle.checklist.view'), async (req, res: Response) => {
  try {
    const templateId = req.params['templateId'];
    if (!templateId) return res.status(400).json({ success: false, message: 'templateId é obrigatório' });
    const data = await ChecklistTemplateService.listSectionsByTemplate(templateId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates listSections:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar seções' });
  }
});

// POST /api/checklist-templates/:templateId/sections
router.post('/:templateId/sections', requirePermission('vehicle.checklist.create'), async (req, res: Response) => {
  try {
    const templateId = req.params['templateId'];
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!templateId || !name) return res.status(400).json({ success: false, message: 'templateId e name são obrigatórios' });
    const data = await ChecklistTemplateService.createSection({
      templateId,
      name,
      order: typeof req.body?.order === 'number' ? req.body.order : undefined,
      responsibleGroupId: typeof req.body?.responsibleGroupId === 'string' ? req.body.responsibleGroupId : undefined,
    });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates createSection:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar seção' });
  }
});

// PUT /api/checklist-templates/sections/:sectionId
router.put('/sections/:sectionId', requirePermission('vehicle.checklist.edit'), async (req, res: Response) => {
  try {
    const sectionId = req.params['sectionId'];
    if (!sectionId) return res.status(400).json({ success: false, message: 'sectionId é obrigatório' });
    const input = {
      ...(typeof req.body?.name === 'string' && { name: req.body.name.trim() }),
      ...(typeof req.body?.order === 'number' && { order: req.body.order }),
      ...(req.body?.responsibleGroupId !== undefined && { responsibleGroupId: req.body.responsibleGroupId === null ? null : (typeof req.body.responsibleGroupId === 'string' ? req.body.responsibleGroupId : undefined) }),
    };
    const data = await ChecklistTemplateService.updateSection(sectionId, input);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates updateSection:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao atualizar seção' });
  }
});

// DELETE /api/checklist-templates/sections/:sectionId
router.delete('/sections/:sectionId', requirePermission('vehicle.checklist.delete'), async (req, res: Response) => {
  try {
    const sectionId = req.params['sectionId'];
    if (!sectionId) return res.status(400).json({ success: false, message: 'sectionId é obrigatório' });
    await ChecklistTemplateService.deleteSection(sectionId);
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates deleteSection:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir seção' });
  }
});

// POST /api/checklist-templates/sections/:sectionId/items
router.post('/sections/:sectionId/items', requirePermission('vehicle.checklist.create'), async (req, res: Response) => {
  try {
    const sectionId = req.params['sectionId'];
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!sectionId || !name) return res.status(400).json({ success: false, message: 'sectionId e name são obrigatórios' });
    const data = await ChecklistTemplateService.createSectionItem({
      sectionId,
      name,
      order: typeof req.body?.order === 'number' ? req.body.order : undefined,
      isRequired: typeof req.body?.isRequired === 'boolean' ? req.body.isRequired : undefined,
      requiresPhoto: typeof req.body?.requiresPhoto === 'boolean' ? req.body.requiresPhoto : undefined,
    });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates createItem:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar item' });
  }
});

// PUT /api/checklist-templates/items/:itemId
router.put('/items/:itemId', requirePermission('vehicle.checklist.edit'), async (req, res: Response) => {
  try {
    const itemId = req.params['itemId'];
    if (!itemId) return res.status(400).json({ success: false, message: 'itemId é obrigatório' });
    const input = {
      ...(typeof req.body?.name === 'string' && { name: req.body.name.trim() }),
      ...(typeof req.body?.order === 'number' && { order: req.body.order }),
      ...(typeof req.body?.isRequired === 'boolean' && { isRequired: req.body.isRequired }),
      ...(typeof req.body?.requiresPhoto === 'boolean' && { requiresPhoto: req.body.requiresPhoto }),
    };
    const data = await ChecklistTemplateService.updateSectionItem(itemId, input);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates updateItem:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao atualizar item' });
  }
});

// DELETE /api/checklist-templates/items/:itemId
router.delete('/items/:itemId', requirePermission('vehicle.checklist.delete'), async (req, res: Response) => {
  try {
    const itemId = req.params['itemId'];
    if (!itemId) return res.status(400).json({ success: false, message: 'itemId é obrigatório' });
    await ChecklistTemplateService.deleteSectionItem(itemId);
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('ChecklistTemplates deleteItem:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir item' });
  }
});

export const checklistTemplateRoutes = router;
