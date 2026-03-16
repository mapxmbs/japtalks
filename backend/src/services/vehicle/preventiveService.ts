import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreatePreventivePlanInput {
  vehicleId: string;
  serviceId?: string | null | undefined;
  description?: string | undefined;
  intervalKm?: number | undefined;
  intervalMonths?: number | undefined;
  lastKm?: number | undefined;
  lastDate?: Date | undefined;
  nextDueKm?: number | undefined;
  nextDueDate?: Date | undefined;
}

export interface UpdatePreventivePlanInput {
  serviceId?: string | null | undefined;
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
    let description = data.description?.trim() || '';
    if (data.serviceId) {
      const service = await prisma.preventiveServiceCatalog.findUnique({
        where: { id: data.serviceId },
      });
      if (service) description = service.name;
    }
    const plan = await prisma.preventivePlan.create({
      data: {
        vehicleId: data.vehicleId,
        serviceId: data.serviceId ?? null,
        description,
        intervalKm: data.intervalKm ?? null,
        intervalMonths: data.intervalMonths ?? null,
        lastKm: data.lastKm ?? null,
        lastDate: data.lastDate ?? null,
        nextDueKm: data.nextDueKm ?? null,
        nextDueDate: data.nextDueDate ?? null,
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        service: { select: { id: true, name: true } },
      },
    });
    logger.info('Plano preventivo criado', { id: plan.id, vehicleId: data.vehicleId });
    return plan;
  }

  static async update(planId: string, data: UpdatePreventivePlanInput) {
    const updateData: Prisma.PreventivePlanUncheckedUpdateInput = {};
    if (data.serviceId !== undefined) updateData.serviceId = data.serviceId;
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
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        service: { select: { id: true, name: true } },
      },
    });
  }

  static async list(vehicleId?: string, search?: string) {
    const where: Prisma.PreventivePlanWhereInput = { isActive: true };
    if (vehicleId) where.vehicleId = vehicleId;
    if (search) {
      const term = search.trim();
      (where as any).AND = [
        ...(Array.isArray((where as any).AND) ? (where as any).AND : []),
        {
          OR: [
            { vehicle: { plate: { contains: term, mode: 'insensitive' } } },
            { vehicle: { brand: { contains: term, mode: 'insensitive' } } },
            { vehicle: { model: { contains: term, mode: 'insensitive' } } },
            { service: { name: { contains: term, mode: 'insensitive' } } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        },
      ];
    }
    return prisma.preventivePlan.findMany({
      where,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true, currentMileage: true } },
        service: { select: { id: true, name: true } },
      },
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
        // Não incluir se já foi feito após ou na data de vencimento
        if (plan.lastDate != null && new Date(plan.lastDate) >= plan.nextDueDate) continue;
        due.push({ plan, dueBy: 'date', nextDueDate: plan.nextDueDate });
      } else if (plan.nextDueKm != null && plan.vehicle?.currentMileage != null) {
        // Não incluir se o serviço já foi realizado na ou após a km de vencimento
        if (plan.lastKm != null && Number(plan.lastKm) >= Number(plan.nextDueKm)) continue;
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

  /**
   * Cria um PreventivePlan por veículo a partir de uma regra geral.
   * Se vehicleIds não for passado, usa todos os veículos ativos.
   */
  static async createPlansFromRule(ruleId: string, vehicleIds?: string[]) {
    const rule = await prisma.preventiveRule.findUnique({
      where: { id: ruleId },
      include: { service: true },
    });
    if (!rule || !rule.isActive) throw new Error('Regra não encontrada ou inativa');
    const serviceName = rule.service.name;

    let ids = vehicleIds;
    if (!ids || ids.length === 0) {
      const vehicles = await prisma.vehicle.findMany({
        where: { isActive: true },
        select: { id: true },
      });
      ids = vehicles.map((v) => v.id);
    }
    if (ids.length === 0) return { created: 0, message: 'Nenhum veículo encontrado' };

    const existing = await prisma.preventivePlan.findMany({
      where: {
        vehicleId: { in: ids },
        serviceId: rule.serviceId,
        isActive: true,
      },
      select: { vehicleId: true },
    });
    const existingVehicleIds = new Set(existing.map((p) => p.vehicleId));
    const toCreate = ids.filter((id) => !existingVehicleIds.has(id));
    if (toCreate.length === 0) return { created: 0, message: 'Todos os veículos já possuem esta regra' };

    const created = await prisma.preventivePlan.createMany({
      data: toCreate.map((vehicleId) => ({
        vehicleId,
        ruleId,
        serviceId: rule.serviceId,
        description: serviceName,
        intervalKm: rule.intervalKm,
        intervalMonths: rule.intervalMonths,
        lastKm: null,
        lastDate: null,
        nextDueKm: null,
        nextDueDate: null,
      })),
    });
    logger.info('Planos criados a partir de regra geral', { ruleId, count: created.count });
    return { created: created.count };
  }
}
