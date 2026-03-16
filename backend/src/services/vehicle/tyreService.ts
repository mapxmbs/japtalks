import { Prisma, TyrePosition, TyreStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import type {
  CreateTyreInput,
  UpdateTyreInput,
  InstallTyreInput,
  RotateTyreInput,
  RetireTyreInput,
  ListTyresInput,
} from '../../validation/tyreSchemas';

const TYRE_INCLUDE = {
  vehicle: { select: { id: true, plate: true, brand: true, model: true } },
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.TyreInclude;

const ROTATION_INCLUDE = {
  performedBy: { select: { id: true, name: true } },
} satisfies Prisma.TyreRotationInclude;

const DEFAULT_KM_THRESHOLD = 40000;

async function getGlobalKmThreshold(): Promise<number> {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'tyre_km_alert_threshold' },
    });
    if (setting) {
      const val = Number(setting.value);
      if (!isNaN(val) && val > 0) return val;
    }
  } catch {
    // ignore
  }
  return DEFAULT_KM_THRESHOLD;
}

export class TyreService {
  // ─── CRUD ──────────────────────────────────────────────────────────────────

  static async createTyre(data: CreateTyreInput, createdById: string) {
    return prisma.tyre.create({
      data: {
        vehicleId: data.vehicleId ?? null,
        position: (data.position as TyrePosition | undefined) ?? null,
        brand: data.brand,
        model: data.model,
        size: data.size,
        dotCode: data.dotCode ?? null,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
        purchaseCost: data.purchaseCost !== undefined ? new Prisma.Decimal(data.purchaseCost) : null,
        mileageAtInstall: data.mileageAtInstall !== undefined ? new Prisma.Decimal(data.mileageAtInstall) : null,
        kmAlertThreshold: data.kmAlertThreshold ?? null,
        treadDepthMm: data.treadDepthMm !== undefined ? new Prisma.Decimal(data.treadDepthMm) : null,
        notes: data.notes ?? null,
        createdById,
      },
      include: TYRE_INCLUDE,
    });
  }

  static async updateTyre(id: string, data: UpdateTyreInput) {
    const updateData: Prisma.TyreUpdateInput = {};
    if (data.brand !== undefined) updateData.brand = data.brand;
    if (data.model !== undefined) updateData.model = data.model;
    if (data.size !== undefined) updateData.size = data.size;
    if (data.dotCode !== undefined) updateData.dotCode = data.dotCode;
    if (data.purchaseDate !== undefined) updateData.purchaseDate = data.purchaseDate ? new Date(data.purchaseDate) : null;
    if (data.purchaseCost !== undefined) updateData.purchaseCost = data.purchaseCost !== null ? new Prisma.Decimal(data.purchaseCost) : null;
    if (data.mileageAtInstall !== undefined) updateData.mileageAtInstall = data.mileageAtInstall !== null ? new Prisma.Decimal(data.mileageAtInstall) : null;
    if (data.mileageAtRetire !== undefined) updateData.mileageAtRetire = data.mileageAtRetire !== null ? new Prisma.Decimal(data.mileageAtRetire) : null;
    if (data.kmAlertThreshold !== undefined) updateData.kmAlertThreshold = data.kmAlertThreshold;
    if (data.treadDepthMm !== undefined) updateData.treadDepthMm = data.treadDepthMm !== null ? new Prisma.Decimal(data.treadDepthMm) : null;
    if (data.retiredReason !== undefined) updateData.retiredReason = data.retiredReason;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.status !== undefined) updateData.status = data.status as TyreStatus;
    if (data.position !== undefined) updateData.position = data.position as TyrePosition;
    if (data.vehicleId !== undefined) updateData.vehicle = data.vehicleId
      ? { connect: { id: data.vehicleId } }
      : { disconnect: true };

