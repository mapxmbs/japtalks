import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { FuelService } from '../services/vehicle/fuelService';
import { VeloeIntegration } from '../services/vehicle/veloeIntegration';
import { VeloeTokenManager } from '../services/vehicle/veloeTokenManager';
import { AlertService } from '../services/vehicle/alertService';
import { CreateFuelEntrySchema, ListFuelEntriesSchema } from '../validation/vehicleSchemas';
import { logCreation } from '../utils/activityLog';
import { prisma } from '../lib/prisma';

const router = express.Router();

router.use(authenticateToken);

// ─── Abastecimentos CRUD ──────────────────────────────────────────────────────

router.get('/', requirePermission('vehicle.fuel.view'), async (req: Request, res: Response) => {
  try {
    const parsed = ListFuelEntriesSchema.safeParse({
      vehicleId: req.query['vehicleId'],
      from:      req.query['from'],
      to:        req.query['to'],
      source:    req.query['source'],
      limit:     req.query['limit'],
      page:      req.query['page'],
    });
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const entries = await FuelService.list(parsed.data.vehicleId, parsed.data.from, parsed.data.to, parsed.data.limit, parsed.data.page, parsed.data.source);
    return res.json({ success: true, data: entries });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar abastecimentos' });
  }
});

router.get('/stats', requirePermission('vehicle.fuel.view'), async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const fromRaw = req.query['from'];
    const toRaw = req.query['to'];
    const from = typeof fromRaw === 'string' && fromRaw ? new Date(fromRaw) : undefined;
    const to = typeof toRaw === 'string' && toRaw ? new Date(toRaw) : undefined;
    const fromDate = from && !isNaN(from.getTime()) ? from : undefined;
    const toDate = to && !isNaN(to.getTime()) ? to : undefined;
    const stats = await FuelService.getStats(vehicleId, fromDate, toDate);
    return res.json({ success: true, data: stats });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter estatísticas' });
  }
});

router.get('/monthly-by-vehicle', requirePermission('vehicle.fuel.view'), async (_req: Request, res: Response) => {
  try {
    const data = await FuelService.getMonthlyAmountByVehicle();
    return res.json({ success: true, data });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao obter gastos mensais por veículo' });
  }
});

router.post('/', requirePermission('vehicle.fuel.create'), async (req: AuthRequest, res: Response) => {
  try {
    const parsed = CreateFuelEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      const fieldErrors = flat.fieldErrors as Record<string, string[] | undefined>;
      const firstField = Object.keys(fieldErrors)[0];
      const firstMsg = firstField ? fieldErrors[firstField]?.[0] : undefined;
      const formMsg = flat.formErrors?.[0];
      const message = (typeof firstMsg === 'string' ? firstMsg : null) ?? (typeof formMsg === 'string' ? formMsg : null) ?? 'Dados inválidos. Verifique veículo, data, litros e valor.';
      return res.status(400).json({ success: false, message, errors: flat });
    }
    const userId = (req as AuthRequest).user?.id;
    const entry = await FuelService.create({ ...parsed.data, createdBy: userId ?? undefined });
    await logCreation(req, { resourceType: 'fuel_entry', resourceId: entry.id });
    return res.status(201).json({ success: true, data: entry });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao registrar abastecimento' });
  }
});

router.put('/:id', requirePermission('vehicle.fuel.edit'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const { refuelDate, liters, amount, stationName, odometerKm } = req.body as Record<string, unknown>;
    const entry = await FuelService.update(id, {
      ...(refuelDate !== undefined && { refuelDate: new Date(refuelDate as string) }),
      ...(liters !== undefined && { liters: Number(liters) }),
      ...(amount !== undefined && { amount: Number(amount) }),
      ...(stationName !== undefined && { stationName: stationName as string | undefined }),
      ...(odometerKm !== undefined && { odometerKm: odometerKm != null ? Number(odometerKm) : undefined }),
    });
    return res.json({ success: true, data: entry });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar abastecimento' });
  }
});

router.delete('/:id', requirePermission('vehicle.fuel.delete'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'ID é obrigatório' });
    const deleted = await FuelService.delete(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Abastecimento não encontrado' });
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao excluir abastecimento' });
  }
});

// ─── Integração Veloe ─────────────────────────────────────────────────────────

/**
 * POST /api/fuel/veloe/sync
 * Sincroniza abastecimentos da Veloe.
 * Body (todos opcionais):
 *   fromDate  string  "YYYY-MM-DD"  (padrão: 30 dias atrás)
 *   toDate    string  "YYYY-MM-DD"  (padrão: hoje)
 *   plates    string[]              (padrão: todos os veículos)
 */
