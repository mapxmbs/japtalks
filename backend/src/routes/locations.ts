import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { LocationService } from '../services/vehicle/locationService';
import { TrackerIntegration } from '../services/vehicle/trackerIntegration';
import { RastronIntegration } from '../services/vehicle/rastronIntegration';
import { RastronAuthManager } from '../services/vehicle/rastronAuthManager';
import { TripService } from '../services/vehicle/tripService';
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

// ─── Rastron/eTrac (rotas estáticas ANTES de /:vehicleId) ─────────────────────

// GET /api/vehicle-locations/rastron/status
router.get('/rastron/status', async (_req: Request, res: Response) => {
  return res.json({
    success: true,
    data: { configured: RastronAuthManager.isConfigured() },
  });
});

// POST /api/vehicle-locations/rastron/sync — Sync manual de posições da frota
router.post('/rastron/sync', async (_req: Request, res: Response) => {
  try {
    const result = await RastronIntegration.syncLatestPositions();
    const status = result.status === 'error' ? 500 : 200;
    return res.status(status).json({ success: result.status !== 'error', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar Rastron' });
  }
});

// POST /api/vehicle-locations/rastron/position — Posição atual de um veículo (sob demanda)
router.post('/rastron/position', async (req: Request, res: Response) => {
  try {
    const plate = req.body.plate || req.body.placa;
    if (!plate) {
      return res.status(400).json({ success: false, message: 'plate/placa é obrigatório' });
    }
    const result = await RastronIntegration.getVehiclePosition(String(plate));
    const status = result.status === 'error' ? 500 : 200;
    return res.status(status).json({ success: result.status === 'success', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao consultar posição' });
  }
});

// POST /api/vehicle-locations/rastron/history — Importa histórico de posições
router.post('/rastron/history', async (req: Request, res: Response) => {
  try {
    const plate = req.body.plate || req.body.placa;
    if (!plate) {
      return res.status(400).json({ success: false, message: 'plate/placa é obrigatório' });
    }
    const options: { plate: string; date?: Date; dateStart?: Date; dateEnd?: Date } = {
      plate: String(plate),
    };
    if (req.body.dateStart && req.body.dateEnd) {
      options.dateStart = new Date(req.body.dateStart);
      options.dateEnd = new Date(req.body.dateEnd);
    } else if (req.body.date) {
      options.date = new Date(req.body.date);
    }
    const result = await RastronIntegration.syncPositionHistory(options);
    const status = result.status === 'error' ? 500 : 200;
    return res.status(status).json({ success: result.status !== 'error', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao importar histórico' });
  }
});

// POST /api/vehicle-locations/rastron/trips/sync — Sync de resumo de viagens
router.post('/rastron/trips/sync', async (req: Request, res: Response) => {
  try {
    const date = req.body.date ? new Date(req.body.date) : undefined;
    const result = await RastronIntegration.syncTripSummaries(date);
    const status = result.status === 'error' ? 500 : 200;
    return res.status(status).json({ success: result.status !== 'error', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar viagens' });
  }
});

// ─── Rotas com parâmetro dinâmico /:vehicleId ─────────────────────────────────

// GET /api/vehicle-locations/:vehicleId/trips — Lista viagens de um veículo
router.get('/:vehicleId/trips', async (req: Request, res: Response) => {
  try {
    const vehicleId = req.params['vehicleId'];
    if (!vehicleId) return res.status(400).json({ success: false, message: 'vehicleId é obrigatório' });
    const from = req.query['from'] ? new Date(req.query['from'] as string) : undefined;
    const to = req.query['to'] ? new Date(req.query['to'] as string) : undefined;
    const limit = Math.min(Number(req.query['limit']) || 100, 500);
    const trips = await TripService.listByVehicle(vehicleId, from, to, limit);
    return res.json({ success: true, data: trips });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar viagens' });
  }
});

// GET /api/vehicle-locations/:vehicleId — Histórico de localizações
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

// POST /api/vehicle-locations/:vehicleId — Criar localização(ões)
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
