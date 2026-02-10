import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = express.Router();

router.use(authenticateToken);

function getUserId(req: AuthRequest) {
  return (req.user?.id as string) || '';
}

router.get('/:vehicleId', async (req: Request, res: Response) => {
  try {
    const vehicleId = req.params['vehicleId'] as string;
    const limit = Math.min(Number(req.query['limit']) || 50, 100);
    const checkIns = await prisma.vehicleCheckIn.findMany({
      where: { vehicleId },
      orderBy: { checkedAt: 'desc' },
      take: limit,
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    return res.json({ success: true, data: checkIns });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar check-ins' });
  }
});

router.post('/:vehicleId', async (req: AuthRequest, res: Response) => {
  try {
    const vehicleId = req.params['vehicleId'] as string;
    const userId = getUserId(req);
    const { lat, lng } = req.body || {};
    const checkIn = await prisma.vehicleCheckIn.create({
      data: {
        vehicleId,
        userId,
        lat: lat != null ? Number(lat) : null,
        lng: lng != null ? Number(lng) : null,
      },
      include: { vehicle: { select: { id: true, plate: true } }, user: { select: { id: true, name: true } } },
    });
    return res.status(201).json({ success: true, data: checkIn });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao registrar check-in' });
  }
});

export const checkInRoutes = router;