router.post('/veloe/sync', requirePermission('vehicle.fuel.edit'), async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};

    const fromDate = body.fromDate ? new Date(body.fromDate as string) : undefined;
    const toDate   = body.toDate   ? new Date(body.toDate   as string) : undefined;
    const plates   = Array.isArray(body.plates) ? (body.plates as string[]) : undefined;

    if (fromDate && isNaN(fromDate.getTime())) {
      return res.status(400).json({ success: false, message: 'fromDate inválida' });
    }
    if (toDate && isNaN(toDate.getTime())) {
      return res.status(400).json({ success: false, message: 'toDate inválida' });
    }

    const syncOptions: { fromDate?: Date; toDate?: Date; plates?: string[] } = {};
    if (fromDate) syncOptions.fromDate = fromDate;
    if (toDate)   syncOptions.toDate   = toDate;
    if (plates)   syncOptions.plates   = plates;

    const result = await VeloeIntegration.syncFuelEntries(syncOptions);

    // Backfill: calcula effectiveAverage/consumptionDeviation em registros antigos
    let backfilled = 0;
    if (result.status === 'success') {
      const bf = await VeloeIntegration.backfillConsumptionData().catch(() => ({ updated: 0 }));
      backfilled = bf.updated;
    }

    // Se sincronizou com sucesso, gera alertas de combustível
    if (result.status === 'success' && result.synced > 0) {
      await AlertService.generateFuelAlerts().catch(err =>
        // Não falha a sync por causa dos alertas
        console.error('Erro ao gerar alertas pós-sync:', err),
      );
    }

    return res.json({ success: result.status !== 'error', data: { ...result, backfilled } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao sincronizar Veloe' });
  }
});

/**
 * GET /api/fuel/veloe/status
 * Retorna saldo e status dos cartões Veloe.
 * Query param opcional: plate (filtra por placa do veículo)
 */
router.get('/veloe/status', requirePermission('vehicle.fuel.view'), async (req: Request, res: Response) => {
  try {
    const plate = typeof req.query['plate'] === 'string' ? req.query['plate'] : undefined;
    const result = await VeloeIntegration.getCardStatus(plate);
    return res.json({ success: result.status !== 'error', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao consultar Veloe' });
  }
});

/**
 * GET /api/fuel/veloe/configured
 * Verifica se as credenciais Veloe estão configuradas no ambiente.
 */
router.get('/veloe/configured', requirePermission('vehicle.fuel.view'), (_req: Request, res: Response) => {
  return res.json({
    success: true,
    data: {
      configured: VeloeTokenManager.isConfigured(),
      hasClientId:     Boolean(process.env['VELOE_CLIENT_ID']),
      hasClientSecret: Boolean(process.env['VELOE_CLIENT_SECRET']),
      hasContract:     Boolean(process.env['VELOE_CONTRACT_ID']),
    },
  });
});

/**
 * GET /api/fuel/veloe/cards-summary
 * Resumo dos cartões Veloe (dados do banco, sem chamar API externa).
 */
router.get('/veloe/cards-summary', requirePermission('vehicle.fuel.view'), async (_req: Request, res: Response) => {
  try {
    const cards = await prisma.vehicle.findMany({
      where: { veloeCardNumber: { not: null } },
      select: {
        veloeCardNumber: true,
        veloeCardBalance: true,
        veloeCardStatus: true,
        plate: true,
      },
    });

    const totalBalance = cards.reduce((sum: number, c: typeof cards[number]) => sum + Number(c.veloeCardBalance ?? 0), 0);
    const activeCount = cards.filter((c: typeof cards[number]) => {
      const s = (c.veloeCardStatus ?? '').toLowerCase();
      return s.includes('ativo') && !s.includes('bloq');
    }).length;

    return res.json({
      success: true,
      data: {
        totalCards: cards.length,
        activeCards: activeCount,
        totalBalance,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao consultar cartões' });
  }
});

/**
 * POST /api/fuel/veloe/backfill
 * Recalcula effectiveAverage e consumptionDeviation para registros Veloe existentes.
 */
router.post('/veloe/backfill', requirePermission('vehicle.fuel.edit'), async (_req: Request, res: Response) => {
  try {
    const result = await VeloeIntegration.backfillConsumptionData();
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao executar backfill' });
  }
});

// ⚠️ Endpoints de bloqueio/desbloqueio de cartão DESABILITADOS.
// Motivo: integração opera com dados de produção; reabilitar somente
// quando houver UI com confirmação explícita do usuário.
//
// router.post('/veloe/cards/:cardNumber/lock', ...)
// router.post('/veloe/cards/:cardNumber/unlock', ...)

/**
 * POST /api/fuel/veloe/import-vehicles
 * Importa veículos da Veloe e vincula por placa aos veículos do JapFleet.
 */
router.post('/veloe/import-vehicles', requirePermission('vehicle.fuel.edit'), async (_req: Request, res: Response) => {
  try {
    const result = await VeloeIntegration.importVehiclesFromVeloe();
    return res.json({ success: result.status !== 'error', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao importar veículos da Veloe' });
  }
});

export const fuelRoutes = router;
