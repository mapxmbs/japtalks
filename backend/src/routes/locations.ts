import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { LocationService } from '../services/vehicle/locationService';

const router = express.Router();

router.use(authenticateToken);

router.get('/latest', async (_req: Request, res: Response) => {
  try {
    const locations = await LocationService.getLatestAll();
    return res.json({ success: true, data: locations });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar localizações' });
  }
});

router.get('/:vehicleId', async (req: Request, res: Response) => {
  try {
    const vehicleId = req.params['vehicleId'];
    if (!vehicleId) return res.status(400).json({ success: false, message: 'vehicleId é obrigatório' });
    const from = req.query['from'] ? new Date(req.query['from'] as string) : undefined;
    const to = req.query['to'] ? new Date(req.query['to'] as string) : undefined;
    const limit = Math.min(Number(req.query['limit']) || 200, 500);
    const locations = await LocationService.listByVehicle(vehicleId, from, to, limit);
    return res.json({ success: true, data: locations });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar localizações' });
  }
});

router.post('/:vehicleId', async (req: Request, res: Response) => {
  try {
    const vehicleId = req.params['vehicleId'];
    if (!vehicleId) return res.status(400).json({ success: false, message: 'vehicleId é obrigatório' });
    const body = req.body;
    if (Array.isArray(body.points) && body.points.length > 0) {
      const count = await LocationService.createBatch(
        vehicleId,
        body.points.map((p: any) => ({
          lat: Number(p.lat),
          lng: Number(p.lng),
          recordedAt: p.recordedAt ? new Date(p.recordedAt) : undefined,
        })),
        body.source || 'mobile'
      );
      return res.status(201).json({ success: true, data: { count } });
    }
    const { lat, lng, recordedAt, source } = body;
    if (lat == null || lng == null) {
      return res.status(400).json({ success: false, message: 'lat e lng são obrigatórios' });
    }
    const payload = {
      vehicleId,
      lat: Number(lat),
      lng: Number(lng),
      ...(recordedAt ? { recordedAt: new Date(recordedAt) } : {}),
      ...(source != null && source !== '' ? { source: String(source) } : {}),
    };
    const loc = await LocationService.createOne(payload);
    return res.status(201).json({ success: true, data: loc });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao registrar localização' });
  }
});

export const locationRoutes = router;