    return prisma.tyre.update({ where: { id }, data: updateData, include: TYRE_INCLUDE });
  }

  static async deleteTyre(id: string) {
    return prisma.tyre.delete({ where: { id } });
  }

  static async getTyre(id: string) {
    const tyre = await prisma.tyre.findUnique({
      where: { id },
      include: { ...TYRE_INCLUDE, rotations: { include: ROTATION_INCLUDE, orderBy: { eventDate: 'desc' } } },
    });
    if (!tyre) throw new Error('Pneu não encontrado');
    return tyre;
  }

  static async listTyres(params: ListTyresInput) {
    const { vehicleId, status, position, page = 1, limit = 50 } = params;
    const where: Prisma.TyreWhereInput = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (status) where.status = status as TyreStatus;
    if (position) where.position = position as TyrePosition;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      prisma.tyre.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: TYRE_INCLUDE }),
      prisma.tyre.count({ where }),
    ]);
    return { data, total };
  }

  // ─── Operations ────────────────────────────────────────────────────────────

  /**
   * Install a tyre on a vehicle at a given position.
   * Sets status=ACTIVE, records mileageAtInstall, creates TyreRotation event.
   */
  static async installTyre(id: string, data: InstallTyreInput, performedById: string) {
    const tyre = await prisma.tyre.findUnique({ where: { id } });
    if (!tyre) throw new Error('Pneu não encontrado');

    // Verificar se já existe pneu instalado nessa posição
    const conflict = await prisma.tyre.findFirst({
      where: { vehicleId: data.vehicleId, position: data.position as TyrePosition, id: { not: id } },
    });
    if (conflict) throw new Error('Já existe um pneu instalado nessa posição');

    const fromPosition = tyre.position;

    const [updated] = await prisma.$transaction([
      prisma.tyre.update({
        where: { id },
        data: {
          vehicleId: data.vehicleId,
          position: data.position as TyrePosition,
          status: TyreStatus.ACTIVE,
          mileageAtInstall: new Prisma.Decimal(data.mileageNow),
          mileageAtRetire: null,
          retiredReason: null,
        },
        include: TYRE_INCLUDE,
      }),
      prisma.tyreRotation.create({
        data: {
          tyreId: id,
          vehicleId: data.vehicleId,
          fromPosition: fromPosition ?? TyrePosition.STOCK,
          toPosition: data.position as TyrePosition,
          mileageAtEvent: new Prisma.Decimal(data.mileageNow),
          eventDate: new Date(),
          performedById,
        },
      }),
    ]);
    return updated;
  }

  /**
   * Rotate tyre to a new position on the same vehicle.
   */
  static async rotateTyre(id: string, data: RotateTyreInput, performedById: string) {
    const tyre = await prisma.tyre.findUnique({ where: { id } });
    if (!tyre) throw new Error('Pneu não encontrado');
    if (!tyre.vehicleId) throw new Error('Pneu não está instalado em nenhum veículo');

    // Verificar se já existe pneu na posição destino
    const conflict = await prisma.tyre.findFirst({
      where: { vehicleId: tyre.vehicleId, position: data.toPosition as TyrePosition, id: { not: id } },
    });
    if (conflict) throw new Error('Já existe um pneu instalado nessa posição');

    const fromPosition = tyre.position;

    const [rotation] = await prisma.$transaction([
      prisma.tyreRotation.create({
        data: {
          tyreId: id,
          vehicleId: tyre.vehicleId,
          fromPosition: fromPosition ?? null,
          toPosition: data.toPosition as TyrePosition,
          mileageAtEvent: new Prisma.Decimal(data.mileageNow),
          eventDate: new Date(),
          notes: data.notes ?? null,
          performedById,
        },
        include: ROTATION_INCLUDE,
      }),
      prisma.tyre.update({
        where: { id },
        data: { position: data.toPosition as TyrePosition },
      }),
    ]);
    return rotation;
  }

  /**
   * Retire a tyre — mark as RETIRED, clear vehicle/position.
   */
  static async retireTyre(id: string, data: RetireTyreInput) {
    const tyre = await prisma.tyre.findUnique({ where: { id } });
    if (!tyre) throw new Error('Pneu não encontrado');

    return prisma.tyre.update({
      where: { id },
      data: {
        status: TyreStatus.RETIRED,
        mileageAtRetire: new Prisma.Decimal(data.mileageNow),
        retiredReason: data.reason,
        vehicleId: null,
        position: null,
      },
      include: TYRE_INCLUDE,
    });
  }

  // ─── Alerts ────────────────────────────────────────────────────────────────

  static async getTypesNeedingReplacement(vehicleId?: string) {
    const globalThreshold = await getGlobalKmThreshold();

    const where: Prisma.TyreWhereInput = {
      status: { in: [TyreStatus.ACTIVE, TyreStatus.WORN] },
      mileageAtInstall: { not: null },
    };
    if (vehicleId) where.vehicleId = vehicleId;

    const tyres = await prisma.tyre.findMany({
      where,
      include: { vehicle: { select: { id: true, plate: true, currentMileage: true } } },
    });

    return tyres.filter((t) => {
      if (!t.vehicle || !t.mileageAtInstall) return false;
      const threshold = t.kmAlertThreshold ?? globalThreshold;
      const kmSince = Number(t.vehicle.currentMileage) - Number(t.mileageAtInstall);
      const overKm = kmSince >= threshold;
      const lowTread = t.treadDepthMm !== null && Number(t.treadDepthMm) <= 1.6;
      return overKm || lowTread;
    });
  }

  static async generateTyreAlerts(): Promise<{ created: number }> {
    const globalThreshold = await getGlobalKmThreshold();
    let created = 0;

    const tyres = await prisma.tyre.findMany({
      where: {
        status: { in: [TyreStatus.ACTIVE, TyreStatus.WORN] },
        mileageAtInstall: { not: null },
        vehicleId: { not: null },
      },
      include: { vehicle: { select: { id: true, plate: true, currentMileage: true } } },
    });

    for (const tyre of tyres) {
      if (!tyre.vehicle || !tyre.mileageAtInstall) continue;

      const threshold = tyre.kmAlertThreshold ?? globalThreshold;
      const kmSince = Number(tyre.vehicle.currentMileage) - Number(tyre.mileageAtInstall);
      const posLabel = tyre.position ?? 'sem posição';

      // KM threshold alert
      if (kmSince >= threshold) {
        const existing = await prisma.vehicleAlert.findFirst({
          where: { alertType: 'tyre_km_threshold', referenceId: tyre.id, isResolved: false },
        });
        if (!existing) {
          await prisma.vehicleAlert.create({
            data: {
              vehicleId: tyre.vehicleId!,
              alertType: 'tyre_km_threshold',
              referenceId: tyre.id,
              severity: 'warning',
              title: `Pneu próximo ao limite — ${tyre.vehicle.plate}`,
              description: `Pneu ${tyre.brand} ${tyre.model} (${posLabel}) atingiu ${Math.round(kmSince).toLocaleString('pt-BR')} km desde a instalação (limite: ${threshold.toLocaleString('pt-BR')} km).`,
            },
          });
          created++;
        }
      }

      // Tread depth alert (legal minimum in Brazil: 1.6mm)
      if (tyre.treadDepthMm !== null && Number(tyre.treadDepthMm) <= 1.6) {
        const existing = await prisma.vehicleAlert.findFirst({
          where: { alertType: 'tyre_tread_depth', referenceId: tyre.id, isResolved: false },
        });
        if (!existing) {
          await prisma.vehicleAlert.create({
            data: {
              vehicleId: tyre.vehicleId!,
              alertType: 'tyre_tread_depth',
              referenceId: tyre.id,
              severity: 'danger',
              title: `Sulco do pneu abaixo do mínimo — ${tyre.vehicle.plate}`,
              description: `Pneu ${tyre.brand} ${tyre.model} (${posLabel}) com sulco de ${Number(tyre.treadDepthMm).toFixed(1)}mm (mínimo legal: 1,6mm). Substituição imediata recomendada.`,
            },
          });
          created++;
        }
      }
    }

    return { created };
  }

  // ─── Dashboard ─────────────────────────────────────────────────────────────

  static async getDashboardKpis(vehicleId?: string) {
    const where: Prisma.TyreWhereInput = vehicleId ? { vehicleId } : {};

    const [totalActive, totalStock, allWithCost] = await Promise.all([
      prisma.tyre.count({ where: { ...where, status: TyreStatus.ACTIVE } }),
      prisma.tyre.count({ where: { ...where, status: TyreStatus.STOCK } }),
      prisma.tyre.findMany({
        where: { ...where, purchaseCost: { not: null } },
        select: {
          vehicleId: true,
          purchaseCost: true,
          mileageAtInstall: true,
          mileageAtRetire: true,
          vehicle: { select: { id: true, plate: true, currentMileage: true } },
        },
      }),
    ]);

    const needingReplacement = await TyreService.getTypesNeedingReplacement(vehicleId);

    // Average km per tyre (retired tyres with known install/retire mileage)
    const tyresWithKm = await prisma.tyre.findMany({
      where: {
        ...where,
        status: TyreStatus.RETIRED,
        mileageAtInstall: { not: null },
        mileageAtRetire: { not: null },
      },
      select: { mileageAtInstall: true, mileageAtRetire: true },
    });
    const avgKmPerTyre = tyresWithKm.length > 0
      ? tyresWithKm.reduce((sum, t) => sum + (Number(t.mileageAtRetire) - Number(t.mileageAtInstall)), 0) / tyresWithKm.length
      : 0;

    const totalCost = allWithCost.reduce((sum, t) => sum + Number(t.purchaseCost), 0);

    // Cost by vehicle
    const costMap = new Map<string, { plate: string; cost: number }>();
    for (const t of allWithCost) {
      if (!t.vehicleId || !t.vehicle) continue;
      const existing = costMap.get(t.vehicleId);
      if (existing) {
        existing.cost += Number(t.purchaseCost);
      } else {
        costMap.set(t.vehicleId, { plate: t.vehicle.plate, cost: Number(t.purchaseCost) });
      }
    }
    const costByVehicle = [...costMap.entries()].map(([vehicleId, v]) => ({ vehicleId, ...v }));

    return {
      totalActive,
      totalStock,
      totalNeedingReplacement: needingReplacement.length,
      avgKmPerTyre: Math.round(avgKmPerTyre),
      totalCost,
      costByVehicle,
    };
  }

  // ─── Rotations ─────────────────────────────────────────────────────────────

  static async listRotations(params: { tyreId?: string | undefined; vehicleId?: string | undefined }) {
    const where: Prisma.TyreRotationWhereInput = {};
    if (params.tyreId) where.tyreId = params.tyreId;
    if (params.vehicleId) where.vehicleId = params.vehicleId;

    return prisma.tyreRotation.findMany({
      where,
      include: ROTATION_INCLUDE,
      orderBy: { eventDate: 'desc' },
    });
  }
}
