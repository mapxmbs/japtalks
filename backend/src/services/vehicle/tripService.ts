import { prisma } from '../../lib/prisma';

export class TripService {
  static async listByVehicle(vehicleId: string, from?: Date, to?: Date, limit = 100) {
    const where: any = { vehicleId };
    if (from || to) {
      where.startedAt = {};
      if (from) where.startedAt.gte = from;
      if (to) where.startedAt.lte = to;
    }
    return prisma.vehicleTrip.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: limit,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
      },
    });
  }

  static async listAll(from?: Date, to?: Date, limit = 200) {
    const where: any = {};
    if (from || to) {
      where.startedAt = {};
      if (from) where.startedAt.gte = from;
      if (to) where.startedAt.lte = to;
    }
    return prisma.vehicleTrip.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: limit,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
      },
    });
  }

  static async getById(id: string) {
    return prisma.vehicleTrip.findUnique({
      where: { id },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
      },
    });
  }
}
