import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { LocationService } from '../services/vehicle/locationService';
import { TrackerIntegration } from '../services/vehicle/trackerIntegration';
import { VehicleService } from '../services/vehicle/vehicleService';

const router = express.Router();

// POST /api/vehicle-locations/webhook/tracker — Webhook de rastreador GPS (sem JWT, usa API key)
const TRACKER_API_KEY = process.env['TRACKER_API_KEY'] || '';

router.post('/webhook/tracker', async (req: Request, res: Response) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    if (!TRACKER_API_KEY || apiKey !== TRACKER_API_KEY) {
      return res.status(401).json({ success: false, message: 'API key inválida ou não configurada' });
    }
    const result = await TrackerIntegration.receiveWebhook(req.body);
    const status = result.success ? 201 : 400;
    return res.status(status).json({ success: result.success, message: result.message });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao processar webhook' });
  }
});

// POST /api/vehicle-locations/driver — Envio de localização pelo motorista (sem login, usa token no body)
router.post('/driver', async (req: Request, res: Response) => {
  try {
    const { token, lat, lng } = req.body;
    if (!token || lat == null || lng == null) {
      return res.status(400).json({ success: false, message: 'token, lat e lng são obrigatórios' });
    }
    const vehicle = await VehicleService.getVehicleByLocationLinkToken(String(token).trim());
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Link inválido ou expirado' });
    }
    const loc = await LocationService.createOne({
      vehicleId: vehicle.id,
      lat: Number(lat),
      lng: Number(lng),
      source: 'mobile',
    });
    return res.status(201).json({ success: true, data: loc, message: 'Localização enviada com sucesso' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao registrar localização' });
  }
});

// Rotas autenticadas abaixo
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
