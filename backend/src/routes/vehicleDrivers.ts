import express, { Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

const router = express.Router();
router.use(authenticateToken);

// GET /api/vehicle-drivers?vehicleId=&driverId=
router.get('/', requirePermission('vehicle.fleet.view'), async (req, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const driverId = typeof req.query['driverId'] === 'string' ? req.query['driverId'] : undefined;
    const where: { vehicleId?: string; driverId?: string } = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (driverId) where.driverId = driverId;
    const data = await prisma.vehicleDriver.findMany({
      where,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: true,
      },
    });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('VehicleDrivers list:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar vínculos' });
  }
});

// POST /api/vehicle-drivers
router.post('/', requirePermission('vehicle.fleet.edit'), async (req, res: Response) => {
  try {
    const vehicleId = req.body?.vehicleId;
    const driverId = req.body?.driverId;
    if (!vehicleId || !driverId) return res.status(400).json({ success: false, message: 'vehicleId e driverId são obrigatórios' });
    const existing = await prisma.vehicleDriver.findFirst({ where: { vehicleId, driverId } });
    if (existing) return res.status(400).json({ success: false, message: 'Vínculo já existe' });
    const data = await prisma.vehicleDriver.create({
      data: { vehicleId, driverId },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: true,
      },
    });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('VehicleDrivers create:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar vínculo' });
  }
});

// DELETE /api/vehicle-drivers/:id
router.delete('/:id', requirePermission('vehicle.fleet.delete'), async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    await prisma.vehicleDriver.delete({ where: { id } });
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('VehicleDrivers delete:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir vínculo' });
  }
});

export const vehicleDriverRoutes = router;
