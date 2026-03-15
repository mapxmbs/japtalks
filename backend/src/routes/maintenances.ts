import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { MaintenanceService } from '../services/vehicle/maintenanceService';
import { logCreation } from '../utils/activityLog';
import {
  CreateMaintenanceSchema,
  UpdateMaintenanceSchema,
  ListMaintenancesSchema,
  VehicleMaintenanceHistorySchema,
  CreateWarrantySchema,
  UpdateWarrantySchema,
} from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

/** Converte manutenção para objeto serializável em JSON (BigInt/Decimal → number) */
function serializeMaintenance(maintenance: any) {
  if (!maintenance) return maintenance;
  const out = { ...maintenance };
  if (out.attachments && Array.isArray(out.attachments)) {
    out.attachments = out.attachments.map((a: any) => ({
      ...a,
      size: typeof a.size === 'bigint' ? Number(a.size) : Number(a.size ?? 0),
    }));
  }
  if (out.totalCost != null) out.totalCost = Number(out.totalCost);
  if (out.laborCost != null) out.laborCost = Number(out.laborCost);
  if (out.partsCost != null) out.partsCost = Number(out.partsCost);
  if (out.mileageAtService != null) out.mileageAtService = Number(out.mileageAtService);
  if (out.items && Array.isArray(out.items)) {
    out.items = out.items.map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      unitPrice: Number(i.unitPrice),
      totalPrice: Number(i.totalPrice),
    }));
  }
  return out;
}

// GET /api/maintenances/stats/monthly-trend - Tendência mensal de custos (deve vir antes de /stats)
router.get('/stats/monthly-trend', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const months = Number(req.query['months']) || 6;
    const trend = await MaintenanceService.getMonthlyTrend(Math.min(months, 24));
    return res.json({ success: true, data: trend });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter tendência mensal' });
  }
});

// GET /api/maintenances/stats - Estatísticas (deve vir antes de /:id)
router.get('/stats', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const stats = await MaintenanceService.getMaintenanceStats(vehicleId);
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas' });
  }
});

// GET /api/maintenances/history/:vehicleId - Histórico de um veículo (deve vir antes de /:id)
router.get('/history/:vehicleId', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const parsed = VehicleMaintenanceHistorySchema.safeParse({
      vehicleId: req.params['vehicleId'],
      page: req.query['page'],
      limit: req.query['limit'],
    });
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const result = await MaintenanceService.getVehicleMaintenanceHistory(parsed.data);
    return res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar histórico' });
  }
});

// GET /api/maintenances - Listar manutenções (query: vehicleId, page, limit, etc.)
router.get('/', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const parsed = ListMaintenancesSchema.safeParse({
      page: req.query['page'],
      limit: req.query['limit'],
      vehicleId: req.query['vehicleId'],
      maintenanceType: req.query['maintenanceType'],
      status: req.query['status'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
      search: req.query['search'],
      sortBy: req.query['sortBy'],
      sortOrder: req.query['sortOrder'],
      sourceType: req.query['sourceType'],
    });
    if (!parsed.success) {
      const { logger } = await import('../utils/logger');
      logger.warn('ListMaintenances validação falhou', { query: req.query, errors: parsed.error.flatten() });
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const result = await MaintenanceService.listMaintenances(parsed.data);
    return res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar manutenções' });
  }
});

// POST /api/maintenances/:id/approve - Aprovar manutenção solicitada (OS do checklist)
router.post('/:id/approve', requirePermission('vehicle.maintenance.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const maintenance = await MaintenanceService.approveMaintenance(id);
    return res.json({ success: true, data: serializeMaintenance(maintenance) });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(400).json({ success: false, message: error.message || 'Erro ao aprovar' });
  }
});

// POST /api/maintenances/:id/reject - Rejeitar manutenção solicitada (OS do checklist)
router.post('/:id/reject', requirePermission('vehicle.maintenance.edit'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const maintenance = await MaintenanceService.rejectMaintenance(id);
    return res.json({ success: true, data: serializeMaintenance(maintenance) });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(400).json({ success: false, message: error.message || 'Erro ao rejeitar' });
  }
});

