import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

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

  static async list(vehicleId?: string, from?: Date, to?: Date, limit = 100, page = 1) {
    const where: any = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (from || to) {
      where.refuelDate = {};
      if (from) where.refuelDate.gte = from;
      if (to) where.refuelDate.lte = to;
    }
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

  static async getStats(vehicleId?: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const baseWhere = vehicleId ? { vehicleId } : {};
    const monthWhere = { ...baseWhere, refuelDate: { gte: startOfMonth } };
    const prevMonthWhere = { ...baseWhere, refuelDate: { gte: startOfPrevMonth, lte: endOfPrevMonth } };

    const [totalLiters, totalAmount, count, monthAmount, monthLiters, prevMonthAmount] = await Promise.all([
      prisma.fuelEntry.aggregate({ where: baseWhere, _sum: { liters: true } }),
      prisma.fuelEntry.aggregate({ where: baseWhere, _sum: { amount: true } }),
      prisma.fuelEntry.count({ where: baseWhere }),
      prisma.fuelEntry.aggregate({ where: monthWhere, _sum: { amount: true } }),
      prisma.fuelEntry.aggregate({ where: monthWhere, _sum: { liters: true } }),
      prisma.fuelEntry.aggregate({ where: prevMonthWhere, _sum: { amount: true } }),
    ]);

    // Gráfico mensal (últimos 6 meses)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthlyEntries = await prisma.fuelEntry.findMany({
      where: { ...baseWhere, refuelDate: { gte: sixMonthsAgo } },
      select: { refuelDate: true, amount: true },
      orderBy: { refuelDate: 'asc' },
    });

    const monthlyChart: Array<{ month: string; amount: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      const monthTotal = monthlyEntries
        .filter((e) => {
          const ed = new Date(e.refuelDate);
          return ed.getFullYear() === d.getFullYear() && ed.getMonth() === d.getMonth();
        })
        .reduce((sum, e) => sum + Number(e.amount), 0);
      monthlyChart.push({ month: monthLabel, amount: Math.round(monthTotal * 100) / 100 });
    }

    // Ranking de consumo por veículo (km/L) — top 5
    const vehicleRanking = await this.getVehicleConsumptionRanking(vehicleId);

    return {
      totalLiters: Number(totalLiters._sum.liters ?? 0),
      totalAmount: Number(totalAmount._sum.amount ?? 0),
      count,
      totalSpentMonth: Number(monthAmount._sum.amount ?? 0),
      totalSpentPreviousMonth: Number(prevMonthAmount._sum.amount ?? 0),
      totalVolumeMonth: Number(monthLiters._sum.liters ?? 0),
      monthlyChart,
      vehicleRanking,
    };
  }

  static async getVehicleConsumptionRanking(vehicleId?: string) {
    try {
      const baseWhere: any = {};
      if (vehicleId) baseWhere.vehicleId = vehicleId;

      // 1. Registros COM odômetro — para calcular distância percorrida
      const odometerEntries = await prisma.fuelEntry.findMany({
        where: { ...baseWhere, odometerKm: { not: null } },
        select: {
          vehicleId: true,
          odometerKm: true,
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        },
        orderBy: [{ vehicleId: 'asc' }, { refuelDate: 'asc' }],
      });

      // 2. TODOS os registros — para somar litros totais por veículo
      const allEntries = await prisma.fuelEntry.findMany({
        where: baseWhere,
        select: { vehicleId: true, liters: true },
      });

      // Mapa: vehicleId → totalLiters (todos os abastecimentos)
      const litersMap = new Map<string, number>();
      for (const e of allEntries) {
        litersMap.set(e.vehicleId, (litersMap.get(e.vehicleId) ?? 0) + Number(e.liters));
      }

      // Agrupar leituras de odômetro por veículo
      const vehicleMap = new Map<string, { plate: string; brand: string; model: string; readings: number[] }>();

      for (const entry of odometerEntries) {
        const vid = entry.vehicleId;
        if (!vehicleMap.has(vid)) {
          vehicleMap.set(vid, {
            plate: entry.vehicle.plate,
            brand: entry.vehicle.brand,
            model: entry.vehicle.model,
            readings: [],
          });
        }
        vehicleMap.get(vid)!.readings.push(Number(entry.odometerKm));
      }

      const ranking: Array<{ vehicleId: string; plate: string; model: string; kmPerLiter: number }> = [];

      for (const [vid, data] of vehicleMap) {
        if (data.readings.length < 2) continue;
        const lastReading = data.readings[data.readings.length - 1];
        const firstReading = data.readings[0];
        if (lastReading === undefined || firstReading === undefined) continue;
        const totalKm = lastReading - firstReading;
        const totalLiters = litersMap.get(vid) ?? 0;
        if (totalKm < 100 || totalLiters <= 0) continue; // mínimo 100 km para dado confiável
        const kmPerLiter = Math.round((totalKm / totalLiters) * 100) / 100;
        if (kmPerLiter > 50) continue; // descarta leituras de odômetro inconsistentes
        ranking.push({
          vehicleId: vid,
          plate: data.plate,
          model: `${data.brand} ${data.model}`,
          kmPerLiter,
        });
      }

      ranking.sort((a, b) => b.kmPerLiter - a.kmPerLiter);
      return ranking.slice(0, 5);
    } catch (error: any) {
      logger.error('Erro ao calcular ranking de consumo:', error);
      return [];
    }
  }

  /**
   * Gasto com combustível no mês atual por veículo (para exibir no card da frota).
   */
  static async getMonthlyAmountByVehicle(): Promise<Array<{ vehicleId: string; amount: number }>> {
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
  }
}
