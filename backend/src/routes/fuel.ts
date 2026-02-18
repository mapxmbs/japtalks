import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { FuelService } from '../services/vehicle/fuelService';
import { VeloeIntegration } from '../services/vehicle/veloeIntegration';
import { CreateFuelEntrySchema, ListFuelEntriesSchema } from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req: Request, res: Response) => {
  try {
    const parsed = ListFuelEntriesSchema.safeParse({
      vehicleId: req.query['vehicleId'],
      from: req.query['from'],
      to: req.query['to'],
      limit: req.query['limit'],
    });
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const entries = await FuelService.list(parsed.data.vehicleId, parsed.data.from, parsed.data.to, parsed.data.limit);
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
    const parsed = CreateFuelEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const entry = await FuelService.create(parsed.data);
    return res.status(201).json({ success: true, data: entry });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao registrar abastecimento' });
  }
});

// POST /api/fuel-entries/veloe/sync - Sincronizar abastecimentos do Veloe (stub)
router.post('/veloe/sync', async (req: Request, res: Response) => {
  try {
    const veloeCardId = req.body?.veloeCardId;
    if (!veloeCardId) {
      return res.status(400).json({ success: false, message: 'veloeCardId é obrigatório' });
    }
    const result = await VeloeIntegration.syncFuelEntries(veloeCardId);
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar Veloe' });
  }
});

// GET /api/fuel-entries/veloe/status - Status do cartão Veloe (stub)
router.get('/veloe/status', async (req: Request, res: Response) => {
  try {
    const veloeCardId = req.query['veloeCardId'] as string;
    if (!veloeCardId) {
      return res.status(400).json({ success: false, message: 'veloeCardId é obrigatório' });
    }
    const result = await VeloeIntegration.getCardStatus(veloeCardId);
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao consultar Veloe' });
  }
});

export const fuelRoutes = router;
