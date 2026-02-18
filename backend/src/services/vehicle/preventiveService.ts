import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreatePreventivePlanInput {
  vehicleId: string;
  description: string;
  intervalKm?: number | undefined;
  intervalMonths?: number | undefined;
  lastKm?: number | undefined;
  lastDate?: Date | undefined;
  nextDueKm?: number | undefined;
  nextDueDate?: Date | undefined;
}

export interface UpdatePreventivePlanInput {
  description?: string | undefined;
  intervalKm?: number | null | undefined;
  intervalMonths?: number | null | undefined;
  lastKm?: number | null | undefined;
  lastDate?: Date | null | undefined;
  nextDueKm?: number | null | undefined;
  nextDueDate?: Date | null | undefined;
  isActive?: boolean | undefined;
}

export class PreventiveService {
  static async create(data: CreatePreventivePlanInput) {
    const plan = await prisma.preventivePlan.create({
      data: {
        vehicleId: data.vehicleId,
        description: data.description,
        intervalKm: data.intervalKm ?? null,
        intervalMonths: data.intervalMonths ?? null,
        lastKm: data.lastKm ?? null,
        lastDate: data.lastDate ?? null,
        nextDueKm: data.nextDueKm ?? null,
        nextDueDate: data.nextDueDate ?? null,
      },
      include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
    });
    logger.info('Plano preventivo criado', { id: plan.id, vehicleId: data.vehicleId });
    return plan;
  }

  static async update(planId: string, data: UpdatePreventivePlanInput) {
    const updateData: Prisma.PreventivePlanUpdateInput = {};
    if (data.description !== undefined) updateData.description = data.description;
    if (data.intervalKm !== undefined) updateData.intervalKm = data.intervalKm;
    if (data.intervalMonths !== undefined) updateData.intervalMonths = data.intervalMonths;
    if (data.lastKm !== undefined) updateData.lastKm = data.lastKm;
    if (data.lastDate !== undefined) updateData.lastDate = data.lastDate;
    if (data.nextDueKm !== undefined) updateData.nextDueKm = data.nextDueKm;
    if (data.nextDueDate !== undefined) updateData.nextDueDate = data.nextDueDate;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    return prisma.preventivePlan.update({
      where: { id: planId },
      data: updateData,
      include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } },
    });
  }

  static async list(vehicleId?: string) {
    const where: Prisma.PreventivePlanWhereInput = { isActive: true };
    if (vehicleId) where.vehicleId = vehicleId;
    return prisma.preventivePlan.findMany({
      where,
      include: { vehicle: { select: { id: true, plate: true, brand: true, model: true, currentMileage: true } } },
      orderBy: { nextDueDate: 'asc' },
    });
  }

  static async getNextDue(vehicleId?: string) {
    const plans = await this.list(vehicleId);
    const now = new Date();
    const due: Array<{
      plan: any;
      dueBy: 'date' | 'km';
      nextDueDate?: Date;
      nextDueKm?: number;
      vehicleMileage?: number;
    }> = [];
    for (const plan of plans) {
      if (plan.nextDueDate && plan.nextDueDate >= now) {
        due.push({ plan, dueBy: 'date', nextDueDate: plan.nextDueDate });
      } else if (plan.nextDueKm != null && plan.vehicle?.currentMileage != null) {
        const current = Number(plan.vehicle.currentMileage);
        if (current >= Number(plan.nextDueKm)) {
          due.push({ plan, dueBy: 'km', nextDueKm: Number(plan.nextDueKm), vehicleMileage: current });
        }
      }
    }
    return due.sort((a, b) => {
      const aVal = a.nextDueDate?.getTime() ?? a.nextDueKm ?? 0;
      const bVal = b.nextDueDate?.getTime() ?? b.nextDueKm ?? 0;
      return aVal - bVal;
    });
  }

  static async delete(planId: string) {
    await prisma.preventivePlan.update({
      where: { id: planId },
      data: { isActive: false },
    });
    return { success: true };
  }
}
