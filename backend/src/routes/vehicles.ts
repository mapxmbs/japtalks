import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { VehicleService } from '../services/vehicle/vehicleService';
import {
  CreateVehicleSchema,
  UpdateVehicleSchema,
  UpdateMileageSchema,
  ListVehiclesSchema,
} from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/vehicles - Listar veículos
router.get('/', async (req: Request, res: Response) => {
  try {
    const parsed = ListVehiclesSchema.safeParse({
      page: req.query['page'],
      limit: req.query['limit'],
      search: req.query['search'],
      departmentId: req.query['departmentId'],
      isActive: req.query['isActive'],
      sortBy: req.query['sortBy'],
      sortOrder: req.query['sortOrder'],
    });
    if (!parsed.success) {
      const { logger } = await import('../utils/logger');
      logger.warn('ListVehicles validação falhou', { query: req.query, errors: parsed.error.flatten() });
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const result = await VehicleService.listVehicles(parsed.data);
    return res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar veículos' });
  }
});

// GET /api/vehicles/stats/dashboard - Estatísticas do dashboard
router.get('/stats/dashboard', async (_req: Request, res: Response) => {
  try {
    const stats = await VehicleService.getDashboardStats();
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas do dashboard' });
  }
});

// GET /api/vehicles/alerts - Alertas da frota
router.get('/alerts', async (_req: Request, res: Response) => {
  try {
    const alerts = await VehicleService.getAlerts();
    return res.json({ success: true, data: alerts });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter alertas' });
  }
});

// POST /api/vehicles/alerts/generate - Gerar alertas manualmente
router.post('/alerts/generate', async (_req: Request, res: Response) => {
  try {
    const { AlertService } = await import('../services/vehicle/alertService');
    const result = await AlertService.generateAlerts();
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao gerar alertas' });
  }
});

// POST /api/vehicles/alerts/:id/resolve - Marcar alerta como resolvido
router.post('/alerts/:id/resolve', async (req: AuthRequest, res: Response) => {
  try {
    const alertId = req.params['id'];
    if (!alertId) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const resolvedBy = getUserId(req);
    if (!resolvedBy) return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    
    const { AlertService } = await import('../services/vehicle/alertService');
    const alert = await AlertService.resolveAlert(alertId, resolvedBy);
    return res.json({ success: true, data: alert });
  } catch (error: any) {
    if (error.message === 'Alerta não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao resolver alerta' });
  }
});

// POST /api/vehicles/alerts/resolve-all - Marcar todos os alertas como resolvidos
router.post('/alerts/resolve-all', async (req: AuthRequest, res: Response) => {
  try {
    const resolvedBy = getUserId(req);
    if (!resolvedBy) return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    
    const { AlertService } = await import('../services/vehicle/alertService');
    const result = await AlertService.resolveAllAlerts(resolvedBy, vehicleId);
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao resolver alertas' });
  }
});

// DELETE /api/vehicles/alerts/:id - Deletar alerta
router.delete('/alerts/:id', async (req: Request, res: Response) => {
  try {
    const alertId = req.params['id'];
    if (!alertId) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    
    const { AlertService } = await import('../services/vehicle/alertService');
    await AlertService.deleteAlert(alertId);
    return res.json({ success: true, message: 'Alerta deletado com sucesso' });
  } catch (error: any) {
    if (error.message === 'Alerta não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao deletar alerta' });
  }
});

// GET /api/vehicles/stats - Estatísticas
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const stats = await VehicleService.getVehicleStats();
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas' });
  }
});

// GET /api/vehicles/:id/location-link - Gerar/retornar token do link "Enviar localização" (frontend monta a URL)
router.get('/:id/location-link', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const token = await VehicleService.getOrCreateLocationLinkToken(id);
    const baseUrl = (process.env['FRONTEND_URL'] || '').replace(/\/$/, '');
    const url = baseUrl ? `${baseUrl}/enviar-localizacao?token=${token}` : undefined;
    return res.json({ success: true, data: { token, url } });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter link' });
  }
});

// GET /api/vehicles/:id - Buscar veículo por ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const vehicle = await VehicleService.getVehicleById(id);
    return res.json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar veículo' });
  }
});

// POST /api/vehicles - Criar veículo
router.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = CreateVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const vehicle = await VehicleService.createVehicle(parsed.data);
    return res.status(201).json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message?.includes('já cadastrado')) return res.status(409).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar veículo' });
  }
});

// PUT /api/vehicles/:id - Atualizar veículo
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const parsed = UpdateVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const vehicle = await VehicleService.updateVehicle(id, parsed.data);
    return res.json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar veículo' });
  }
});

// PATCH /api/vehicles/:id/mileage - Atualizar quilometragem
router.patch('/:id/mileage', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const parsed = UpdateMileageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const vehicle = await VehicleService.updateMileage(id, parsed.data);
    return res.json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar quilometragem' });
  }
});

// DELETE /api/vehicles/:id - Soft delete
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const vehicle = await VehicleService.deleteVehicle(id);
    return res.json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao desativar veículo' });
  }
});

export const vehicleRoutes = router;
