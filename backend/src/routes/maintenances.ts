import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { MaintenanceService } from '../services/vehicle/maintenanceService';
import {
  CreateMaintenanceSchema,
  UpdateMaintenanceSchema,
  ListMaintenancesSchema,
  VehicleMaintenanceHistorySchema,
} from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/maintenances/stats - Estatísticas (deve vir antes de /:id)
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const stats = await MaintenanceService.getMaintenanceStats(vehicleId);
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas' });
  }
});

// GET /api/maintenances/history/:vehicleId - Histórico de um veículo (deve vir antes de /:id)
router.get('/history/:vehicleId', async (req: Request, res: Response) => {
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
router.get('/', async (req: Request, res: Response) => {
  try {
    const parsed = ListMaintenancesSchema.safeParse({
      page: req.query['page'],
      limit: req.query['limit'],
      vehicleId: req.query['vehicleId'],
      maintenanceType: req.query['maintenanceType'],
      status: req.query['status'],
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
      sortBy: req.query['sortBy'],
      sortOrder: req.query['sortOrder'],
    });
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const result = await MaintenanceService.listMaintenances(parsed.data);
    return res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar manutenções' });
  }
});

// GET /api/maintenances/:id - Buscar manutenção por ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const maintenance = await MaintenanceService.getMaintenanceById(id);
    return res.json({ success: true, data: maintenance });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar manutenção' });
  }
});

// POST /api/maintenances - Criar manutenção
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = CreateMaintenanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const performedBy = getUserId(req);
    const maintenance = await MaintenanceService.createMaintenance(parsed.data, performedBy);
    return res.status(201).json({ success: true, data: maintenance });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar manutenção' });
  }
});

// PUT /api/maintenances/:id - Atualizar manutenção
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const parsed = UpdateMaintenanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const maintenance = await MaintenanceService.updateMaintenance(id, parsed.data);
    return res.json({ success: true, data: maintenance });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar manutenção' });
  }
});

// DELETE /api/maintenances/:id - Excluir manutenção (cancelar status)
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const maintenance = await MaintenanceService.updateMaintenance(id, { status: 'CANCELLED' });
    return res.json({ success: true, data: maintenance });
  } catch (error: any) {
    if (error.message === 'Manutenção não encontrada') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao cancelar manutenção' });
  }
});

export const maintenanceRoutes = router;
