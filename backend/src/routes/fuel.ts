import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { FuelService } from '../services/vehicle/fuelService';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const from = req.query['from'] ? new Date(req.query['from'] as string) : undefined;
    const to = req.query['to'] ? new Date(req.query['to'] as string) : undefined;
    const limit = Math.min(Number(req.query['limit']) || 100, 500);
    const entries = await FuelService.list(vehicleId, from, to, limit);
    return res.json({ success: true, data: entries });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar abastecimentos' });
  }
});

router.get('/stats', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const stats = await FuelService.getStats(vehicleId);
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { vehicleId, refuelDate, liters, amount, stationName, veloeCardId, odometerKm } = req.body;
    if (!vehicleId || !refuelDate || liters == null || amount == null) {
      return res.status(400).json({ success: false, message: 'vehicleId, refuelDate, liters e amount são obrigatórios' });
    }
    const payload = {
      vehicleId,
      refuelDate: new Date(refuelDate),
      liters: Number(liters),
      amount: Number(amount),
      stationName,
      veloeCardId,
      ...(odometerKm != null ? { odometerKm: Number(odometerKm) } : {}),
    };
    const entry = await FuelService.create(payload);
    return res.status(201).json({ success: true, data: entry });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao registrar abastecimento' });
  }
});

export const fuelRoutes = router;
