import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { metricsCache, withCache } from '../../utils/cache';

export interface CreateFuelEntryInput {
  vehicleId: string;
  refuelDate: Date;
  liters: number;
  amount: number;
  stationName?: string | undefined;
  veloeCardId?: string | undefined;
  odometerKm?: number | undefined;
  createdBy?: string | undefined;
}

export class FuelService {
  static async create(data: CreateFuelEntryInput) {
    const entry = await prisma.fuelEntry.create({
      data: {
        vehicleId: data.vehicleId,
        refuelDate: data.refuelDate,
        liters: data.liters,
        amount: data.amount,
        stationName: data.stationName ?? null,
        veloeCardId: data.veloeCardId ?? null,
        odometerKm: data.odometerKm ?? null,
        createdBy: data.createdBy ?? null,
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        createdByUser: { select: { id: true, name: true } },
      },
    });
    logger.info('Abastecimento registrado', { id: entry.id, vehicleId: data.vehicleId });
    return entry;
  }

  static async update(id: string, data: Partial<Omit<CreateFuelEntryInput, 'vehicleId'>>) {
    const entry = await prisma.fuelEntry.update({
      where: { id },
      data: {
        ...(data.refuelDate !== undefined && { refuelDate: data.refuelDate }),
        ...(data.liters !== undefined && { liters: data.liters }),
        ...(data.amount !== undefined && { amount: data.amount }),
        ...(data.stationName !== undefined && { stationName: data.stationName ?? null }),
        ...(data.odometerKm !== undefined && { odometerKm: data.odometerKm ?? null }),
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
      },
    });
    return entry;
  }

  static async delete(id: string): Promise<boolean> {
    const entry = await prisma.fuelEntry.findUnique({ where: { id } });
    if (!entry) return false;
    await prisma.fuelEntry.delete({ where: { id } });
    logger.info('Abastecimento excluído', { id });
    return true;
  }

