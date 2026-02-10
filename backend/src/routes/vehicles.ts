import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { VehicleService } from '../services/vehicle/vehicleService';
import {
  CreateVehicleSchema,
  UpdateVehicleSchema,
  UpdateMileageSchema,
  ListVehiclesSchema,
} from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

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
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const result = await VehicleService.listVehicles(parsed.data);
    return res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar veículos' });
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
