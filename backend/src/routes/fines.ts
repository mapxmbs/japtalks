import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

const router = express.Router();

router.use(authenticateToken);

// GET /api/fines — lista com filtros
router.get('/', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const driverId = typeof req.query['driverId'] === 'string' ? req.query['driverId'] : undefined;
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
    const from = typeof req.query['from'] === 'string' ? req.query['from'] : undefined;
    const to = typeof req.query['to'] === 'string' ? req.query['to'] : undefined;

    const where: any = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (driverId) where.driverId = driverId;
    if (status) where.status = status;
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setUTCHours(23, 59, 59, 999);
        where.date.lte = toDate;
      }
    }

    const fines = await prisma.vehicleFine.findMany({
      where,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
      },
      orderBy: { date: 'desc' },
    });

    return res.json({ success: true, data: fines });
  } catch (error: any) {
    logger.error('Fines list:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar multas' });
  }
});

// POST /api/fines — criar multa
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { vehicleId, driverId, date, description, points, amount, status, receiptUrl, notes } = req.body;
    if (!vehicleId || !date || !description || amount === undefined) {
      return res.status(400).json({ success: false, message: 'vehicleId, date, description e amount são obrigatórios' });
    }
    const fine = await prisma.vehicleFine.create({
      data: {
        vehicleId,
        driverId: driverId || null,
        date: new Date(date),
        description,
        points: points ?? null,
        amount,
        status: status || 'pending',
        receiptUrl: receiptUrl || null,
        notes: notes || null,
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
      },
    });
    return res.status(201).json({ success: true, data: fine });
  } catch (error: any) {
    logger.error('Fines create:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar multa' });
  }
});

// PUT /api/fines/:id — editar multa
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const { driverId, date, description, points, amount, status, receiptUrl, notes } = req.body;

    const updateData: any = {};
    if (driverId !== undefined) updateData.driverId = driverId || null;
    if (date !== undefined) updateData.date = new Date(date);
    if (description !== undefined) updateData.description = description;
    if (points !== undefined) updateData.points = points ?? null;
    if (amount !== undefined) updateData.amount = amount;
    if (status !== undefined) updateData.status = status;
    if (receiptUrl !== undefined) updateData.receiptUrl = receiptUrl || null;
    if (notes !== undefined) updateData.notes = notes || null;

    const fine = await prisma.vehicleFine.update({
      where: { id },
      data: updateData,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
      },
    });
    return res.json({ success: true, data: fine });
  } catch (error: any) {
    logger.error('Fines update:', error);
    if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'Multa não encontrada' });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar multa' });
  }
});

// DELETE /api/fines/:id — excluir multa
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await prisma.vehicleFine.delete({ where: { id } });
    return res.json({ success: true });
  } catch (error: any) {
    logger.error('Fines delete:', error);
    if (error.code === 'P2025') return res.status(404).json({ success: false, message: 'Multa não encontrada' });
    return res.status(500).json({ success: false, message: error.message || 'Erro ao excluir multa' });
  }
});

// GET /api/fines/summary — resumo para dashboard (total pendente)
router.get('/summary', async (_req: Request, res: Response) => {
  try {
    const [pending, total] = await Promise.all([
      prisma.vehicleFine.aggregate({
        where: { status: 'pending' },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.vehicleFine.aggregate({
        _sum: { amount: true },
        _count: true,
      }),
    ]);
    return res.json({
      success: true,
      data: {
        pendingAmount: Number(pending._sum.amount ?? 0),
        pendingCount: pending._count,
        totalAmount: Number(total._sum.amount ?? 0),
        totalCount: total._count,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar resumo de multas' });
  }
});

export { router as finesRoutes };