  static async list(vehicleId?: string, from?: Date, to?: Date, limit = 100, page = 1, source?: string) {
    const where: any = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (from || to) {
      where.refuelDate = {};
      if (from) where.refuelDate.gte = from;
      if (to) where.refuelDate.lte = to;
    }
    if (source) where.source = source;
    const skip = (page - 1) * limit;
    const entries = await prisma.fuelEntry.findMany({
      where,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        createdByUser: { select: { id: true, name: true } },
      },
      orderBy: { refuelDate: 'desc' },
      take: limit,
      skip,
    });
    return entries;
  }

  static async getStats(vehicleId?: string, from?: Date, to?: Date) {
    const cacheKey = `fuel:stats:${vehicleId ?? 'all'}:${from?.toISOString() ?? ''}:${to?.toISOString() ?? ''}`;
    return withCache(metricsCache, cacheKey, async () => {
    const now = new Date();
    const hasDateFilter = from != null || to != null;

    const baseWhere: { vehicleId?: string; refuelDate?: { gte?: Date; lte?: Date } } = vehicleId ? { vehicleId } : {};
    if (from || to) {
      baseWhere.refuelDate = {};
      if (from) baseWhere.refuelDate.gte = from;
      if (to) baseWhere.refuelDate.lte = to;
    }

    let periodWhere: Record<string, unknown>;
    let prevPeriodWhere: Record<string, unknown>;

    if (hasDateFilter) {
      periodWhere = baseWhere;
      const effectiveFrom = from ?? new Date(0);
      const effectiveTo = to ?? now;
      const periodMs = effectiveTo.getTime() - effectiveFrom.getTime();
      const prevTo = new Date(effectiveFrom.getTime() - 1);
      const prevFrom = new Date(effectiveFrom.getTime() - periodMs);
      prevPeriodWhere = vehicleId
        ? { vehicleId, refuelDate: { gte: prevFrom, lte: prevTo } }
        : { refuelDate: { gte: prevFrom, lte: prevTo } };
    } else {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      periodWhere = vehicleId
        ? { vehicleId, refuelDate: { gte: startOfMonth } }
        : { refuelDate: { gte: startOfMonth } };
      prevPeriodWhere = vehicleId
        ? { vehicleId, refuelDate: { gte: startOfPrevMonth, lte: endOfPrevMonth } }
        : { refuelDate: { gte: startOfPrevMonth, lte: endOfPrevMonth } };
    }

    const [totalAgg, countVal, periodAmount, periodLiters, prevAmount, kmAgg] = await Promise.all([
      prisma.fuelEntry.aggregate({ where: baseWhere, _sum: { liters: true, amount: true } }),
      prisma.fuelEntry.count({ where: baseWhere }),
      prisma.fuelEntry.aggregate({ where: periodWhere, _sum: { amount: true } }),
      prisma.fuelEntry.aggregate({ where: periodWhere, _sum: { liters: true } }),
      prisma.fuelEntry.aggregate({ where: prevPeriodWhere, _sum: { amount: true } }),
      prisma.fuelEntry.aggregate({ where: baseWhere, _sum: { kmTraveled: true } }),
    ]);
    const totalKmTraveled = Number(kmAgg._sum.kmTraveled ?? 0);

    const chartStart = from && to ? from : new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const chartEnd = from && to ? to : now;
    // Agregar por mês diretamente no banco (evita carregar todas as entries)
    const monthlyAgg = await prisma.$queryRaw<Array<{ yr: number; mo: number; total: string }>>`
      SELECT EXTRACT(YEAR FROM refuel_date)::int AS yr,
             EXTRACT(MONTH FROM refuel_date)::int AS mo,
             SUM(amount)::text AS total
      FROM fuel_entries
      WHERE refuel_date >= ${chartStart}
        AND refuel_date <= ${chartEnd}
        ${vehicleId ? Prisma.sql`AND vehicle_id = ${vehicleId}::uuid` : Prisma.empty}
      GROUP BY yr, mo
      ORDER BY yr, mo
    `;
    const aggMap = new Map(monthlyAgg.map((r) => [`${r.yr}-${r.mo}`, Number(r.total)]));

    const monthlyChart: Array<{ month: string; amount: number }> = [];
    const start = new Date(chartStart.getFullYear(), chartStart.getMonth(), 1);
    const end = new Date(chartEnd.getFullYear(), chartEnd.getMonth(), 1);
    for (let d = new Date(start.getTime()); d <= end; d.setMonth(d.getMonth() + 1)) {
      const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const monthTotal = aggMap.get(key) ?? 0;
      monthlyChart.push({ month: monthLabel, amount: Math.round(monthTotal * 100) / 100 });
    }

    const vehicleRanking = await this.getVehicleConsumptionRanking(vehicleId, from, to);

    return {
      totalLiters: Number(totalAgg._sum.liters ?? 0),
      totalAmount: Number(totalAgg._sum.amount ?? 0),
      count: countVal,
      totalSpentMonth: Number(periodAmount._sum.amount ?? 0),
      totalSpentPreviousMonth: Number(prevAmount._sum.amount ?? 0),
      totalVolumeMonth: Number(periodLiters._sum.liters ?? 0),
      totalKmTraveled: Math.round(totalKmTraveled * 100) / 100,
      monthlyChart,
      vehicleRanking,
    };
    }, { ttl: 30 });
  }

  static async getVehicleConsumptionRanking(vehicleId?: string, from?: Date, to?: Date) {
    const cacheKey = `fuel:ranking:${vehicleId ?? 'all'}:${from?.toISOString() ?? ''}:${to?.toISOString() ?? ''}`;
    return withCache(metricsCache, cacheKey, async () => {
    try {
      const baseWhere: { vehicleId?: string; refuelDate?: { gte?: Date; lte?: Date } } = vehicleId ? { vehicleId } : {};
      if (from || to) {
        baseWhere.refuelDate = {};
        if (from) baseWhere.refuelDate.gte = from;
        if (to) baseWhere.refuelDate.lte = to;
      }

      const allEntries = await prisma.fuelEntry.findMany({
        where: baseWhere,
        select: {
          vehicleId: true,
          refuelDate: true,
          liters: true,
          odometerKm: true,
          kmTraveled: true,
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        },
        orderBy: [{ vehicleId: 'asc' }, { refuelDate: 'asc' }],
      });

      // Agrupar por veículo
      const vehicleMap = new Map<string, {
        info: { plate: string; brand: string; model: string };
        entries: Array<{ refuelDate: Date; liters: number; odometerKm: number | null; kmTraveled: number | null }>;
      }>();

      for (const e of allEntries) {
        if (!vehicleMap.has(e.vehicleId)) {
          vehicleMap.set(e.vehicleId, { info: e.vehicle, entries: [] });
        }
        vehicleMap.get(e.vehicleId)!.entries.push({
          refuelDate: e.refuelDate,
          liters: Number(e.liters),
          odometerKm: e.odometerKm != null ? Number(e.odometerKm) : null,
          kmTraveled: e.kmTraveled != null ? Number(e.kmTraveled) : null,
        });
      }

      const ranking: Array<{ vehicleId: string; plate: string; model: string; kmPerLiter: number | null }> = [];

      for (const [vid, { info, entries }] of vehicleMap) {
        let kmPerLiter: number | null = null;

        // Enriquecer entries: computar kmTraveled a partir de deltas de odometerKm
        // quando kmTraveled não está disponível (dados de importação manual)
        const enriched = entries.map((e, i) => {
          if (e.kmTraveled != null && e.kmTraveled > 0) return e;
          if (i === 0 || e.odometerKm == null) return e;
          for (let j = i - 1; j >= 0; j--) {
            if (entries[j]!.odometerKm != null) {
              const delta = e.odometerKm - entries[j]!.odometerKm!;
              if (delta > 0 && delta < 10000) {
                return { ...e, kmTraveled: delta };
              }
              break;
            }
          }
          return e;
        });

        // Estratégia A: kmTraveled por entrada (Veloe ou computado de odômetro)
        // Filtrar outliers: se kmTraveled/liters > 50 km/L, o dado é inválido
        // (ex: Veloe gravando odômetro como kmTraveled)
        const withKm = enriched.filter(e =>
          e.kmTraveled != null && e.kmTraveled > 0 && e.liters > 0
          && (e.kmTraveled / e.liters) <= 50,
        );
        if (withKm.length >= 2) {
          const totalKm = withKm.reduce((s, e) => s + e.kmTraveled!, 0);
          const totalLiters = withKm.reduce((s, e) => s + e.liters, 0);
          if (totalKm >= 50 && totalLiters > 0) {
            kmPerLiter = totalKm / totalLiters;
          }
        }

        // Estratégia B (fallback): delta de odômetro / litros no período
        if (kmPerLiter === null) {
          const withOdo = enriched
            .filter(e => e.odometerKm != null)
            .sort((a, b) => a.refuelDate.getTime() - b.refuelDate.getTime());

          if (withOdo.length >= 2) {
            const first = withOdo[0]!;
            const last = withOdo[withOdo.length - 1]!;
            const totalKm = last.odometerKm! - first.odometerKm!;
            const litersInPeriod = enriched
              .filter(e => e.refuelDate > first.refuelDate && e.refuelDate <= last.refuelDate)
              .reduce((s, e) => s + e.liters, 0);

            if (totalKm >= 50 && litersInPeriod > 0) {
              kmPerLiter = totalKm / litersInPeriod;
            }
          }
        }

        const validKmPerLiter = (kmPerLiter !== null && kmPerLiter > 0 && kmPerLiter <= 50)
          ? Math.round(kmPerLiter * 100) / 100
          : null;

        ranking.push({
          vehicleId: vid,
          plate: info.plate,
          model: `${info.brand} ${info.model}`,
          kmPerLiter: validKmPerLiter,
        });
      }

      // Veículos com km/L calculado primeiro (decrescente), depois os sem dados
      ranking.sort((a, b) => {
        if (a.kmPerLiter === null && b.kmPerLiter === null) return 0;
        if (a.kmPerLiter === null) return 1;
        if (b.kmPerLiter === null) return -1;
        return b.kmPerLiter - a.kmPerLiter;
      });
      return ranking;
    } catch (error: any) {
      logger.error('Erro ao calcular ranking de consumo:', error);
      return [];
    }
    }, { ttl: 60 });
  }

  /**
   * Gasto com combustível no mês atual por veículo (para exibir no card da frota).
   */
  static async getMonthlyAmountByVehicle(): Promise<Array<{ vehicleId: string; amount: number }>> {
    return withCache(metricsCache, 'fuel:monthly-by-vehicle', async () => {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      const entries = await prisma.fuelEntry.findMany({
        where: { refuelDate: { gte: startOfMonth, lte: endOfMonth } },
        select: { vehicleId: true, amount: true },
      });
      const byVehicle = new Map<string, number>();
      for (const e of entries) {
        const current = byVehicle.get(e.vehicleId) ?? 0;
        byVehicle.set(e.vehicleId, current + Number(e.amount));
      }
      return Array.from(byVehicle.entries()).map(([vehicleId, amount]) => ({
        vehicleId,
        amount: Math.round(amount * 100) / 100,
      }));
    }, { ttl: 30 });
  }
}