// GET /api/maintenances/last-by-vehicle - Última manutenção concluída por veículo
router.get('/last-by-vehicle', authenticateToken, async (_req, res) => {
  try {
    const data = await MaintenanceService.getLastMaintenanceByVehicle();
    return res.json({ success: true, data });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Rotas de Garantias (ANTES de /:id para não serem capturadas pelo wildcard) ───

// GET /api/maintenances/warranties/active - Listar garantias ativas
router.get('/warranties/active', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const warranties = await MaintenanceService.getActiveWarranties(vehicleId);
    return res.json({ success: true, data: warranties });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar garantias ativas' });
  }
});

// PUT /api/maintenances/warranties/:id - Atualizar garantia
router.put('/warranties/:id', requirePermission('vehicle.maintenance.edit'), async (req: Request, res: Response) => {
  try {
    const warrantyId = req.params['id'];
    if (!warrantyId) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const parsed = UpdateWarrantySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const warranty = await MaintenanceService.updateWarranty(warrantyId, parsed.data);
    return res.json({ success: true, data: warranty });
  } catch (error: any) {
    if (error.message === 'Garantia não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar garantia' });
  }
});

// ─── Rotas com /:id (wildcard) ────────────────────────────────────────

// GET /api/maintenances/:id - Buscar manutenção por ID
router.get('/:id', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const maintenance = await MaintenanceService.getMaintenanceById(id);
    return res.json({ success: true, data: serializeMaintenance(maintenance) });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar manutenção' });
  }
});

// POST /api/maintenances - Criar manutenção
router.post('/', requirePermission('vehicle.maintenance.create'), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = CreateMaintenanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const performedBy = getUserId(req);
    const maintenance = await MaintenanceService.createMaintenance(parsed.data, performedBy);
    await logCreation(req, { resourceType: 'maintenance', resourceId: maintenance.id, details: { performedBy: performedBy || undefined } });
    return res.status(201).json({ success: true, data: serializeMaintenance(maintenance) });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar manutenção' });
  }
});

// PUT /api/maintenances/:id - Atualizar manutenção
router.put('/:id', requirePermission('vehicle.maintenance.edit'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const parsed = UpdateMaintenanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const maintenance = await MaintenanceService.updateMaintenance(id, parsed.data);
    return res.json({ success: true, data: serializeMaintenance(maintenance) });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar manutenção' });
  }
});

// DELETE /api/maintenances/:id - Excluir manutenção (remove registro, itens, garantias e anexos)
router.delete('/:id', requirePermission('vehicle.maintenance.delete'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const deleted = await MaintenanceService.deleteMaintenance(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Manutenção não encontrada' });
    return res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao excluir manutenção' });
  }
});

// GET /api/maintenances/:id/warranties - Listar garantias de uma manutenção
router.get('/:id/warranties', requirePermission('vehicle.maintenance.view'), async (req: Request, res: Response) => {
  try {
    const maintenanceId = req.params['id'];
    if (!maintenanceId) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const maintenance = await MaintenanceService.getMaintenanceById(maintenanceId);
    return res.json({ success: true, data: maintenance.warranties || [] });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar garantias' });
  }
});

// POST /api/maintenances/:id/warranties - Criar garantia manualmente
router.post('/:id/warranties', requirePermission('vehicle.maintenance.edit'), async (req: Request, res: Response) => {
  try {
    const maintenanceId = req.params['id'];
    if (!maintenanceId) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const parsed = CreateWarrantySchema.safeParse({
      ...req.body,
      maintenanceId,
    });
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const warranty = await MaintenanceService.createWarranty(parsed.data);
    return res.status(201).json({ success: true, data: warranty });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar garantia' });
  }
});

export const maintenanceRoutes = router;
