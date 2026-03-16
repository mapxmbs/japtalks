import express, { Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { GroupService } from '../services/vehicle/groupService';
import { logger } from '../utils/logger';

const router = express.Router();
router.use(authenticateToken);

// GET /api/groups
router.get('/', async (_req, res: Response) => {
  try {
    const data = await GroupService.listGroups();
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups list:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar grupos' });
  }
});

// GET /api/groups/:id
router.get('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const data = await GroupService.getGroup(id);
    if (!data) return res.status(404).json({ success: false, message: 'Grupo não encontrado' });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups get:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao buscar grupo' });
  }
});

// POST /api/groups
router.post('/', async (req, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ success: false, message: 'Nome é obrigatório' });
    const type = ['DRIVER', 'REGION', 'VEHICLE_TYPE', 'CUSTOM'].includes(req.body?.type) ? req.body.type : undefined;
    const metadata = req.body?.metadata != null && typeof req.body.metadata === 'object' ? req.body.metadata : undefined;
    const data = await GroupService.createGroup({ name, type, metadata });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups create:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar grupo' });
  }
});

// PUT /api/groups/:id
router.put('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const input = {
      ...(typeof req.body?.name === 'string' && { name: req.body.name.trim() }),
      ...(['DRIVER', 'REGION', 'VEHICLE_TYPE', 'CUSTOM'].includes(req.body?.type) && { type: req.body.type }),
      ...(req.body?.metadata !== undefined && { metadata: req.body.metadata }),
    };
    const data = await GroupService.updateGroup(id, input);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups update:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao atualizar grupo' });
  }
});

// DELETE /api/groups/:id
router.delete('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    await GroupService.deleteGroup(id);
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('Groups delete:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir grupo' });
  }
});

// POST /api/groups/:groupId/vehicles/:vehicleId
router.post('/:groupId/vehicles/:vehicleId', async (req, res: Response) => {
  try {
    const groupId = req.params['groupId'];
    const vehicleId = req.params['vehicleId'];
    if (!groupId || !vehicleId) return res.status(400).json({ success: false, message: 'groupId e vehicleId são obrigatórios' });
    const data = await GroupService.addVehicleToGroup(groupId, vehicleId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups addVehicle:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao adicionar veículo' });
  }
});

// DELETE /api/groups/:groupId/vehicles/:vehicleId
router.delete('/:groupId/vehicles/:vehicleId', async (req, res: Response) => {
  try {
    const groupId = req.params['groupId'];
    const vehicleId = req.params['vehicleId'];
    if (!groupId || !vehicleId) return res.status(400).json({ success: false, message: 'groupId e vehicleId são obrigatórios' });
    const data = await GroupService.removeVehicleFromGroup(groupId, vehicleId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups removeVehicle:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao remover veículo' });
  }
});

// POST /api/groups/:groupId/drivers/:driverId
router.post('/:groupId/drivers/:driverId', async (req, res: Response) => {
  try {
    const groupId = req.params['groupId'];
    const driverId = req.params['driverId'];
    if (!groupId || !driverId) return res.status(400).json({ success: false, message: 'groupId e driverId são obrigatórios' });
    const data = await GroupService.addDriverToGroup(groupId, driverId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups addDriver:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao adicionar motorista' });
  }
});

// DELETE /api/groups/:groupId/drivers/:driverId
router.delete('/:groupId/drivers/:driverId', async (req, res: Response) => {
  try {
    const groupId = req.params['groupId'];
    const driverId = req.params['driverId'];
    if (!groupId || !driverId) return res.status(400).json({ success: false, message: 'groupId e driverId são obrigatórios' });
    const data = await GroupService.removeDriverFromGroup(groupId, driverId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Groups removeDriver:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao remover motorista' });
  }
});

export const groupRoutes = router;
