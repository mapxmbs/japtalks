import express, { Request, Response } from 'express';
import multer from 'multer';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { VehicleService } from '../services/vehicle/vehicleService';
import { FileService } from '../services/fileService';
import { logCreation } from '../utils/activityLog';
import { metricsCache } from '../utils/cache';
import {
  CreateVehicleSchema,
  UpdateVehicleSchema,
  UpdateMileageSchema,
  ListVehiclesSchema,
} from '../validation/vehicleSchemas';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB para foto de perfil
});

router.use(authenticateToken);

const getUserId = (req: AuthRequest) => (req.user?.id as string) || '';

// GET /api/vehicles - Listar veículos
router.get('/', requirePermission('vehicle.fleet.view'), async (req: Request, res: Response) => {
  try {
    const parsed = ListVehiclesSchema.safeParse({
      page: req.query['page'],
      limit: req.query['limit'],
      search: req.query['search'],
      departmentId: req.query['departmentId'],
      groupId: req.query['groupId'],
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
router.get('/stats/dashboard', requirePermission('vehicle.fleet.view'), async (_req: Request, res: Response) => {
  try {
    const stats = await VehicleService.getDashboardStats();
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas do dashboard' });
  }
});

// GET /api/vehicles/alerts - Alertas da frota
router.get('/alerts', requirePermission('vehicle.alerts.view'), async (_req: Request, res: Response) => {
  try {
    const alerts = await VehicleService.getAlerts();
    return res.json({ success: true, data: alerts });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter alertas' });
  }
});

// POST /api/vehicles/alerts/generate - Gerar alertas manualmente
router.post('/alerts/generate', requirePermission('vehicle.alerts.manage'), async (_req: Request, res: Response) => {
  try {
    const { AlertService } = await import('../services/vehicle/alertService');
    const result = await AlertService.generateAlerts();
    metricsCache.del('vehicle:alerts');
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao gerar alertas' });
  }
});

// POST /api/vehicles/alerts/:id/resolve - Marcar alerta como resolvido
router.post('/alerts/:id/resolve', requirePermission('vehicle.alerts.manage'), async (req: AuthRequest, res: Response) => {
  try {
    const alertId = req.params['id'];
    if (!alertId) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const resolvedBy = getUserId(req);
    if (!resolvedBy) return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    
    const { AlertService } = await import('../services/vehicle/alertService');
    const alert = await AlertService.resolveAlert(alertId, resolvedBy);
    metricsCache.del('vehicle:alerts');
    return res.json({ success: true, data: alert });
  } catch (error: any) {
    if (error.message === 'Alerta não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao resolver alerta' });
  }
});

// POST /api/vehicles/alerts/resolve-all - Marcar todos os alertas como resolvidos
router.post('/alerts/resolve-all', requirePermission('vehicle.alerts.manage'), async (req: AuthRequest, res: Response) => {
  try {
    const resolvedBy = getUserId(req);
    if (!resolvedBy) return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    
    const { AlertService } = await import('../services/vehicle/alertService');
    const result = await AlertService.resolveAllAlerts(resolvedBy, vehicleId);
    metricsCache.del('vehicle:alerts');
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao resolver alertas' });
  }
});

// DELETE /api/vehicles/alerts/:id - Deletar alerta
router.delete('/alerts/:id', requirePermission('vehicle.alerts.manage'), async (req: Request, res: Response) => {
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
router.get('/stats', requirePermission('vehicle.fleet.view'), async (_req: Request, res: Response) => {
  try {
    const stats = await VehicleService.getVehicleStats();
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas' });
  }
});

// GET /api/vehicles/stats/reports?from=YYYY-MM-DD&to=YYYY-MM-DD - Relatórios financeiros
router.get('/stats/reports', requirePermission('vehicle.reports.view'), async (req: Request, res: Response) => {
  try {
    const fromStr = req.query['from'] as string | undefined;
    const toStr = req.query['to'] as string | undefined;

    let from: Date | undefined;
    let to: Date | undefined;

    if (fromStr) {
      const d = new Date(fromStr);
      if (!isNaN(d.getTime())) from = d;
    }
    if (toStr) {
      const d = new Date(toStr);
      if (!isNaN(d.getTime())) {
        d.setUTCHours(23, 59, 59, 999);
        to = d;
      }
    }

    const { ReportsService } = await import('../services/vehicle/reportsService');
    const summary = await ReportsService.getReportsSummary(from, to);
    return res.json({ success: true, data: summary });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao gerar relatório' });
  }
});

// GET /api/vehicles/pendency-counts - Contagem de pendências
router.get('/pendency-counts', authenticateToken, async (_req, res) => {
  try {
    const data = await VehicleService.getPendencyCounts();
    return res.json({ success: true, data });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/vehicles/:id/location-link - Gerar/retornar token do link "Enviar localização" (frontend monta a URL)
router.get('/:id/location-link', requirePermission('vehicle.fleet.view'), async (req: Request, res: Response) => {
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

// POST /api/vehicles/:id/profile-photo - Enviar/trocar foto de perfil do veículo
router.post('/:id/profile-photo', requirePermission('vehicle.fleet.edit'), upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    if (!req.file) return res.status(400).json({ success: false, message: 'Nenhum arquivo enviado' });
    const mime = (req.file.mimetype || '').toLowerCase();
    const allowedImages = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedImages.includes(mime)) {
      return res.status(400).json({ success: false, message: 'Apenas imagens são permitidas (JPEG, PNG, WebP)' });
    }
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    const uploaded = await FileService.uploadFile(req.file, userId, { vehicleId: id });
    const vehicle = await VehicleService.setProfilePhoto(id, uploaded.id);
    return res.json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    if (error.message?.includes('Arquivo não encontrado')) return res.status(400).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao definir foto de perfil' });
  }
});

// DELETE /api/vehicles/:id/profile-photo - Remover foto de perfil do veículo
router.delete('/:id/profile-photo', requirePermission('vehicle.fleet.edit'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const vehicle = await VehicleService.clearProfilePhoto(id);
    return res.json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message === 'Veículo não encontrado') return res.status(404).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao remover foto de perfil' });
  }
});

// GET /api/vehicles/:id - Buscar veículo por ID
router.get('/:id', requirePermission('vehicle.fleet.view'), async (req: Request, res: Response) => {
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
router.post('/', requirePermission('vehicle.fleet.create'), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = CreateVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const createdBy = req.user?.id ?? null;
    const vehicle = await VehicleService.createVehicle({ ...parsed.data, createdBy });
    await logCreation(req, { resourceType: 'vehicle', resourceId: vehicle.id });
    return res.status(201).json({ success: true, data: vehicle });
  } catch (error: any) {
    if (error.message?.includes('já cadastrado')) return res.status(409).json({ success: false, message: error.message });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar veículo' });
  }
});

// PUT /api/vehicles/:id - Atualizar veículo
router.put('/:id', requirePermission('vehicle.fleet.edit'), async (req: Request, res: Response) => {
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
router.patch('/:id/mileage', requirePermission('vehicle.fleet.edit'), async (req: Request, res: Response) => {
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
router.delete('/:id', requirePermission('vehicle.fleet.delete'), async (req: Request, res: Response) => {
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
