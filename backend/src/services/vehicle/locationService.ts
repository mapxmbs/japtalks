import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreateLocationInput {
  vehicleId: string;
  lat: number;
  lng: number;
  recordedAt?: Date;
  source?: string;
}

export class LocationService {
  static async createBatch(vehicleId: string, points: Array<{ lat: number; lng: number; recordedAt?: Date }>, source = 'mobile') {
    const data = points.map((p) => ({
      vehicleId,
      lat: p.lat,
      lng: p.lng,
      recordedAt: p.recordedAt ?? new Date(),
      source,
    }));
    const result = await prisma.vehicleLocation.createMany({ data });
    logger.info('Localizações registradas', { vehicleId, count: result.count });
    return result.count;
  }

  static async createOne(data: CreateLocationInput) {
    const loc = await prisma.vehicleLocation.create({
      data: {
        vehicleId: data.vehicleId,
        lat: data.lat,
        lng: data.lng,
        recordedAt: data.recordedAt ?? new Date(),
        source: data.source ?? 'mobile',
      },
    });
    return loc;
  }

  static async listByVehicle(vehicleId: string, from?: Date, to?: Date, limit = 500) {
    const where: any = { vehicleId };
    if (from || to) {
      where.recordedAt = {};
      if (from) where.recordedAt.gte = from;
      if (to) where.recordedAt.lte = to;
    }
    return prisma.vehicleLocation.findMany({
      where,
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });
  }

  static async getLatestAll() {
    const vehicles = await prisma.vehicle.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    const latest = await Promise.all(
      vehicles.map(async (v) => {
        const loc = await prisma.vehicleLocation.findFirst({
          where: { vehicleId: v.id },
          orderBy: { recordedAt: 'desc' },
          include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
        });
        return loc;
      })
    );
    return latest.filter(Boolean);
  }
}
