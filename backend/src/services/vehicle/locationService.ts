import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreateLocationInput {
  vehicleId: string;
  lat: number;
  lng: number;
  recordedAt?: Date;
  source?: string;
  // Telemetria (rastron/tracker)
  speed?: number | null;
  ignition?: boolean | null;
  odometer?: number | null;
  battery?: number | null;
  horimeter?: number | null;
  address?: string | null;
}

export class LocationService {
  static async createBatch(
    vehicleId: string,
    points: Array<{
      lat: number;
      lng: number;
      recordedAt?: Date;
      speed?: number | null;
      ignition?: boolean | null;
      odometer?: number | null;
      battery?: number | null;
      horimeter?: number | null;
      address?: string | null;
    }>,
    source = 'mobile',
    skipDuplicates = false,
  ) {
    const data = points.map((p) => {
      const row: Record<string, unknown> = {
        vehicleId,
        lat: p.lat,
        lng: p.lng,
        recordedAt: p.recordedAt ?? new Date(),
        source,
      };
      if (p.speed != null) row['speed'] = p.speed;
      if (p.ignition != null) row['ignition'] = p.ignition;
      if (p.odometer != null) row['odometer'] = p.odometer;
      if (p.battery != null) row['battery'] = p.battery;
      if (p.horimeter != null) row['horimeter'] = p.horimeter;
      if (p.address != null) row['address'] = p.address;
      return row;
    });
    const result = await prisma.vehicleLocation.createMany({
      data: data as any,
      skipDuplicates,
    });
    logger.info('Localizações registradas', { vehicleId, count: result.count });
    return result.count;
  }

  static async createOne(data: CreateLocationInput) {
    const createData: Record<string, unknown> = {
      vehicleId: data.vehicleId,
      lat: data.lat,
      lng: data.lng,
      recordedAt: data.recordedAt ?? new Date(),
      source: data.source ?? 'mobile',
    };
    if (data.speed != null) createData['speed'] = data.speed;
    if (data.ignition != null) createData['ignition'] = data.ignition;
    if (data.odometer != null) createData['odometer'] = data.odometer;
    if (data.battery != null) createData['battery'] = data.battery;
    if (data.horimeter != null) createData['horimeter'] = data.horimeter;
    if (data.address != null) createData['address'] = data.address;

    const loc = await prisma.vehicleLocation.create({ data: createData as any });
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
    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      SELECT DISTINCT ON (vl.vehicle_id)
        vl.id,
        vl.vehicle_id AS "vehicleId",
        vl.lat,
        vl.lng,
        vl.recorded_at AS "recordedAt",
        vl.source,
        vl.created_at AS "createdAt",
        vl.speed,
        vl.ignition,
        vl.odometer,
        vl.battery,
        vl.horimeter,
        vl.address,
        v.id AS "v_id",
        v.plate AS "v_plate",
        v.brand AS "v_brand",
        v.model AS "v_model"
      FROM vehicle_locations vl
      JOIN vehicles v ON v.id = vl.vehicle_id
      WHERE v.is_active = true
      ORDER BY vl.vehicle_id, vl.recorded_at DESC
    `;
    return rows.map((r) => ({
      id: r['id'],
      vehicleId: r['vehicleId'],
      lat: r['lat'],
      lng: r['lng'],
      recordedAt: r['recordedAt'],
      source: r['source'],
      createdAt: r['createdAt'],
      speed: r['speed'],
      ignition: r['ignition'],
      odometer: r['odometer'],
      battery: r['battery'],
      horimeter: r['horimeter'],
      address: r['address'],
      vehicle: {
        id: r['v_id'],
        plate: r['v_plate'],
        brand: r['v_brand'],
        model: r['v_model'],
      },
    }));
  }
}
