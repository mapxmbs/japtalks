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
import { metricsCache, withCache } from '../utils/cache';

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

// ─── Auditoria de Combustível ─────────────────────────────────────────────────

router.get('/audit', requirePermission('vehicle.audit.view'), async (req: Request, res: Response) => {
  try {
    const fromRaw = req.query['from'];
    const toRaw = req.query['to'];
    const now = new Date();
    const from = typeof fromRaw === 'string' && fromRaw ? new Date(fromRaw) : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    const to = typeof toRaw === 'string' && toRaw ? new Date(toRaw) : now;
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      return res.status(400).json({ success: false, message: 'Datas inválidas' });
    }

    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const driverName = typeof req.query['driverName'] === 'string' ? req.query['driverName'] : undefined;
    const source = typeof req.query['source'] === 'string' ? req.query['source'] : undefined;
    const fuelType = typeof req.query['fuelType'] === 'string' ? req.query['fuelType'] : undefined;
    const stationName = typeof req.query['stationName'] === 'string' ? req.query['stationName'] : undefined;
    const priceMin = typeof req.query['priceMin'] === 'string' ? Number(req.query['priceMin']) : undefined;
    const priceMax = typeof req.query['priceMax'] === 'string' ? Number(req.query['priceMax']) : undefined;
    const deviationMin = typeof req.query['deviationMin'] === 'string' ? Number(req.query['deviationMin']) : undefined;
    const deviationMax = typeof req.query['deviationMax'] === 'string' ? Number(req.query['deviationMax']) : undefined;
    const gasStationState = typeof req.query['gasStationState'] === 'string' ? req.query['gasStationState'] : undefined;
    const anomalyTypesRaw = typeof req.query['anomalyTypes'] === 'string' ? req.query['anomalyTypes'] : undefined;
    const anomalyTypesFilter = anomalyTypesRaw ? anomalyTypesRaw.split(',').filter(Boolean) : undefined;
    const limit = Math.min(Number(req.query['limit']) || 50, 200);
    const offset = Number(req.query['offset']) || 0;
    const sortBy = typeof req.query['sortBy'] === 'string' ? req.query['sortBy'] : 'refuelDate';
    const sortDir = req.query['sortDir'] === 'asc' ? 'asc' : 'desc';

    // Build Prisma where
    const where: any = {
      refuelDate: { gte: from, lte: to },
    };
    if (vehicleId) where.vehicleId = vehicleId;
    if (source) where.source = source;
    if (fuelType) where.fuelType = fuelType;
    if (driverName) where.driverName = { contains: driverName, mode: 'insensitive' };
    if (stationName) {
      where.OR = [
        { stationName: { contains: stationName, mode: 'insensitive' } },
        { gasStationName: { contains: stationName, mode: 'insensitive' } },
      ];
    }
    if (priceMin !== undefined && !isNaN(priceMin)) where.pricePerLiter = { ...where.pricePerLiter, gte: priceMin };
    if (priceMax !== undefined && !isNaN(priceMax)) where.pricePerLiter = { ...where.pricePerLiter, lte: priceMax };
    if (deviationMin !== undefined && !isNaN(deviationMin)) where.consumptionDeviation = { ...where.consumptionDeviation, gte: deviationMin };
    if (deviationMax !== undefined && !isNaN(deviationMax)) where.consumptionDeviation = { ...where.consumptionDeviation, lte: deviationMax };
    if (gasStationState) where.gasStationAddress = { contains: `- ${gasStationState} -`, mode: 'insensitive' };

    // ── Fleet stats for anomaly detection ──
    const [avgPriceByType, avgLitersByVehicle, allEntriesForFrequent] = await Promise.all([
      // Avg price per fuel type in the period
      prisma.fuelEntry.groupBy({
        by: ['fuelType'],
        where: { refuelDate: { gte: from, lte: to }, pricePerLiter: { not: null } },
        _avg: { pricePerLiter: true },
      }),
      // Avg liters per vehicle in the period
      prisma.fuelEntry.groupBy({
        by: ['vehicleId'],
        where: { refuelDate: { gte: from, lte: to } },
        _avg: { liters: true },
      }),
      // All entries in period for frequency check (only date + vehicleId)
      prisma.fuelEntry.findMany({
        where: { refuelDate: { gte: from, lte: to } },
        select: { id: true, vehicleId: true, refuelDate: true },
        orderBy: [{ vehicleId: 'asc' }, { refuelDate: 'asc' }],
      }),
    ]);

    const avgPriceMap = new Map<string, number>();
    for (const r of avgPriceByType) {
      if (r.fuelType && r._avg.pricePerLiter != null) {
        avgPriceMap.set(r.fuelType, Number(r._avg.pricePerLiter));
      }
    }
    const avgLitersMap = new Map<string, number>();
    for (const r of avgLitersByVehicle) {
      if (r._avg.liters != null) avgLitersMap.set(r.vehicleId, Number(r._avg.liters));
    }

    // Build frequency set: entries where same vehicle has 2+ refuels in 24h
    const frequentRefuelIds = new Set<string>();
    for (let i = 0; i < allEntriesForFrequent.length; i++) {
      const current = allEntriesForFrequent[i]!;
      for (let j = i + 1; j < allEntriesForFrequent.length; j++) {
        const next = allEntriesForFrequent[j]!;
        if (next.vehicleId !== current.vehicleId) break;
        const diffMs = new Date(next.refuelDate).getTime() - new Date(current.refuelDate).getTime();
        if (diffMs <= 24 * 60 * 60 * 1000) {
          frequentRefuelIds.add(current.id);
          frequentRefuelIds.add(next.id);
        } else {
          break;
        }
      }
    }

    // ── Query entries ──
    const validSortFields: Record<string, string> = {
      refuelDate: 'refuelDate',
      amount: 'amount',
      liters: 'liters',
      pricePerLiter: 'pricePerLiter',
      consumptionDeviation: 'consumptionDeviation',
    };
    const orderByField = validSortFields[sortBy] ?? 'refuelDate';

    const [entries, totalCount] = await Promise.all([
      prisma.fuelEntry.findMany({
        where,
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
          createdByUser: { select: { id: true, name: true } },
        },
        orderBy: { [orderByField]: sortDir },
        take: limit,
        skip: offset,
      }),
      prisma.fuelEntry.count({ where }),
    ]);

    // ── Anomaly detection ──
    const fmtBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    type AnomalyItem = { type: string; severity: 'low' | 'medium' | 'high'; label: string; detail: string };

    const enrichedEntries = entries.map((e) => {
      const anomalies: AnomalyItem[] = [];
      const liters = Number(e.liters);
      const pricePerLiter = e.pricePerLiter != null ? Number(e.pricePerLiter) : null;
      const deviation = e.consumptionDeviation != null ? Number(e.consumptionDeviation) : null;
      const kmTraveled = e.kmTraveled != null ? Number(e.kmTraveled) : null;
      const odometerKm = e.odometerKm != null ? Number(e.odometerKm) : null;
      const hour = new Date(e.refuelDate).getHours();

      // HIGH_PRICE
      if (pricePerLiter != null && e.fuelType) {
        const avg = avgPriceMap.get(e.fuelType);
        if (avg && pricePerLiter > avg * 1.15) {
          const pct = Math.round(((pricePerLiter - avg) / avg) * 100);
          anomalies.push({
            type: 'HIGH_PRICE',
            severity: pct > 30 ? 'high' : 'medium',
            label: 'Preço elevado',
            detail: `R$ ${pricePerLiter.toFixed(2)}/L — ${pct}% acima da média (R$ ${avg.toFixed(2)}/L)`,
          });
        }
      }

      // HIGH_VOLUME
      const avgLiters = avgLitersMap.get(e.vehicleId);
      if (avgLiters && liters > avgLiters * 1.5) {
        const factor = (liters / avgLiters).toFixed(1);
        anomalies.push({
          type: 'HIGH_VOLUME',
          severity: liters > avgLiters * 2 ? 'high' : 'medium',
          label: 'Volume elevado',
          detail: `${liters.toFixed(1)}L — ${factor}x a média do veículo (${avgLiters.toFixed(1)}L)`,
        });
      }

      // CONSUMPTION_DEVIATION
      if (deviation != null && deviation <= -20) {
        anomalies.push({
          type: 'CONSUMPTION_DEVIATION',
          severity: deviation <= -40 ? 'high' : 'medium',
          label: 'Desvio de consumo',
          detail: `${deviation.toFixed(1)}% — veículo consome mais que o padrão`,
        });
      }

      // FREQUENT_REFUEL
      if (frequentRefuelIds.has(e.id)) {
        anomalies.push({
          type: 'FREQUENT_REFUEL',
          severity: 'high',
          label: 'Abastecimento frequente',
          detail: 'Mesmo veículo abastecido 2+ vezes em 24h',
        });
      }

      // ODOMETER_INCONSISTENCY
      if (kmTraveled != null && odometerKm != null && kmTraveled > 0) {
        // We can't easily detect odometer vs km mismatch without previous entry here,
        // but we flag if kmTraveled seems unreasonable (> 2000km in one fill)
        if (kmTraveled > 2000) {
          anomalies.push({
            type: 'ODOMETER_INCONSISTENCY',
            severity: 'high',
            label: 'Inconsistência de odômetro',
            detail: `${kmTraveled.toFixed(0)} km percorridos parece inconsistente`,
          });
        }
      }

      // DENIED_TRANSACTION
      if (e.veloeStatus === 'NEGADA') {
        anomalies.push({
          type: 'DENIED_TRANSACTION',
          severity: 'high',
          label: 'Transação negada',
          detail: 'Transação Veloe foi negada',
        });
      }

      // UNUSUAL_HOUR
      if (hour < 5 || hour >= 23) {
        anomalies.push({
          type: 'UNUSUAL_HOUR',
          severity: 'low',
          label: 'Horário incomum',
          detail: `Abastecimento às ${String(hour).padStart(2, '0')}h`,
        });
      }

      // MANUAL_NO_ODOMETER
      if (e.source === 'manual' && odometerKm == null) {
        anomalies.push({
          type: 'MANUAL_NO_ODOMETER',
          severity: 'low',
          label: 'Sem odômetro',
          detail: 'Entrada manual sem registro de quilometragem',
        });
      }

      // ZERO_LITERS — 0 litros com custo
      const amount = Number(e.amount);
      if (liters === 0 && amount > 0) {
        anomalies.push({
          type: 'ZERO_LITERS',
          severity: 'high',
          label: 'Zero litros',
          detail: `${fmtBRL(amount)} cobrado mas 0 litros registrados`,
        });
      }

      // AMOUNT_EQUALS_LITERS — valor igual aos litros (ex: 300L / R$300 = R$1/L)
      if (liters > 0 && amount > 0 && Math.abs(amount - liters) < 0.01) {
        anomalies.push({
          type: 'AMOUNT_EQUALS_LITERS',
          severity: 'high',
          label: 'Valor igual litros',
          detail: `${liters.toFixed(1)}L e ${fmtBRL(amount)} — possível inversão ou dado incorreto (R$ 1,00/L)`,
        });
      }

      // SUSPICIOUS_LOW_PRICE — preço/litro irrealmente baixo (< R$2/L)
      if (pricePerLiter != null && pricePerLiter > 0 && pricePerLiter < 2) {
        anomalies.push({
          type: 'SUSPICIOUS_LOW_PRICE',
          severity: 'high',
          label: 'Preço suspeito',
          detail: `R$ ${pricePerLiter.toFixed(2)}/L — preço muito abaixo do mercado`,
        });
      }

      return {
        id: e.id,
        vehicleId: e.vehicleId,
        vehiclePlate: e.vehicle.plate,
        vehicleModel: `${e.vehicle.brand} ${e.vehicle.model}`,
        refuelDate: e.refuelDate.toISOString(),
        liters,
        amount: Number(e.amount),
        pricePerLiter,
        odometerKm,
        kmTraveled,
        effectiveAverage: e.effectiveAverage != null ? Number(e.effectiveAverage) : null,
        standardAverage: e.standardAverage != null ? Number(e.standardAverage) : null,
        consumptionDeviation: deviation,
        costPerKm: e.costPerKm != null ? Number(e.costPerKm) : null,
        source: e.source ?? 'manual',
        fuelType: e.fuelType ?? null,
        stationName: e.stationName ?? e.gasStationName ?? null,
        gasStationAddress: e.gasStationAddress ?? null,
        driverName: e.driverName ?? null,
        driverDocument: e.driverDocument ?? null,
        veloeStatus: e.veloeStatus ?? null,
        createdByUser: e.createdByUser?.name ?? null,
        anomalies,
      };
    });

    // Filter by anomalyTypes if specified
    let filtered = enrichedEntries;
    if (anomalyTypesFilter && anomalyTypesFilter.length > 0) {
      filtered = enrichedEntries.filter(e =>
        e.anomalies.some(a => anomalyTypesFilter.includes(a.type)),
      );
    }

    // Summary
    const allAnomalies = filtered.flatMap(e => e.anomalies);
    const anomalyCountByType = new Map<string, number>();
    for (const a of allAnomalies) {
      anomalyCountByType.set(a.type, (anomalyCountByType.get(a.type) ?? 0) + 1);
    }

    const anomalyLabels: Record<string, string> = {
      HIGH_PRICE: 'Preço elevado',
      HIGH_VOLUME: 'Volume elevado',
      CONSUMPTION_DEVIATION: 'Desvio de consumo',
      FREQUENT_REFUEL: 'Abast. frequente',
      ODOMETER_INCONSISTENCY: 'Inconsistência odômetro',
      DENIED_TRANSACTION: 'Transação negada',
      UNUSUAL_HOUR: 'Horário incomum',
      MANUAL_NO_ODOMETER: 'Sem odômetro',
      ZERO_LITERS: 'Zero litros',
      AMOUNT_EQUALS_LITERS: 'Valor igual litros',
      SUSPICIOUS_LOW_PRICE: 'Preço suspeito',
    };

    const entriesWithAnomalies = filtered.filter(e => e.anomalies.length > 0).length;
    const totalAmount = filtered.reduce((s, e) => s + e.amount, 0);
    const totalLiters = filtered.reduce((s, e) => s + e.liters, 0);
    const uniqueVehicles = new Set(filtered.map(e => e.vehicleId));
    const uniqueDrivers = new Set(filtered.map(e => e.driverName).filter(Boolean));

    const avgPriceOverall = totalLiters > 0 ? totalAmount / totalLiters : 0;
    const entriesWithKm = filtered.filter(e => e.kmTraveled != null && e.kmTraveled > 0 && e.liters > 0);
    const avgConsumption = entriesWithKm.length > 0
      ? entriesWithKm.reduce((s, e) => s + e.kmTraveled!, 0) / entriesWithKm.reduce((s, e) => s + e.liters, 0)
      : 0;

    // Extract unique states (UF) from gas station addresses
    const BRAZILIAN_UFS = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);
    const statesSet = new Set<string>();
    for (const e of enrichedEntries) {
      if (e.gasStationAddress) {
        const m = e.gasStationAddress.match(/-\s*([A-Z]{2})\s*-/);
        if (m && BRAZILIAN_UFS.has(m[1]!)) statesSet.add(m[1]!);
      }
    }
    const availableStates = Array.from(statesSet).sort();

    const summary = {
      totalEntries: anomalyTypesFilter ? filtered.length : totalCount,
      totalAmount: Math.round(totalAmount * 100) / 100,
      totalLiters: Math.round(totalLiters * 100) / 100,
      totalAnomalies: entriesWithAnomalies,
      anomalyRate: filtered.length > 0 ? Math.round((entriesWithAnomalies / filtered.length) * 1000) / 10 : 0,
      byAnomalyType: Array.from(anomalyCountByType.entries()).map(([type, count]) => ({
        type,
        count,
        label: anomalyLabels[type] ?? type,
      })).sort((a, b) => b.count - a.count),
      avgPricePerLiter: Math.round(avgPriceOverall * 100) / 100,
      avgConsumption: Math.round(avgConsumption * 100) / 100,
      vehiclesCount: uniqueVehicles.size,
      driversCount: uniqueDrivers.size,
      availableStates,
    };

    // Paginate filtered results (when anomalyTypesFilter is set, we filter in memory)
    const paginatedEntries = anomalyTypesFilter
      ? filtered.slice(offset, offset + limit)
      : filtered;

    return res.json({
      success: true,
      data: {
        summary,
        entries: paginatedEntries,
        pagination: {
          total: anomalyTypesFilter ? filtered.length : totalCount,
          limit,
          offset,
        },
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar auditoria' });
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
 * GET /api/fuel/veloe/cards-detail
 * Lista detalhada dos cartões Veloe com info do veículo, gastos no mês, último abastecimento.
 */
router.get('/veloe/cards-detail', requirePermission('vehicle.fuel.view'), async (_req: Request, res: Response) => {
  try {
    // 1. Fetch ALL cards from Veloe API (cached 5min to avoid slow external calls)
    const veloeResult = await withCache(metricsCache, 'veloe:cards-status', () => VeloeIntegration.getCardStatus(), { ttl: 300 });
    const apiCards = veloeResult.cards ?? [];

    // 2. Fetch local vehicles that have a veloe card
    const vehicles = await prisma.vehicle.findMany({
      where: { veloeCardNumber: { not: null } },
      select: {
        id: true,
        plate: true,
        brand: true,
        model: true,
        veloeCardNumber: true,
        veloeCardBalance: true,
        veloeCardStatus: true,
        veloeLinkedAt: true,
      },
      orderBy: { plate: 'asc' },
    });

    // Build lookup maps: by card number and by plate
    const vehicleByCard = new Map(vehicles.map(v => [v.veloeCardNumber, v]));
    const vehicleByPlate = new Map(vehicles.map(v => [v.plate.toUpperCase(), v]));

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const vehicleIds = vehicles.map(v => v.id);
    const [monthlySpend, lastRefuels] = await Promise.all([
      prisma.fuelEntry.groupBy({
        by: ['vehicleId'],
        where: {
          vehicleId: { in: vehicleIds },
          refuelDate: { gte: startOfMonth },
          source: 'veloe',
        },
        _sum: { amount: true, liters: true },
        _count: true,
      }),
      prisma.fuelEntry.findMany({
        where: {
          vehicleId: { in: vehicleIds },
          source: 'veloe',
        },
        orderBy: { refuelDate: 'desc' },
        distinct: ['vehicleId'],
        select: {
          vehicleId: true,
          refuelDate: true,
          amount: true,
          liters: true,
          stationName: true,
          gasStationName: true,
          veloeStatus: true,
        },
      }),
    ]);

    const spendMap = new Map(monthlySpend.map(s => [s.vehicleId, {
      amount: Number(s._sum.amount ?? 0),
      liters: Number(s._sum.liters ?? 0),
      count: s._count,
    }]));
    const lastRefuelMap = new Map(lastRefuels.map(r => [r.vehicleId, r]));

    const maskCard = (num: string) => num.length > 4 ? '•••• ' + num.slice(-4) : num;

    // 3. Build unified card list: start with API cards (all from contract), enrich with local data
    const seenCardNumbers = new Set<string>();
    const cards: Array<Record<string, unknown>> = [];

    for (const ac of apiCards) {
      const cardNum = String(ac.cardNumber);
      seenCardNumbers.add(cardNum);
      const vehicle = vehicleByCard.get(cardNum) ?? (ac.licensePlate ? vehicleByPlate.get(ac.licensePlate.toUpperCase()) : undefined);
      const spend = vehicle ? spendMap.get(vehicle.id) : undefined;
      const last = vehicle ? lastRefuelMap.get(vehicle.id) : undefined;

      cards.push({
        vehicleId: vehicle?.id ?? null,
        plate: vehicle?.plate ?? ac.licensePlate ?? '—',
        vehicleModel: vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Não vinculado',
        cardNumber: maskCard(cardNum),
        balance: ac.balance ?? (vehicle?.veloeCardBalance != null ? Number(vehicle.veloeCardBalance) : null),
        limit: ac.limit ?? null,
        status: ac.status ?? vehicle?.veloeCardStatus ?? 'Desconhecido',
        linkedAt: vehicle?.veloeLinkedAt?.toISOString() ?? null,
        driverName: ac.driverName ?? null,
        monthSpent: spend?.amount ?? 0,
        monthLiters: spend?.liters ?? 0,
        monthRefuels: spend?.count ?? 0,
        lastRefuelDate: last?.refuelDate?.toISOString() ?? null,
        lastRefuelAmount: last ? Number(last.amount) : null,
        lastRefuelStation: last?.gasStationName ?? last?.stationName ?? null,
        lastRefuelStatus: last?.veloeStatus ?? null,
      });
    }

    // 4. Add any local vehicles with cards not returned by the API (edge case)
    for (const v of vehicles) {
      if (v.veloeCardNumber && !seenCardNumbers.has(v.veloeCardNumber)) {
        const spend = spendMap.get(v.id);
        const last = lastRefuelMap.get(v.id);
        cards.push({
          vehicleId: v.id,
          plate: v.plate,
          vehicleModel: `${v.brand} ${v.model}`,
          cardNumber: maskCard(v.veloeCardNumber),
          balance: v.veloeCardBalance != null ? Number(v.veloeCardBalance) : null,
          limit: null,
          status: v.veloeCardStatus ?? 'Desconhecido',
          linkedAt: v.veloeLinkedAt?.toISOString() ?? null,
          driverName: null,
          monthSpent: spend?.amount ?? 0,
          monthLiters: spend?.liters ?? 0,
          monthRefuels: spend?.count ?? 0,
          lastRefuelDate: last?.refuelDate?.toISOString() ?? null,
          lastRefuelAmount: last ? Number(last.amount) : null,
          lastRefuelStation: last?.gasStationName ?? last?.stationName ?? null,
          lastRefuelStatus: last?.veloeStatus ?? null,
        });
      }
    }

    // Sort: linked vehicles first (by plate), unlinked at the end
    cards.sort((a, b) => {
      if (a['vehicleId'] && !b['vehicleId']) return -1;
      if (!a['vehicleId'] && b['vehicleId']) return 1;
      return String(a['plate']).localeCompare(String(b['plate']));
    });

    return res.json({ success: true, data: cards });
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
router.post('/veloe/import-vehicles', requirePermission('vehicle.veloe.import'), async (_req: Request, res: Response) => {
  try {
    const result = await VeloeIntegration.importVehiclesFromVeloe();
    return res.json({ success: result.status !== 'error', data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao importar veículos da Veloe' });
  }
});

export const fuelRoutes = router;
