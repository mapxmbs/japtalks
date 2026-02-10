import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreateFuelEntryInput {
  vehicleId: string;
  refuelDate: Date;
  liters: number;
  amount: number;
  stationName?: string;
  veloeCardId?: string;
  odometerKm?: number;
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
      },
      include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
    });
    logger.info('Abastecimento registrado', { id: entry.id, vehicleId: data.vehicleId });
    return entry;
  }

  static async list(vehicleId?: string, from?: Date, to?: Date, limit = 100) {
    const where: any = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (from || to) {
      where.refuelDate = {};
      if (from) where.refuelDate.gte = from;
      if (to) where.refuelDate.lte = to;
    }
    const entries = await prisma.fuelEntry.findMany({
      where,
      include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
      orderBy: { refuelDate: 'desc' },
      take: limit,
    });
    return entries;
  }

  static async getStats(vehicleId?: string) {
    const where = vehicleId ? { vehicleId } : {};
    const [totalLiters, totalAmount, count] = await Promise.all([
      prisma.fuelEntry.aggregate({ where, _sum: { liters: true } }),
      prisma.fuelEntry.aggregate({ where, _sum: { amount: true } }),
      prisma.fuelEntry.count({ where }),
    ]);
    return {
      totalLiters: Number(totalLiters._sum.liters ?? 0),
      totalAmount: Number(totalAmount._sum.amount ?? 0),
      count,
    };
  }
}
