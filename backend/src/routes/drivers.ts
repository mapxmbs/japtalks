import express, { Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

const router = express.Router();
router.use(authenticateToken);

// GET /api/drivers
router.get('/', async (_req, res: Response) => {
  try {
    const list = await prisma.driver.findMany({
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: list });
  } catch (error: unknown) {
    logger.error('Drivers list:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao listar motoristas' });
  }
});

// GET /api/drivers/:id
router.get('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const driver = await prisma.driver.findUnique({
      where: { id },
      include: { vehicleDrivers: { include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } } } },
    });
    if (!driver) return res.status(404).json({ success: false, message: 'Motorista não encontrado' });
    return res.json({ success: true, data: driver });
  } catch (error: unknown) {
    logger.error('Drivers get:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao buscar motorista' });
  }
});

// POST /api/drivers
router.post('/', async (req, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ success: false, message: 'Nome é obrigatório' });
    const document = typeof req.body?.document === 'string' ? req.body.document.trim() || null : null;
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() || null : null;
    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() || null : null;
    const state = typeof req.body?.state === 'string' ? req.body.state.trim() || null : null;
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() || null : null;
    const region = typeof req.body?.region === 'string' ? req.body.region.trim() || null : null;
    const data = await prisma.driver.create({
      data: {
        name,
        ...(document != null && { document }),
        ...(phone != null && { phone }),
        ...(userId != null && { userId }),
        ...(state != null && { state }),
        ...(city != null && { city }),
        ...(region != null && { region }),
      },
    });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Drivers create:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao criar motorista' });
  }
});

// PUT /api/drivers/:id
router.put('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : undefined;
    const document = typeof req.body?.document === 'string' ? req.body.document.trim() || null : undefined;
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() || null : undefined;
    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() || null : undefined;
    const state = typeof req.body?.state === 'string' ? req.body.state.trim() || null : undefined;
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() || null : undefined;
    const region = typeof req.body?.region === 'string' ? req.body.region.trim() || null : undefined;
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData['name'] = name;
    if (document !== undefined) updateData['document'] = document;
    if (phone !== undefined) updateData['phone'] = phone;
    if (userId !== undefined) updateData['userId'] = userId;
    if (state !== undefined) updateData['state'] = state;
    if (city !== undefined) updateData['city'] = city;
    if (region !== undefined) updateData['region'] = region;
    const data = await prisma.driver.update({
      where: { id },
      data: updateData as Parameters<typeof prisma.driver.update>[0]['data'],
    });
    return res.json({ success: true, data });
  } catch (error: unknown) {
    logger.error('Drivers update:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao atualizar motorista' });
  }
});

// DELETE /api/drivers/:id
router.delete('/:id', async (req, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id é obrigatório' });
    await prisma.driver.delete({ where: { id } });
    return res.json({ success: true });
  } catch (error: unknown) {
    logger.error('Drivers delete:', error);
    return res.status(500).json({ success: false, message: (error as Error).message || 'Erro ao excluir motorista' });
  }
});

export const driverRoutes = router;
